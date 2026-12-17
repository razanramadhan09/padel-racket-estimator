import type { MetadataRoute } from "next";
import { SITE_ORIGIN, getAllRacketSlugs } from "@/lib/rackets";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const racketEntries: MetadataRoute.Sitemap = getAllRacketSlugs().map((slug) => ({
    url: `${SITE_ORIGIN}/rackets/${slug}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  return [
    {
      url: SITE_ORIGIN,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    ...racketEntries,
  ];
}
