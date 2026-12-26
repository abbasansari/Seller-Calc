/**
 * Standard hero badge shown on every tool page: a solid accent "100%
 * client-side" pill (always pure #ffffff text in light and dark mode —
 * --accent is a solid teal in both themes) plus the "Not legal advice"
 * disclaimer label.
 */
export function ClientSideBadge() {
  return (
    <div className="flex items-center gap-2 shrink-0 text-xs text-[--muted] whitespace-nowrap" style={{ color: "var(--muted)" }}>
      <span
        className="rounded bg-accent px-2 py-0.5 text-white whitespace-nowrap"
        style={{ color: "#ffffff", backgroundColor: "var(--accent)" }}
      >
        100% client-side
      </span>
      <span className="whitespace-nowrap">Not legal advice</span>
    </div>
  );
}
