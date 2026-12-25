import { type Metadata } from "next";

import { SITE_URL } from "@/lib/site";

import UtmBuilder from "./calculator";

export const metadata: Metadata = {
  title: "UTM Campaign URL Builder & Validator · SellerCalc",
  description:
    "Build campaign-tagged URLs, validate required UTM parameters (source, medium, campaign) and export your history to CSV or JSON. 100% client-side.",
  metadataBase: new URL(SITE_URL),
  openGraph: {
    title: "UTM Campaign URL Builder & Validator · SellerCalc",
    description: "Build and validate UTM-tagged campaign URLs with CSV/JSON history export. Runs entirely in your browser.",
    type: "website",
    url: "/tools/utm-builder",
    locale: "en_US",
  },
  alternates: { canonical: "/tools/utm-builder" },
};

export default function UtmBuilderPage() {
  return <UtmBuilder />;
}
