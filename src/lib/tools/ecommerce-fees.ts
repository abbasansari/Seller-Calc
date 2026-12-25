import type { Currency } from "./format";
import { clampNonNegative, round } from "./format";

/**
 * A single price-bracketed referral rule. Tiers are evaluated in array
 * order against the discounted selling price; the first tier whose `upTo`
 * bound is >= the price wins. A tier with no `upTo` is the open-ended
 * top bracket.
 */
export interface ReferralTier {
  id: string;
  /** Inclusive upper bound of the selling price for this bracket. */
  upTo?: number;
  /** Referral commission as a percentage within this bracket. */
  percent: number;
}

export interface EcommerceFeeInput {
  currency: Currency;
  sellingPrice: number;
  /** Whether the selling price already includes tax/VAT. */
  taxIncluded: boolean;
  /** Tax / VAT rate as a percentage (e.g. 20 for 20%). */
  taxRatePercent: number;
  /** Marketplace / referral commission as a percentage (flat-rate fallback). */
  referralPercent: number;
  /** Payment processing as a percentage. */
  paymentPercent: number;
  /** Fixed per-transaction fee (in the selected currency). */
  fixedFee: number;
  productCost: number;
  shippingCost: number;
  packagingCost: number;
  adSpend: number;
  /** Promotional discount as a percentage of the selling price. */
  discountPercent?: number;
  /** Expected return rate as a percentage of orders. */
  returnRatePercent?: number;
  /** Return shipping cost per returned unit. */
  returnShippingCost?: number;
  /** Return handling / refund admin cost per returned unit. */
  returnHandlingCost?: number;
  /**
   * Optional tiered referral rules. When non-empty they override the flat
   * `referralPercent` for the resolved bracket.
   */
  referralTiers?: ReferralTier[];
}

export interface EcommerceFeeResult {
  /** Selling price used for fee calculations. */
  sellingPrice: number;
  /** Revenue excluding tax. */
  netRevenue: number;
  /** Tax / VAT amount implied by the selling price. */
  taxAmount: number;
  /** Selling price minus the promotional discount. */
  effectivePrice: number;
  /** Discount amount removed from the selling price. */
  discountAmount: number;
  /** Referral + payment + fixed fees (charged on the discounted price). */
  totalFees: number;
  /** Effective referral percentage after tier resolution. */
  referralPercentApplied: number;
  /** Expected cost of returns: return rate × (shipping + handling). */
  expectedReturnCost: number;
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
  /** Net profit minus the expected return cost — a conservative payout view. */
  returnAdjustedPayout: number;
}

/**
 * Resolve the referral percentage for a given price from tier rules.
 * Tiers are matched in order; the first tier whose `upTo` bound covers the
 * price wins. Tiers without `upTo` act as the open-ended fallback. Returns
 * the flat fallback when no tiers are supplied.
 */
export function referralPercentForPrice(
  tiers: ReferralTier[] | undefined,
  price: number,
  fallbackPercent: number,
): number {
  if (!tiers || tiers.length === 0) return fallbackPercent;
  const sorted = [...tiers].sort((a, b) => {
    const au = a.upTo ?? Number.POSITIVE_INFINITY;
    const bu = b.upTo ?? Number.POSITIVE_INFINITY;
    return au - bu;
  });
  for (const tier of sorted) {
    if (tier.upTo == null || price <= tier.upTo) {
      return clampNonNegative(tier.percent);
    }
  }
  return clampNonNegative(sorted[sorted.length - 1]?.percent ?? fallbackPercent);
}

/** Build a single open-ended tier — used when switching a preset to tiers. */
export function singleTierFromPercent(percent: number, id = "tier-1"): ReferralTier {
  return { id, percent: clampNonNegative(percent) };
}

export function calculateEcommerceFees(
  input: EcommerceFeeInput,
): EcommerceFeeResult {
  const sellingPrice = clampNonNegative(input.sellingPrice);
  const taxRate = clampNonNegative(input.taxRatePercent) / 100;
  const paymentRate = clampNonNegative(input.paymentPercent) / 100;
  const fixedFee = clampNonNegative(input.fixedFee);
  const productCost = clampNonNegative(input.productCost);
  const shippingCost = clampNonNegative(input.shippingCost);
  const packagingCost = clampNonNegative(input.packagingCost);
  const adSpend = clampNonNegative(input.adSpend);
  const discountRate = clampNonNegative(input.discountPercent ?? 0) / 100;
  const returnRate = clampNonNegative(input.returnRatePercent ?? 0) / 100;
  const returnShippingCost = clampNonNegative(input.returnShippingCost ?? 0);
  const returnHandlingCost = clampNonNegative(input.returnHandlingCost ?? 0);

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

  const referralPercentApplied = referralPercentForPrice(
    input.referralTiers,
    effectivePrice,
    clampNonNegative(input.referralPercent),
  );
  const referralRate = referralPercentApplied / 100;

  const totalFees =
    effectivePrice * referralRate + effectivePrice * paymentRate + fixedFee;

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

  // Expected return cost assumes one unit per order at the given return rate.
  const expectedReturnCost =
    returnRate * (returnShippingCost + returnHandlingCost);

  const returnAdjustedPayout = netProfit - expectedReturnCost;

  return {
    sellingPrice: round(sellingPrice),
    netRevenue: round(netRevenue),
    taxAmount: round(taxAmount),
    effectivePrice: round(effectivePrice),
    discountAmount: round(discountAmount),
    totalFees: round(totalFees),
    referralPercentApplied: round(referralPercentApplied),
    expectedReturnCost: round(expectedReturnCost),
    totalCost: round(totalCost),
    netProfit: round(netProfit),
    netMarginPercent:
      netMarginPercent == null ? null : round(netMarginPercent),
    profitBeforeAdSpend: round(profitBeforeAdSpend),
    breakEvenRoas: breakEvenRoas == null ? null : round(breakEvenRoas, 2),
    feeRatePercent: round(feeRatePercent),
    returnAdjustedPayout: round(returnAdjustedPayout),
  };
}
