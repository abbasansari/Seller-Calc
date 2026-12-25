import type { Currency } from "./format";
import { clampNonNegative, round } from "./format";

export interface EcommerceFeeInput {
  currency: Currency;
  sellingPrice: number;
  /** Whether the selling price already includes tax/VAT. */
  taxIncluded: boolean;
  /** Tax / VAT rate as a percentage (e.g. 20 for 20%). */
  taxRatePercent: number;
  /** Marketplace / referral commission as a percentage. */
  referralPercent: number;
  /** Payment processing as a percentage. */
  paymentPercent: number;
  /** Fixed per-transaction fee (in the selected currency). */
  fixedFee: number;
  productCost: number;
  shippingCost: number;
  packagingCost: number;
  adSpend: number;
}

export interface EcommerceFeeResult {
  /** Selling price used for fee calculations. */
  sellingPrice: number;
  /** Revenue excluding tax. */
  netRevenue: number;
  /** Tax / VAT amount implied by the selling price. */
  taxAmount: number;
  /** Referral + payment + fixed fees. */
  totalFees: number;
  /** Everything that costs money: goods, shipping, packaging, ads and fees. */
  totalCost: number;
  netProfit: number;
  /** Net profit as a percentage of net revenue. `null` when revenue is 0. */
  netMarginPercent: number | null;
  /** Profit before ad spend is subtracted. */
  profitBeforeAdSpend: number;
  /** Selling price ÷ profit before ad spend. `null` when profit ≤ 0. */
  breakEvenRoas: number | null;
  /** Effective all-in take rate (fees ÷ selling price) as a percentage. */
  feeRatePercent: number;
}

export function calculateEcommerceFees(
  input: EcommerceFeeInput,
): EcommerceFeeResult {
  const sellingPrice = clampNonNegative(input.sellingPrice);
  const taxRate = clampNonNegative(input.taxRatePercent) / 100;
  const referralRate = clampNonNegative(input.referralPercent) / 100;
  const paymentRate = clampNonNegative(input.paymentPercent) / 100;
  const fixedFee = clampNonNegative(input.fixedFee);
  const productCost = clampNonNegative(input.productCost);
  const shippingCost = clampNonNegative(input.shippingCost);
  const packagingCost = clampNonNegative(input.packagingCost);
  const adSpend = clampNonNegative(input.adSpend);

  // Net revenue is tax-exclusive. When the price includes tax, strip it out.
  const netRevenue = input.taxIncluded
    ? sellingPrice / (1 + taxRate)
    : sellingPrice;

  const taxAmount = input.taxIncluded
    ? sellingPrice - netRevenue
    : netRevenue * taxRate;

  // Fees are charged on the selling price (as marketplaces do).
  const totalFees =
    sellingPrice * referralRate + sellingPrice * paymentRate + fixedFee;

  const totalCost =
    productCost + shippingCost + packagingCost + adSpend + totalFees;

  const netProfit = netRevenue - totalCost;

  const netMarginPercent = netRevenue > 0 ? (netProfit / netRevenue) * 100 : null;

  // Profit before ad spend = net profit with ad spend added back.
  const profitBeforeAdSpend = netProfit + adSpend;

  // Break-even ROAS: revenue per $1 of ad spend that erases the ad loss.
  const breakEvenRoas =
    profitBeforeAdSpend > 0 ? sellingPrice / profitBeforeAdSpend : null;

  const feeRatePercent =
    sellingPrice > 0 ? (totalFees / sellingPrice) * 100 : 0;

  return {
    sellingPrice: round(sellingPrice),
    netRevenue: round(netRevenue),
    taxAmount: round(taxAmount),
    totalFees: round(totalFees),
    totalCost: round(totalCost),
    netProfit: round(netProfit),
    netMarginPercent:
      netMarginPercent == null ? null : round(netMarginPercent),
    profitBeforeAdSpend: round(profitBeforeAdSpend),
    breakEvenRoas: breakEvenRoas == null ? null : round(breakEvenRoas, 2),
    feeRatePercent: round(feeRatePercent),
  };
}
