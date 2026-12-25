"use client";

import { useEffect } from "react";
import Script from "next/script";

import { CONSENT_STORAGE_KEY } from "../lib/analytics";

const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? "";

/**
 * GA4 loader. Renders nothing until NEXT_PUBLIC_GA_ID is configured, so the
 * site ships analytics-free by default.
 *
 * Consent: the root layout already pushes Google Consent Mode v2 defaults
 * (denied) before any tag loads. On mount we re-apply any stored user choice
 * (`sellercalc_consent_v2`) via gtag('consent','update', ...) so grants and
 * withdrawals take effect for returning visitors. The gtag.js library itself
 * is loaded at most once (Next.js Script dedupes by src/id).
 */
export function GoogleAnalytics() {
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
      if (!raw || typeof window.gtag !== "function") return;
      const stored = JSON.parse(raw) as Record<string, unknown>;
      if (stored && typeof stored === "object") {
        window.gtag("consent", "update", stored);
      }
    } catch {
      // Malformed consent payload — ignore; defaults remain in effect.
    }
  }, []);

  if (!GA_ID) return null;

  return (
    <>
      <Script
        id="ga4-init"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());`,
        }}
      />
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`}
        strategy="afterInteractive"
      />
      <Script
        id="ga4-config"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `gtag('config', ${JSON.stringify(GA_ID)});`,
        }}
      />
    </>
  );
}
