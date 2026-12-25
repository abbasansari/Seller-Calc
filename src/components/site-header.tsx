"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ThemeToggle } from "./theme-toggle";
import { NAV_LINKS } from "../lib/site";

export function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header
      className="border-b border-border/70 bg-background/85 dark:bg-background/70 backdrop-blur-md supports-[backdrop-filter]:bg-background/70 transition-colors sticky top-0 z-50 shadow-sm"
      style={{ backgroundColor: "color-mix(in srgb, var(--background) 88%, transparent)" }}
    >
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-3 flex items-center justify-between flex-wrap gap-4">
        {/* Brand — light logo for light mode, white-wordmark variant for dark mode */}
        <Link
          href="/"
          className="inline-flex items-center rounded-lg hover:opacity-80 transition-opacity"
          aria-label="SellerCalc home"
        >
          <Image
            src="/logo.png"
            alt="SellerCalc"
            width={160}
            height={60}
            priority
            className="h-8 w-auto sm:h-10 dark:hidden"
          />
          <Image
            src="/logo-dark.png"
            alt="SellerCalc"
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
            aria-label="Open menu"
            onClick={() => setMobileOpen(true)}
            className="sm:hidden p-2 rounded-lg hover:bg-surface-2 transition-colors"
          >
            <svg
              width={24}
              height={24}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm top-0 left-0 z-40 flex items-center justify-center p-6 animate-[fade-up_0.25s_ease-out]"
            onClick={() => setMobileOpen(false)}
          >
            <nav className="flex flex-col items-center gap-2 text-xl font-medium rounded-2xl border border-border bg-background px-8 py-6 shadow-card">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-4 py-2 transition-colors hover:bg-surface-2"
                  style={{ "color": "var(--foreground)" }}
                >
                  {link.label}
                </Link>
              ))}
              <button
                aria-label="Close menu"
                onClick={() => setMobileOpen(false)}
                className="mt-2 text-sm rounded-lg px-4 py-2 hover:bg-surface-2 transition-colors"
                style={{ "color": "var(--muted)" }}
              >
                Close
              </button>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
