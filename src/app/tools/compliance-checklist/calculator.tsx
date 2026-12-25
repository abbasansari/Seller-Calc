"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { trackEvent } from "@/lib/analytics";

import { DATA_LAST_UPDATED } from "@/lib/tools/presets";
import {
  allRules,
  checklistToMarkdown,
  filterRules,
  groupByCategory,
  isCustomChecklistItem,
  ruleCountsBySeverity,
  type ComplianceRule,
  type CustomChecklistItem,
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
  customItems: CustomChecklistItem[];
}

const DEFAULT_STATE: ComplianceToolState = {
  region: "US",
  scenario: "store_launch",
  checkedIds: [],
  customItems: [],
};

const VALID_RULE_IDS = new Set(allRules().map((r) => r.id));
const REGIONS_IDS: Region[] = ["US", "UK", "EU"];
const SCENARIO_IDS: Scenario[] = ["store_launch", "gdpr_ready", "checkout_tax"];

function mergeComplianceState(stored: unknown, d: ComplianceToolState): ComplianceToolState {
  if (!isRecord(stored)) return d;
  const checkedIds = Array.isArray(stored.checkedIds)
    ? stored.checkedIds.filter((id): id is string => typeof id === "string" && VALID_RULE_IDS.has(id))
    : [];
  const customItems = Array.isArray(stored.customItems)
    ? stored.customItems.filter(isCustomChecklistItem).slice(0, 100)
    : [];
  return {
    region: REGIONS_IDS.includes(stored.region as Region) ? (stored.region as Region) : d.region,
    scenario: SCENARIO_IDS.includes(stored.scenario as Scenario)
      ? (stored.scenario as Scenario)
      : d.scenario,
    checkedIds,
    customItems,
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
  const { region, scenario, checkedIds, customItems } = state;
  const [exported, setExported] = useState(false);
  const [copiedMd, setCopiedMd] = useState(false);
  const [newItemTitle, setNewItemTitle] = useState("");
  const [newItemDesc, setNewItemDesc] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");

  const rules = useMemo(() => filterRules(region, scenario), [region, scenario]);
  const groups = useMemo(() => groupByCategory(rules), [rules]);
  const counts = useMemo(() => ruleCountsBySeverity(rules), [rules]);

  const checkedSet = useMemo(() => new Set(checkedIds), [checkedIds]);

  // Progress counts only rules that belong to the current region/scenario
  // filter, plus the seller's custom items — identical on mobile & desktop.
  const doneCount = useMemo(
    () => rules.filter((r) => checkedSet.has(r.id)).length + customItems.filter((c) => c.done).length,
    [rules, checkedSet, customItems],
  );
  const progress = useMemo(() => {
    const total = rules.length + customItems.length;
    const percent = total > 0 ? Math.round((doneCount / total) * 1000) / 10 : 0;
    return { done: doneCount, total, percent };
  }, [doneCount, rules.length, customItems.length]);

  // Analytics: tool_open once; checklist_completed when progress hits 100%.
  const openTracked = useRef(false);
  useEffect(() => {
    if (openTracked.current) return;
    openTracked.current = true;
    trackEvent("tool_open", { tool_name: "compliance_checklist" });
  }, []);

  const completedTracked = useRef(false);
  useEffect(() => {
    if (completedTracked.current || progress.total === 0 || progress.percent < 100) return;
    completedTracked.current = true;
    trackEvent("checklist_completed", { tool_name: "compliance_checklist" });
  }, [progress.percent, progress.total]);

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
    setState((prev) => ({
      ...prev,
      checkedIds: [],
      customItems: prev.customItems.map((c) => ({ ...c, done: false })),
    }));
    setExported(false);
    setCopiedMd(false);
  }, [setState]);

  const toggleCustom = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      customItems: prev.customItems.map((c) =>
        c.id === id ? { ...c, done: !c.done } : c,
      ),
    }));
    setExported(false);
  }, [setState]);

  const addCustomItem = useCallback(() => {
    const title = newItemTitle.trim();
    if (!title) return;
    const item: CustomChecklistItem = {
      id: `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      description: newItemDesc.trim() || undefined,
      done: false,
    };
    setState((prev) => ({ ...prev, customItems: [...prev.customItems, item] }));
    setNewItemTitle("");
    setNewItemDesc("");
    setExported(false);
  }, [newItemTitle, newItemDesc, setState]);

  const saveCustomEdit = useCallback(() => {
    if (!editingId) return;
    const title = editTitle.trim();
    if (!title) return;
    setState((prev) => ({
      ...prev,
      customItems: prev.customItems.map((c) =>
        c.id === editingId
          ? { ...c, title, description: editDesc.trim() || undefined }
          : c,
      ),
    }));
    setEditingId(null);
    setExported(false);
  }, [editingId, editTitle, editDesc, setState]);

  const removeCustomItem = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        customItems: prev.customItems.filter((c) => c.id !== id),
      }));
      setEditingId(null);
      setExported(false);
    },
    [setState],
  );

  const startEdit = useCallback((item: CustomChecklistItem) => {
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditDesc(item.description ?? "");
  }, []);

  const markdown = useCallback(
    () => checklistToMarkdown(region, scenario, rules, checkedIds, customItems),
    [region, scenario, rules, checkedIds, customItems],
  );

  const exportMarkdown = useCallback(() => {
    const blob = new Blob([markdown()], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `compliance-${region.toLowerCase()}-${scenario}.md`;
    a.click();
    URL.revokeObjectURL(url);
    setExported(true);
    setCopiedMd(false);
  }, [markdown, region, scenario]);

  const copyMarkdown = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(markdown());
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 2000);
      setExported(false);
    } catch {
      // Clipboard unavailable — user can still download the file
    }
  }, [markdown]);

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
              {/* Sticky progress header — stays visible while scrolling on
                  both mobile and desktop; counters always reflect rules +
                  custom items for the current region/scenario. */}
              <div className="sticky top-16 z-20 -mx-6 -mt-6 px-6 pt-5 pb-4 mb-5 rounded-t-xl bg-white dark:bg-surface border-b border-border">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold" style={{ "color": "var(--foreground)" }}>
                      {REGIONS.find((r) => r.id === region)?.label} · {SCENARIOS.find((s) => s.id === scenario)?.label}
                    </h2>
                    <p className="text-xs text-[--muted] mt-1" style={{ "color": "var(--muted)" }}>
                      {counts.required} required · {counts.recommended} recommended · {progress.done}/{progress.total} done ({progress.percent}%)
                      {customItems.length > 0 && ` · incl. ${customItems.length} custom`}
                    </p>
                  </div>
                  <div className="flex gap-2 no-print">
                    <button
                      onClick={exportMarkdown}
                      className="rounded border border-border px-3 py-1.5 text-xs font-medium hover:bg-surface-2 transition-colors"
                      style={{ "color": "var(--foreground)" }}
                    >
                      Export Markdown
                    </button>
                    <button
                      onClick={copyMarkdown}
                      className="rounded border border-border px-3 py-1.5 text-xs font-medium hover:bg-surface-2 transition-colors"
                      style={{ "color": "var(--foreground)" }}
                    >
                      {copiedMd ? "Copied!" : "Copy Markdown"}
                    </button>
                    <button
                      onClick={() => window.print()}
                      className="rounded border border-border px-3 py-1.5 text-xs font-medium hover:bg-surface-2 transition-colors"
                      style={{ "color": "var(--foreground)" }}
                    >
                      Print / PDF
                    </button>
                    <button
                      onClick={resetChecked}
                      disabled={checkedIds.length === 0 && customItems.every((c) => !c.done)}
                      className="rounded border border-border px-3 py-1.5 text-xs font-medium hover:bg-surface-2 disabled:opacity-50 transition-colors"
                      style={{ "color": "var(--danger)" }}
                    >
                      Reset
                    </button>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="h-2 rounded-full bg-surface-2 mt-3 overflow-hidden" role="progressbar" aria-valuenow={progress.percent} aria-valuemin={0} aria-valuemax={100}>
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${progress.percent}%`, backgroundColor: "var(--primary)" }}
                  />
                </div>
              </div>

              {exported && (
                <p className="mb-4 text-xs rounded border px-3 py-2 no-print" style={{ borderColor: "var(--success)", color: "var(--success)", backgroundColor: "var(--surface-2)" }}>
                  Markdown exported — remember it is informational, not legal advice.
                </p>
              )}
              {copiedMd && (
                <p className="mb-4 text-xs rounded border px-3 py-2 no-print" style={{ borderColor: "var(--success)", color: "var(--success)", backgroundColor: "var(--surface-2)" }}>
                  Markdown copied to clipboard.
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

              {/* Custom action items — seller-defined, persisted locally */}
              <div className="pt-6 mt-6 border-t border-border">
                <h3 className="text-sm font-semibold mb-1" style={{ "color": "var(--foreground)" }}>
                  Your custom items ({customItems.length})
                </h3>
                <p className="text-xs text-[--muted] mb-4" style={{ "color": "var(--muted)" }}>
                  Add action items specific to your business model — they count toward progress and exports.
                </p>

                {/* Add form — screen only */}
                <div className="no-print rounded-lg border border-dashed border-border p-3 mb-4 space-y-2">
                  <input
                    type="text"
                    value={newItemTitle}
                    onChange={(e) => setNewItemTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") addCustomItem();
                    }}
                    placeholder="Item title (e.g. Verify supplier insurance certificate)"
                    className="w-full rounded border border-border bg-[--background] px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-ring"
                    style={{ "color": "var(--foreground)", backgroundColor: "var(--background)" }}
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newItemDesc}
                      onChange={(e) => setNewItemDesc(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") addCustomItem();
                      }}
                      placeholder="Description / notes (optional)"
                      className="flex-1 rounded border border-border bg-[--background] px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-ring"
                      style={{ "color": "var(--foreground)", backgroundColor: "var(--background)" }}
                    />
                    <button
                      onClick={addCustomItem}
                      disabled={!newItemTitle.trim()}
                      className="rounded-lg px-4 py-2 text-sm font-medium bg-primary text-primary-foreground hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors shrink-0"
                    >
                      Add
                    </button>
                  </div>
                </div>

                {customItems.length === 0 ? (
                  <p className="text-xs text-[--muted]" style={{ "color": "var(--muted)" }}>
                    No custom items yet.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {customItems.map((item) => {
                      const editing = editingId === item.id;
                      return (
                        <li key={item.id} className="print-break">
                          {editing ? (
                            <div className="rounded-lg border border-primary bg-[--background] px-4 py-3 space-y-2 no-print">
                              <input
                                type="text"
                                value={editTitle}
                                onChange={(e) => setEditTitle(e.target.value)}
                                className="w-full rounded border border-border bg-[--background] px-3 py-1.5 text-sm focus:border-primary focus:ring-1 focus:ring-ring"
                                style={{ "color": "var(--foreground)", backgroundColor: "var(--background)" }}
                              />
                              <input
                                type="text"
                                value={editDesc}
                                onChange={(e) => setEditDesc(e.target.value)}
                                placeholder="Description / notes (optional)"
                                className="w-full rounded border border-border bg-[--background] px-3 py-1.5 text-sm focus:border-primary focus:ring-1 focus:ring-ring"
                                style={{ "color": "var(--foreground)", backgroundColor: "var(--background)" }}
                              />
                              <div className="flex gap-2">
                                <button
                                  onClick={saveCustomEdit}
                                  disabled={!editTitle.trim()}
                                  className="rounded border border-border px-3 py-1 text-xs font-medium hover:bg-surface-2 disabled:opacity-50 transition-colors"
                                  style={{ "color": "var(--foreground)" }}
                                >
                                  Save
                                </button>
                                <button
                                  onClick={() => setEditingId(null)}
                                  className="rounded border border-border px-3 py-1 text-xs font-medium hover:bg-surface-2 transition-colors"
                                  style={{ "color": "var(--foreground)" }}
                                >
                                  Cancel
                                </button>
                                <button
                                  onClick={() => removeCustomItem(item.id)}
                                  className="rounded border border-border px-3 py-1 text-xs font-medium hover:bg-surface-2 transition-colors ml-auto"
                                  style={{ "color": "var(--danger)" }}
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-start gap-3 rounded-lg border border-border bg-[--background] px-4 py-3">
                              <input
                                type="checkbox"
                                checked={item.done}
                                onChange={() => toggleCustom(item.id)}
                                className="mt-1 text-primary focus:ring-primary"
                                style={{ accentColor: "var(--primary)" }}
                              />
                              <span className="flex-1 min-w-0">
                                <span className="flex flex-wrap items-center gap-2">
                                  <span
                                    className="text-sm font-medium"
                                    style={{
                                      "color": "var(--foreground)",
                                      textDecoration: item.done ? "line-through" : "none",
                                    }}
                                  >
                                    {item.title}
                                  </span>
                                  <span className="rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide" style={{ backgroundColor: "var(--surface-2)", color: "var(--muted)" }}>
                                    Custom
                                  </span>
                                </span>
                                {item.description ? (
                                  <span className="block text-xs text-[--muted] mt-1" style={{ "color": "var(--muted)" }}>
                                    {item.description}
                                  </span>
                                ) : null}
                              </span>
                              <span className="flex gap-1 shrink-0 no-print">
                                <button
                                  onClick={() => startEdit(item)}
                                  className="text-xs text-primary hover:underline px-1"
                                >
                                  Edit
                                </button>
                                <button
                                  onClick={() => removeCustomItem(item.id)}
                                  className="text-xs text-[--muted] hover:text-danger px-1"
                                >
                                  ✕
                                </button>
                              </span>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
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
