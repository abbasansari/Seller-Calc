"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CURRENCY_SYMBOLS = exports.CURRENCIES = void 0;
exports.round = round;
exports.roundUpToIncrement = roundUpToIncrement;
exports.parseNumber = parseNumber;
exports.clampNonNegative = clampNonNegative;
exports.formatCurrency = formatCurrency;
exports.formatPercent = formatPercent;
exports.formatNumber = formatNumber;
exports.CURRENCIES = ["USD", "GBP", "EUR"];
exports.CURRENCY_SYMBOLS = {
    USD: "$",
    GBP: "£",
    EUR: "€",
};
/** Round half-up to a fixed number of decimal places, avoiding float drift. */
function round(value, dp = 2) {
    if (!Number.isFinite(value))
        return 0;
    const factor = 10 ** dp;
    return Math.round((value + Number.EPSILON) * factor) / factor;
}
/** Round up to the nearest increment (e.g. 0.5 for kg, 1 for lb). */
function roundUpToIncrement(value, increment) {
    if (!Number.isFinite(value) || value <= 0)
        return 0;
    if (!Number.isFinite(increment) || increment <= 0)
        return value;
    // Guard against float error: use a small epsilon nudge before ceil.
    return Math.ceil((value - 1e-9) / increment) * increment;
}
/** Parse a user-entered value into a finite number (defaults to 0). */
function parseNumber(value) {
    if (typeof value === "number")
        return Number.isFinite(value) ? value : 0;
    if (value == null)
        return 0;
    const cleaned = String(value).replace(/[^0-9.\-]/g, "");
    const parsed = Number.parseFloat(cleaned);
    return Number.isFinite(parsed) ? parsed : 0;
}
/** Coerce negatives and non-finite numbers to 0. */
function clampNonNegative(value) {
    if (!Number.isFinite(value) || value < 0)
        return 0;
    return value;
}
function formatCurrency(value, currency, dp = 2) {
    if (!Number.isFinite(value))
        return "—";
    try {
        return new Intl.NumberFormat("en-US", {
            style: "currency",
            currency,
            minimumFractionDigits: dp,
            maximumFractionDigits: dp,
        }).format(value);
    }
    catch (_a) {
        return `${exports.CURRENCY_SYMBOLS[currency]}${value.toFixed(dp)}`;
    }
}
function formatPercent(value, dp = 2) {
    if (value == null || !Number.isFinite(value))
        return "—";
    return `${value.toFixed(dp)}%`;
}
function formatNumber(value, dp = 2) {
    if (!Number.isFinite(value))
        return "—";
    return value.toLocaleString("en-US", {
        minimumFractionDigits: dp,
        maximumFractionDigits: dp,
    });
}
