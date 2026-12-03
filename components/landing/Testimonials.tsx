import { Star } from "lucide-react";
import { testimonials } from "@/data/mock";
import { SectionHeader } from "@/components/ui/primitives";

/** NOTE: placeholder testimonials for the design draft. Replace with real, consented user reviews before launch. */
export function Testimonials() {
  return (
    <section className="container py-16 md:py-24">
      <SectionHeader
        eyebrow="Kata Mereka"
        title="Apa Kata Pejuang CPNS"
        subtitle="Contoh ulasan untuk draf desain. Ulasan asli pengguna akan tampil di sini."
      />
      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {testimonials.map((t) => (
          <figure key={t.name} className="flex flex-col rounded-2xl border border-line bg-white p-6">
            <div className="flex gap-0.5 text-brand-600">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="h-4 w-4 fill-current" />
              ))}
            </div>
            <blockquote className="mt-4 flex-1 font-display text-lg leading-snug text-ink">“{t.text}”</blockquote>
            <figcaption className="mt-6 flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-surface text-xs font-semibold text-ink">
                {t.name.split(" ").map((n) => n[0]).join("")}
              </span>
              <div>
                <div className="text-sm font-semibold">{t.name}</div>
                <div className="text-[11px] text-muted">{t.role}</div>
              </div>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
