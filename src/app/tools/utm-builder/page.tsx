import { type Metadata } from "next";

import { SITE_NAME, SITE_URL } from "@/lib/site";

import UtmBuilder from "./calculator";

const PAGE_TITLE = "Free UTM Builder & Campaign URL Generator";
const PAGE_DESCRIPTION =
  "Free UTM builder and validator: generate campaign-tagged URLs for Google Analytics 4, with channel presets, lowercase normalization, validation warnings and CSV/JSON history export. Runs entirely in your browser.";
const PAGE_URL = "/tools/utm-builder";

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

export default function UtmBuilderPage() {
  return (
    <>
      <UtmBuilder />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(BREADCRUMB_JSONLD) }}
      />
    </>
  );
}
