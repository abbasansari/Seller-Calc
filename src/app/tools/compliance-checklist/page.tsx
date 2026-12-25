import { type Metadata } from "next";

import { SITE_URL } from "@/lib/site";

import ComplianceChecklist from "./calculator";

export const metadata: Metadata = {
  title: "Compliance & Policy Checklist · SellerCalc",
  description:
    "Generate region-specific compliance checklists for store launch, GDPR/UK-GDPR readiness and checkout tax display for US, UK and EU sellers. Informational only — not legal advice.",
  metadataBase: new URL(SITE_URL),
  openGraph: {
    title: "Compliance & Policy Checklist · SellerCalc",
    description: "Region-specific compliance checklists for US, UK and EU e-commerce sellers with Markdown export.",
    type: "website",
    url: "/tools/compliance-checklist",
    locale: "en_US",
  },
  alternates: { canonical: "/tools/compliance-checklist" },
};

export default function ComplianceChecklistPage() {
  return <ComplianceChecklist />;
}
