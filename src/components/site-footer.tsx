import Image from "next/image";
import { NAV_LINKS, TOOLS, FOOTER_PRIMARY_LINKS, FOOTER_PRIVACY_LINKS, COPYRIGHT_YEAR } from "../lib/site";

export function SiteFooter() {
  return (
    <footer
      className="border-t mt-auto bg-[--surface] text-sm text-[--muted]"
      style={{ backgroundColor: "var(--surface)", "color": "var(--foreground)" }}
    >
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand / description */}
          <div>
            <Image
              src="/logo.png"
              alt="SellerCalc"
              width={120}
              height={45}
              className="h-6 w-auto mb-3 dark:hidden"
            />
            <Image
              src="/logo-dark.png"
              alt="SellerCalc"
              width={120}
              height={45}
              className="hidden h-6 w-auto mb-3 dark:block"
            />
            <h4 className="text-base font-semibold mb-3 tracking-tight" style={{ "color": "var(--foreground)" }}>
              SellerCalc
            </h4>
            <p className="text-[--muted]" style={{ "color": "var(--muted)" }}>
              Free browser-based tools for e-commerce sellers. All calculations run locally.
            </p>
          </div>

          {/* Primary links */}
          <div>
            <h5 className="font-medium mb-3" style={{ "color": "var(--foreground)" }}>
              Navigation
            </h5>
            <ul className="space-y-2">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="hover:text-primary transition-colors"
                    style={{ "color": "var(--muted)" }}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Tool links */}
          <div>
            <h5 className="font-medium mb-3" style={{ "color": "var(--foreground)" }}>
              Tools
            </h5>
            <ul className="space-y-2">
              {TOOLS.map((tool) => (
                <li key={tool.slug}>
                  <a
                    href={tool.href}
                    className="hover:text-primary transition-colors"
                    style={{ "color": "var(--muted)" }}
                  >
                    {tool.short}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal / privacy */}
          <div>
            <h5 className="font-medium mb-3" style={{ "color": "var(--foreground)" }}>
              Legal
            </h5>
            <ul className="space-y-2">
              {FOOTER_PRIMARY_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="hover:text-primary transition-colors"
                    style={{ "color": "var(--muted)" }}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
              {FOOTER_PRIVACY_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="hover:text-primary transition-colors"
                    style={{ "color": "var(--muted)" }}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <hr className="my-8 border-border" style={{ borderColor: "var(--border)" }} />
        <div className="flex flex-col sm:flex-row justify-between gap-2 text-sm" style={{ "color": "var(--muted)" }}>
          <span>&copy; {COPYRIGHT_YEAR} SellerCalc</span>
          <span>·</span>
          <a
            href="/privacy-policy"
            className="hover:text-primary transition-colors"
          >
            Privacy Policy
          </a>
          <span>·</span>
          <a
            href="/terms"
            className="hover:text-primary transition-colors"
          >
            Terms
          </a>
        </div>
      </div>
    </footer>
  );
}
