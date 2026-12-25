import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "../components/site-header";
import { SiteFooter } from "../components/site-footer";
import { GoogleAnalytics } from "../components/google-analytics";
import { SITE_NAME, SITE_DESCRIPTION, SITE_URL } from "../lib/site";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

// AdSense Auto ads — loaded once here; placement is handled automatically
// by Google. Requires NEXT_PUBLIC_ADS_ENABLED=true and a real
// NEXT_PUBLIC_ADSENSE_CLIENT_ID (ca-pub-XXXXXXXXXXXXXXXX).
const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID ?? "";
const ADS_ENABLED = process.env.NEXT_PUBLIC_ADS_ENABLED === "true" && Boolean(ADSENSE_CLIENT);

export const metadata: Metadata = {
  title: {
    template: "%s · SellerCalc",
    default: "SellerCalc – Free E-commerce Calculators & Seller Tools",
  },
  description: SITE_DESCRIPTION,
  metadataBase: new URL(SITE_URL),
  openGraph: {
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    type: "website",
    locale: "en_US",
    url: "/",
    images: [{ url: "/logo.png", width: 2048, height: 768, alt: `${SITE_NAME} logo` }],
  },
  twitter: {
    card: "summary_large_image",
    site: "@sellercalc",
    creator: "@sellercalc",
    images: ["/logo.png"],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#ffffff" }, { media: "(prefers-color-scheme: dark)", color: "#0b1120" }],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Theme boot: apply dark class before paint to prevent flash */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('theme');var d=t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d){document.documentElement.classList.add('dark')}}catch(e){}})()`,
          }}
        />
        {/* Google Consent Mode v2 defaults (denied).
           A Google-certified IAB TCF v2.3 CMP for EEA/UK/Switzerland must later
           call gtag('consent','update', ...) once the user has consented.
           The gtag.js loader is intentionally NOT loaded here — add it only
           when analytics/ads tags are enabled (NEXT_PUBLIC_ADS_ENABLED). */}
        <script
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('consent','default',{ad_storage:'denied',analytics_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',wait_for_update:500});`,
          }}
        />
      </head>
      <body className={`min-h-full flex flex-col ${geistSans.variable} ${geistMono.variable} antialiased`}>
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
        <GoogleAnalytics />
        {/* Consent mode placeholder — a CMP should later call
            gtag('consent','update',{ad_storage:'granted',analytics_storage:'granted',ad_user_data:'granted',ad_personalization:'granted'}); */}
        {ADS_ENABLED ? (
          <Script
            id="adsense-autoads"
            strategy="afterInteractive"
            crossOrigin="anonymous"
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
          />
        ) : null}
      </body>
    </html>
  );
}
