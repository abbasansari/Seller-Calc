import { type Metadata } from "next";
import Link from "next/link";

import { SITE_NAME, SITE_URL } from "../../lib/site";
import { DATA_LAST_UPDATED } from "../../lib/tools/presets";

export const metadata: Metadata = {
  title: "Editorial Methodology",
  description: `How ${SITE_NAME} sources, dates and maintains the default fees, tax rates, carrier divisors and compliance rules used across its tools.`,
  metadataBase: new URL(SITE_URL),
  openGraph: {
    title: "Editorial Methodology · SellerCalc",
    description: "How we source, date and maintain every default figure in SellerCalc's tools.",
    type: "website",
    url: "/editorial-methodology",
    locale: "en_US",
  },
  alternates: { canonical: "/editorial-methodology" },
};

export default function EditorialMethodologyPage() {
  return (
    <div className="flex flex-col flex-1">
      <section className="py-12 md:py-16 border-b border-border" style={{ backgroundColor: "var(--background)" }}>
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight" style={{ "color": "var(--foreground)" }}>
            Editorial Methodology
          </h1>
          <p className="mt-4 text-base" style={{ "color": "var(--muted)" }}>
            Every default figure in {SITE_NAME} — marketplace fees, tax rates, carrier divisors,
            compliance rules — is an editable assumption with a published review date. Here is how
            we choose and maintain them.
          </p>
        </div>
      </section>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 md:py-16 space-y-10">
        <section>
          <h2 className="text-xl font-semibold mb-3" style={{ "color": "var(--foreground)" }}>Defaults are starting points, not facts</h2>
          <p className="text-sm leading-relaxed" style={{ "color": "var(--muted)" }}>
            Real-world fees vary by plan, category, country, account history and promotions.
            Carrier divisors vary by service and lane. Tax rules vary by jurisdiction and product
            type. We therefore ship <strong>representative defaults</strong> — clearly labeled as
            editable — rather than pretending to know your exact rate. When you override a default,
            your value is what the tool uses.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3" style={{ "color": "var(--foreground)" }}>Sourcing</h2>
          <ul className="list-disc pl-5 space-y-2 text-sm" style={{ "color": "var(--muted)" }}>
            <li><strong>Marketplace fees:</strong> official seller/pricing pages of Etsy, Shopify and Amazon, cross-checked against seller documentation.</li>
            <li><strong>Tax rates:</strong> headline statutory rates (e.g. UK VAT 20%, German VAT 19%) used as indicative presets — not advice for any specific product or B2B scenario.</li>
            <li><strong>Carrier divisors:</strong> commonly published dimensional-weight divisors (139 in³/lb, 166 in³/lb, 5000 cm³/kg, 6000 cm³/kg) with service-level caveats.</li>
            <li><strong>Compliance rules:</strong> curated from official sources — FTC guides, GDPR/UK GDPR texts, state consumer-protection statutes — each rule carrying a reference.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3" style={{ "color": "var(--foreground)" }}>Review &amp; dating</h2>
          <p className="text-sm leading-relaxed" style={{ "color": "var(--muted)" }}>
            All defaults share a single review date — currently{" "}
            <strong>{DATA_LAST_UPDATED}</strong> — shown on every tool page. When we update a default,
            the date moves forward. If you spot a figure that has gone stale,{" "}
            <Link href="/contact" className="underline underline-offset-4 hover:underline">tell us</Link> and include
            the official source; corrections are prioritized.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3" style={{ "color": "var(--foreground)" }}>What we deliberately exclude</h2>
          <ul className="list-disc pl-5 space-y-2 text-sm" style={{ "color": "var(--muted)" }}>
            <li>Promotional or temporary fee waivers — they expire and would silently corrupt calculations.</li>
            <li>Account-specific negotiated rates — unknowable without your seller account.</li>
            <li>Dimensional weight surcharges, peak fees and residential-delivery fees — noted as caveats where relevant.</li>
            <li>Jurisdiction-specific tax edge cases (reduced rates, exemptions, OSS/IOSS mechanics) — flagged as &quot;indicative&quot; instead.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3" style={{ "color": "var(--foreground)" }}>Corrections &amp; disputes</h2>
          <p className="text-sm leading-relaxed" style={{ "color": "var(--muted)" }}>
            If a figure is wrong, we want to fix it. Email{" "}
            <Link href="/contact" className="underline underline-offset-4 hover:underline">the team</Link> with the tool,
            the field, the current default and a link to the authoritative source. Material changes are
            reflected in the review date and, where relevant, in the tool&apos;s worked examples.
          </p>
        </section>
      </div>
    </div>
  );
}
