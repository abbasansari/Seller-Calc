import { type Metadata } from "next";

import { SITE_NAME, SITE_URL } from "@/lib/site";

import DimensionalWeightCalculator from "./calculator";

const PAGE_TITLE = "Free Dimensional Weight & Shipping Calculator";
const PAGE_DESCRIPTION =
  "Free dimensional weight calculator: estimate billable shipping weight with custom volumetric divisors and billing increments for USPS, UPS, FedEx and DHL in imperial or metric units. Browser-based, no uploads.";
const PAGE_URL = "/tools/dimensional-weight-calculator";

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  metadataBase: new URL(SITE_URL),
  openGraph: {
    title: `${PAGE_TITLE} | ${SITE_NAME}`,
    description: PAGE_DESCRIPTION,
    type: "website",
    url: PAGE_URL,
    locale: "en_US",
  },
  alternates: { canonical: PAGE_URL },
};

const BREADCRUMB_JSONLD = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
    { "@type": "ListItem", position: 2, name: PAGE_TITLE, item: `${SITE_URL}${PAGE_URL}` },
  ],
};

export default function DimensionalWeightCalculatorPage() {
  return (
    <>
      <DimensionalWeightCalculator />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(BREADCRUMB_JSONLD) }}
      />
    </>
  );
}
