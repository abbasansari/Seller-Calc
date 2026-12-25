"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";

import { trackEvent } from "@/lib/analytics";

import { DATA_LAST_UPDATED, MARKETPLACE_PRESETS, TAX_PRESETS } from "@/lib/tools/presets";
import { CURRENCIES, CURRENCY_SYMBOLS, formatCurrency, formatNumber, formatPercent, parseNumber, type Currency } from "@/lib/tools/format";
import {
  calculateEcommerceFees,
  singleTierFromPercent,
  type EcommerceFeeInput,
  type ReferralTier,
} from "@/lib/tools/ecommerce-fees";
import { isFiniteNumber, isRecord, useLocalStorage } from "@/lib/hooks/use-local-storage";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const STORAGE_KEY = "sellercalc:fees:v1";

function defaultInput(currency: Currency): EcommerceFeeInput {
  return {
    currency,
    sellingPrice: 35,
    taxIncluded: false,
    taxRatePercent: 0,
    referralPercent: 0,
    paymentPercent: 0,
    fixedFee: 0,
    productCost: 0,
    shippingCost: 0,
    packagingCost: 0,
    adSpend: 0,
    discountPercent: 0,
    returnRatePercent: 0,
    returnShippingCost: 0,
    returnHandlingCost: 0,
    referralTiers: [],
  };
}

interface FeeToolState {
  currency: Currency;
  marketplaceId: string;
  taxId: string;
  form: EcommerceFeeInput;
}

const DEFAULT_STATE: FeeToolState = {
  currency: "USD",
  marketplaceId: "etsy",
  taxId: "us",
  form: defaultInput("USD"),
};

const NUMERIC_FORM_FIELDS = [
  "sellingPrice",
  "taxRatePercent",
  "referralPercent",
  "paymentPercent",
  "fixedFee",
  "productCost",
  "shippingCost",
  "packagingCost",
  "adSpend",
  "discountPercent",
  "returnRatePercent",
  "returnShippingCost",
  "returnHandlingCost",
] as const;

function mergeFeeToolState(stored: unknown, d: FeeToolState): FeeToolState {
  if (!isRecord(stored)) return d;
  const rawForm = isRecord(stored.form) ? stored.form : {};
  const currency = CURRENCIES.includes(stored.currency as Currency)
    ? (stored.currency as Currency)
    : d.currency;

  const form: EcommerceFeeInput = { ...d.form, currency };
  for (const field of NUMERIC_FORM_FIELDS) {
    const v = rawForm[field];
    if (isFiniteNumber(v)) form[field] = v;
  }
  if (typeof rawForm.taxIncluded === "boolean") {
    form.taxIncluded = rawForm.taxIncluded;
  }
  form.referralTiers = Array.isArray(rawForm.referralTiers)
    ? rawForm.referralTiers.flatMap((t, i): ReferralTier[] => {
        if (!isRecord(t) || !isFiniteNumber(t.percent)) return [];
        const tier: ReferralTier = {
          id: typeof t.id === "string" && t.id ? t.id : `tier-${i}`,
          percent: t.percent,
        };
        if (isFiniteNumber(t.upTo)) tier.upTo = t.upTo;
        return [tier];
      })
    : [];

  return {
    currency,
    marketplaceId:
      typeof stored.marketplaceId === "string" ? stored.marketplaceId : d.marketplaceId,
    taxId: typeof stored.taxId === "string" ? stored.taxId : d.taxId,
    form,
  };
}

const FAQS: Array<{ q: string; a: string }> = [
  {
    q: "Are fees charged on the price including tax?",
    a: "Yes — marketplaces typically calculate referral and payment fees on the full selling price (including tax where applicable). SellerCalc separates tax so you can see net revenue (tax-exclusive) and the effective fee take rate.",
  },
  {
    q: "What is break-even ROAS?",
    a: "The return on ad spend needed so that advertising neither makes nor loses money: selling price ÷ profit before ad spend. If your ROAS is below this number, each ad-driven sale loses money.",
  },
  {
    q: "Are the marketplace presets exact fees?",
    a: "No — they are editable default assumptions (e.g. Etsy ≈6.5% referral + ≈3% payment). Real fees vary by plan, category and country; fix your own values in the inputs and they persist for your session.",
  },
  {
    q: "Is my data sent to a server?",
    a: "No. All calculations run locally in your browser. Nothing is transmitted anywhere.",
  },
];

const EXAMPLES: Array<{
  name: string;
  market: string;
  preset: string;
  input: EcommerceFeeInput;
  note: string;
}> = [
  {
    name: "Etsy · handmade mug",
    market: "USD · prices exclude sales tax",
    preset: "Etsy",
    input: {
      currency: "USD",
      sellingPrice: 35,
      taxIncluded: false,
      taxRatePercent: 0,
      referralPercent: 6.5,
      paymentPercent: 3,
      fixedFee: 0.25,
      productCost: 12,
      shippingCost: 4,
      packagingCost: 1,
      adSpend: 3,
    },
    note: "A $35 mug on Etsy with modest ad spend nets about $11.42 (32.6% margin) after referral, payment and fixed fees.",
  },
  {
    name: "Amazon FBA · kitchen gadget",
    market: "GBP · price includes 20% UK VAT",
    preset: "Amazon FBA",
    input: {
      currency: "GBP",
      sellingPrice: 45,
      taxIncluded: true,
      taxRatePercent: 20,
      referralPercent: 15,
      paymentPercent: 0,
      fixedFee: 2.75,
      productCost: 15,
      shippingCost: 5,
      packagingCost: 2,
      adSpend: 8,
    },
    note: "A £45 FBA item sold at VAT-inclusive price: £7.50 VAT stripped, £9.50 fees, leaving £-2.00 after £8 ads — a loss-making ad case worth spotting before scaling.",
  },
  {
    name: "Shopify · self-hosted store",
    market: "EUR · tax excluded, charged on top",
    preset: "Shopify",
    input: {
      currency: "EUR",
      sellingPrice: 58,
      taxIncluded: false,
      taxRatePercent: 19,
      referralPercent: 0,
      paymentPercent: 2.9,
      fixedFee: 0.25,
      productCost: 20,
      shippingCost: 6,
      packagingCost: 3,
      adSpend: 0,
    },
    note: "A €58 Shopify sale: 2.9% payment processing + €0.25 fixed, €27.07 net profit (46.7% margin) before monthly subscription costs.",
  },
];

export default function EcommerceFeeCalculator() {
  const { value: state, setValue: setState, reset } = useLocalStorage<FeeToolState>(
    STORAGE_KEY,
    DEFAULT_STATE,
    mergeFeeToolState,
  );
  const { currency, marketplaceId, taxId, form } = state;

  const marketplace = useMemo(
    () => MARKETPLACE_PRESETS.find((m) => m.id === marketplaceId) ?? MARKETPLACE_PRESETS[0],
    [marketplaceId],
  );
  const symbol = useMemo(() => {
    const s = { USD: "$", GBP: "£", EUR: "€" } as const;
    return s[currency];
  }, [currency]);

  const result = useMemo(() => calculateEcommerceFees(form), [form]);

  // Analytics: fire once per mount / first completed calculation.
  const openTracked = useRef(false);
  useEffect(() => {
    if (openTracked.current) return;
    openTracked.current = true;
    trackEvent("tool_open", { tool_name: "ecommerce_fee_calculator" });
  }, []);

  const calcTracked = useRef(false);
  useEffect(() => {
    if (calcTracked.current || result.sellingPrice <= 0) return;
    calcTracked.current = true;
    trackEvent("calculation_complete", {
      tool_name: "ecommerce_fee_calculator",
      currency: form.currency,
    });
  }, [result.sellingPrice, form.currency]);

  const setCurrency = useCallback(
    (c: Currency) =>
      setState((prev) => ({ ...prev, currency: c, form: { ...prev.form, currency: c } })),
    [setState],
  );

  const applyPreset = useCallback(
    (id: string) => {
      const m = MARKETPLACE_PRESETS.find((x) => x.id === id);
      if (!m) return;
      setState((prev) => ({
        ...prev,
        marketplaceId: id,
        form: {
          ...prev.form,
          referralPercent: m.referralPercent,
          paymentPercent: m.paymentPercent,
          fixedFee: m.fixedFee[prev.form.currency],
          referralTiers: m.referralTiers
            ? m.referralTiers.map((t) => ({ ...t }))
            : [],
        },
      }));
    },
    [setState],
  );

  const applyTaxPreset = useCallback(
    (id: string) => {
      const t = TAX_PRESETS.find((x) => x.id === id);
      if (!t) return;
      setState((prev) => ({
        ...prev,
        taxId: id,
        currency: t.currency,
        form: {
          ...prev.form,
          taxRatePercent: t.defaultRatePercent,
          taxIncluded: t.defaultIncluded,
          currency: t.currency,
        },
      }));
    },
    [setState],
  );

  const update = useCallback(
    (field: keyof EcommerceFeeInput, value: number | boolean) =>
      setState((prev) => ({ ...prev, form: { ...prev.form, [field]: value } })),
    [setState],
  );

  const updateTier = useCallback(
    (id: string, patch: Partial<ReferralTier>) =>
      setState((prev) => ({
        ...prev,
        form: {
          ...prev.form,
          referralTiers: (prev.form.referralTiers ?? []).map((t) =>
            t.id === id ? { ...t, ...patch } : t,
          ),
        },
      })),
    [setState],
  );

  const addTier = useCallback(() => {
    setState((prev) => {
      const tiers = prev.form.referralTiers ?? [];
      const lastBound = tiers
        .map((t) => t.upTo)
        .filter((u): u is number => typeof u === "number")
        .sort((a, b) => a - b)
        .pop();
      const base = singleTierFromPercent(prev.form.referralPercent || 0);
      const newTier: ReferralTier = {
        ...base,
        id: `tier-${Date.now().toString(36)}`,
        upTo: lastBound != null ? lastBound * 2 : 100,
      };
      return {
        ...prev,
        form: { ...prev.form, referralTiers: [...tiers, newTier] },
      };
    });
  }, [setState]);

  const removeTier = useCallback(
    (id: string) =>
      setState((prev) => ({
        ...prev,
        form: {
          ...prev.form,
          referralTiers: (prev.form.referralTiers ?? []).filter((t) => t.id !== id),
        },
      })),
    [setState],
  );

  const isLoss = result.netProfit < 0;

  return (
    <div className="flex flex-col flex-1">
      {/* Tool hero — interactive tool above the fold */}
      <section className="py-8 md:py-14 border-b border-border" style={{ backgroundColor: "var(--background)" }}>
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight" style={{ color: "var(--foreground)" }}>
                E-commerce Fee &amp; Net Margin Calculator
              </h1>
              <p className="mt-3 text-base text-[--muted]" style={{ color: "var(--muted)" }}>
                Calculate marketplace fees, net profit and margin for Etsy, Shopify, Amazon FBM/FBA in USD, GBP and
                EUR. Editable presets — data last updated <b>{DATA_LAST_UPDATED}</b>.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-[--muted]" style={{ color: "var(--muted)" }}>
              <span className="rounded bg-accent px-2 py-0.5 text-accent-foreground">100% client-side</span>
              <span>Privacy-first: no data leaves your browser</span>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Controls */}
          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-xl border border-border bg-white dark:bg-surface p-6 shadow-sm">
              <h2 className="text-lg font-semibold mb-5" style={{ color: "var(--foreground)" }}>
                Assumptions (editable presets)
              </h2>
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: "var(--foreground)" }}>
                    Marketplace preset
                  </label>
                  <select
                    value={marketplaceId}
                    onChange={(e) => applyPreset(e.target.value)}
                    className="w-full rounded border border-border bg-[--background] px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-ring"
                    style={{ color: "var(--foreground)", backgroundColor: "var(--background)" }}
                  >
                    {MARKETPLACE_PRESETS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                  <p className="mt-2 text-xs text-[--muted]" style={{ color: "var(--muted)" }}>
                    {marketplace.notes}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: "var(--foreground)" }}>
                    Currency
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as "USD" | "GBP" | "EUR")}
                    className="w-full rounded border border-border bg-[--background] px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-ring"
                    style={{ color: "var(--foreground)", backgroundColor: "var(--background)" }}
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c} value={c}>
                        {c} {CURRENCY_SYMBOLS[c]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: "var(--foreground)" }}>
                    Tax preset
                  </label>
                  <select
                    value={taxId}
                    onChange={(e) => applyTaxPreset(e.target.value)}
                    className="w-full rounded border border-border bg-[--background] px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-ring"
                    style={{ color: "var(--foreground)", backgroundColor: "var(--background)" }}
                  >
                    {TAX_PRESETS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.region} ({t.taxLabel})
                      </option>
                    ))}
                  </select>
                  <p className="mt-2 text-xs text-[--muted]" style={{ color: "var(--muted)" }}>
                    Indicative rates — override below
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    id="tax-included"
                    type="checkbox"
                    checked={form.taxIncluded}
                    onChange={(e) => update("taxIncluded", e.target.checked)}
                    className="rounded border-border bg-[--background] text-primary focus:ring-primary"
                    style={{ accentColor: "var(--primary)" }}
                  />
                  <label htmlFor="tax-included" className="text-sm font-medium cursor-pointer" style={{ color: "var(--foreground)" }}>
                    Selling price includes tax/VAT
                  </label>
                </div>
              </div>
              <p className="mt-4 text-xs text-[--muted] text-center" style={{ color: "var(--muted)" }}>
                Preset values are assumptions you can override. Defaults reviewed {DATA_LAST_UPDATED}.
              </p>
              <div className="mt-3 flex justify-center">
                <button
                  onClick={reset}
                  className="text-xs text-[--muted] hover:text-primary underline-offset-2 hover:underline transition-colors"
                >
                  Reset to defaults
                </button>
              </div>
            </div>
          </div>

          {/* Inputs */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-xl border border-border bg-white dark:bg-surface p-6 shadow-sm">
              <h2 className="text-lg font-semibold mb-5" style={{ color: "var(--foreground)" }}>
                Your numbers
              </h2>
              <div className="space-y-4">
                {(
                  [
                    ["sellingPrice", "Selling price"],
                    ["productCost", "Product cost"],
                    ["shippingCost", "Shipping cost"],
                    ["packagingCost", "Packaging cost"],
                    ["adSpend", "Ad spend"],
                  ] as const
                ).map(([field, label]) => (
                  <div key={field}>
                    <label className="block text-sm font-medium mb-1" style={{ color: "var(--foreground)" }}>
                      {label}
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={form[field]}
                      onChange={(e) => update(field, parseNumber(e.target.value))}
                      className="w-full rounded border border-border bg-[--background] px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-ring"
                      style={{ color: "var(--foreground)", backgroundColor: "var(--background)" }}
                    />
                  </div>
                ))}

                <div className="grid grid-cols-2 gap-4">
                  {(
                    [
                      ["taxRatePercent", "Tax rate %"],
                      ["referralPercent", "Referral %"],
                      ["paymentPercent", "Payment %"],
                    ] as const
                  ).map(([field, label]) => (
                    <div key={field}>
                      <label className="block text-sm font-medium mb-1" style={{ color: "var(--foreground)" }}>
                        {label}
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        value={form[field]}
                        onChange={(e) => update(field, parseNumber(e.target.value))}
                        className="w-full rounded border border-border bg-[--background] px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-ring"
                        style={{ color: "var(--foreground)", backgroundColor: "var(--background)" }}
                      />
                    </div>
                  ))}
                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: "var(--foreground)" }}>
                      Fixed fee ({symbol})
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={form.fixedFee}
                      onChange={(e) => update("fixedFee", parseNumber(e.target.value))}
                      className="w-full rounded border border-border bg-[--background] px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-ring"
                      style={{ color: "var(--foreground)", backgroundColor: "var(--background)" }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Discounts, returns & referral tiers */}
            <div className="rounded-xl border border-border bg-white dark:bg-surface p-6 shadow-sm">
              <h2 className="text-lg font-semibold mb-5" style={{ color: "var(--foreground)" }}>
                Discounts, returns &amp; referral tiers
              </h2>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: "var(--foreground)" }}>
                      Discount / promo %
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="100"
                      value={form.discountPercent ?? 0}
                      onChange={(e) => update("discountPercent", parseNumber(e.target.value))}
                      className="w-full rounded border border-border bg-[--background] px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-ring"
                      style={{ color: "var(--foreground)", backgroundColor: "var(--background)" }}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: "var(--foreground)" }}>
                      Return rate %
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="100"
                      value={form.returnRatePercent ?? 0}
                      onChange={(e) => update("returnRatePercent", parseNumber(e.target.value))}
                      className="w-full rounded border border-border bg-[--background] px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-ring"
                      style={{ color: "var(--foreground)", backgroundColor: "var(--background)" }}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: "var(--foreground)" }}>
                      Return shipping ({symbol})
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={form.returnShippingCost ?? 0}
                      onChange={(e) => update("returnShippingCost", parseNumber(e.target.value))}
                      className="w-full rounded border border-border bg-[--background] px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-ring"
                      style={{ color: "var(--foreground)", backgroundColor: "var(--background)" }}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: "var(--foreground)" }}>
                      Return handling ({symbol})
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={form.returnHandlingCost ?? 0}
                      onChange={(e) => update("returnHandlingCost", parseNumber(e.target.value))}
                      className="w-full rounded border border-border bg-[--background] px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-ring"
                      style={{ color: "var(--foreground)", backgroundColor: "var(--background)" }}
                    />
                  </div>
                </div>
                <p className="text-xs text-[--muted]" style={{ color: "var(--muted)" }}>
                  Discounts reduce the fee base; expected return cost = return rate × (shipping + handling) per order.
                </p>

                <div className="pt-2 border-t border-border">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium" style={{ color: "var(--foreground)" }}>
                      Referral fee tiers
                    </label>
                    {(form.referralTiers ?? []).length > 0 && (
                      <button
                        onClick={() =>
                          setState((prev) => ({
                            ...prev,
                            form: { ...prev.form, referralTiers: [] },
                          }))
                        }
                        className="text-xs text-[--muted] hover:text-primary underline-offset-2 hover:underline"
                      >
                        Use flat rate
                      </button>
                    )}
                  </div>
                  {(form.referralTiers ?? []).length === 0 ? (
                    <button
                      onClick={addTier}
                      className="w-full rounded border border-dashed border-border px-3 py-2 text-xs font-medium text-[--muted] hover:text-primary hover:border-primary transition-colors"
                    >
                      + Add price-bracketed referral tiers
                    </button>
                  ) : (
                    <div className="space-y-2">
                      {(form.referralTiers ?? []).map((tier) => (
                        <div key={tier.id} className="flex items-center gap-2">
                          <span className="text-xs text-[--muted] w-14 shrink-0" style={{ color: "var(--muted)" }}>
                            Up to {symbol}
                          </span>
                          <input
                            type="number"
                            step="1"
                            min="0"
                            placeholder="top tier"
                            value={tier.upTo ?? ""}
                            onChange={(e) =>
                              updateTier(tier.id, {
                                upTo:
                                  e.target.value === ""
                                    ? undefined
                                    : parseNumber(e.target.value),
                              })
                            }
                            className="w-full rounded border border-border bg-[--background] px-2 py-1.5 text-xs focus:border-primary focus:ring-1 focus:ring-ring"
                            style={{ color: "var(--foreground)", backgroundColor: "var(--background)" }}
                          />
                          <span className="text-xs text-[--muted] shrink-0" style={{ color: "var(--muted)" }}>%</span>
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            value={tier.percent}
                            onChange={(e) => updateTier(tier.id, { percent: parseNumber(e.target.value) })}
                            className="w-16 rounded border border-border bg-[--background] px-2 py-1.5 text-xs focus:border-primary focus:ring-1 focus:ring-ring"
                            style={{ color: "var(--foreground)", backgroundColor: "var(--background)" }}
                          />
                          <button
                            onClick={() => removeTier(tier.id)}
                            className="text-xs text-[--muted] hover:text-danger px-1"
                            aria-label="Remove tier"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                      <button
                        onClick={addTier}
                        className="text-xs text-primary hover:underline"
                      >
                        + Add tier
                      </button>
                      <p className="text-xs text-[--muted]" style={{ color: "var(--muted)" }}>
                        Blank upper bound = open-ended top tier. Currently applying{" "}
                        <strong>{result.referralPercentApplied}%</strong> to {symbol}
                        {formatNumber(result.effectivePrice)}.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Results */}
          <div className="lg:col-span-3 space-y-6">
            <div className="rounded-xl border border-border bg-white dark:bg-surface p-5 shadow-sm sticky top-6">
              <h2 className="text-lg font-semibold mb-5" style={{ color: "var(--foreground)" }}>
                Result
              </h2>
              <div className="space-y-4">
                <StatRow label="Net revenue" value={formatCurrency(result.netRevenue, form.currency)} />
                <StatRow label="Tax / VAT amount" value={formatCurrency(result.taxAmount, form.currency)} />
                {result.discountAmount > 0 && (
                  <StatRow label="Discount amount" value={`−${formatCurrency(result.discountAmount, form.currency)}`} />
                )}
                {result.discountAmount > 0 && (
                  <StatRow label="Effective price" value={formatCurrency(result.effectivePrice, form.currency)} />
                )}
                <StatRow
                  label="Total marketplace fees"
                  value={formatCurrency(result.totalFees, form.currency)}
                />
                <StatRow
                  label="Referral rate applied"
                  value={formatPercent(result.referralPercentApplied)}
                />
                {result.expectedReturnCost > 0 && (
                  <StatRow
                    label="Expected return cost"
                    value={formatCurrency(result.expectedReturnCost, form.currency)}
                  />
                )}
                <StatRow label="Total cost" value={formatCurrency(result.totalCost, form.currency)} />
                <StatRow
                  label="Net profit"
                  value={formatCurrency(result.netProfit, form.currency)}
                  tone={isLoss ? "danger" : "success"}
                />
                <StatRow label="Net margin" value={formatPercent(result.netMarginPercent)} tone={isLoss ? "danger" : "success"} />
                {result.expectedReturnCost > 0 && (
                  <StatRow
                    label="Return-adjusted payout"
                    value={formatCurrency(result.returnAdjustedPayout, form.currency)}
                    tone={result.returnAdjustedPayout < 0 ? "danger" : undefined}
                  />
                )}
                <StatRow label="Break-even ROAS" value={result.breakEvenRoas == null ? "—" : result.breakEvenRoas.toFixed(2)} />
                <StatRow label="Fee take rate" value={formatPercent(result.feeRatePercent)} />
              </div>
            </div>
          </div>
        </div>

        {/* Sticky profit summary — pinned to the viewport bottom while the
            calculator scrolls (screen only, hidden in print). */}
        <div className="sticky bottom-3 z-30 mt-6 no-print">
          <div className="rounded-xl border border-border bg-white/95 dark:bg-surface/95 backdrop-blur px-4 py-3 shadow-lg">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-2">
              <StickyStat
                label="Net profit"
                value={formatCurrency(result.netProfit, form.currency)}
                tone={isLoss ? "danger" : "success"}
              />
              <StickyStat label="Net margin" value={formatPercent(result.netMarginPercent)} />
              <StickyStat label="Effective fees" value={formatCurrency(result.totalFees, form.currency)} />
              <StickyStat
                label="Return-adjusted payout"
                value={formatCurrency(result.returnAdjustedPayout, form.currency)}
                tone={result.returnAdjustedPayout < 0 ? "danger" : undefined}
              />
            </div>
          </div>
        </div>
      </div>

      {/* How we calculate */}
      <section id="how-we-calculate" className="py-12 md:py-16" style={{ backgroundColor: "var(--surface-2)" }}>
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-semibold mb-8" style={{ color: "var(--foreground)" }}>
            How we calculate this
          </h2>
          <ol className="space-y-4 text-sm" style={{ color: "var(--foreground)" }}>
            <li className="text-[--muted]">
              <strong>Net revenue:</strong> price ÷ (1 + tax rate) when the price includes tax, otherwise the full
              price.
            </li>
            <li className="text-[--muted]">
              <strong>Tax amount:</strong> price − net revenue (tax included) or net revenue × rate (tax excluded).
            </li>
            <li className="text-[--muted]">
              <strong>Total fees:</strong> effective price × (referral % + payment %) + fixed fee. The effective
              price is the selling price minus any discount; tiered referral rules pick the bracket matching that
              price. Fees are charged on the price the buyer pays, as marketplaces do.
            </li>
            <li className="text-[--muted]">
              <strong>Expected return cost:</strong> return rate % × (return shipping + return handling) per order —
              a buffer subtracted to show the return-adjusted payout.
            </li>
            <li className="text-[--muted]">
              <strong>Total cost:</strong> product + shipping + packaging + ad spend + fees.
            </li>
            <li className="text-[--muted]">
              <strong>Net profit / margin:</strong> net revenue − total cost; margin is profit ÷ net revenue.
            </li>
            <li className="text-[--muted]">
              <strong>Break-even ROAS:</strong> selling price ÷ profit before ad spend (null when profit ≤ 0).
            </li>
          </ol>
          <p className="mt-6 text-xs text-[--muted]" style={{ color: "var(--muted)" }}>
            Formula source: SellerCalc editorial method — see Editorial Methodology. All figures are rounded to 2
            decimals and are estimates, not financial advice.
          </p>
        </div>
      </section>

      {/* Worked examples */}
      <section id="worked-examples" className="py-12 md:py-16">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-semibold mb-8" style={{ color: "var(--foreground)" }}>
            Worked examples
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {EXAMPLES.map((ex) => {
              const r = calculateEcommerceFees(ex.input);
              return (
                <div key={ex.name} className="rounded-xl border border-border bg-white dark:bg-surface p-6 shadow-sm flex flex-col">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-base font-semibold" style={{ color: "var(--foreground)" }}>{ex.name}</h3>
                    <span className="text-xs font-medium text-primary">{ex.preset}</span>
                  </div>
                  <p className="text-xs text-[--muted] mb-4" style={{ color: "var(--muted)" }}>
                    {ex.market}
                  </p>
                  <dl className="space-y-2 text-xs flex-1">
                    <div className="flex justify-between border-b border-border pb-1">
                      <span className="text-[--muted]">Selling price</span>
                      <span style={{ color: "var(--foreground)" }}>{formatCurrency(ex.input.sellingPrice, ex.input.currency)}</span>
                    </div>
                    <div className="flex justify-between border-b border-border pb-1">
                      <span className="text-[--muted]">Net revenue</span>
                      <span style={{ color: "var(--foreground)" }}>{formatCurrency(r.netRevenue, ex.input.currency)}</span>
                    </div>
                    <div className="flex justify-between border-b border-border pb-1">
                      <span className="text-[--muted]">Total fees</span>
                      <span style={{ color: "var(--foreground)" }}>{formatCurrency(r.totalFees, ex.input.currency)}</span>
                    </div>
                    <div className="flex justify-between border-b border-border pb-1">
                      <span className="text-[--muted]">Net profit</span>
                      <span className={isLossTone(r) ? "text-danger" : "text-success"} style={{ fontWeight: 500 }}>
                        {formatCurrency(r.netProfit, ex.input.currency)}
                      </span>
                    </div>
                    <div className="flex justify-between pt-1">
                      <span className="text-[--muted]">Net margin</span>
                      <span style={{ color: "var(--foreground)" }}>{formatPercent(r.netMarginPercent)}</span>
                    </div>
                  </dl>
                  <p className="mt-4 text-xs text-[--muted]" style={{ color: "var(--muted)" }}>{ex.note}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-12 md:py-16" style={{ backgroundColor: "var(--surface-2)" }}>
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-semibold mb-8" style={{ color: "var(--foreground)" }}>
            FAQ
          </h2>
          <div className="space-y-4">
            {FAQS.map((item) => (
              <details key={item.q} className="rounded-xl border border-border bg-white dark:bg-surface p-4">
                <summary className="font-medium cursor-pointer list-none" style={{ color: "var(--foreground)" }}>
                  {item.q}
                </summary>
                <p className="mt-3 text-sm text-[--muted]" style={{ color: "var(--muted)" }}>
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "SoftwareApplication",
                "@id": `${SITE_URL}/tools/ecommerce-fee-calculator#app`,
                name: `${SITE_NAME} · E-commerce Fee & Net Margin Calculator`,
                applicationCategory: "BusinessApplication",
                applicationSuite: `${SITE_NAME} toolkit`,
                description:
                  "Calculate marketplace fees, net profit and net margin for Etsy, Shopify, Amazon FBM/FBA in USD, GBP and EUR.",
                author: { "@type": "Organization", name: SITE_NAME },
                "operatingSystem": "Web Browser",
                offers: { "@type": "Offer", price: "0", priceCurrency: "USD", availability: "https://schema.org/InStock" },
                datePublished: "2026-12-23",
                dateModified: DATA_LAST_UPDATED,
              },
              {
                "@type": "FAQPage",
                "@id": `${SITE_URL}/tools/ecommerce-fee-calculator#faq`,
                mainEntity: FAQS.map((f) => ({
                  "@type": "Question",
                  name: f.q,
                  acceptedAnswer: { "@type": "Answer", text: f.a },
                })),
              },
            ],
          }),
        }}
      />
    </div>
  );
}

function StatRow({ label, value, tone }: { label: string; value: string; tone?: "success" | "danger" }) {
  return (
    <div className="flex justify-between items-baseline gap-2">
      <span className="text-sm text-[--muted]" style={{ color: "var(--muted)" }}>
        {label}
      </span>
      <span
        className="text-sm font-medium tabular-nums"
        style={{
          color: tone === "success" ? "var(--success)" : tone === "danger" ? "var(--danger)" : "var(--foreground)",
        }}
      >
        {value}
      </span>
    </div>
  );
}

function StickyStat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "success" | "danger";
}) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] uppercase tracking-wide text-[--muted] truncate" style={{ color: "var(--muted)" }}>
        {label}
      </p>
      <p
        className="text-sm sm:text-base font-semibold tabular-nums truncate"
        style={{
          color:
            tone === "success"
              ? "var(--success)"
              : tone === "danger"
                ? "var(--danger)"
                : "var(--foreground)",
        }}
      >
        {value}
      </p>
    </div>
  );
}

function isLossTone(r: { netProfit: number }) {
  return r.netProfit < 0;
}
