"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UTM_CHANNEL_PRESETS = exports.LEGACY_UTM_HISTORY_KEY = exports.UTM_STORAGE_KEY = void 0;
exports.normalizeUtmValue = normalizeUtmValue;
exports.buildAndValidateUtm = buildAndValidateUtm;
exports.utmHistoryToCsv = utmHistoryToCsv;
exports.utmHistoryToJson = utmHistoryToJson;
const REQUIRED_UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign"];
/**
 * Lowercase (unless `preserveCase`), trim, collapse whitespace into a
 * separator, strip unsafe chars.
 */
function normalizeUtmValue(value, separator = "-", preserveCase = false) {
    const lowered = preserveCase ? value.trim() : value.trim().toLowerCase();
    return lowered
        .replace(/\s+/g, separator)
        .replace(preserveCase ? /[^a-zA-Z0-9\-_.]/g : /[^a-z0-9\-_.]/g, "");
}
function detectRawIssues(raw) {
    const hasUpper = /[A-Z]/.test(raw);
    const hasSpace = /\s/.test(raw);
    return { hasUpper, hasSpace };
}
function buildAndValidateUtm(input) {
    const { baseUrl = "", source = "", medium = "", campaign = "", term = "", content = "", separator = "-", forceLowercase = true, } = input;
    const issues = [];
    const values = {
        source: source !== null && source !== void 0 ? source : "",
        medium: medium !== null && medium !== void 0 ? medium : "",
        campaign: campaign !== null && campaign !== void 0 ? campaign : "",
        term: term !== null && term !== void 0 ? term : "",
        content: content !== null && content !== void 0 ? content : "",
    };
    // --- Base URL validation ---
    let parsed = null;
    let baseUrlError = "";
    try {
        parsed = new URL(baseUrl);
        if (!/^https?:$/i.test(parsed.protocol)) {
            throw new Error("protocol");
        }
    }
    catch (_a) {
        baseUrlError =
            "Enter a valid URL starting with http:// or https://";
        issues.push({ field: "baseUrl", level: "error", message: baseUrlError });
    }
    // --- Required-field validation ---
    REQUIRED_UTM_KEYS.forEach((key) => {
        const field = key.replace(/^utm_/, "");
        const raw = values[field];
        const { hasUpper, hasSpace } = detectRawIssues(raw);
        if (!raw.trim()) {
            issues.push({
                field: key,
                level: "error",
                message: `${key.replace("utm_", "").replace(/_/g, " ").toUpperCase()} is required.`,
            });
        }
        else if (hasUpper && forceLowercase) {
            issues.push({
                field: key,
                level: "warning",
                message: `${key} contains uppercase letters; it will be lowercased.`,
            });
        }
        else if (hasUpper) {
            issues.push({
                field: key,
                level: "warning",
                message: `${key} contains uppercase letters; case is preserved (GA4 is case-sensitive).`,
            });
        }
        else if (hasSpace) {
            issues.push({
                field: key,
                level: "warning",
                message: `${key} contains spaces; they will be replaced with "${separator}".`,
            });
        }
        else if (raw.length > 60) {
            issues.push({
                field: key,
                level: "warning",
                message: `${key} is longer than 60 characters (${raw.length}).`,
            });
        }
    });
    // --- Build the URL (only when validation produced no errors) ---
    let url = null;
    const searchParams = {};
    const hasErrors = issues.some((i) => i.level === "error");
    if (parsed && !hasErrors) {
        const destination = new URL(parsed.href);
        // Drop the copied query string — preserved params are re-appended below
        // so they are not duplicated.
        destination.search = "";
        const utmEntries = [];
        Object.entries(values).forEach(([key, raw]) => {
            const normalized = normalizeUtmValue(raw, separator, !forceLowercase);
            if (!normalized)
                return;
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
/** localStorage key holding the combined { params, history } tool state. */
exports.UTM_STORAGE_KEY = "sellercalc:utm:v1";
/** Legacy history-only key, migrated into UTM_STORAGE_KEY on first load. */
exports.LEGACY_UTM_HISTORY_KEY = "sellercalc_utm_history";
exports.UTM_CHANNEL_PRESETS = [
    { id: "instagram", name: "Instagram", source: "instagram", medium: "social" },
    { id: "facebook", name: "Facebook", source: "facebook", medium: "social" },
    { id: "tiktok", name: "TikTok", source: "tiktok", medium: "social" },
    { id: "linkedin", name: "LinkedIn", source: "linkedin", medium: "social" },
    { id: "pinterest", name: "Pinterest", source: "pinterest", medium: "social" },
    { id: "youtube", name: "YouTube", source: "youtube", medium: "video" },
    { id: "email", name: "Email / newsletter", source: "newsletter", medium: "email" },
    { id: "google-ads", name: "Google Ads", source: "google", medium: "cpc" },
];
function utmHistoryToCsv(items) {
    const lines = ["Label,URL,Created At"];
    items.forEach((item) => {
        const date = new Date(item.createdAt).toISOString().slice(0, 10);
        lines.push(`"${item.label.replace(/"/g, '""')}",${item.url},${date}`);
    });
    return lines.join("\n");
}
function utmHistoryToJson(items) {
    return JSON.stringify(items, null, 2);
}
