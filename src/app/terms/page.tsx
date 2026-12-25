import { type Metadata } from "next";
import Link from "next/link";

import { SITE_NAME, SITE_URL } from "../../lib/site";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: `Terms governing use of ${SITE_NAME} free browser-based e-commerce tools. Informational estimates only — not financial, tax or legal advice.`,
  metadataBase: new URL(SITE_URL),
  openGraph: {
    title: "Terms of Service · SellerCalc",
    description: "Terms for using SellerCalc's free browser-based tools.",
    type: "website",
    url: "/terms",
    locale: "en_US",
  },
  alternates: { canonical: "/terms" },
};

const LAST_UPDATED = "December 25, 2026";

export default function TermsPage() {
  return (
    <div className="flex flex-col flex-1">
      <section className="py-12 md:py-16 border-b border-border" style={{ backgroundColor: "var(--background)" }}>
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight" style={{ "color": "var(--foreground)" }}>
            Terms of Service
          </h1>
          <p className="mt-3 text-sm" style={{ "color": "var(--muted)" }}>
            Last updated: {LAST_UPDATED}
          </p>
        </div>
      </section>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 md:py-16 space-y-10">
        <section>
          <h2 className="text-xl font-semibold mb-3" style={{ "color": "var(--foreground)" }}>Acceptance</h2>
          <p className="text-sm leading-relaxed" style={{ "color": "var(--muted)" }}>
            By using {SITE_NAME} you agree to these terms. If you do not agree, please do not use the
            site. These terms apply to all tools and content on the site.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3" style={{ "color": "var(--foreground)" }}>What the tools are — and are not</h2>
          <p className="text-sm leading-relaxed" style={{ "color": "var(--muted)" }}>
            {SITE_NAME} provides free calculators, builders and checklists for e-commerce operations.
            All outputs are <strong>estimates and informational aids</strong>. They are not financial,
            tax, legal or accounting advice, and they are not a substitute for your marketplace&apos;s
            official rate card, a licensed tax professional, or an attorney. Marketplace fees, tax
            rules and carrier divisors change — verify before relying on any figure.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3" style={{ "color": "var(--foreground)" }}>Acceptable use</h2>
          <ul className="list-disc pl-5 space-y-2 text-sm" style={{ "color": "var(--muted)" }}>
            <li>Use the tools for lawful purposes only.</li>
            <li>Do not scrape, overload or attempt to disrupt the site.</li>
            <li>Do not misrepresent tool output as professional advice to third parties.</li>
            <li>Compliance checklists are informational; you remain responsible for your own legal compliance.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3" style={{ "color": "var(--foreground)" }}>Intellectual property</h2>
          <p className="text-sm leading-relaxed" style={{ "color": "var(--muted)" }}>
            Site content, tool code and design are owned by {SITE_NAME} unless noted. You may use the
            tools freely for your own business; you may not republish substantial portions of the
            site or tools as your own product.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3" style={{ "color": "var(--foreground)" }}>Advertising</h2>
          <p className="text-sm leading-relaxed" style={{ "color": "var(--muted)" }}>
            The site may display third-party advertising (e.g. Google AdSense). Advertisers are
            responsible for their own content; advertising does not imply endorsement by {SITE_NAME}.
            Ad personalization is controlled by your consent choices — see{" "}
            <Link href="/privacy-policy#consent" className="underline underline-offset-4 hover:underline">Consent Choices</Link>.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3" style={{ "color": "var(--foreground)" }}>Disclaimer &amp; liability</h2>
          <p className="text-sm leading-relaxed" style={{ "color": "var(--muted)" }}>
            The site is provided &quot;as is&quot; without warranties of any kind. To the maximum extent
            permitted by law, {SITE_NAME} is not liable for any damages arising from use of, or
            reliance on, the tools&apos; output — including pricing, tax, shipping or compliance
            decisions made with their help.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3" style={{ "color": "var(--foreground)" }}>Changes</h2>
          <p className="text-sm leading-relaxed" style={{ "color": "var(--muted)" }}>
            We may update these terms from time to time. The current version is always on this page
            with its last-updated date.
          </p>
        </section>
      </div>
    </div>
  );
}
