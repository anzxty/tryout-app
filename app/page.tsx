import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Hero } from "@/components/landing/Hero";
import { TryoutSection } from "@/components/landing/TryoutSection";
import { PricingSection } from "@/components/pricing/PricingSection";
import { FeatureSplit } from "@/components/landing/FeatureSplit";
import { SubtestCards } from "@/components/landing/SubtestCards";
import { Testimonials } from "@/components/landing/Testimonials";
import { Faq } from "@/components/landing/Faq";

export default function HomePage() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <TryoutSection />
        <FeatureSplit />
        <PricingSection />
        <SubtestCards />
        <Testimonials />
        <Faq />
      </main>
      <Footer />
    </>
  );
}
