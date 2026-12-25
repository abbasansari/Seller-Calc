"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "./theme-toggle";
import {
  MOBILE_NAV_LINKS,
  MOBILE_TOOL_LINKS,
  NAV_LINKS,
  SITE_NAME,
} from "../lib/site";

const DRAWER_ID = "mobile-nav-drawer";

function MenuIcon() {
  return (
    <svg
      width={24}
      height={24}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      width={20}
      height={20}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

export function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  const close = useCallback(() => setMobileOpen(false), []);

  // Lock body scroll while the drawer is open; always restore on cleanup.
  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mobileOpen]);

  // Close on Escape.
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen, close]);

  // Close on route change — adjust state during render (React-endorsed
  // pattern) instead of an effect.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setMobileOpen(false);
  }

  const isToolActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const isNavActive = (href: string) => {
    const target = href === "/methodology" ? "/editorial-methodology" : href;
    return href === "/" ? pathname === "/" : pathname === target || pathname.startsWith(`${target}/`);
  };

  return (
    <>
      <header
        className="border-b border-border/70 bg-background/85 dark:bg-background/70 backdrop-blur-md supports-[backdrop-filter]:bg-background/70 transition-colors sticky top-0 z-50 shadow-sm"
        style={{ backgroundColor: "color-mix(in srgb, var(--background) 88%, transparent)" }}
      >
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-3 flex items-center justify-between flex-wrap gap-4">
          {/* Brand — light logo for light mode, white-wordmark variant for dark mode */}
          <Link
            href="/"
            className="inline-flex items-center rounded-lg hover:opacity-80 transition-opacity"
            aria-label={`${SITE_NAME} home`}
          >
            <Image
              src="/logo.png"
              alt={SITE_NAME}
              width={160}
              height={60}
              priority
              className="h-8 w-auto sm:h-10 dark:hidden"
            />
            <Image
              src="/logo-dark.png"
              alt={SITE_NAME}
              width={160}
              height={60}
              priority
              className="hidden h-8 w-auto sm:h-10 dark:block"
            />
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden sm:flex items-center gap-1.5">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-sm font-medium rounded-lg px-3 py-1.5 hover:bg-surface-2 transition-colors"
                style={{ "color": "var(--muted)" }}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Theme toggle & mobile menu button */}
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <button
              type="button"
              aria-label="Open menu"
              aria-expanded={mobileOpen}
              aria-controls={DRAWER_ID}
              onClick={() => setMobileOpen(true)}
              className="sm:hidden p-2 rounded-lg hover:bg-surface-2 transition-colors"
              style={{ "color": "var(--foreground)" }}
            >
              <MenuIcon />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile slide-over drawer.
          NOTE: rendered as a sibling of <header> (not inside it) — the
          header's backdrop-blur creates a containing block that would
          break position:fixed descendants. */}
      <div
        className={`fixed inset-0 z-40 bg-black/50 backdrop-blur-xs transition-opacity duration-300 ${
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={close}
        aria-hidden="true"
      />
      <div
        id={DRAWER_ID}
        role="dialog"
        aria-modal="true"
        aria-label={`${SITE_NAME} navigation`}
        aria-hidden={!mobileOpen}
        inert={!mobileOpen}
        className={`fixed inset-y-0 right-0 z-50 flex w-[min(86vw,340px)] flex-col border-l border-border bg-background shadow-2xl transition-transform duration-300 ease-out ${
          mobileOpen ? "translate-x-0" : "translate-x-full"
        }`}
        style={{ backgroundColor: "var(--background)" }}
      >
        {/* Top bar: brand left, close right */}
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <Link
            href="/"
            onClick={close}
            className="inline-flex items-center rounded-lg hover:opacity-80 transition-opacity"
            aria-label={`${SITE_NAME} home`}
          >
            <Image
              src="/logo.png"
              alt={SITE_NAME}
              width={120}
              height={45}
              className="h-7 w-auto dark:hidden"
            />
            <Image
              src="/logo-dark.png"
              alt={SITE_NAME}
              width={120}
              height={45}
              className="hidden h-7 w-auto dark:block"
            />
          </Link>
          <button
            type="button"
            aria-label="Close menu"
            onClick={close}
            className="rounded-lg p-1.5 hover:bg-surface-2 transition-colors"
            style={{ "color": "var(--foreground)" }}
          >
            <CloseIcon />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-4 py-4" aria-label="Mobile">
          <Link
            href="/"
            onClick={close}
            aria-current={pathname === "/" ? "page" : undefined}
            className={`block rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors hover:bg-surface-2 ${
              pathname === "/" ? "bg-surface-2" : ""
            }`}
            style={{ "color": "var(--foreground)" }}
          >
            Home
          </Link>

          <p
            className="mt-4 px-3 text-[11px] font-semibold uppercase tracking-wider"
            style={{ "color": "var(--muted)" }}
          >
            Tools
          </p>
          <ul className="mt-1">
            {MOBILE_TOOL_LINKS.map((tool) => {
              const active = isToolActive(tool.href);
              return (
                <li key={tool.href} className="border-b border-border/60 last:border-b-0">
                  <Link
                    href={tool.href}
                    onClick={close}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-lg px-3 py-3 transition-colors ${
                      active ? "bg-surface-2" : "hover:bg-surface-2"
                    }`}
                    style={
                      active
                        ? { borderLeft: "3px solid var(--primary)", paddingLeft: "9px" }
                        : undefined
                    }
                  >
                    <span className="text-lg leading-none" aria-hidden="true">{tool.icon}</span>
                    <span className="min-w-0">
                      <span
                        className="block text-sm font-semibold"
                        style={{ "color": "var(--foreground)" }}
                      >
                        {tool.title}
                        {active && (
                          <span
                            className="ml-2 rounded-full px-1.5 py-0.5 align-middle text-[10px] font-semibold uppercase tracking-wide"
                            style={{ backgroundColor: "var(--primary)", color: "var(--primary-foreground)" }}
                          >
                            Current
                          </span>
                        )}
                      </span>
                      <span className="block truncate text-xs" style={{ "color": "var(--muted)" }}>
                        {tool.subtitle}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>

          <ul className="mt-4 space-y-1">
            {MOBILE_NAV_LINKS.map((link) => {
              const active = isNavActive(link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={close}
                    aria-current={active ? "page" : undefined}
                    className="block rounded-lg px-3 py-2.5 text-sm font-medium transition-colors hover:bg-surface-2"
                    style={{ "color": active ? "var(--primary)" : "var(--foreground)" }}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Bottom row: theme toggle + privacy note */}
        <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-3">
          <ThemeToggle />
          <span className="text-[11px]" style={{ "color": "var(--muted)" }}>
            100% client-side · no data leaves your browser
          </span>
        </div>
      </div>
    </>
  );
}
