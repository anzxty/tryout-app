import { SectionHeader } from "@/components/ui/primitives";
import { PricingCards } from "./PricingCards";

export function PricingSection({ id = "harga" }: { id?: string }) {
  return (
    <section id={id} className="container scroll-mt-20 py-16 md:py-24">
      <SectionHeader
        eyebrow="Harga"
        title="Pilih Paket Persiapan SKD"
        subtitle="Sekali bayar, tanpa langganan. Akses berlaku sampai SKD 2026."
      />
      <PricingCards className="mx-auto mt-12 max-w-5xl" />
    </section>
  );
}
