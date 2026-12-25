export const CONSENT_KEY = "sellercalc_consent_v2";

export type Consent = {
  ad_storage: "granted" | "denied";
  analytics_storage: "granted" | "denied";
  ad_user_data: "granted" | "denied";
  ad_personalization: "granted" | "denied";
  wait_for_update?: number;
};

/* Consent Mode v2 defaults. Denied by default (placeholder) — a Google-certified
   IAB TCF v2.3 CMP for EEA/UK/Switzerland must later call
   `gtag("consent", "update", ...)` with `{ ad_storage: "granted", ... }` once
   the user has consented. For all other regions default "granted" as well. */
export const DEFAULT_CONSENT: Consent = {
  ad_storage: "denied",
  analytics_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
  wait_for_update: 500,
};

/* Whether the current user's locale/region requires consent. This is a
   placeholder — a real implementation uses the IAB TCF CMP to determine this.
   Check `navigator.userAgent` / IP-based geolocation for EEA/UK/Switzerland. */
function requiresConsent(): boolean {
  // TODO: integrate with a Google-certified IAB TCF v2.3 CMP
  return true;
}

export function hasStoredConsent(): boolean {
  if (typeof window === "undefined") return false;
  try { return window.localStorage.getItem(CONSENT_KEY) !== null; } catch { return false; }
}

export function getStoredConsent(): Consent | null {
  if (typeof window === "undefined") return null;
  try { return JSON.parse(window.localStorage.getItem(CONSENT_KEY) ?? "null"); } catch { return null; }
}

export function storeConsent(consent: Consent) {
  if (typeof window === "undefined") return;
  try { window.localStorage.setItem(CONSENT_KEY, JSON.stringify(consent)); } catch {}
}

export function applyConsentDefault(gtag: (cmd: "consent" | "update", kind: "default" | "update", consent: Consent) => void) {
  if (requiresConsent()) {
    gtag("consent", "default", DEFAULT_CONSENT);
  } else {
    // Outside EEA/UK/CH — also default-grant for simplicity
    gtag("consent", "default", { ...DEFAULT_CONSENT, ad_storage: "granted", analytics_storage: "granted", ad_user_data: "granted", ad_personalization: "granted" });
  }
}

/* Intended CMP integration point:
   1. On page load, call applyConsentDefault(gtag).
   2. After user consents via your IAB TCF v2.3 CMP, call:
      applyConsentUpdate(gtag, { ad_storage: "granted", analytics_storage: "granted", ad_user_data: "granted", ad_personalization: "granted", wait_for_update: 500 });
*/
export function applyConsentUpdate(gtag: (cmd: "consent" | "update", kind: "default" | "update", consent: Consent) => void, consent: Consent) {
  gtag("consent", "update", consent);
  storeConsent(consent);
}
