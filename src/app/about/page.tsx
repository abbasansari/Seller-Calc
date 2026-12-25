import { type Metadata } from "next";
import Link from "next/link";

import { SITE_NAME, SITE_URL, TOOLS } from "../../lib/site";

export const metadata: Metadata = {
  title: "About SellerCalc",
  description:
    "SellerCalc is a free suite of browser-based operations tools for niche e-commerce sellers in the US, UK and EU — fee calculators, shipping estimators, UTM builders and compliance checklists.",
  metadataBase: new URL(SITE_URL),
  openGraph: {
    title: "About SellerCalc",
    description: "Free browser-based operations tools for e-commerce sellers. No accounts, no uploads — everything runs locally.",
    type: "website",
    url: "/about",
    locale: "en_US",
  },
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="flex flex-col flex-1">
      <section className="py-12 md:py-16 border-b border-border" style={{ backgroundColor: "var(--background)" }}>
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight" style={{ "color": "var(--foreground)" }}>
            About {SITE_NAME}
          </h1>
          <p className="mt-4 text-base" style={{ "color": "var(--muted)" }}>
            {SITE_NAME} is a free suite of operations tools for people who sell online —
            Etsy makers, Shopify store owners, Amazon FBA/FBM sellers and freelancers serving them.
          </p>
        </div>
      </section>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 md:py-16 space-y-10">
        <section>
          <h2 className="text-xl font-semibold mb-3" style={{ "color": "var(--foreground)" }}>What we do</h2>
          <p className="text-sm leading-relaxed" style={{ "color": "var(--muted)" }}>
            Running an online store means doing the same small calculations over and over:
            what will this sale actually net after marketplace fees? Will this parcel be billed
            by dimensional weight? Is this campaign URL tagged correctly? Does my store cover the
            compliance basics for the countries I sell into? {SITE_NAME} packages those answers
            into fast, free, browser-based tools.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3" style={{ "color": "var(--foreground)" }}>Privacy by design</h2>
          <p className="text-sm leading-relaxed" style={{ "color": "var(--muted)" }}>
            Every calculation runs locally in your browser. We do not ask for accounts, we do not
            upload your numbers, and we do not sell data. Optional features (like saved UTM URLs
            or checklist progress) are stored in your browser&apos;s local storage only — clear it
            any time and it is gone. See our{" "}
            <Link href="/privacy-policy" className="underline underline-offset-4 hover:underline">Privacy Policy</Link>{" "}
            and{" "}
            <Link href="/privacy-policy#privacy-choices" className="underline underline-offset-4 hover:underline">Your Privacy Choices</Link>.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3" style={{ "color": "var(--foreground)" }}>Our tools</h2>
          <ul className="space-y-3">
            {TOOLS.map((tool) => (
              <li key={tool.slug}>
                <Link href={tool.href} className="underline underline-offset-4 hover:underline">
                  {tool.name}
                </Link>
                <p className="text-sm" style={{ "color": "var(--muted)" }}>{tool.description}</p>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3" style={{ "color": "var(--foreground)" }}>Editorial standards</h2>
          <p className="text-sm leading-relaxed" style={{ "color": "var(--muted)" }}>
            Default rates, fees and divisors in our tools are editable assumptions reviewed on a
            published date — they are starting points, not gospel. Marketplace fees change, tax
            rules change, carrier divisors change. Always confirm figures against the official
            rate card or statute before you rely on them. Our{" "}
            <Link href="/editorial-methodology" className="underline underline-offset-4 hover:underline">Editorial Methodology</Link>{" "}
            explains how we source and date every default.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3" style={{ "color": "var(--foreground)" }}>Contact</h2>
          <p className="text-sm leading-relaxed" style={{ "color": "var(--muted)" }}>
            Found a bug, a stale fee default, or a tool you wish existed?{" "}
            <Link href="/contact" className="underline underline-offset-4 hover:underline">Get in touch</Link>.
          </p>
        </section>
      </div>
    </div>
  );
}
