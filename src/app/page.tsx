import type { Metadata } from "next";
import Link from "next/link";
import { DollarSign, Package, Link as LinkIcon, ShieldCheck } from "lucide-react";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, TOOLS } from "../lib/site";

export const metadata: Metadata = {
  title: { absolute: "SellerCalc – Free E-commerce Calculators & Seller Tools" },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    title: "SellerCalc – Free E-commerce Calculators & Seller Tools",
    description: SITE_DESCRIPTION,
    url: "/",
  },
};

const HOME_JSONLD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: { "@type": "ImageObject", url: `${SITE_URL}/logo.png` },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: SITE_NAME,
      url: SITE_URL,
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
  ],
};

const TOOL_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  "💰": DollarSign,
  "📦": Package,
  "🔗": LinkIcon,
  "🛡️": ShieldCheck,
};

export default function Home() {
  return (
    <div className="flex flex-col flex-1">
      {/* Hero */}
      <section
        className="py-16 md:py-24 overflow-hidden relative"
        style={{ backgroundColor: "var(--surface)" }}
      >
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span
              className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium"
              style={{ color: "var(--muted)" }}
            >
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: "var(--accent)" }}
              />
              Free · Client-side · No accounts
            </span>
            <h1
              className="mt-6 text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight"
              style={{ "color": "var(--foreground)" }}
            >
              Free tools for niche e-commerce operations
            </h1>
            <p
              className="mt-6 text-lg leading-relaxed"
              style={{ "color": "var(--muted)" }}
            >
              Calculate fees and margins, estimate shipping weight, build UTM
              campaign URLs and run compliance checks — all processed locally in
              your browser for the US, UK and EU markets.
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Link
                href="/tools/ecommerce-fee-calculator"
                className="inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 font-medium bg-primary text-primary-foreground shadow-sm hover:bg-primary-hover transition-all duration-200 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <DollarSign className="h-5 w-5" aria-hidden="true" />
                E-commerce Fee Calculator
              </Link>
              <Link
                href="/tools/dimensional-weight-calculator"
                className="inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 font-medium border border-border hover:bg-surface-2 transition-all duration-200 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                style={{ "color": "var(--foreground)" }}
              >
                <Package className="h-5 w-5" aria-hidden="true" />
                Shipping Estimator
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Tools */}
      <section id="tools" className="py-16 md:py-24">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight mb-10" style={{ "color": "var(--foreground)" }}>
            Tools
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {TOOLS.map((tool) => {
              const Icon = TOOL_ICONS[tool.icon] ?? LinkIcon;
              return (
                <Link
                  key={tool.slug}
                  href={tool.href}
                  className="rounded-2xl border border-border bg-white dark:bg-surface p-6 shadow-sm hover:border-primary hover:shadow-md transition-all duration-200 hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 group"
                  style={{ "color": "var(--foreground)" }}
                >
                  <span className="inline-flex items-center justify-center h-12 w-12 rounded-xl bg-surface-2 mb-4" aria-hidden="true">
                    <Icon className="h-6 w-6" />
                  </span>
                  <h3 className="text-lg font-semibold mb-2" style={{ "color": "var(--foreground)" }}>
                    {tool.name}
                  </h3>
                  <p className="text-sm leading-relaxed mb-6 line-clamp-3" style={{ "color": "var(--muted)" }}>
                    {tool.description}
                  </p>
                  <span className="text-xs font-medium text-primary underline-offset-4 hover:underline">
                    Open →
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Privacy CTA */}
      <section
        className="py-16"
        style={{ backgroundColor: "var(--surface-2)" }}
      >
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-border bg-white dark:bg-surface p-8 text-center md:text-left md:px-10 shadow-sm transition-colors">
            <h3 className="text-lg font-semibold mb-2" style={{ "color": "var(--foreground)" }}>
              Everything runs in your browser
            </h3>
            <p className="text-sm leading-relaxed mb-6" style={{ "color": "var(--muted)" }}>
              No data is sent to a server. Optional local history is stored in
              your browser only. For privacy choices see
              <Link
                href="/privacy-policy"
                className="underline underline-offset-4 hover:underline font-medium"
              >
                Privacy Policy
              </Link>
              and
              <Link
                href="/privacy-policy#privacy-choices"
                className="underline underline-offset-4 hover:underline font-medium"
              >
                Your Privacy Choices
              </Link>
              .
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/about" className="text-sm font-medium underline underline-offset-4 hover:underline">
                About
              </Link>
              <Link href="/contact" className="text-sm font-medium underline underline-offset-4 hover:underline">
                Contact
              </Link>
              <Link href="/terms" className="text-sm font-medium underline underline-offset-4 hover:underline">
                Terms
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Structured data: Organization + WebSite */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(HOME_JSONLD) }}
      />
    </div>
  );
}