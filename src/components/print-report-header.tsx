"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const TIMESTAMP_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "numeric",
  day: "numeric",
  year: "2-digit",
  hour: "numeric",
  minute: "2-digit",
});

/**
 * Minimal report masthead shown only in print/PDF output
 * (`hidden print:flex`). Renders the SellerCalc logo plus the generation
 * date & time, stamped when the print dialog opens (beforeprint) so it
 * reflects the actual export moment rather than page-load time.
 */
export function PrintReportHeader() {
  const [generatedAt, setGeneratedAt] = useState<string | null>(null);

  useEffect(() => {
    const stamp = () => setGeneratedAt(TIMESTAMP_FORMAT.format(new Date()));
    window.addEventListener("beforeprint", stamp);
    return () => window.removeEventListener("beforeprint", stamp);
  }, []);

  return (
    <div className="mb-6 hidden print:flex items-center justify-between gap-4 border-b border-neutral-300 pb-4">
      <Image
        src="/logo.png"
        alt="SellerCalc"
        width={120}
        height={45}
        className="h-7 w-auto"
      />
      <span className="text-xs text-neutral-600">
        {generatedAt ? `Generated ${generatedAt}` : ""}
      </span>
    </div>
  );
}
