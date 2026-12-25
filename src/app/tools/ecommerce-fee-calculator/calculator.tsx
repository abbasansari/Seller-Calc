"use client";

import { useCallback, useMemo } from "react";

import { DATA_LAST_UPDATED, MARKETPLACE_PRESETS, TAX_PRESETS } from "@/lib/tools/presets";
import { CURRENCIES, CURRENCY_SYMBOLS, formatCurrency, formatPercent, parseNumber, type Currency } from "@/lib/tools/format";
import { calculateEcommerceFees, type EcommerceFeeInput } from "@/lib/tools/ecommerce-fees";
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
                <StatRow label="Total marketplace fees" value={formatCurrency(result.totalFees, form.currency)} />
                <StatRow label="Total cost" value={formatCurrency(result.totalCost, form.currency)} />
                <StatRow
                  label="Net profit"
                  value={formatCurrency(result.netProfit, form.currency)}
                  tone={isLoss ? "danger" : "success"}
                />
                <StatRow label="Net margin" value={formatPercent(result.netMarginPercent)} tone={isLoss ? "danger" : "success"} />
                <StatRow label="Break-even ROAS" value={result.breakEvenRoas == null ? "—" : result.breakEvenRoas.toFixed(2)} />
                <StatRow label="Fee take rate" value={formatPercent(result.feeRatePercent)} />
              </div>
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
              <strong>Total fees:</strong> price × (referral % + payment %) + fixed fee. Fees are charged on the
              selling price, as marketplaces do.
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

function isLossTone(r: { netProfit: number }) {
  return r.netProfit < 0;
}
