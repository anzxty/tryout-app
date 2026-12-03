import Link from "next/link";
import { BookOpen, CheckCircle2, Clock, Layers, Lock } from "lucide-react";
import { SectionHeader } from "@/components/ui/primitives";
import { CtaButton } from "@/components/ui/Button";
import { EXAM_FORMAT } from "@/lib/exam-format";

const locked = [
  { icon: Layers, title: "Tryout SKD #2 – #6", text: "5 tryout dengan variasi soal berbeda", plan: "Paket Persiapan" },
  { icon: Layers, title: "Tryout SKD #7 – #13", text: "7 tryout tambahan, total 13 tryout", plan: "Paket Lengkap" },
  { icon: BookOpen, title: "Latihan per kategori", text: "Latihan TWK, TIU, dan TKP per materi", plan: "Paket Lengkap" },
];

export function TryoutSection() {
  const { questionsPerTryout, perSubtest, minutes } = EXAM_FORMAT;
  return (
    <section id="tryout" className="container scroll-mt-20 py-16 md:py-24">
      <SectionHeader
        eyebrow="Tryout SKD"
        title="Satu Format, Seperti Ujian Sebenarnya"
        subtitle="Semua tryout memakai format SKD yang sama. Mulai dari tryout gratis, lalu lanjutkan dengan variasi soal baru."
      />

      <div className="mt-12 grid gap-5 lg:grid-cols-[1.1fr_1fr]">
        <div className="relative overflow-hidden rounded-3xl bg-surface p-7 sm:p-10">
          <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-brand-100" aria-hidden />
          <div className="relative">
            <span className="rounded-full bg-brand-600 px-3 py-1 text-xs font-semibold text-white">Gratis</span>
            <h3 className="mt-5 text-3xl font-medium sm:text-4xl">Tryout SKD #1</h3>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
              <span className="flex items-center gap-1.5"><BookOpen className="h-4 w-4" /> {questionsPerTryout} soal</span>
              <span className="flex items-center gap-1.5"><Clock className="h-4 w-4" /> {minutes} menit</span>
              <span>{perSubtest.TWK} TWK · {perSubtest.TIU} TIU · {perSubtest.TKP} TKP</span>
            </div>
            <ul className="mt-7 space-y-3 text-sm">
              {["Timer dan navigasi soal seperti CAT", "Skor per subtes dengan ambang batas", "Pembahasan + cara cepat di setiap soal"].map((t) => (
                <li key={t} className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-5 w-5 text-brand-600" /> {t}
                </li>
              ))}
            </ul>
            <CtaButton href="/daftar?next=%2Ftryout" variant="green" className="mt-9">
              Daftar dan coba gratis
            </CtaButton>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          {locked.map((l) => (
            <Link
              key={l.title}
              href="#harga"
              className="group flex flex-1 items-center gap-4 rounded-3xl border border-line bg-white p-5 transition-shadow hover:shadow-soft sm:p-6"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-surface text-ink">
                <l.icon className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{l.title}</div>
                <div className="mt-0.5 text-sm text-muted">{l.text}</div>
              </div>
              <span className="hidden shrink-0 items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-[11px] font-semibold text-ink sm:flex">
                <Lock className="h-3 w-3" /> {l.plan}
              </span>
              <Lock className="h-4 w-4 shrink-0 text-muted sm:hidden" />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
