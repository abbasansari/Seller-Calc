"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.calculateEcommerceFees = calculateEcommerceFees;
const format_1 = require("./format");
function calculateEcommerceFees(input) {
    const sellingPrice = (0, format_1.clampNonNegative)(input.sellingPrice);
    const taxRate = (0, format_1.clampNonNegative)(input.taxRatePercent) / 100;
    const referralRate = (0, format_1.clampNonNegative)(input.referralPercent) / 100;
    const paymentRate = (0, format_1.clampNonNegative)(input.paymentPercent) / 100;
    const fixedFee = (0, format_1.clampNonNegative)(input.fixedFee);
    const productCost = (0, format_1.clampNonNegative)(input.productCost);
    const shippingCost = (0, format_1.clampNonNegative)(input.shippingCost);
    const packagingCost = (0, format_1.clampNonNegative)(input.packagingCost);
    const adSpend = (0, format_1.clampNonNegative)(input.adSpend);
    // Net revenue is tax-exclusive. When the price includes tax, strip it out.
    const netRevenue = input.taxIncluded
        ? sellingPrice / (1 + taxRate)
        : sellingPrice;
    const taxAmount = input.taxIncluded
        ? sellingPrice - netRevenue
        : netRevenue * taxRate;
    // Fees are charged on the selling price (as marketplaces do).
    const totalFees = sellingPrice * referralRate + sellingPrice * paymentRate + fixedFee;
    const totalCost = productCost + shippingCost + packagingCost + adSpend + totalFees;
    const netProfit = netRevenue - totalCost;
    const netMarginPercent = netRevenue > 0 ? (netProfit / netRevenue) * 100 : null;
    // Profit before ad spend = net profit with ad spend added back.
    const profitBeforeAdSpend = netProfit + adSpend;
    // Break-even ROAS: revenue per $1 of ad spend that erases the ad loss.
    const breakEvenRoas = profitBeforeAdSpend > 0 ? sellingPrice / profitBeforeAdSpend : null;
    const feeRatePercent = sellingPrice > 0 ? (totalFees / sellingPrice) * 100 : 0;
    return {
        sellingPrice: (0, format_1.round)(sellingPrice),
        netRevenue: (0, format_1.round)(netRevenue),
        taxAmount: (0, format_1.round)(taxAmount),
        totalFees: (0, format_1.round)(totalFees),
        totalCost: (0, format_1.round)(totalCost),
        netProfit: (0, format_1.round)(netProfit),
        netMarginPercent: netMarginPercent == null ? null : (0, format_1.round)(netMarginPercent),
        profitBeforeAdSpend: (0, format_1.round)(profitBeforeAdSpend),
        breakEvenRoas: breakEvenRoas == null ? null : (0, format_1.round)(breakEvenRoas, 2),
        feeRatePercent: (0, format_1.round)(feeRatePercent),
    };
}
