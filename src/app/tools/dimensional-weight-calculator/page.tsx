import { type Metadata } from "next";

import { DATA_LAST_UPDATED } from "@/lib/tools/presets";
import { SITE_URL } from "@/lib/site";

import DimensionalWeightCalculator from "./calculator";

export const metadata: Metadata = {
  title: "Dimensional Weight & Shipping Estimator · SellerCalc",
  description:
    "Estimate billable weight from parcel dimensions using carrier divisors in imperial or metric units (USPS, UPS, FedEx, DHL). Editable presets, data last updated " +
    DATA_LAST_UPDATED + ". 100% client-side.",
  metadataBase: new URL(SITE_URL),
  openGraph: {
    title: "Dimensional Weight & Shipping Estimator · SellerCalc",
    description: "Estimate billable weight from parcel dimensions using carrier volumetric divisors in imperial or metric units.",
    type: "website",
    url: "/tools/dimensional-weight-calculator",
    locale: "en_US",
  },
  alternates: { canonical: "/tools/dimensional-weight-calculator" },
};

export default function DimensionalWeightCalculatorPage() {
  return <DimensionalWeightCalculator />;
}
