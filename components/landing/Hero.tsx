import { CheckCircle2, Clock, Flag, Sparkles, Trophy } from "lucide-react";
import { CtaButton } from "@/components/ui/Button";
function Squiggle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 40" fill="none" className={className} aria-hidden>
      <path d="M2 30 C 12 2, 22 2, 30 20 S 48 38, 58 8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** Illustrative mock of the exam screen, used instead of a photo. */
function ExamMock() {
  return (
    <div className="relative mx-auto mt-12 w-full max-w-md md:mt-0">
      <div className="absolute -inset-4 -z-10 rounded-[2.5rem] bg-brand-100" />
      <div className="rounded-3xl border border-line bg-white p-5 shadow-float">
        <div className="flex items-center justify-between">
          <span className="rounded-full bg-brand-100 px-3 py-1 text-[11px] font-semibold text-brand-800">TIU · Deret Angka</span>
          <span className="flex items-center gap-1 rounded-full bg-ink px-3 py-1 text-[11px] font-semibold text-white">
            <Clock className="h-3 w-3" /> 78:24
          </span>
        </div>
        <p className="mt-4 text-sm font-medium text-ink">Soal 38 dari 110</p>
        <p className="mt-1 font-display text-xl text-ink">2, 5, 11, 23, 47, …</p>
        <div className="mt-4 space-y-2">
          {["88", "94", "95", "96"].map((o, i) => (
            <div
              key={o}
              className={`flex items-center gap-3 rounded-xl border px-3 py-2 text-sm ${
                i === 2 ? "border-brand-600 bg-brand-50 font-semibold text-brand-800" : "border-line text-ink"
              }`}
            >
              <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${i === 2 ? "bg-brand-600 text-white" : "bg-surface"}`}>
                {"ABCD"[i]}
              </span>
              {o}
            </div>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-8 gap-1.5">
          {Array.from({ length: 15 }).map((_, i) => (
            <span
              key={i}
              className={`h-5 rounded-md ${i < 6 ? "bg-brand-600" : i === 6 ? "border-2 border-ink" : i === 3 ? "bg-amber-400" : "bg-slate-200"}`}
            />
          ))}
        </div>
      </div>

      <div className="absolute -left-4 bottom-12 hidden rounded-2xl bg-white p-3 shadow-float sm:block md:-left-10">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-white">
            <Trophy className="h-4 w-4" />
          </span>
          <div>
            <div className="text-[10px] text-muted">Skor maksimal SKD</div>
            <div className="font-display text-base font-semibold">550</div>
          </div>
        </div>
      </div>

      <div className="absolute -right-3 -top-14 rounded-2xl bg-white p-3 shadow-float md:-right-8">
        <div className="text-[10px] text-muted">Format CAT 2026</div>
        <div className="font-display text-base font-semibold text-brand-700">110 soal · 100 mnt</div>
      </div>

      <div className="absolute -bottom-5 right-6 flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-ink shadow-float">
        <Sparkles className="h-4 w-4 text-brand-600" /> Pembahasan + Cara Cepat
      </div>
    </div>
  );
}

export function Hero() {
  return (
    <section id="tentang" className="container pb-16 pt-8 md:pb-24 md:pt-14">
      <div className="grid items-center gap-14 md:grid-cols-2 md:gap-10">
        <div>
          <h1 className="text-[2.5rem] font-medium leading-[1.05] text-ink sm:text-6xl lg:text-[4.25rem]">
            Siap Lolos SKD CPNS dengan Latihan yang Tepat
          </h1>
          <p className="mt-6 max-w-md text-sm leading-relaxed text-muted sm:text-base">
            Tryout SKD CPNS online untuk TWK, TIU, dan TKP dengan tampilan seperti CAT BKN. Setiap soal dilengkapi pembahasan dan cara cepat
            menjawab, sesuai kisi-kisi SKD 2026.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <CtaButton href="/daftar?next=%2Ftryout" variant="green">Daftar dan coba tryout gratis</CtaButton>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted">
            {["Daftar gratis", "110 soal · 100 menit", "Pembahasan lengkap"].map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-brand-600" /> {t}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative px-4 sm:px-8">
          <Squiggle className="absolute -left-2 -top-6 h-10 w-16 text-brand-600" />
          <Flag className="absolute -bottom-2 left-0 h-6 w-6 rotate-12 text-brand-600" aria-hidden />
          <ExamMock />
        </div>
      </div>
    </section>
  );
}
