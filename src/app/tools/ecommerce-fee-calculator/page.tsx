import { type Metadata } from "next";

import { DATA_LAST_UPDATED } from "@/lib/tools/presets";
import { SITE_URL } from "@/lib/site";

import EcommerceFeeCalculator from "./calculator";

export const metadata: Metadata = {
  title: "E-commerce Fee & Net Margin Calculator · SellerCalc",
  description:
    "Calculate marketplace fees, net profit and net margin for Etsy, Shopify, Amazon FBM and Amazon FBA in USD, GBP and EUR. Editable presets, data last updated " +
    DATA_LAST_UPDATED + ". 100% client-side.",
  metadataBase: new URL(SITE_URL),
  openGraph: {
    title: "E-commerce Fee & Net Margin Calculator · SellerCalc",
    description: "Calculate marketplace fees, net profit and margin for Etsy, Shopify, Amazon FBM/FBA in USD, GBP and EUR.",
    type: "website",
    url: "/tools/ecommerce-fee-calculator",
    locale: "en_US",
  },
  alternates: { canonical: "/tools/ecommerce-fee-calculator" },
};

export default function EcommerceFeeCalculatorPage() {
  return <EcommerceFeeCalculator />;
}
