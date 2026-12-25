import { type Metadata } from "next";

import { SITE_NAME, SITE_URL } from "@/lib/site";

import ComplianceChecklist from "./calculator";

const PAGE_TITLE = "E-commerce Compliance Checklist for US, UK & EU";
const PAGE_DESCRIPTION =
  "Free compliance checklist for e-commerce sellers: region-specific rules for store launch, GDPR/UK-GDPR readiness and checkout tax display across the US, UK and EU. Informational only — not legal advice.";
const PAGE_URL = "/tools/compliance-checklist";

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

export default function ComplianceChecklistPage() {
  return (
    <>
      <ComplianceChecklist />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(BREADCRUMB_JSONLD) }}
      />
    </>
  );
}
