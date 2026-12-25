export type UtmSeparator = "-" | "_";

export interface UtmParams {
  baseUrl: string;
  source?: string;
  medium?: string;
  campaign?: string;
  term?: string;
  content?: string;
  separator?: UtmSeparator;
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

/** Lowercase, trim, collapse whitespace into a separator, strip unsafe chars. */
export function normalizeUtmValue(
  value: string,
  separator: UtmSeparator = "-",
): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, separator)
    .replace(/[^a-z0-9\-_.]/g, "");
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
    } else if (hasUpper) {
      issues.push({
        field: key,
        level: "warning",
        message: `${key} contains uppercase letters; it will be lowercased.`,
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

  // --- Build the URL ---
  let url: string | null = null;
  const searchParams: Record<string, string> = {};

  if (parsed) {
    const destination = new URL(parsed.href);
    const utmEntries: Array<[string, string]> = [];

    Object.entries(values).forEach(([key, raw]) => {
      const normalized = normalizeUtmValue(raw, separator);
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

export const UTM_STORAGE_KEY = "sellercalc_utm_history";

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
