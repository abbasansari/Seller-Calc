"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UTM_STORAGE_KEY = void 0;
exports.normalizeUtmValue = normalizeUtmValue;
exports.buildAndValidateUtm = buildAndValidateUtm;
exports.utmHistoryToCsv = utmHistoryToCsv;
exports.utmHistoryToJson = utmHistoryToJson;
const UTM_KEYS = [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content",
];
const REQUIRED_UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign"];
/** Lowercase, trim, collapse whitespace into a separator, strip unsafe chars. */
function normalizeUtmValue(value, separator = "-") {
    return value
        .trim()
        .toLowerCase()
        .replace(/\s+/g, separator)
        .replace(/[^a-z0-9\-_.]/g, "");
}
function detectRawIssues(raw) {
    const hasUpper = /[A-Z]/.test(raw);
    const hasSpace = /\s/.test(raw);
    return { hasUpper, hasSpace };
}
function buildAndValidateUtm(input) {
    const { baseUrl = "", source = "", medium = "", campaign = "", term = "", content = "", separator = "-", } = input;
    const issues = [];
    const values = {
        source,
        medium,
        campaign,
        term,
        content,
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
    catch {
        baseUrlError =
            "Enter a valid URL starting with http:// or https://";
        issues.push({ field: "baseUrl", level: "error", message: baseUrlError });
    }
    // --- Required-field validation ---
    REQUIRED_UTM_KEYS.forEach((key) => {
        const raw = values[key];
        const { hasUpper, hasSpace } = detectRawIssues(raw);
        if (!raw.trim()) {
            issues.push({
                field: key,
                level: "error",
                message: `${key.replace("utm_", "").replace(/_/g, " ").toUpperCase()} is required.`,
            });
        }
        else if (hasUpper) {
            issues.push({
                field: key,
                level: "warning",
                message: `${key} contains uppercase letters; it will be lowercased.`,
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
    // --- Build the URL ---
    let url = null;
    const searchParams = {};
    if (parsed) {
        const destination = new URL(parsed.href);
        const utmEntries = [];
        Object.entries(values).forEach(([key, raw]) => {
            const normalized = normalizeUtmValue(raw, separator);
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
exports.UTM_STORAGE_KEY = "sellercalc_utm_history";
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
