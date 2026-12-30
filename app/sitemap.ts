import type { MetadataRoute } from "next";
import { PUBLIC_PAGES, SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PAGES.map(({ path, updated }) => ({
    url: `${SITE_URL}${path === "/" ? "" : path}`,
    lastModified: updated,
  }));
}
