export type UtmSeparator = "-" | "_";

export interface UtmParams {
  baseUrl: string;
  source?: string;
  medium?: string;
  campaign?: string;
  term?: string;
  content?: string;
  separator?: UtmSeparator;
  /**
   * When true (default), parameter values are lowercased for GA4-friendly
   * consistency. When false, case is preserved as typed.
   */
  forceLowercase?: boolean;
}

export interface UtmValidationIssue {
  field: string;
  level: "error" | "warning";
  message: string;
}

export interface UtmBuildResult {
  url: string | null;
  searchParams: Record<string, string>;
  issues: UtmValidationIssue[];
  valid: boolean;
}

const REQUIRED_UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign"];

/**
 * Lowercase (unless `preserveCase`), trim, collapse whitespace into a
 * separator, strip unsafe chars.
 */
export function normalizeUtmValue(
  value: string,
  separator: UtmSeparator = "-",
  preserveCase = false,
): string {
  const lowered = preserveCase ? value.trim() : value.trim().toLowerCase();
  return lowered
    .replace(/\s+/g, separator)
    .replace(preserveCase ? /[^a-zA-Z0-9\-_.]/g : /[^a-z0-9\-_.]/g, "");
}

function detectRawIssues(raw: string): { hasUpper: boolean; hasSpace: boolean } {
  const hasUpper = /[A-Z]/.test(raw);
  const hasSpace = /\s/.test(raw);
  return { hasUpper, hasSpace };
}

export function buildAndValidateUtm(input: UtmParams): UtmBuildResult {
  const {
    baseUrl = "",
    source = "",
    medium = "",
    campaign = "",
    term = "",
    content = "",
    separator = "-",
    forceLowercase = true,
  } = input;

  const issues: UtmValidationIssue[] = [];
  const values = {
    source: source ?? "",
    medium: medium ?? "",
    campaign: campaign ?? "",
    term: term ?? "",
    content: content ?? "",
  };

  // --- Base URL validation ---
  let parsed: URL | null = null;
  let baseUrlError = "";
  try {
    parsed = new URL(baseUrl);
    if (!/^https?:$/i.test(parsed.protocol)) {
      throw new Error("protocol");
    }
  } catch {
    baseUrlError =
      "Enter a valid URL starting with http:// or https://";
    issues.push({ field: "baseUrl", level: "error", message: baseUrlError });
  }

  // --- Required-field validation ---
  REQUIRED_UTM_KEYS.forEach((key) => {
    const field = key.replace(/^utm_/, "") as keyof typeof values;
    const raw = values[field];
    const { hasUpper, hasSpace } = detectRawIssues(raw);
    if (!raw.trim()) {
      issues.push({
        field: key,
        level: "error",
        message: `${key.replace("utm_", "").replace(/_/g, " ").toUpperCase()} is required.`,
      });
    } else if (hasUpper && forceLowercase) {
      issues.push({
        field: key,
        level: "warning",
        message: `${key} contains uppercase letters; it will be lowercased.`,
      });
    } else if (hasUpper) {
      issues.push({
        field: key,
        level: "warning",
        message: `${key} contains uppercase letters; case is preserved (GA4 is case-sensitive).`,
      });
    } else if (hasSpace) {
      issues.push({
        field: key,
        level: "warning",
        message: `${key} contains spaces; they will be replaced with "${separator}".`,
      });
    } else if (raw.length > 60) {
      issues.push({
        field: key,
        level: "warning",
        message: `${key} is longer than 60 characters (${raw.length}).`,
      });
    }
  });

  // --- Build the URL (only when validation produced no errors) ---
  let url: string | null = null;
  const searchParams: Record<string, string> = {};
  const hasErrors = issues.some((i) => i.level === "error");

  if (parsed && !hasErrors) {
    const destination = new URL(parsed.href);
    // Drop the copied query string — preserved params are re-appended below
    // so they are not duplicated.
    destination.search = "";
    const utmEntries: Array<[string, string]> = [];

    Object.entries(values).forEach(([key, raw]) => {
      const normalized = normalizeUtmValue(raw, separator, !forceLowercase);
      if (!normalized) return;
      const utmKey = `utm_${key}`;
      utmEntries.push([utmKey, normalized]);
      searchParams[utmKey] = normalized;
    });

    // Preserve any existing query parameters on the base URL.
    parsed.searchParams.forEach((value, key) => {
      if (!searchParams[key]) {
        destination.searchParams.append(key, value);
        searchParams[key] = value;
      }
    });

    utmEntries.forEach(([k, v]) => destination.searchParams.set(k, v));

    url = destination.toString();
  }

  return {
    url,
    searchParams,
    issues,
    valid: issues.filter((i) => i.level === "error").length === 0,
  };
}

/* ------------------------------------------------------------------ */
/* LocalStorage history helpers                                       */
/* ------------------------------------------------------------------ */

export interface UtmHistoryItem {
  id: string;
  label: string;
  url: string;
  createdAt: number;
}

/** localStorage key holding the combined { params, history } tool state. */
export const UTM_STORAGE_KEY = "sellercalc:utm:v1";

/** Legacy history-only key, migrated into UTM_STORAGE_KEY on first load. */
export const LEGACY_UTM_HISTORY_KEY = "sellercalc_utm_history";

/** Quick-fill channel presets for utm_source / utm_medium. */
export interface UtmChannelPreset {
  id: string;
  name: string;
  source: string;
  medium: string;
}

export const UTM_CHANNEL_PRESETS: UtmChannelPreset[] = [
  { id: "instagram", name: "Instagram", source: "instagram", medium: "social" },
  { id: "facebook", name: "Facebook", source: "facebook", medium: "social" },
  { id: "tiktok", name: "TikTok", source: "tiktok", medium: "social" },
  { id: "linkedin", name: "LinkedIn", source: "linkedin", medium: "social" },
  { id: "pinterest", name: "Pinterest", source: "pinterest", medium: "social" },
  { id: "youtube", name: "YouTube", source: "youtube", medium: "video" },
  { id: "email", name: "Email / newsletter", source: "newsletter", medium: "email" },
  { id: "google-ads", name: "Google Ads", source: "google", medium: "cpc" },
];

export function utmHistoryToCsv(items: UtmHistoryItem[]): string {
  const lines = ["Label,URL,Created At"];
  items.forEach((item) => {
    const date = new Date(item.createdAt).toISOString().slice(0, 10);
    lines.push(`"${item.label.replace(/"/g, '""')}",${item.url},${date}`);
  });
  return lines.join("\n");
}

export function utmHistoryToJson(items: UtmHistoryItem[]): string {
  return JSON.stringify(items, null, 2);
}
