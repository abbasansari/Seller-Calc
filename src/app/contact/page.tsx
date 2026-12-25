import { type Metadata } from "next";
import Link from "next/link";

import {
  CONTACT_EMAIL,
  CONTACT_EMAIL_HREF,
  CONTACT_PHONE,
  CONTACT_PHONE_HREF,
  SITE_NAME,
  SITE_URL,
} from "../../lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description: `Contact the ${SITE_NAME} team — report bugs, suggest tools, or flag outdated fee defaults and compliance rules.`,
  metadataBase: new URL(SITE_URL),
  openGraph: {
    title: "Contact SellerCalc",
    description: "Report bugs, suggest tools, or flag outdated defaults.",
    type: "website",
    url: "/contact",
    locale: "en_US",
  },
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <div className="flex flex-col flex-1">
      <section className="py-12 md:py-16 border-b border-border" style={{ backgroundColor: "var(--background)" }}>
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight" style={{ "color": "var(--foreground)" }}>
            Contact
          </h1>
          <p className="mt-4 text-base" style={{ "color": "var(--muted)" }}>
            Questions, bug reports and correction requests are welcome.
          </p>
        </div>
      </section>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 md:py-16 space-y-8">
        <section>
          <h2 className="text-xl font-semibold mb-3" style={{ "color": "var(--foreground)" }}>Get in touch</h2>
          <p className="text-sm leading-relaxed mb-4" style={{ "color": "var(--muted)" }}>
            You can reach us by email or phone for support, bug reports, feature suggestions or
            partnership inquiries — whichever is easier for you.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <a
              href={CONTACT_EMAIL_HREF}
              className="flex items-start gap-3 rounded-xl border border-border bg-white dark:bg-surface p-4 shadow-sm hover:border-primary transition-colors"
            >
              <span className="mt-0.5 text-lg leading-none" aria-hidden="true">✉️</span>
              <span className="min-w-0">
                <span className="block text-xs font-semibold uppercase tracking-wide" style={{ "color": "var(--muted)" }}>
                  Email
                </span>
                <span className="block text-sm font-medium break-all" style={{ "color": "var(--foreground)" }}>
                  {CONTACT_EMAIL}
                </span>
              </span>
            </a>
            <a
              href={CONTACT_PHONE_HREF}
              className="flex items-start gap-3 rounded-xl border border-border bg-white dark:bg-surface p-4 shadow-sm hover:border-primary transition-colors"
            >
              <span className="mt-0.5 text-lg leading-none" aria-hidden="true">📞</span>
              <span className="min-w-0">
                <span className="block text-xs font-semibold uppercase tracking-wide" style={{ "color": "var(--muted)" }}>
                  Phone
                </span>
                <span className="block text-sm font-medium" style={{ "color": "var(--foreground)" }}>
                  {CONTACT_PHONE}
                </span>
              </span>
            </a>
          </div>
          <p className="text-xs mt-3" style={{ "color": "var(--muted)" }}>
            We aim to reply within a few business days.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3" style={{ "color": "var(--foreground)" }}>What to send</h2>
          <ul className="list-disc pl-5 space-y-2 text-sm" style={{ "color": "var(--muted)" }}>
            <li><strong>Bug reports:</strong> the tool page, what you entered, what you expected, what happened.</li>
            <li><strong>Outdated defaults:</strong> marketplace fee changes, new carrier divisors, tax-rate updates — include a link to the official source.</li>
            <li><strong>Tool suggestions:</strong> the calculation or workflow you wish existed.</li>
            <li><strong>Compliance corrections:</strong> rules that are wrong, missing or no longer current for a region.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3" style={{ "color": "var(--foreground)" }}>Please don&apos;t send</h2>
          <p className="text-sm leading-relaxed" style={{ "color": "var(--muted)" }}>
            Because our tools run entirely in your browser, we never see your inputs — there is
            nothing to upload. Please don&apos;t email spreadsheets of customer data or order
            information; we have no use for it and cannot accept it securely.
          </p>
        </section>

        <p className="text-sm" style={{ "color": "var(--muted)" }}>
          Looking for legal or tax advice? Our tools and checklists are informational only — see{" "}
          <Link href="/editorial-methodology" className="underline underline-offset-4 hover:underline">Editorial Methodology</Link>{" "}
          for what our figures do and don&apos;t cover.
        </p>
      </div>
    </div>
  );
}
