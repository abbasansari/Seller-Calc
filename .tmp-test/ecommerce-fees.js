"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.referralPercentForPrice = referralPercentForPrice;
exports.singleTierFromPercent = singleTierFromPercent;
exports.calculateEcommerceFees = calculateEcommerceFees;
const format_1 = require("./format");
/**
 * Resolve the referral percentage for a given price from tier rules.
 * Tiers are matched in order; the first tier whose `upTo` bound covers the
 * price wins. Tiers without `upTo` act as the open-ended fallback. Returns
 * the flat fallback when no tiers are supplied.
 */
function referralPercentForPrice(tiers, price, fallbackPercent) {
    var _a, _b;
    if (!tiers || tiers.length === 0)
        return fallbackPercent;
    const sorted = [...tiers].sort((a, b) => {
        var _a, _b;
        const au = (_a = a.upTo) !== null && _a !== void 0 ? _a : Number.POSITIVE_INFINITY;
        const bu = (_b = b.upTo) !== null && _b !== void 0 ? _b : Number.POSITIVE_INFINITY;
        return au - bu;
    });
    for (const tier of sorted) {
        if (tier.upTo == null || price <= tier.upTo) {
            return (0, format_1.clampNonNegative)(tier.percent);
        }
    }
    return (0, format_1.clampNonNegative)((_b = (_a = sorted[sorted.length - 1]) === null || _a === void 0 ? void 0 : _a.percent) !== null && _b !== void 0 ? _b : fallbackPercent);
}
/** Build a single open-ended tier — used when switching a preset to tiers. */
function singleTierFromPercent(percent, id = "tier-1") {
    return { id, percent: (0, format_1.clampNonNegative)(percent) };
}
function calculateEcommerceFees(input) {
    var _a, _b, _c, _d;
    const sellingPrice = (0, format_1.clampNonNegative)(input.sellingPrice);
    const taxRate = (0, format_1.clampNonNegative)(input.taxRatePercent) / 100;
    const paymentRate = (0, format_1.clampNonNegative)(input.paymentPercent) / 100;
    const fixedFee = (0, format_1.clampNonNegative)(input.fixedFee);
    const productCost = (0, format_1.clampNonNegative)(input.productCost);
    const shippingCost = (0, format_1.clampNonNegative)(input.shippingCost);
    const packagingCost = (0, format_1.clampNonNegative)(input.packagingCost);
    const adSpend = (0, format_1.clampNonNegative)(input.adSpend);
    const discountRate = (0, format_1.clampNonNegative)((_a = input.discountPercent) !== null && _a !== void 0 ? _a : 0) / 100;
    const returnRate = (0, format_1.clampNonNegative)((_b = input.returnRatePercent) !== null && _b !== void 0 ? _b : 0) / 100;
    const returnShippingCost = (0, format_1.clampNonNegative)((_c = input.returnShippingCost) !== null && _c !== void 0 ? _c : 0);
    const returnHandlingCost = (0, format_1.clampNonNegative)((_d = input.returnHandlingCost) !== null && _d !== void 0 ? _d : 0);
    // Net revenue is tax-exclusive. When the price includes tax, strip it out.
    const netRevenue = input.taxIncluded
        ? sellingPrice / (1 + taxRate)
        : sellingPrice;
    const taxAmount = input.taxIncluded
        ? sellingPrice - netRevenue
        : netRevenue * taxRate;
    // Discounts reduce the price the buyer actually pays; marketplace fees
    // are charged on that effective (post-discount) price.
    const discountAmount = sellingPrice * discountRate;
    const effectivePrice = sellingPrice - discountAmount;
    const referralPercentApplied = referralPercentForPrice(input.referralTiers, effectivePrice, (0, format_1.clampNonNegative)(input.referralPercent));
    const referralRate = referralPercentApplied / 100;
    const totalFees = effectivePrice * referralRate + effectivePrice * paymentRate + fixedFee;
    const totalCost = productCost + shippingCost + packagingCost + adSpend + totalFees;
    const netProfit = netRevenue - totalCost;
    const netMarginPercent = netRevenue > 0 ? (netProfit / netRevenue) * 100 : null;
    // Profit before ad spend = net profit with ad spend added back.
    const profitBeforeAdSpend = netProfit + adSpend;
    // Break-even ROAS: revenue per $1 of ad spend that erases the ad loss.
    const breakEvenRoas = profitBeforeAdSpend > 0 ? sellingPrice / profitBeforeAdSpend : null;
    const feeRatePercent = sellingPrice > 0 ? (totalFees / sellingPrice) * 100 : 0;
    // Expected return cost assumes one unit per order at the given return rate.
    const expectedReturnCost = returnRate * (returnShippingCost + returnHandlingCost);
    const returnAdjustedPayout = netProfit - expectedReturnCost;
    return {
        sellingPrice: (0, format_1.round)(sellingPrice),
        netRevenue: (0, format_1.round)(netRevenue),
        taxAmount: (0, format_1.round)(taxAmount),
        effectivePrice: (0, format_1.round)(effectivePrice),
        discountAmount: (0, format_1.round)(discountAmount),
        totalFees: (0, format_1.round)(totalFees),
        referralPercentApplied: (0, format_1.round)(referralPercentApplied),
        expectedReturnCost: (0, format_1.round)(expectedReturnCost),
        totalCost: (0, format_1.round)(totalCost),
        netProfit: (0, format_1.round)(netProfit),
        netMarginPercent: netMarginPercent == null ? null : (0, format_1.round)(netMarginPercent),
        profitBeforeAdSpend: (0, format_1.round)(profitBeforeAdSpend),
        breakEvenRoas: breakEvenRoas == null ? null : (0, format_1.round)(breakEvenRoas, 2),
        feeRatePercent: (0, format_1.round)(feeRatePercent),
        returnAdjustedPayout: (0, format_1.round)(returnAdjustedPayout),
    };
}
