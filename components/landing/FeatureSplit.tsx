import { CheckCircle2, TrendingUp } from "lucide-react";
import { Eyebrow, ProgressBar } from "@/components/ui/primitives";

const features = [
  { title: "Simulasi seperti CAT BKN", text: "Timer, navigasi nomor soal, dan tanda ragu-ragu seperti ujian sebenarnya." },
  { title: "Pembahasan di setiap soal", text: "Kunci jawaban, alasan lengkap, dan poin TKP untuk setiap pilihan." },
  { title: "Cara cepat menjawab", text: "Trik singkat agar soal hitungan dan logika selesai lebih cepat." },
  { title: "Analisis per subtes", text: "Bandingkan skor TWK, TIU, dan TKP dengan ambang batas kelulusan." },
];

function ResultMock() {
  // Official SKD: max 150/175/225, passing grade (ambang batas) 65/80/166.
  const rows = [
    { code: "TWK", v: 110, max: 150, t: 65 },
    { code: "TIU", v: 120, max: 175, t: 80 },
    { code: "TKP", v: 185, max: 225, t: 166 },
  ];
  const total = rows.reduce((s, r) => s + r.v, 0);
  const maxTotal = rows.reduce((s, r) => s + r.max, 0);
  return (
    <div className="relative mx-auto w-full max-w-sm">
      <div className="aspect-square w-full rounded-full bg-brand-600/90" />
      <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 rounded-3xl bg-white p-5 shadow-float">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[11px] text-muted">Skor total</div>
            <div className="font-display text-3xl font-semibold">{total}<span className="text-base text-muted">/{maxTotal}</span></div>
          </div>
          <span className="rounded-full bg-brand-100 px-3 py-1 text-[11px] font-semibold text-brand-800">Lulus ambang batas</span>
        </div>
        <div className="mt-4 space-y-3">
          {rows.map((r) => (
            <div key={r.code}>
              <div className="mb-1 flex justify-between text-xs">
                <span className="font-semibold">{r.code}</span>
                <span className="text-muted">{r.v}/{r.max}</span>
              </div>
              <ProgressBar value={r.v} max={r.max} marker={r.t} />
            </div>
          ))}
        </div>
      </div>
      <div className="absolute -left-2 top-6 rounded-2xl bg-white p-3 shadow-float">
        <div className="text-[10px] text-muted">Minggu lalu</div>
        <div className="flex items-center gap-1 font-display text-sm font-semibold text-brand-700">
          <TrendingUp className="h-4 w-4" /> +18%
        </div>
      </div>
    </div>
  );
}

export function FeatureSplit() {
  return (
    <section className="container py-8 md:py-12">
      <div className="grid items-center gap-12 rounded-3xl bg-surface px-6 py-12 md:grid-cols-2 md:px-14 md:py-16">
        <ResultMock />
        <div>
          <Eyebrow className="bg-white">Kenapa TryoutApp</Eyebrow>
          <h2 className="mt-3 text-3xl font-medium leading-tight sm:text-4xl">Fitur Lengkap untuk Persiapan SKD Kamu</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Dari simulasi ujian sampai analisis hasil, semua dirancang agar kamu tahu persis apa yang perlu dipelajari.
          </p>
          <ul className="mt-8 space-y-5">
            {features.map((f) => (
              <li key={f.title} className="flex gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 fill-brand-600 text-white" />
                <div>
                  <div className="text-sm font-semibold text-ink">{f.title}</div>
                  <div className="mt-0.5 text-xs leading-relaxed text-muted">{f.text}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
