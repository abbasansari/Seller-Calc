import type { MetadataRoute } from "next";

import { SITE_URL, TOOLS } from "../lib/site";
import { DATA_LAST_UPDATED } from "../lib/tools/presets";

const TRUST_PAGES = [
  "/about",
  "/contact",
  "/privacy-policy",
  "/terms",
  "/editorial-methodology",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(`${DATA_LAST_UPDATED}T00:00:00Z`);

  return [
    {
      url: SITE_URL,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    ...TOOLS.map((tool) => ({
      url: `${SITE_URL}${tool.href}`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.9,
    })),
    ...TRUST_PAGES.map((path) => ({
      url: `${SITE_URL}${path}`,
      lastModified,
      changeFrequency: "yearly" as const,
      priority: 0.3,
    })),
  ];
}
