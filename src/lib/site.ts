export type Currency = "USD" | "GBP" | "EUR";

export const SITE_NAME = "SellerCalc";
export const SITE_DESCRIPTION =
  "Free niche operations and generator tools for e-commerce sellers in the US, UK and EU. " +
  "Fee calculators, shipping estimators, UTM builders and compliance checklists — all processed in your browser.";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://sellercalc.example.com";

export interface ToolMeta {
  slug: string;
  name: string;
  short: string;
  description: string;
  href: string;
  icon: string;
}

export const TOOLS: ToolMeta[] = [
  {
    slug: "ecommerce-fee-calculator",
    name: "E-commerce Fee & Net Margin Calculator",
    short: "Fee & Margin",
    description:
      "Calculate marketplace fees, net profit and margin for Etsy, Shopify and Amazon FBM/FBA in USD, GBP and EUR.",
    href: "/tools/ecommerce-fee-calculator",
    icon: "💰",
  },
  {
    slug: "dimensional-weight-calculator",
    name: "Dimensional Weight & Shipping Estimator",
    short: "Shipping",
    description:
      "Estimate billable weight from parcel dimensions using carrier divisors in imperial or metric units.",
    href: "/tools/dimensional-weight-calculator",
    icon: "📦",
  },
  {
    slug: "utm-builder",
    name: "UTM Campaign URL Builder & Validator",
    short: "UTM Builder",
    description:
      "Build campaign-tagged URLs, validate required UTM parameters and export your history to CSV or JSON.",
    href: "/tools/utm-builder",
    icon: "🔗",
  },
  {
    slug: "compliance-checklist",
    name: "Compliance & Policy Checklist",
    short: "Compliance",
    description:
      "Generate region-specific compliance checklists for store launch, GDPR/UK-GDPR readiness and checkout tax display.",
    href: "/tools/compliance-checklist",
    icon: "🛡️",
  },
];

export const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/#tools", label: "Tools" },
  { href: "/editorial-methodology", label: "Methodology" },
  { href: "/about", label: "About" },
];

/* Direct contact details — single source of truth for the Contact page. */
export const CONTACT_EMAIL = "abbasaliabid777@gmail.com";
export const CONTACT_PHONE = "+923334137679";
export const CONTACT_EMAIL_HREF = `mailto:${CONTACT_EMAIL}`;
export const CONTACT_PHONE_HREF = `tel:${CONTACT_PHONE.replace(/[^+\d]/g, "")}`;

/* Mobile slide-over drawer navigation: primary tool links with short
   titles + helper subtitles, and secondary site links. */
export interface MobileToolLink {
  href: string;
  title: string;
  subtitle: string;
  icon: string;
}

export const MOBILE_TOOL_LINKS: MobileToolLink[] = TOOLS.map((t) => ({
  href: t.href,
  title:
    t.slug === "ecommerce-fee-calculator"
      ? "Fee & Margin Calculator"
      : t.slug === "dimensional-weight-calculator"
        ? "Dimensional Weight Estimator"
        : t.slug === "utm-builder"
          ? "UTM Campaign Builder"
          : "Compliance Checklist",
  subtitle:
    t.slug === "ecommerce-fee-calculator"
      ? "Fees, net profit, margin & ROAS"
      : t.slug === "dimensional-weight-calculator"
        ? "Billable weight & shipping cost"
        : t.slug === "utm-builder"
          ? "Tagged URLs, validated & exportable"
          : "Region-specific launch checklists",
  icon: t.icon,
}));

/* Secondary links shown below the Tools section in the mobile drawer.
   `/methodology` redirects to `/editorial-methodology` (see next.config.ts). */
export const MOBILE_NAV_LINKS = [
  { href: "/methodology", label: "Methodology" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export const FOOTER_PRIMARY_LINKS = [
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy-policy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms" },
  { href: "/editorial-methodology", label: "Editorial Methodology" },
];

export const FOOTER_PRIVACY_LINKS = [
  { href: "/privacy-policy#privacy-choices", label: "Your Privacy Choices (US)" },
  { href: "/privacy-policy#consent", label: "Consent Choices (EEA/UK)" },
];

export const COPYRIGHT_YEAR = new Date().getFullYear();
