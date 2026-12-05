import type { MetadataRoute } from "next";
import { PUBLIC_PAGES, SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: PUBLIC_PAGES,
      disallow: ["/dashboard", "/tryout", "/latihan", "/hasil", "/checkout", "/admin", "/reset-password", "/akses", "/auth"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
