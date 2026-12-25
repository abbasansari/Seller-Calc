"use client";

import { useCallback, useMemo, useState } from "react";

import { DATA_LAST_UPDATED } from "@/lib/tools/presets";
import {
  allRules,
  checklistToMarkdown,
  computeProgress,
  filterRules,
  groupByCategory,
  ruleCountsBySeverity,
  type ComplianceRule,
  type Region,
  type Scenario,
} from "@/lib/tools/compliance-checklist";
import { isRecord, useLocalStorage } from "@/lib/hooks/use-local-storage";
import { PrintReportHeader } from "@/components/print-report-header";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const STORAGE_KEY = "sellercalc:compliance:v1";

interface ComplianceToolState {
  region: Region;
  scenario: Scenario;
  checkedIds: string[];
}

const DEFAULT_STATE: ComplianceToolState = {
  region: "US",
  scenario: "store_launch",
  checkedIds: [],
};

const VALID_RULE_IDS = new Set(allRules().map((r) => r.id));
const REGIONS_IDS: Region[] = ["US", "UK", "EU"];
const SCENARIO_IDS: Scenario[] = ["store_launch", "gdpr_ready", "checkout_tax"];

function mergeComplianceState(stored: unknown, d: ComplianceToolState): ComplianceToolState {
  if (!isRecord(stored)) return d;
  const checkedIds = Array.isArray(stored.checkedIds)
    ? stored.checkedIds.filter((id): id is string => typeof id === "string" && VALID_RULE_IDS.has(id))
    : [];
  return {
    region: REGIONS_IDS.includes(stored.region as Region) ? (stored.region as Region) : d.region,
    scenario: SCENARIO_IDS.includes(stored.scenario as Scenario)
      ? (stored.scenario as Scenario)
      : d.scenario,
    checkedIds,
  };
}

const REGIONS: Array<{ id: Region; label: string; hint: string }> = [
  { id: "US", label: "United States", hint: "FTC, state sales tax, CCPA/CPRA" },
  { id: "UK", label: "United Kingdom", hint: "UK GDPR, ICO, UK consumer rules" },
  { id: "EU", label: "European Union", hint: "GDPR, consumer rights, VAT" },
];

const SCENARIOS: Array<{ id: Scenario; label: string; hint: string }> = [
  { id: "store_launch", label: "Store launch", hint: "Baseline checklist before going live" },
  { id: "gdpr_ready", label: "GDPR / UK-GDPR readiness", hint: "Privacy, consent and data-subject rights" },
  { id: "checkout_tax", label: "Checkout tax display", hint: "Tax-inclusive pricing and VAT display" },
];

const FAQS: Array<{ q: string; a: string }> = [
  {
    q: "Is this checklist legal advice?",
    a: "No. It is an informational starting point compiled from publicly available regulations, not legal advice. Rules vary by business model, location and size — consult a qualified attorney or compliance professional before relying on it.",
  },
  {
    q: "Where do the rules come from?",
    a: "Each rule cites a public reference (e.g. FTC Endorsement Guides, GDPR, UK GDPR, state consumer-protection statutes). Defaults were last reviewed " + DATA_LAST_UPDATED + " and are editable in the project data file.",
  },
  {
    q: "Does my checklist persist?",
    a: "Checked items are kept in your browser's localStorage per region/scenario combination, so progress survives a refresh. Export to Markdown or print to keep a record outside the browser.",
  },
  {
    q: "What do 'required' and 'recommended' mean?",
    a: "Required items map to obligations that commonly carry legal or platform risk if ignored. Recommended items are best practice that reduces disputes, chargebacks or ad-account risk.",
  },
];

function severityBadge(severity: ComplianceRule["severity"]) {
  return severity === "required" ? (
    <span className="rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide" style={{ backgroundColor: "var(--danger)", color: "#fff" }}>
      Required
    </span>
  ) : (
    <span className="rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide" style={{ backgroundColor: "var(--warning)", color: "#fff" }}>
      Recommended
    </span>
  );
}

export default function ComplianceChecklist() {
  const { value: state, setValue: setState, reset } = useLocalStorage<ComplianceToolState>(
    STORAGE_KEY,
    DEFAULT_STATE,
    mergeComplianceState,
  );
  const { region, scenario, checkedIds } = state;
  const [exported, setExported] = useState(false);

  const rules = useMemo(() => filterRules(region, scenario), [region, scenario]);
  const groups = useMemo(() => groupByCategory(rules), [rules]);
  const progress = useMemo(() => computeProgress(checkedIds, rules.length), [checkedIds, rules.length]);
  const counts = useMemo(() => ruleCountsBySeverity(rules), [rules]);

  const checkedSet = useMemo(() => new Set(checkedIds), [checkedIds]);

  const toggle = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      checkedIds: prev.checkedIds.includes(id)
        ? prev.checkedIds.filter((x) => x !== id)
        : [...prev.checkedIds, id],
    }));
    setExported(false);
  }, [setState]);

  const resetChecked = useCallback(() => {
    setState((prev) => ({ ...prev, checkedIds: [] }));
    setExported(false);
  }, [setState]);

  const exportMarkdown = useCallback(() => {
    const md = checklistToMarkdown(region, scenario, rules, checkedIds);
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `compliance-${region.toLowerCase()}-${scenario}.md`;
    a.click();
    URL.revokeObjectURL(url);
    setExported(true);
  }, [region, scenario, rules, checkedIds]);

  const exampleSummaries = useMemo(() => {
    const rulesAll = allRules();
    return SCENARIOS.map((s) => {
      const perRegion = REGIONS.map((r) => ({
        region: r.id,
        count: rulesAll.filter((rule) => rule.regions.includes(r.id) && rule.scenarios.includes(s.id)).length,
      }));
      return { scenario: s, perRegion };
    });
  }, []);

  return (
    <div className="flex flex-col flex-1 no-print-root">
      <PrintReportHeader />
      <section className="py-8 md:py-14 border-b border-border" style={{ backgroundColor: "var(--background)" }}>
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight" style={{ "color": "var(--foreground)" }}>
                Compliance &amp; Policy Checklist
              </h1>
              <p className="mt-3 text-base text-[--muted]" style={{ "color": "var(--muted)" }}>
                Generate region-specific compliance checklists for store launch, GDPR/UK-GDPR readiness and checkout
                tax display. Rules reviewed {DATA_LAST_UPDATED} — informational only, not legal advice.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-[--muted]" style={{ "color": "var(--muted)" }}>
              <span className="rounded bg-accent px-2 py-0.5 text-white">100% client-side</span>
              <span>Not legal advice</span>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Controls */}
          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-xl border border-border bg-white dark:bg-surface p-6 shadow-sm no-print">
              <h2 className="text-lg font-semibold mb-5" style={{ "color": "var(--foreground)" }}>
                Checklist options
              </h2>
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ "color": "var(--foreground)" }}>
                    Region
                  </label>
                  <div className="space-y-2">
                    {REGIONS.map((r) => (
                      <label
                        key={r.id}
                        className="flex items-start gap-2 rounded border border-border px-3 py-2 cursor-pointer hover:bg-surface-2"
                        style={{ borderColor: region === r.id ? "var(--primary)" : "var(--border)", backgroundColor: region === r.id ? "var(--surface-2)" : "transparent" }}
                      >
                        <input
                          type="radio"
                          name="region"
                          checked={region === r.id}
                          onChange={() => setState((prev) => ({ ...prev, region: r.id, checkedIds: [] }))}
                          className="mt-1 text-primary focus:ring-primary"
                          style={{ accentColor: "var(--primary)" }}
                        />
                        <span>
                          <span className="block text-sm font-medium" style={{ "color": "var(--foreground)" }}>{r.label}</span>
                          <span className="block text-xs text-[--muted]" style={{ "color": "var(--muted)" }}>{r.hint}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ "color": "var(--foreground)" }}>
                    Scenario
                  </label>
                  <div className="space-y-2">
                    {SCENARIOS.map((s) => (
                      <label
                        key={s.id}
                        className="flex items-start gap-2 rounded border border-border px-3 py-2 cursor-pointer hover:bg-surface-2"
                        style={{ borderColor: scenario === s.id ? "var(--primary)" : "var(--border)", backgroundColor: scenario === s.id ? "var(--surface-2)" : "transparent" }}
                      >
                        <input
                          type="radio"
                          name="scenario"
                          checked={scenario === s.id}
                          onChange={() => setState((prev) => ({ ...prev, scenario: s.id, checkedIds: [] }))}
                          className="mt-1 text-primary focus:ring-primary"
                          style={{ accentColor: "var(--primary)" }}
                        />
                        <span>
                          <span className="block text-sm font-medium" style={{ "color": "var(--foreground)" }}>{s.label}</span>
                          <span className="block text-xs text-[--muted]" style={{ "color": "var(--muted)" }}>{s.hint}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
              <p className="mt-4 text-xs text-[--muted]" style={{ "color": "var(--muted)" }}>
                Defaults reviewed {DATA_LAST_UPDATED}. This checklist is informational and is not legal advice.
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

          {/* Checklist */}
          <div className="lg:col-span-8 space-y-6">
            <div className="rounded-xl border border-border bg-white dark:bg-surface p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5 no-print">
                <div>
                  <h2 className="text-lg font-semibold" style={{ "color": "var(--foreground)" }}>
                    {REGIONS.find((r) => r.id === region)?.label} · {SCENARIOS.find((s) => s.id === scenario)?.label}
                  </h2>
                  <p className="text-xs text-[--muted] mt-1" style={{ "color": "var(--muted)" }}>
                    {counts.required} required · {counts.recommended} recommended · {progress.done}/{progress.total} done ({progress.percent}%)
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={exportMarkdown}
                    className="rounded border border-border px-3 py-1.5 text-xs font-medium hover:bg-surface-2 transition-colors"
                    style={{ "color": "var(--foreground)" }}
                  >
                    Export Markdown
                  </button>
                  <button
                    onClick={() => window.print()}
                    className="rounded border border-border px-3 py-1.5 text-xs font-medium hover:bg-surface-2 transition-colors"
                    style={{ "color": "var(--foreground)" }}
                  >
                    Print
                  </button>
                  <button
                    onClick={resetChecked}
                    disabled={checkedIds.length === 0}
                    className="rounded border border-border px-3 py-1.5 text-xs font-medium hover:bg-surface-2 disabled:opacity-50 transition-colors"
                    style={{ "color": "var(--danger)" }}
                  >
                    Reset
                  </button>
                </div>
              </div>

              {/* Progress bar */}
              <div className="h-2 rounded-full bg-surface-2 mb-6 overflow-hidden" role="progressbar" aria-valuenow={progress.percent} aria-valuemin={0} aria-valuemax={100}>
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${progress.percent}%`, backgroundColor: "var(--primary)" }}
                />
              </div>

              {exported && (
                <p className="mb-4 text-xs rounded border px-3 py-2" style={{ borderColor: "var(--success)", color: "var(--success)", backgroundColor: "var(--surface-2)" }}>
                  Markdown exported — remember it is informational, not legal advice.
                </p>
              )}

              <div className="space-y-6">
                {Object.entries(groups).map(([category, items]) => (
                  <div key={category} className="print-break">
                    <h3 className="text-sm font-semibold mb-3" style={{ "color": "var(--foreground)" }}>{category}</h3>
                    <ul className="space-y-3">
                      {items.map((rule) => {
                        const checked = checkedSet.has(rule.id);
                        return (
                          <li key={rule.id} className="print-break">
                            <label className="flex items-start gap-3 rounded-lg border border-border bg-[--background] px-4 py-3 cursor-pointer hover:border-primary transition-colors">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggle(rule.id)}
                                className="mt-1 text-primary focus:ring-primary"
                                style={{ accentColor: "var(--primary)" }}
                              />
                              <span className="flex-1 min-w-0">
                                <span className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-medium" style={{ "color": "var(--foreground)" }}>{rule.title}</span>
                                  {severityBadge(rule.severity)}
                                </span>
                                <span className="block text-xs text-[--muted] mt-1" style={{ "color": "var(--muted)" }}>{rule.description}</span>
                                {rule.reference ? (
                                  <span className="block text-[11px] text-[--muted] mt-1" style={{ "color": "var(--muted)" }}>
                                    Reference: {rule.reference}
                                  </span>
                                ) : null}
                              </span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>

              <p className="mt-6 text-xs text-[--muted] no-print" style={{ "color": "var(--muted)" }}>
                ⚖️ Informational checklist only — not legal advice. Consult a qualified attorney before acting.
              </p>
            </div>
          </div>
        </div>
      </div>

      <section id="how-we-calculate" className="py-12 md:py-16 no-print" style={{ backgroundColor: "var(--surface-2)" }}>
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-semibold mb-8" style={{ "color": "var(--foreground)" }}>
            How we build this checklist
          </h2>
          <ol className="space-y-4 text-sm" style={{ "color": "var(--foreground)" }}>
            <li className="text-[--muted]">
              <strong>Rule base:</strong> a curated set of compliance rules, each tagged with applicable regions
              (US / UK / EU), scenarios and a category.
            </li>
            <li className="text-[--muted]">
              <strong>Filtering:</strong> selecting a region and scenario returns only rules matching both — e.g. UK +
              GDPR readiness surfaces UK GDPR and ICO obligations but not US sales-tax permits.
            </li>
            <li className="text-[--muted]">
              <strong>Grouping:</strong> rules are grouped by category (Registration &amp; tax, Privacy, Marketing,
              Accessibility…) for scannability.
            </li>
            <li className="text-[--muted]">
              <strong>Progress:</strong> checked items are counted against the filtered total; progress is stored in
              your browser only.
            </li>
            <li className="text-[--muted]">
              <strong>Export:</strong> the Markdown export embeds the disclaimer, summary counts and per-rule
              references so the record travels with the checklist.
            </li>
          </ol>
          <p className="mt-6 text-xs text-[--muted]" style={{ "color": "var(--muted)" }}>
            Rule defaults reviewed {DATA_LAST_UPDATED}. Always verify against current official sources — regulations change.
          </p>
        </div>
      </section>

      <section id="worked-examples" className="py-12 md:py-16 no-print">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-semibold mb-8" style={{ "color": "var(--foreground)" }}>
            What each scenario covers
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {exampleSummaries.map(({ scenario: s, perRegion }) => (
              <div key={s.id} className="rounded-xl border border-border bg-white dark:bg-surface p-6 shadow-sm">
                <h3 className="text-base font-semibold mb-1" style={{ "color": "var(--foreground)" }}>{s.label}</h3>
                <p className="text-xs text-[--muted] mb-4" style={{ "color": "var(--muted)" }}>{s.hint}</p>
                <dl className="space-y-2 text-xs">
                  {perRegion.map((r) => (
                    <div key={r.region} className="flex justify-between border-b border-border pb-1">
                      <span className="text-[--muted]">{REGIONS.find((x) => x.id === r.region)?.label}</span>
                      <span className="font-medium" style={{ "color": "var(--foreground)" }}>{r.count} rules</span>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="faq" className="py-12 md:py-16 no-print" style={{ backgroundColor: "var(--surface-2)" }}>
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
                "@id": `${SITE_URL}/tools/compliance-checklist#app`,
                "name": `${SITE_NAME} · Compliance & Policy Checklist`,
                "applicationCategory": "BusinessApplication",
                "applicationSuite": `${SITE_NAME} toolkit`,
                "description": "Generate region-specific compliance checklists for store launch, GDPR/UK-GDPR readiness and checkout tax display.",
                "author": { "@type": "Organization", "name": SITE_NAME },
                "operatingSystem": "Web Browser",
                "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD", "availability": "https://schema.org/InStock" },
                "datePublished": "2026-12-25",
                "dateModified": DATA_LAST_UPDATED,
              },
              {
                "@type": "FAQPage",
                "@id": `${SITE_URL}/tools/compliance-checklist#faq`,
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
