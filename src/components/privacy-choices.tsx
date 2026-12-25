"use client";

import { useCallback, useState } from "react";

/**
 * "Your Privacy Choices" control for US state privacy opt-outs
 * (CCPA/CPRA, CDPA, CPA, etc.). SellerCalc processes everything in the browser
 * and does not sell personal information — this stores the user's explicit
 * opt-out preference in localStorage only.
 */
const KEY = "sellercalc_us_privacy_opt_out";

export function PrivacyChoices() {
  const [optedOut, setOptedOut] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem(KEY) === "true";
  });

  const toggle = useCallback(() => {
    const next = !optedOut;
    try {
      window.localStorage.setItem(KEY, String(next));
    } catch {
      // Ignore storage errors
    }
    setOptedOut(next);
  }, [optedOut]);

  return (
    <section id="privacy-choices" aria-labelledby="privacy-choices-heading">
      <h2 id="privacy-choices-heading" className="text-lg font-semibold mb-2" style={{ "color": "var(--foreground)" }}>
        Your Privacy Choices (US state privacy)
      </h2>
      <p style={{ "color": "var(--muted)" }}>
        Under state privacy laws such as the CCPA/CPRA, you have the right to
        opt out of the sale or sharing of personal information. SellerCalc runs
        entirely in your browser and does not sell your data, but you can record
        your opt-out preference here. It is stored in your browser only.
      </p>
      <button
        onClick={toggle}
        aria-pressed={optedOut}
        className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm font-medium transition-colors hover:bg-surface-2"
        style={{ "color": "var(--foreground)", "backgroundColor": "var(--surface)" }}
      >
        {optedOut ? "Opt back in" : "Opt out of sale or sharing"}
      </button>
      <p className="mt-3 text-sm" style={{ "color": "var(--muted)" }}>
        Your choice:{" "}
        <strong style={{ "color": "var(--foreground)" }}>
          {optedOut ? "Opted out" : "Not opted out"}
        </strong>
      </p>
    </section>
  );
}

export function useUsPrivacyOptOut() {
  const [optedOut, setOptedOut] = useState<boolean>(false);
  const setOptOut = useCallback((next: boolean) => {
    try {
      if (typeof window !== "undefined") window.localStorage.setItem(KEY, String(next));
    } catch {}
    setOptedOut(next);
  }, []);
  return { optedOut, setOptOut };
}
