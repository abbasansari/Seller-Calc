/**
 * Privacy-first GA4 event helper.
 *
 * Events are only sent when `window.gtag` exists (i.e. the GA4 loader in
 * GoogleAnalytics has run and NEXT_PUBLIC_GA_ID is configured). Google
 * Consent Mode v2 — initialised with denied defaults in the root layout —
 * governs cookies/identifiers, so events fired while consent is denied are
 * cookieless modelling pings only.
 *
 * An explicit withdrawal stored by the consent UI (`sellercalc_consent_v2`
 * with analytics_storage: "denied") suppresses events entirely.
 *
 * NEVER pass URLs, user inputs, calculation values or any personal data —
 * only low-cardinality labels like tool_name / currency.
 */

export const CONSENT_STORAGE_KEY = "sellercalc_consent_v2";

type GtagFn = (...args: unknown[]) => void;

declare global {
  interface Window {
    gtag?: GtagFn;
    dataLayer?: unknown[];
  }
}

function analyticsConsentDenied(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return false; // No explicit choice — Consent Mode defaults apply.
    const parsed = JSON.parse(raw) as { analytics_storage?: string } | null;
    return parsed?.analytics_storage === "denied";
  } catch {
    return false;
  }
}

export function trackEvent(
  name: string,
  params?: Record<string, string | number | boolean>,
): void {
  if (typeof window === "undefined") return;
  if (analyticsConsentDenied()) return;
  if (typeof window.gtag !== "function") return;
  window.gtag("event", name, params ?? {});
}
