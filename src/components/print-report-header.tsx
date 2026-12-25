"use client";

import Image from "next/image";
import { useState } from "react";

const TIMESTAMP_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "numeric",
  day: "numeric",
  year: "2-digit",
  hour: "numeric",
  minute: "2-digit",
});

/**
 * Minimal report masthead shown only in print/PDF output
 * (`.print-only` is display:none on screen, block in @media print).
 * Renders the SellerCalc logo plus the generation date & time.
 */
export function PrintReportHeader() {
  // Lazy init captures the time the report view was generated. The server
  // prerender produces a different value, so the text node opts out of
  // hydration warnings.
  const [generatedAt] = useState(() => TIMESTAMP_FORMAT.format(new Date()));

  return (
    <div className="mb-6 hidden print:flex items-center justify-between gap-4 border-b border-neutral-300 pb-4">
      <Image
        src="/logo.png"
        alt="SellerCalc"
        width={120}
        height={45}
        className="h-7 w-auto"
      />
      <span className="text-xs text-neutral-600" suppressHydrationWarning>
        Generated {generatedAt}
      </span>
    </div>
  );
}
