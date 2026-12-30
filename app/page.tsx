import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Hero } from "@/components/landing/Hero";
import { TryoutSection } from "@/components/landing/TryoutSection";
import { PricingSection } from "@/components/pricing/PricingSection";
import { FeatureSplit } from "@/components/landing/FeatureSplit";
import { SubtestCards } from "@/components/landing/SubtestCards";
import { Faq } from "@/components/landing/Faq";
import { ORGANIZATION, jsonLd, pageMetadata } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Tryout SKD CPNS 2026 Gratis, Format CAT 110 Soal | TryoutApp",
  description:
    "Coba tryout SKD CPNS 2026 gratis: 110 soal TWK, TIU, dan TKP dalam 100 menit dengan tampilan seperti CAT BKN, lengkap dengan skor dan pembahasan.",
  path: "/",
});

const structuredData = jsonLd({
  "@graph": [ORGANIZATION, { "@type": "WebSite", name: "TryoutApp", url: SITE_URL, inLanguage: "id-ID", publisher: { "@id": ORGANIZATION["@id"] } }],
});

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData }} />
      <Navbar />
      <main>
        <Hero />
        <TryoutSection />
        <FeatureSplit />
        <PricingSection />
        <SubtestCards />
        <Faq />
      </main>
      <Footer />
    </>
  );
}
