import Link from "next/link";
import { ArrowRight, BookMarked, Brain, HeartHandshake } from "lucide-react";
import { subtestInfo } from "@/data/mock";
import { GUIDES } from "@/lib/site";
import { SectionHeader } from "@/components/ui/primitives";

const icons = { TWK: BookMarked, TIU: Brain, TKP: HeartHandshake };

export function SubtestCards() {
  return (
    <section id="materi" className="container py-16 md:py-24">
      <SectionHeader
        eyebrow="Materi SKD 2026"
        title="Kenali Tiga Subtes SKD"
        subtitle="Sesuai ketentuan SKD 2026: 110 soal, 100 menit, skor maksimal 550. Kamu harus lolos ambang batas di ketiga subtes."
      />
      <div className="mt-12 grid gap-5 md:grid-cols-[1fr_1fr_1fr]">
        {subtestInfo.map((s) => {
          const Icon = icons[s.code];
          return (
            <div key={s.code} className="flex flex-col rounded-3xl border border-line bg-white p-6 transition-shadow hover:shadow-soft">
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-600 text-white">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="font-display text-4xl font-medium text-ink">{s.code}</span>
              </div>
              <h3 className="mt-5 font-sans text-base font-semibold">{s.name}</h3>
              <div className="mt-1 text-xs text-muted">
                {s.questions} soal · skor maks {s.max}
              </div>
              <ul className="mt-5 space-y-2 border-t border-line pt-5 text-sm text-muted">
                {s.points.map((p) => (
                  <li key={p} className="flex gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600" /> {p}
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-5 text-xs text-muted">
                {s.code === "TKP" ? "Setiap pilihan bernilai 1–5, tidak menjawab = 0." : "Benar = 5, salah atau kosong = 0."}
              </div>
            </div>
          );
        })}
      </div>
      <ul className="mt-8 flex flex-col items-center justify-center gap-x-8 gap-y-3 sm:flex-row sm:flex-wrap">
        {Object.values(GUIDES).map((g) => (
          <li key={g.path}>
            <Link href={g.path} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
              {g.label} <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
