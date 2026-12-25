import type { Currency } from "./format";
import type { ReferralTier } from "./ecommerce-fees";

/**
 * Central, editable data source for all tool defaults.
 * Every fee, tax rate and carrier divisor below is an editable default —
 * users can override them in the UI. Update this file to refresh the baseline.
 */
export const DATA_LAST_UPDATED = "2026-12-23";

export type UnitSystem = "imperial" | "metric";

/* ------------------------------------------------------------------ */
/* Marketplace fee presets                                            */
/* ------------------------------------------------------------------ */

export interface MarketplaceFeePreset {
  id: string;
  name: string;
  category: "marketplace" | "self-hosted";
  /** Marketplace / referral commission as a % of selling price. */
  referralPercent: number;
  /** Payment processing as a % of selling price. */
  paymentPercent: number;
  /** Fixed per-transaction fee, per currency. */
  fixedFee: Record<Currency, number>;
  /**
   * Optional price-bracketed referral rules. When present they override the
   * flat `referralPercent` in the calculator; brackets are editable defaults.
   */
  referralTiers?: ReferralTier[];
  notes: string;
}

export const MARKETPLACE_PRESETS: MarketplaceFeePreset[] = [
  {
    id: "etsy",
    name: "Etsy",
    category: "marketplace",
    referralPercent: 6.5,
    paymentPercent: 3,
    fixedFee: { USD: 0.25, GBP: 0.2, EUR: 0.3 },
    notes:
      "≈6.5% transaction fee + ≈3% payment processing + a fixed processing fee. Listing ($0.20) and offsite ad fees are not included.",
  },
  {
    id: "shopify",
    name: "Shopify",
    category: "self-hosted",
    referralPercent: 0,
    paymentPercent: 2.9,
    fixedFee: { USD: 0.3, GBP: 0.25, EUR: 0.25 },
    notes:
      "No marketplace commission on the Basic plan. Payment processing ≈2.9% + fixed fee (varies by plan and country). Monthly subscription cost is not included.",
  },
  {
    id: "amazon-fbm",
    name: "Amazon FBM",
    category: "marketplace",
    referralPercent: 15,
    paymentPercent: 0,
    fixedFee: { USD: 0, GBP: 0, EUR: 0 },
    referralTiers: [
      { id: "amazon-fbm-t1", upTo: 25, percent: 15 },
      { id: "amazon-fbm-t2", upTo: 100, percent: 12 },
      { id: "amazon-fbm-t3", percent: 8 },
    ],
    notes:
      "Fulfilled by Merchant: referral fee varies by price band (≈15% / 12% / 8% brackets shown — editable). You ship, so add shipping and packaging cost separately.",
  },
  {
    id: "amazon-fba",
    name: "Amazon FBA",
    category: "marketplace",
    referralPercent: 15,
    paymentPercent: 0,
    fixedFee: { USD: 3.5, GBP: 2.75, EUR: 3.25 },
    referralTiers: [
      { id: "amazon-fba-t1", upTo: 35, percent: 15 },
      { id: "amazon-fba-t2", upTo: 150, percent: 12 },
      { id: "amazon-fba-t3", percent: 8 },
    ],
    notes:
      "Fulfilled by Amazon: bracketed referral fee (editable) + a fulfilment fee. The fulfilment fee is approximated here as a flat fixed fee; real fees scale with size/weight.",
  },
];

export const DEFAULT_MARKETPLACE_ID = "etsy";

/* ------------------------------------------------------------------ */
/* Tax presets                                                        */
/* ------------------------------------------------------------------ */

export interface TaxPreset {
  id: string;
  region: string;
  currency: Currency;
  defaultRatePercent: number;
  taxLabel: string;
  /** Whether displayed selling prices normally include tax in this market. */
  defaultIncluded: boolean;
}

export const TAX_PRESETS: TaxPreset[] = [
  {
    id: "us",
    region: "United States (indicative)",
    currency: "USD",
    defaultRatePercent: 0,
    taxLabel: "Sales Tax",
    defaultIncluded: false,
  },
  {
    id: "uk",
    region: "United Kingdom",
    currency: "GBP",
    defaultRatePercent: 20,
    taxLabel: "VAT",
    defaultIncluded: true,
  },
  {
    id: "de",
    region: "Germany (indicative)",
    currency: "EUR",
    defaultRatePercent: 19,
    taxLabel: "VAT",
    defaultIncluded: true,
  },
];

/* ------------------------------------------------------------------ */
/* Carrier dimensional-weight presets                                 */
/* ------------------------------------------------------------------ */

export interface CarrierPreset {
  id: string;
  name: string;
  unitSystem: UnitSystem;
  /** Volumetric divisor applied to Length × Width × Height. */
  divisor: number;
  /** Billing increment in the weight unit (e.g. 1 lb or 0.5 kg). */
  increment: number;
  notes: string;
}

export const CARRIER_PRESETS: CarrierPreset[] = [
  {
    id: "us-domestic-139",
    name: "USPS / UPS / FedEx (US domestic)",
    unitSystem: "imperial",
    divisor: 139,
    increment: 1,
    notes: "L×W×H in inches ÷ 139 = lb. Billed in 1 lb increments.",
  },
  {
    id: "intl-inches-166",
    name: "UPS / FedEx (some international services, in)",
    unitSystem: "imperial",
    divisor: 166,
    increment: 1,
    notes: "Some international services use a 166 divisor (in³ ÷ 166 = lb).",
  },
  {
    id: "dhl-express-cm",
    name: "DHL Express (cm / kg)",
    unitSystem: "metric",
    divisor: 5000,
    increment: 0.5,
    notes: "L×W×H in cm ÷ 5000 = kg. Billed in 0.5 kg increments.",
  },
  {
    id: "intl-cm-6000",
    name: "Generic international air freight (cm / kg)",
    unitSystem: "metric",
    divisor: 6000,
    increment: 0.5,
    notes: "Air-freight style 6000 divisor (cm³ ÷ 6000 = kg).",
  },
  {
    id: "custom",
    name: "Custom (enter your own)",
    unitSystem: "imperial",
    divisor: 139,
    increment: 1,
    notes:
      "Enter any volumetric divisor and billing increment below to match your carrier's rate card — you are not locked to a preset.",
  },
];

export const DEFAULT_CARRIER_ID = "us-domestic-139";
