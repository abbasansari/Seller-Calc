"use client";

import { useCallback, useState } from "react";

import { applyConsentUpdate, getStoredConsent, type Consent } from "../lib/consent";

type GtagFn = (cmd: "consent" | "update", kind: "default" | "update", consent: Consent) => void;

function getGtag(): GtagFn | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { gtag?: GtagFn };
  return typeof w.gtag === "function" ? w.gtag : null;
}

const GRANTED: Consent = {
  ad_storage: "granted",
  analytics_storage: "granted",
  ad_user_data: "granted",
  ad_personalization: "granted",
  wait_for_update: 500,
};

const DENIED: Consent = {
  ad_storage: "denied",
  analytics_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
  wait_for_update: 500,
};

/**
 * "Consent Choices (EEA/UK)" placeholder control.
 *
 * In production this section is driven by a Google-certified IAB TCF v2.3 CMP,
 * which calls gtag('consent','update', ...) on the user's behalf. Until a CMP is
 * integrated, this control records the preference via the consent helpers in
 * src/lib/consent.ts so the plumbing is demonstrably wired end-to-end.
 */
export function ConsentChoices() {
  const [stored, setStored] = useState<Consent | null>(() => getStoredConsent());

  const choose = useCallback((consent: Consent) => {
    const gtag = getGtag();
    if (gtag) {
      applyConsentUpdate(gtag, consent);
    } else {
      // gtag not loaded yet — persist locally; a CMP/gtag bootstrap will pick it up.
      try {
        window.localStorage.setItem("sellercalc_consent_v2", JSON.stringify(consent));
      } catch {}
    }
    setStored(consent);
  }, []);

  const status = stored
    ? stored.ad_storage === "granted"
      ? "Storage granted"
      : "Storage denied"
    : "No choice recorded (defaults to denied)";

  return (
    <section id="consent" aria-labelledby="consent-heading">
      <h2 id="consent-heading" className="text-lg font-semibold mb-2" style={{ "color": "var(--foreground)" }}>
        Consent Choices (EEA/UK/Switzerland)
      </h2>
      <p className="mb-3" style={{ "color": "var(--muted)" }}>
        If you are in the EEA, UK or Switzerland, advertising and analytics storage
        require your consent. SellerCalc defaults all storage to <strong>denied</strong>.
        In production a Google-certified IAB TCF v2.3 CMP presents the consent
        interface; this placeholder records your choice locally so the Consent
        Mode v2 plumbing is ready for it.
      </p>
      <p className="text-sm mb-3" style={{ "color": "var(--muted)" }}>
        Current status: <strong style={{ "color": "var(--foreground)" }}>{status}</strong>
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => choose(GRANTED)}
          className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-surface-2 transition-colors"
          style={{ "color": "var(--foreground)", "backgroundColor": "var(--surface)" }}
        >
          Accept all
        </button>
        <button
          onClick={() => choose(DENIED)}
          className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-surface-2 transition-colors"
          style={{ "color": "var(--foreground)", "backgroundColor": "var(--surface)" }}
        >
          Deny all
        </button>
      </div>
    </section>
  );
}
