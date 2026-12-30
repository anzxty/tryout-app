import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";

/**
 * Title, description, canonical address and share preview of a public page. The canonical address keeps
 * Google from treating other addresses (?next=…, ?utm_…, the vercel.app copy) as separate pages.
 */
export function pageMetadata({ title, description, path, article }: { title: string; description: string; path: string; article?: { published: string; updated: string } }): Metadata {
  const fullTitle = title.includes("TryoutApp") ? title : `${title} | TryoutApp`;
  const image = { url: "/opengraph-image.png", width: 1200, height: 630, alt: "TryoutApp: latihan SKD CPNS 2026" };
  return {
    title: fullTitle,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: fullTitle,
      description,
      url: path,
      siteName: "TryoutApp",
      locale: "id_ID",
      images: [image],
      ...(article ? { type: "article", publishedTime: article.published, modifiedTime: article.updated } : { type: "website" }),
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [image.url] },
  };
}

export const ORGANIZATION = {
  "@type": "Organization",
  "@id": `${SITE_URL}/#organization`,
  name: "TryoutApp",
  url: SITE_URL,
  logo: `${SITE_URL}/icon-512.png`,
  email: "support@tryoutapp.id",
};

/** JSON for a <script type="application/ld+json">; "<" is escaped so text can never close the tag. */
export const jsonLd = (data: object) => JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c");
