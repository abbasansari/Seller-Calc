"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";

import { trackEvent } from "@/lib/analytics";

import { DATA_LAST_UPDATED, CARRIER_PRESETS, DEFAULT_CARRIER_ID } from "@/lib/tools/presets";
import { calculateDimensionalWeight, type DimensionalWeightInput } from "@/lib/tools/dimensional-weight";
import { unitLabel } from "@/lib/tools/dimensional-weight";
import { formatNumber, parseNumber } from "@/lib/tools/format";
import { isFiniteNumber, isRecord, useLocalStorage } from "@/lib/hooks/use-local-storage";
import { SITE_NAME, SITE_URL } from "@/lib/site";

type UnitSystem = "imperial" | "metric";

const STORAGE_KEY = "sellercalc:dim-weight:v1";

const DEFAULT_INPUT: DimensionalWeightInput = {
  unitSystem: "imperial",
  length: 14,
  width: 10,
  height: 6,
  actualWeight: 2,
  divisor: 139,
  increment: 1,
  ratePerUnit: 0,
};

interface DimWeightToolState {
  unitSystem: UnitSystem;
  carrierId: string;
  form: DimensionalWeightInput;
}

const DEFAULT_STATE: DimWeightToolState = {
  unitSystem: "imperial",
  carrierId: DEFAULT_CARRIER_ID,
  form: DEFAULT_INPUT,
};

const NUMERIC_FORM_FIELDS = [
  "length",
  "width",
  "height",
  "actualWeight",
  "divisor",
  "increment",
  "ratePerUnit",
] as const;

function mergeDimWeightState(stored: unknown, d: DimWeightToolState): DimWeightToolState {
  if (!isRecord(stored)) return d;
  const rawForm = isRecord(stored.form) ? stored.form : {};
  const unitSystem =
    stored.unitSystem === "metric" || stored.unitSystem === "imperial"
      ? stored.unitSystem
      : d.unitSystem;

  const form: DimensionalWeightInput = { ...d.form, unitSystem };
  for (const field of NUMERIC_FORM_FIELDS) {
    const v = rawForm[field];
    if (isFiniteNumber(v)) form[field] = v;
  }

  return {
    unitSystem,
    carrierId: typeof stored.carrierId === "string" ? stored.carrierId : d.carrierId,
    form,
  };
}

const FAQS: Array<{ q: string; a: string }> = [
  {
    q: "What is dimensional weight?",
    a: "Carriers charge for the space a parcel takes, not just its dead weight. Dimensional weight = (length × width × height) ÷ volumetric divisor. Billable weight is the higher of actual and dimensional weight, rounded up to the carrier's billing increment.",
  },
  {
    q: "Which divisor should I use?",
    a: "US domestic parcel carriers commonly use 139 (in³ ÷ 139 = lb). International services often use 166. DHL Express uses 5000 for cm/kg; air freight commonly uses 6000. Check your carrier's rate card — presets are editable defaults.",
  },
  {
    q: "Is this data sent anywhere?",
    a: "No. Everything runs locally in your browser.",
  },
];

const EXAMPLES: Array<{
  name: string;
  carrier: string;
  unitSystem: UnitSystem;
  input: DimensionalWeightInput;
  note: string;
}> = [
  {
    name: "US domestic parcel",
    carrier: "USPS / UPS / FedEx · 139 divisor",
    unitSystem: "imperial",
    input: { unitSystem: "imperial", length: 14, width: 10, height: 6, actualWeight: 2, divisor: 139, increment: 1 },
    note: "840 in³ ÷ 139 = 6.04 lb dimensional vs 2 lb actual → billed at 7 lb (rounded up to 1 lb).",
  },
  {
    name: "DHL Express international",
    carrier: "DHL Express · 5000 divisor",
    unitSystem: "metric",
    input: { unitSystem: "metric", length: 40, width: 30, height: 20, actualWeight: 3.2, divisor: 5000, increment: 0.5 },
    note: "24,000 cm³ ÷ 5000 = 4.8 kg dimensional vs 3.2 kg actual → billed at 5.0 kg (0.5 kg increment).",
  },
  {
    name: "Heavy small box (actual limited)",
    carrier: "Any imperial carrier",
    unitSystem: "imperial",
    input: { unitSystem: "imperial", length: 10, width: 8, height: 6, actualWeight: 8, divisor: 139, increment: 1 },
    note: "480 in³ ÷ 139 = 3.45 lb dimensional vs 8 lb actual → billed at 8 lb; actual weight is the limiting factor.",
  },
];

export default function DimensionalWeightCalculator() {
  const { value: state, setValue: setState, reset } = useLocalStorage<DimWeightToolState>(
    STORAGE_KEY,
    DEFAULT_STATE,
    mergeDimWeightState,
  );
  const { unitSystem, carrierId, form } = state;

  const carrier = useMemo(() => CARRIER_PRESETS.find((c) => c.id === carrierId) ?? CARRIER_PRESETS[0], [carrierId]);
  const lengthUnit = unitLabel(unitSystem, "length");
  const weightUnit = unitLabel(unitSystem, "weight");

  const applyCarrier = useCallback(
    (id: string) => {
      const c = CARRIER_PRESETS.find((x) => x.id === id);
      if (!c) return;
      // The "custom" preset keeps the user's own divisor/increment/units.
      if (c.id === "custom") {
        setState((prev) => ({ ...prev, carrierId: id }));
        return;
      }
      setState((prev) => ({
        ...prev,
        carrierId: id,
        unitSystem: c.unitSystem,
        form: { ...prev.form, unitSystem: c.unitSystem, divisor: c.divisor, increment: c.increment },
      }));
    },
    [setState],
  );

  const setUnitSystem = useCallback(
    (u: UnitSystem) =>
      setState((prev) => ({ ...prev, unitSystem: u, form: { ...prev.form, unitSystem: u } })),
    [setState],
  );

  const result = useMemo(() => calculateDimensionalWeight(form), [form]);

  // Analytics: fire once per mount / first completed calculation.
  const openTracked = useRef(false);
  useEffect(() => {
    if (openTracked.current) return;
    openTracked.current = true;
    trackEvent("tool_open", { tool_name: "dimensional_weight_calculator" });
  }, []);

  const calcTracked = useRef(false);
  useEffect(() => {
    if (calcTracked.current || result.volume <= 0) return;
    calcTracked.current = true;
    trackEvent("calculation_complete", { tool_name: "dimensional_weight_calculator" });
  }, [result.volume]);

  const update = useCallback(
    (field: keyof DimensionalWeightInput, value: number) =>
      setState((prev) => ({ ...prev, form: { ...prev.form, [field]: value } })),
    [setState],
  );

  return (
    <div className="flex flex-col flex-1">
      <section className="py-8 md:py-14 border-b border-border" style={{ backgroundColor: "var(--background)" }}>
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight" style={{ "color": "var(--foreground)" }}>
                Dimensional Weight &amp; Shipping Estimator
              </h1>
              <p className="mt-3 text-base text-[--muted]" style={{ "color": "var(--muted)" }}>
                Estimate billable weight from parcel dimensions using carrier volumetric divisors in imperial or
                metric units. Editable carrier presets — data last updated <b>{DATA_LAST_UPDATED}</b>.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-[--muted]" style={{ "color": "var(--muted)" }}>
              <span className="rounded bg-accent px-2 py-0.5 text-accent-foreground">100% client-side</span>
              <span>No data leaves your browser</span>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Carrier presets */}
          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-xl border border-border bg-white dark:bg-surface p-6 shadow-sm">
              <h2 className="text-lg font-semibold mb-5" style={{ "color": "var(--foreground)" }}>
                Carrier preset
              </h2>
              <select
                value={carrierId}
                onChange={(e) => applyCarrier(e.target.value)}
                className="w-full rounded border border-border bg-[--background] px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-ring mb-4"
                style={{ "color": "var(--foreground)", backgroundColor: "var(--background)" }}
              >
                {CARRIER_PRESETS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <p className="text-xs text-[--muted]" style={{ "color": "var(--muted)" }}>{carrier.notes}</p>
              <div className="mt-5 rounded border border-border bg-surface p-3">
                <p className="text-xs font-medium mb-2" style={{ "color": "var(--foreground)" }}>Units</p>
                <div className="flex items-center gap-2">
                  <input
                    id="units-imperial"
                    type="radio"
                    checked={unitSystem === "imperial"}
                    onChange={() => setUnitSystem("imperial")}
                    className="rounded border-border text-primary focus:ring-primary"
                    style={{ accentColor: "var(--primary)" }}
                  />
                  <label htmlFor="units-imperial" className="text-sm cursor-pointer" style={{ "color": "var(--foreground)" }}>
                    Imperial (in / lb)
                  </label>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <input
                    id="units-metric"
                    type="radio"
                    checked={unitSystem === "metric"}
                    onChange={() => setUnitSystem("metric")}
                    className="rounded border-border text-primary focus:ring-primary"
                    style={{ accentColor: "var(--primary)" }}
                  />
                  <label htmlFor="units-metric" className="text-sm cursor-pointer" style={{ "color": "var(--foreground)" }}>
                    Metric (cm / kg)
                  </label>
                </div>
                <p className="mt-3 text-xs text-[--muted]" style={{ "color": "var(--muted)" }}>
                  Carrier presets are assumptions you can override below. Defaults reviewed {DATA_LAST_UPDATED}.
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
          </div>

          {/* Inputs */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-xl border border-border bg-white dark:bg-surface p-6 shadow-sm">
              <h2 className="text-lg font-semibold mb-5" style={{ "color": "var(--foreground)" }}>
                Parcel &amp; weight
              </h2>
              <div className="space-y-4">
                {(
                  [
                    ["length", `Length (${lengthUnit})`],
                    ["width", `Width (${lengthUnit})`],
                    ["height", `Height (${lengthUnit})`],
                    ["actualWeight", `Actual weight (${weightUnit})`],
                  ] as const
                ).map(([field, label]) => (
                  <div key={field}>
                    <label className="block text-sm font-medium mb-1" style={{ "color": "var(--foreground)" }}>
                      {label}
                    </label>
                    <input
                      type="number"
                      step={unitSystem === "metric" ? 0.1 : 0.5}
                      min="0"
                      value={form[field]}
                      onChange={(e) => update(field, parseNumber(e.target.value))}
                      className="w-full rounded border border-border bg-[--background] px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-ring"
                      style={{ "color": "var(--foreground)", backgroundColor: "var(--background)" }}
                    />
                  </div>
                ))}
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ "color": "var(--foreground)" }}>
                    Custom volumetric divisor
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={form.divisor}
                    onChange={(e) => update("divisor", parseNumber(e.target.value))}
                    className="w-full rounded border border-border bg-[--background] px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-ring"
                    style={{ "color": "var(--foreground)", backgroundColor: "var(--background)" }}
                  />
                  <p className="mt-1 text-xs text-[--muted]" style={{ "color": "var(--muted)" }}>
                    Volume ÷ divisor = dimensional weight. Common values: 139 (in/lb), 166, 5000 (cm/kg), 6000.
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ "color": "var(--foreground)" }}>
                    Billing increment ({weightUnit})
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={form.increment}
                    onChange={(e) => update("increment", parseNumber(e.target.value))}
                    className="w-full rounded border border-border bg-[--background] px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-ring"
                    style={{ "color": "var(--foreground)", backgroundColor: "var(--background)" }}
                  />
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-xs text-[--muted]" style={{ "color": "var(--muted)" }}>Quick:</span>
                    {[0.1, 0.5, 1].map((inc) => (
                      <button
                        key={inc}
                        type="button"
                        onClick={() => update("increment", inc)}
                        className={`rounded border px-2 py-1 text-xs font-medium transition-colors ${
                          form.increment === inc
                            ? "border-primary text-primary"
                            : "border-border text-[--muted] hover:text-primary hover:border-primary"
                        }`}
                      >
                        {inc}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ "color": "var(--foreground)" }}>
                    Rate per billable {weightUnit} (optional)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.ratePerUnit ?? 0}
                    onChange={(e) => update("ratePerUnit", parseNumber(e.target.value))}
                    placeholder="e.g. 8.50"
                    className="w-full rounded border border-border bg-[--background] px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-ring"
                    style={{ "color": "var(--foreground)", backgroundColor: "var(--background)" }}
                  />
                  <p className="mt-1 text-xs text-[--muted]" style={{ "color": "var(--muted)" }}>
                    Enter your carrier&apos;s per-unit rate to estimate shipping cost.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Results */}
          <div className="lg:col-span-3 space-y-6">
            <div className="rounded-xl border border-border bg-white dark:bg-surface p-5 shadow-sm sticky top-6">
              <h2 className="text-lg font-semibold mb-5" style={{ "color": "var(--foreground)" }}>
                Result
              </h2>
              <div className="space-y-4">
                <StatRow label="Volume" value={`${formatNumber(result.volume, unitSystem === "metric" ? 0 : 1)} ${lengthUnit}³`} />
                <StatRow label="Dimensional weight" value={formatNumber(result.dimensionalWeight, 2)} unit={weightUnit} />
                <StatRow label="Actual weight" value={formatNumber(result.actualWeight, 2)} unit={weightUnit} />
                <StatRow label="Billable weight" value={formatNumber(result.billableWeight, weightUnit === "kg" ? 1 : 0)} unit={weightUnit} tone="primary" />
                <StatRow label="Rounding delta" value={formatNumber(result.roundingDelta, 2)} unit={weightUnit} />
                <StatRow label="Limiting factor" value={result.limitingFactor === "dimensional" ? "Dimensional weight" : "Actual weight"} />
                {result.estimatedShippingCost != null && (
                  <StatRow
                    label="Est. shipping cost"
                    value={formatNumber(result.estimatedShippingCost, 2)}
                    tone="primary"
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <section id="how-we-calculate" className="py-12 md:py-16" style={{ backgroundColor: "var(--surface-2)" }}>
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-semibold mb-8" style={{ "color": "var(--foreground)" }}>
            How we calculate this
          </h2>
          <ol className="space-y-4 text-sm" style={{ "color": "var(--foreground)" }}>
            <li className="text-[--muted]">
              <strong>Volume:</strong> length × width × height in your chosen unit.
            </li>
            <li className="text-[--muted]">
              <strong>Dimensional weight:</strong> volume ÷ carrier volumetric divisor.
            </li>
            <li className="text-[--muted]">
              <strong>Billable weight:</strong> max(actual weight, dimensional weight), rounded UP to the carrier&apos;s
              billing increment (1 lb or 0.5 kg).
            </li>
            <li className="text-[--muted]">
              <strong>Limiting factor:</strong> whichever of actual vs dimensional weight is higher drives the bill.
            </li>
          </ol>
          <p className="mt-6 text-xs text-[--muted]" style={{ "color": "var(--muted)" }}>
            Carrier divisors are indicative — confirm your service&apos;s current divisor and increment with your carrier
            before quoting shipping. Figures are estimates, not invoices.
          </p>
        </div>
      </section>

      <section id="worked-examples" className="py-12 md:py-16">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-semibold mb-8" style={{ "color": "var(--foreground)" }}>
            Worked examples
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {EXAMPLES.map((ex) => {
              const r = calculateDimensionalWeight(ex.input);
              return (
                <div key={ex.name} className="rounded-xl border border-border bg-white dark:bg-surface p-6 shadow-sm flex flex-col">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-base font-semibold" style={{ "color": "var(--foreground)" }}>{ex.name}</h3>
                    <span className="text-xs font-medium text-primary">{ex.carrier}</span>
                  </div>
                  <p className="text-xs text-[--muted] mb-4" style={{ "color": "var(--muted)" }}>{`${ex.unitSystem === "imperial" ? "in / lb" : "cm / kg"}`}</p>
                  <dl className="space-y-2 text-xs flex-1">
                    <div className="flex justify-between border-b border-border pb-1">
                      <span className="text-[--muted]">Volume</span>
                      <span style={{ "color": "var(--foreground)" }}>{formatNumber(r.volume, 1)}</span>
                    </div>
                    <div className="flex justify-between border-b border-border pb-1">
                      <span className="text-[--muted]">Dimensional weight</span>
                      <span style={{ "color": "var(--foreground)" }}>{formatNumber(r.dimensionalWeight, 2)}</span>
                    </div>
                    <div className="flex justify-between border-b border-border pb-1">
                      <span className="text-[--muted]">Actual weight</span>
                      <span style={{ "color": "var(--foreground)" }}>{formatNumber(r.actualWeight, 2)}</span>
                    </div>
                    <div className="flex justify-between pt-1">
                      <span className="text-[--muted]">Billable weight</span>
                      <span className="font-medium" style={{ "color": "var(--foreground)" }}>{formatNumber(r.billableWeight, 0)}</span>
                    </div>
                  </dl>
                  <p className="mt-4 text-xs text-[--muted]" style={{ "color": "var(--muted)" }}>{ex.note}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="faq" className="py-12 md:py-16" style={{ backgroundColor: "var(--surface-2)" }}>
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-semibold mb-8" style={{ "color": "var(--foreground)" }}>FAQ</h2>
          <div className="space-y-4">
            {FAQS.map((item) => (
              <details key={item.q} className="rounded-xl border border-border bg-white dark:bg-surface p-4">
                <summary className="font-medium cursor-pointer list-none" style={{ "color": "var(--foreground)" }}>{item.q}</summary>
                <p className="mt-3 text-sm text-[--muted]" style={{ "color": "var(--muted)" }}>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "SoftwareApplication",
                "@id": `${SITE_URL}/tools/dimensional-weight-calculator#app`,
                "name": `${SITE_NAME} · Dimensional Weight & Shipping Estimator`,
                "applicationCategory": "BusinessApplication",
                "applicationSuite": `${SITE_NAME} toolkit`,
                "description": "Estimate billable weight from parcel dimensions using carrier volumetric divisors in imperial or metric units.",
                "author": { "@type": "Organization", "name": SITE_NAME },
                "operatingSystem": "Web Browser",
                "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD", "availability": "https://schema.org/InStock" },
                "datePublished": "2026-12-23",
                "dateModified": DATA_LAST_UPDATED,
              },
              {
                "@type": "FAQPage",
                "@id": `${SITE_URL}/tools/dimensional-weight-calculator#faq`,
                "mainEntity": FAQS.map((f) => ({
                  "@type": "Question",
                  "name": f.q,
                  "acceptedAnswer": { "@type": "Answer", "text": f.a },
                })),
              },
            ],
          }),
        }}
      />
    </div>
  );
}

function StatRow({
  label,
  value,
  unit,
  tone,
}: {
  label: string;
  value: string;
  unit?: string;
  tone?: "primary";
}) {
  return (
    <div className="flex justify-between items-baseline gap-2">
      <span className="text-sm text-[--muted]" style={{ "color": "var(--muted)" }}>
        {label}
      </span>
      <span className="text-sm font-medium tabular-nums" style={{ "color": tone === "primary" ? "var(--accent)" : "var(--foreground)" }}>
        {value}{unit ? ` ${unit}` : ""}
      </span>
    </div>
  );
}
