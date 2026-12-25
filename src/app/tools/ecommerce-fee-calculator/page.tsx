import { type Metadata } from "next";

import { SITE_NAME, SITE_URL } from "@/lib/site";

import EcommerceFeeCalculator from "./calculator";

const PAGE_TITLE = "Free E-commerce Fee & Profit Calculator";
const PAGE_DESCRIPTION =
  "Free e-commerce fee calculator: estimate Etsy, Amazon and Shopify fees, net profit, margin and break-even ROAS in USD, GBP and EUR. Private, browser-based tools for US, UK and EU markets.";
const PAGE_URL = "/tools/ecommerce-fee-calculator";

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

export default function EcommerceFeeCalculatorPage() {
  return (
    <>
      <EcommerceFeeCalculator />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(BREADCRUMB_JSONLD) }}
      />
    </>
  );
}
