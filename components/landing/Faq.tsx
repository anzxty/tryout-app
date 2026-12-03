import { faqs } from "@/data/mock";
import { SectionHeader } from "@/components/ui/primitives";
import { AccordionItem } from "@/components/ui/Accordion";

export function Faq() {
  return (
    <section id="faq" className="container py-16 md:py-24">
      <SectionHeader
        eyebrow="FAQ"
        title="Pertanyaan yang Sering Diajukan"
        subtitle="Semua yang perlu kamu tahu sebelum mulai tryout."
      />
      <div className="mx-auto mt-12 max-w-3xl space-y-3">
        {faqs.map((f, i) => (
          <AccordionItem key={f.q} title={f.q} defaultOpen={i === 1}>
            {f.a}
          </AccordionItem>
        ))}
      </div>
    </section>
  );
}
