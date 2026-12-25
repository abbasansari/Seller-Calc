import { type Metadata } from "next";
import Link from "next/link";

import { SITE_NAME, SITE_URL } from "../../lib/site";
import { PrivacyChoices } from "../../components/privacy-choices";
import { ConsentChoices } from "../../components/consent-choices";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `How ${SITE_NAME} handles data: everything runs in your browser, nothing is collected, sold or shared. Optional local storage and advertising/analytics consent details.`,
  metadataBase: new URL(SITE_URL),
  openGraph: {
    title: "Privacy Policy · SellerCalc",
    description: "SellerCalc processes everything in your browser. No accounts, no tracking by default, no data sales.",
    type: "website",
    url: "/privacy-policy",
    locale: "en_US",
  },
  alternates: { canonical: "/privacy-policy" },
};

const LAST_UPDATED = "December 25, 2026";

export default function PrivacyPolicyPage() {
  return (
    <div className="flex flex-col flex-1">
      <section className="py-12 md:py-16 border-b border-border" style={{ backgroundColor: "var(--background)" }}>
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight" style={{ "color": "var(--foreground)" }}>
            Privacy Policy
          </h1>
          <p className="mt-3 text-sm" style={{ "color": "var(--muted)" }}>
            Last updated: {LAST_UPDATED}
          </p>
        </div>
      </section>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 md:py-16 space-y-10">
        <section>
          <h2 className="text-xl font-semibold mb-3" style={{ "color": "var(--foreground)" }}>The short version</h2>
          <p className="text-sm leading-relaxed" style={{ "color": "var(--muted)" }}>
            {SITE_NAME} runs entirely in your browser. We do not operate user accounts, we do not
            collect the numbers you type into our tools, and we do not sell personal information.
            Advertising and analytics storage are <strong>denied by default</strong> under Google
            Consent Mode v2 until you consent (EEA/UK/Switzerland) or until non-personalized ads
            are enabled for other regions.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3" style={{ "color": "var(--foreground)" }}>What we collect</h2>
          <ul className="list-disc pl-5 space-y-2 text-sm" style={{ "color": "var(--muted)" }}>
            <li><strong>Nothing you enter into tools.</strong> All calculations happen locally; inputs are never transmitted.</li>
            <li><strong>Standard server logs.</strong> Like any website, our hosting provider may log IP addresses and request metadata for security and operations. We do not combine these with tool inputs (there are none on our servers).</li>
            <li><strong>Local storage (optional).</strong> The UTM builder can save generated URLs and the compliance checklist can remember checked items — both in your browser&apos;s localStorage only, on your device.</li>
            <li><strong>Consent preferences.</strong> Your consent choices (below) are stored locally and, where a certified CMP is used, with that CMP provider.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3" style={{ "color": "var(--foreground)" }}>Advertising &amp; analytics (Consent Mode v2)</h2>
          <p className="text-sm leading-relaxed" style={{ "color": "var(--muted)" }}>
            If advertising is enabled, Google AdSense may use cookies or similar technologies to
            serve and measure ads. Under Google Consent Mode v2, <code>ad_storage</code>,{" "}
            <code>analytics_storage</code>, <code>ad_user_data</code> and{" "}
            <code>ad_personalization</code> are set to <strong>denied</strong> by default. For users
            in the EEA, UK and Switzerland, a Google-certified IAB TCF v2.3 CMP must collect consent
            before any storage is granted. See <a href="#consent" className="underline underline-offset-4 hover:underline">Consent Choices</a>{" "}
            below for the current placeholder control.
          </p>
        </section>

        <PrivacyChoices />

        <ConsentChoices />

        <section>
          <h2 className="text-xl font-semibold mb-3" style={{ "color": "var(--foreground)" }}>Children</h2>
          <p className="text-sm leading-relaxed" style={{ "color": "var(--muted)" }}>
            {SITE_NAME} is a business tool not directed at children under 13 (or the applicable age
            in your jurisdiction). We do not knowingly collect personal information from children.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3" style={{ "color": "var(--foreground)" }}>Changes</h2>
          <p className="text-sm leading-relaxed" style={{ "color": "var(--muted)" }}>
            If this policy changes, the updated version will be posted on this page with a new
            &quot;last updated&quot; date. Continued use of the site after changes means you accept
            the updated policy.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3" style={{ "color": "var(--foreground)" }}>Contact</h2>
          <p className="text-sm leading-relaxed" style={{ "color": "var(--muted)" }}>
            Privacy questions:{" "}
            <Link href="/contact" className="underline underline-offset-4 hover:underline">contact us</Link>.
          </p>
        </section>

        <p className="text-xs border-t border-border pt-6" style={{ "color": "var(--muted)" }}>
          This policy is a template for a client-side-only website. Before launch, have it reviewed
          for your specific jurisdictions, advertising setup and data practices.
        </p>
      </div>
    </div>
  );
}
