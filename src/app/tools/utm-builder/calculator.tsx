"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { DATA_LAST_UPDATED } from "@/lib/tools/presets";
import {
  buildAndValidateUtm,
  LEGACY_UTM_HISTORY_KEY,
  utmHistoryToCsv,
  utmHistoryToJson,
  UTM_CHANNEL_PRESETS,
  UTM_STORAGE_KEY,
  type UtmHistoryItem,
  type UtmParams,
  type UtmSeparator,
} from "@/lib/tools/utm-builder";
import { isFiniteNumber, isRecord, useLocalStorage } from "@/lib/hooks/use-local-storage";
import { trackEvent } from "@/lib/analytics";
import { SITE_NAME, SITE_URL } from "@/lib/site";

interface UtmToolState {
  params: UtmParams;
  history: UtmHistoryItem[];
}

const DEFAULT_STATE: UtmToolState = {
  params: {
    baseUrl: "https://yourstore.com/products/mug",
    source: "",
    medium: "",
    campaign: "",
    term: "",
    content: "",
    separator: "-",
    forceLowercase: true,
  },
  history: [],
};

const UTM_STRING_FIELDS = ["baseUrl", "source", "medium", "campaign", "term", "content"] as const;
const UTM_BOOL_FIELDS = ["forceLowercase"] as const;

function mergeUtmParams(stored: unknown, d: UtmParams): UtmParams {
  if (!isRecord(stored)) return d;
  const merged: UtmParams = { ...d };
  for (const field of UTM_STRING_FIELDS) {
    const v = stored[field];
    if (typeof v === "string") merged[field] = v;
  }
  if (stored.separator === "-" || stored.separator === "_") {
    merged.separator = stored.separator;
  }
  for (const field of UTM_BOOL_FIELDS) {
    const v = stored[field];
    if (typeof v === "boolean") merged[field] = v;
  }
  return merged;
}

function mergeHistoryItem(item: unknown): UtmHistoryItem | null {
  if (!isRecord(item)) return null;
  if (
    typeof item.id !== "string" ||
    typeof item.label !== "string" ||
    typeof item.url !== "string" ||
    !isFiniteNumber(item.createdAt)
  ) {
    return null;
  }
  return {
    id: item.id,
    label: item.label,
    url: item.url,
    createdAt: item.createdAt,
  };
}

/**
 * Schema merge for `sellercalc:utm:v1`. Accepts both the current
 * `{ params, history }` envelope and the legacy flat params payload.
 */
function mergeUtmToolState(stored: unknown, d: UtmToolState): UtmToolState {
  if (!isRecord(stored)) return d;

  const paramsSource = isRecord(stored.params) ? stored.params : stored;
  const params = mergeUtmParams(paramsSource, d.params);

  const history = Array.isArray(stored.history)
    ? stored.history
        .map(mergeHistoryItem)
        .filter((x): x is UtmHistoryItem => x != null)
        .slice(0, 50)
    : d.history;

  return { params, history };
}

const UTM_FIELDS = [
  { key: "source", label: "utm_source", hint: "Where the traffic comes from (e.g. google, newsletter)" },
  { key: "medium", label: "utm_medium", hint: "Marketing medium (e.g. cpc, email, social)" },
  { key: "campaign", label: "utm_campaign", hint: "Campaign name (e.g. spring-sale-2026)" },
  { key: "term", label: "utm_term", hint: "Paid keyword (optional)" },
  { key: "content", label: "utm_content", hint: "A/B variant or ad identifier (optional)" },
] as const;

const FAQS: Array<{ q: string; a: string }> = [
  {
    q: "What are UTM parameters?",
    a: "UTM parameters are tags appended to a URL (utm_source, utm_medium, utm_campaign, utm_term, utm_content) that analytics tools like Google Analytics use to attribute traffic to campaigns. They tell you which channel, campaign and creative drove a visit.",
  },
  {
    q: "Which UTM fields are required?",
    a: "utm_source, utm_medium and utm_campaign are required for meaningful attribution. utm_term and utm_content are optional — use them for paid keywords and creative variants.",
  },
  {
    q: "Should UTM values be lowercase?",
    a: "Convention is yes — lowercase, no spaces. Mixed case creates duplicate campaign entries in analytics ('SpringSale' vs 'springsale' count separately). This tool normalizes values for you and warns when it changes your input.",
  },
  {
    q: "Where is my URL history stored?",
    a: "Only in your browser's localStorage. Nothing is sent to a server. You can export history to CSV or JSON and clear it at any time.",
  },
];

const EXAMPLES: Array<{ name: string; note: string; input: UtmParams }> = [
  {
    name: "Google Ads spring campaign",
    note: "Paid search traffic for a spring sale.",
    input: {
      baseUrl: "https://yourstore.com/products/mug",
      source: "google",
      medium: "cpc",
      campaign: "spring sale 2026",
      term: "handmade mug",
      content: "ad variant a",
      separator: "-",
    },
  },
  {
    name: "Newsletter drop",
    note: "Email campaign promoting a new product drop.",
    input: {
      baseUrl: "https://yourstore.com/collections/new",
      source: "newsletter",
      medium: "email",
      campaign: "new_drop_march",
      separator: "_",
    },
  },
  {
    name: "Instagram bio link",
    note: "Organic social traffic with a story-specific content tag.",
    input: {
      baseUrl: "https://yourstore.com/products/candle",
      source: "instagram",
      medium: "social",
      campaign: "brand_awareness",
      content: "story_link",
      separator: "-",
    },
  },
];

export default function UtmBuilder() {
  const { value: state, setValue: setState, reset } = useLocalStorage<UtmToolState>(
    UTM_STORAGE_KEY,
    DEFAULT_STATE,
    mergeUtmToolState,
  );
  const { params, history } = state;
  const [label, setLabel] = useState("");
  const [copied, setCopied] = useState(false);
  const migratedRef = useRef(false);

  // One-time migration: pull history out of the legacy
  // `sellercalc_utm_history` key into the combined v1 state.
  useEffect(() => {
    if (migratedRef.current || typeof window === "undefined") return;
    migratedRef.current = true;
    try {
      const raw = window.localStorage.getItem(LEGACY_UTM_HISTORY_KEY);
      if (!raw) return;
      const legacy: unknown = JSON.parse(raw);
      if (!Array.isArray(legacy) || legacy.length === 0) return;
      const items = legacy
        .map(mergeHistoryItem)
        .filter((x): x is UtmHistoryItem => x != null)
        .slice(0, 50);
      if (items.length === 0) return;
      setState((prev) => ({
        ...prev,
        history: prev.history.length > 0 ? prev.history : items,
      }));
      window.localStorage.removeItem(LEGACY_UTM_HISTORY_KEY);
    } catch {
      // Ignore malformed legacy data
    }
  }, [setState]);

  const persistHistory = useCallback(
    (items: UtmHistoryItem[]) => {
      setState((prev) => ({ ...prev, history: items.slice(0, 50) }));
    },
    [setState],
  );

  const result = useMemo(() => buildAndValidateUtm(params), [params]);

  // Analytics: tool_open once; utm_generated debounced per unique valid URL
  // (never sends the URL or campaign values — tool_name only).
  const openTracked = useRef(false);
  useEffect(() => {
    if (openTracked.current) return;
    openTracked.current = true;
    trackEvent("tool_open", { tool_name: "utm_builder" });
  }, []);

  const lastTrackedUrl = useRef<string | null>(null);
  useEffect(() => {
    if (!result.valid || !result.url || result.url === lastTrackedUrl.current) return;
    const t = setTimeout(() => {
      lastTrackedUrl.current = result.url;
      trackEvent("utm_generated", { tool_name: "utm_builder" });
    }, 800);
    return () => clearTimeout(t);
  }, [result.valid, result.url]);

  const update = useCallback(
    (field: keyof UtmParams, value: string | boolean) =>
      setState((prev) => ({
        ...prev,
        params: { ...prev.params, [field]: value },
      })),
    [setState],
  );

  const copyUrl = useCallback(async () => {
    if (!result.url) return;
    try {
      await navigator.clipboard.writeText(result.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard unavailable — user can select the text manually
    }
  }, [result.url]);

  const saveToHistory = useCallback(() => {
    if (!result.url || !result.valid) return;
    const item: UtmHistoryItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      label: label.trim() || result.url,
      url: result.url,
      createdAt: Date.now(),
    };
    persistHistory([item, ...history].slice(0, 50));
    setLabel("");
  }, [result.url, result.valid, label, history, persistHistory]);

  const download = useCallback((content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const exportCsv = useCallback(() => {
    if (history.length === 0) return;
    download(utmHistoryToCsv(history), "utm-history.csv", "text/csv");
    trackEvent("csv_export", { tool_name: "utm_builder" });
  }, [history, download]);

  const exportJson = useCallback(() => {
    if (history.length === 0) return;
    download(utmHistoryToJson(history), "utm-history.json", "application/json");
    trackEvent("json_export", { tool_name: "utm_builder" });
  }, [history, download]);

  const clearHistory = useCallback(() => {
    persistHistory([]);
  }, [persistHistory]);

  const errorCount = result.issues.filter((i) => i.level === "error").length;
  const warningCount = result.issues.length - errorCount;

  return (
    <div className="flex flex-col flex-1">
      <section className="py-8 md:py-14 border-b border-border" style={{ backgroundColor: "var(--background)" }}>
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight" style={{ "color": "var(--foreground)" }}>
                UTM Campaign URL Builder &amp; Validator
              </h1>
              <p className="mt-3 text-base text-[--muted]" style={{ "color": "var(--muted)" }}>
                Build campaign-tagged URLs, validate required UTM parameters and export your history to CSV or JSON.
                Rules reviewed {DATA_LAST_UPDATED} — 100% client-side.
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
          {/* Inputs */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-xl border border-border bg-white dark:bg-surface p-6 shadow-sm">
              <h2 className="text-lg font-semibold mb-5" style={{ "color": "var(--foreground)" }}>
                Campaign parameters
              </h2>
              <div className="mb-5">
                <p className="text-sm font-medium mb-2" style={{ "color": "var(--foreground)" }}>
                  Channel presets
                </p>
                <div className="flex flex-wrap gap-2">
                  {UTM_CHANNEL_PRESETS.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          params: { ...prev.params, source: ch.source, medium: ch.medium },
                        }))
                      }
                      className="rounded-full border border-border px-3 py-1 text-xs font-medium hover:border-primary hover:text-primary transition-colors"
                      style={{ "color": "var(--foreground)" }}
                      title={`${ch.source} / ${ch.medium}`}
                    >
                      {ch.name}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-xs text-[--muted]" style={{ "color": "var(--muted)" }}>
                  Auto-fills utm_source and utm_medium — campaign stays yours to name.
                </p>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ "color": "var(--foreground)" }}>
                    Destination URL
                  </label>
                  <input
                    type="url"
                    value={params.baseUrl}
                    onChange={(e) => update("baseUrl", e.target.value)}
                    placeholder="https://yourstore.com/page"
                    className="w-full rounded border border-border bg-[--background] px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-ring"
                    style={{ "color": "var(--foreground)", backgroundColor: "var(--background)" }}
                  />
                </div>
                {UTM_FIELDS.map(({ key, label: fieldLabel, hint }) => (
                  <div key={key}>
                    <label className="block text-sm font-medium mb-1" style={{ "color": "var(--foreground)" }}>
                      {fieldLabel}
                      {key === "source" || key === "medium" || key === "campaign" ? (
                        <span className="text-danger"> *</span>
                      ) : null}
                    </label>
                    <input
                      type="text"
                      value={params[key]}
                      onChange={(e) => update(key, e.target.value)}
                      placeholder={hint}
                      className="w-full rounded border border-border bg-[--background] px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-ring"
                      style={{ "color": "var(--foreground)", backgroundColor: "var(--background)" }}
                    />
                  </div>
                ))}
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ "color": "var(--foreground)" }}>
                    Word separator
                  </label>
                  <div className="flex gap-4">
                    {(["-", "_"] as UtmSeparator[]).map((sep) => (
                      <label key={sep} className="flex items-center gap-2 text-sm cursor-pointer" style={{ "color": "var(--foreground)" }}>
                        <input
                          type="radio"
                          name="utm-separator"
                          checked={params.separator === sep}
                          onChange={() => update("separator", sep)}
                          className="text-primary focus:ring-primary"
                          style={{ accentColor: "var(--primary)" }}
                        />
                        {sep === "-" ? "Hyphen (-)" : "Underscore (_)"}
                      </label>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    id="utm-force-lowercase"
                    type="checkbox"
                    checked={params.forceLowercase !== false}
                    onChange={(e) => update("forceLowercase", e.target.checked)}
                    className="rounded border-border bg-[--background] text-primary focus:ring-primary"
                    style={{ accentColor: "var(--primary)" }}
                  />
                  <label htmlFor="utm-force-lowercase" className="text-sm font-medium cursor-pointer" style={{ "color": "var(--foreground)" }}>
                    Force lowercase (GA4)
                  </label>
                </div>
                <p className="text-xs text-[--muted] -mt-2" style={{ "color": "var(--muted)" }}>
                  {params.forceLowercase !== false
                    ? "Values are lowercased so GA4 doesn't split campaigns by case."
                    : "Case is preserved as typed — GA4 treats 'Spring' and 'spring' as different values."}
                </p>
                <div className="pt-1 flex justify-end">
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

          {/* Result */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-xl border border-border bg-white dark:bg-surface p-5 shadow-sm sticky top-6">
              <h2 className="text-lg font-semibold mb-5" style={{ "color": "var(--foreground)" }}>
                Generated URL
              </h2>
              {result.url ? (
                <div className="rounded border border-border bg-[--background] p-3 mb-4">
                  <p className="text-xs break-all font-mono" style={{ "color": "var(--foreground)" }}>
                    {result.url}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-[--muted] mb-4" style={{ "color": "var(--muted)" }}>
                  Enter a valid destination URL and the required UTM fields to generate a tagged link.
                </p>
              )}
              <button
                onClick={copyUrl}
                disabled={!result.url}
                className="w-full rounded-lg px-4 py-2 text-sm font-medium bg-primary text-primary-foreground hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {copied ? "Copied!" : "Copy URL"}
              </button>
              {copied && (
                <button
                  onClick={() => setCopied(false)}
                  className="mt-2 w-full text-center text-xs text-[--muted] hover:text-primary underline-offset-2 hover:underline transition-colors"
                >
                  Clear copied confirmation
                </button>
              )}
              <div className="mt-4 space-y-2">
                <input
                  type="text"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="Label for history (optional)"
                  className="w-full rounded border border-border bg-[--background] px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-ring"
                  style={{ "color": "var(--foreground)", backgroundColor: "var(--background)" }}
                />
                <button
                  onClick={saveToHistory}
                  disabled={!result.valid || !result.url}
                  className="w-full rounded-lg px-4 py-2 text-sm font-medium border border-border hover:bg-surface-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  style={{ "color": "var(--foreground)" }}
                >
                  Save to history
                </button>
              </div>
              {(errorCount > 0 || warningCount > 0) && (
                <ul className="mt-4 space-y-2">
                  {result.issues.map((issue, i) => (
                    <li
                      key={`${issue.field}-${i}`}
                      className="text-xs rounded border px-2 py-1.5"
                      style={{
                        borderColor: issue.level === "error" ? "var(--danger)" : "var(--warning)",
                        color: issue.level === "error" ? "var(--danger)" : "var(--warning)",
                        backgroundColor: "var(--surface-2)",
                      }}
                    >
                      <strong>{issue.field}:</strong> {issue.message}
                    </li>
                  ))}
                </ul>
              )}
              {result.valid && result.url && (
                <p className="mt-3 text-xs text-[--muted]" style={{ "color": "var(--muted)" }}>
                  ✓ Valid — all required parameters present.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* History */}
        <div className="mt-10 rounded-xl border border-border bg-white dark:bg-surface p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-lg font-semibold" style={{ "color": "var(--foreground)" }}>
              Saved URLs ({history.length})
            </h2>
            <div className="flex gap-2">
              <button
                onClick={exportCsv}
                disabled={history.length === 0}
                className="rounded border border-border px-3 py-1.5 text-xs font-medium hover:bg-surface-2 disabled:opacity-50 transition-colors"
                style={{ "color": "var(--foreground)" }}
              >
                Export CSV
              </button>
              <button
                onClick={exportJson}
                disabled={history.length === 0}
                className="rounded border border-border px-3 py-1.5 text-xs font-medium hover:bg-surface-2 disabled:opacity-50 transition-colors"
                style={{ "color": "var(--foreground)" }}
              >
                Export JSON
              </button>
              <button
                onClick={clearHistory}
                disabled={history.length === 0}
                className="rounded border border-border px-3 py-1.5 text-xs font-medium hover:bg-surface-2 disabled:opacity-50 transition-colors"
                style={{ "color": "var(--danger)" }}
              >
                Clear
              </button>
            </div>
          </div>
          {history.length === 0 ? (
            <p className="text-sm text-[--muted]" style={{ "color": "var(--muted)" }}>
              No saved URLs yet. Generate a valid URL above and click “Save to history”.
            </p>
          ) : (
            <ul className="space-y-2">
              {history.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded border border-border bg-[--background] px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate" style={{ "color": "var(--foreground)" }}>{item.label}</p>
                    <p className="text-xs font-mono truncate text-[--muted]" style={{ "color": "var(--muted)" }}>{item.url}</p>
                  </div>
                  <button
                    onClick={() => navigator.clipboard?.writeText(item.url)}
                    className="text-xs text-primary hover:underline shrink-0"
                  >
                    Copy
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <section id="how-we-calculate" className="py-12 md:py-16" style={{ backgroundColor: "var(--surface-2)" }}>
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-semibold mb-8" style={{ "color": "var(--foreground)" }}>
            How we build this
          </h2>
          <ol className="space-y-4 text-sm" style={{ "color": "var(--foreground)" }}>
            <li className="text-[--muted]">
              <strong>Validate the base URL:</strong> must be a valid http(s) URL; existing query parameters are preserved.
            </li>
            <li className="text-[--muted]">
              <strong>Require core fields:</strong> utm_source, utm_medium and utm_campaign must be non-empty.
            </li>
            <li className="text-[--muted]">
              <strong>Normalize values:</strong> trimmed, lowercased, whitespace replaced with your chosen separator
              (- or _), unsafe characters stripped.
            </li>
            <li className="text-[--muted]">
              <strong>Warn on issues:</strong> uppercase letters, spaces, over-60-character values and missing required
              fields are reported before you copy the URL.
            </li>
            <li className="text-[--muted]">
              <strong>Build the final URL:</strong> UTM parameters are set via URLSearchParams, so encoding is handled
              correctly and duplicate parameters cannot occur.
            </li>
          </ol>
          <p className="mt-6 text-xs text-[--muted]" style={{ "color": "var(--muted)" }}>
            UTM conventions follow Google Analytics campaign tagging standards. Rules reviewed {DATA_LAST_UPDATED}.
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
              const r = buildAndValidateUtm(ex.input);
              return (
                <div key={ex.name} className="rounded-xl border border-border bg-white dark:bg-surface p-6 shadow-sm flex flex-col">
                  <h3 className="text-base font-semibold mb-1" style={{ "color": "var(--foreground)" }}>{ex.name}</h3>
                  <p className="text-xs text-[--muted] mb-4" style={{ "color": "var(--muted)" }}>{ex.note}</p>
                  <dl className="space-y-2 text-xs flex-1">
                    <div className="flex justify-between border-b border-border pb-1">
                      <span className="text-[--muted]">Base URL</span>
                      <span className="truncate ml-2 text-right" style={{ "color": "var(--foreground)" }}>{ex.input.baseUrl}</span>
                    </div>
                    <div className="flex justify-between border-b border-border pb-1">
                      <span className="text-[--muted]">Source / Medium</span>
                      <span style={{ "color": "var(--foreground)" }}>{ex.input.source} / {ex.input.medium}</span>
                    </div>
                    <div className="flex justify-between border-b border-border pb-1">
                      <span className="text-[--muted]">Campaign</span>
                      <span style={{ "color": "var(--foreground)" }}>{ex.input.campaign}</span>
                    </div>
                    <div className="pt-1">
                      <span className="text-[--muted]">Result</span>
                      <p className="font-mono text-[11px] break-all mt-1" style={{ "color": "var(--foreground)" }}>
                        {r.url ?? "—"}
                      </p>
                    </div>
                  </dl>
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
                "@id": `${SITE_URL}/tools/utm-builder#app`,
                "name": `${SITE_NAME} · UTM Campaign URL Builder & Validator`,
                "applicationCategory": "BusinessApplication",
                "applicationSuite": `${SITE_NAME} toolkit`,
                "description": "Build campaign-tagged URLs, validate required UTM parameters and export history to CSV or JSON.",
                "author": { "@type": "Organization", "name": SITE_NAME },
                "operatingSystem": "Web Browser",
                "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD", "availability": "https://schema.org/InStock" },
                "datePublished": "2026-12-25",
                "dateModified": DATA_LAST_UPDATED,
              },
              {
                "@type": "FAQPage",
                "@id": `${SITE_URL}/tools/utm-builder#faq`,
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
