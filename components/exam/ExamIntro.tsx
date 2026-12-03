import { BookOpen, CheckCircle2, Clock, Flag, Target } from "lucide-react";
import { Badge, Panel } from "@/components/ui/primitives";
import { Button } from "@/components/ui/Button";
import type { ExamConfig } from "@/lib/types";

export function ExamIntro({
  config,
  total,
  onStart,
  starting = false,
}: {
  config: ExamConfig;
  total: number;
  onStart: () => void;
  starting?: boolean;
}) {
  // Every question is worth at most correctPoints (TKP: 5 for the best option).
  const maxScore = total * config.correctPoints;
  const rules = [
    "TWK dan TIU: jawaban benar bernilai 5, salah atau kosong bernilai 0.",
    "TKP: setiap pilihan bernilai 1–5, tidak menjawab bernilai 0.",
    "Tandai soal dengan “Ragu-ragu” untuk dicek lagi sebelum selesai.",
    "Jawaban tersimpan otomatis di akunmu. Jika halaman tertutup, kamu bisa melanjutkan, juga dari perangkat lain.",
    "Saat waktu habis, jawaban otomatis dikumpulkan.",
  ];
  return (
    <main className="container py-8 md:py-14">
      <Panel className="mx-auto grid max-w-5xl gap-10 p-6 sm:p-10 md:grid-cols-[1.2fr_1fr] md:p-14">
        <div>
          <Badge tone="green">{config.id === "skd-1" ? "Tryout Gratis" : "Tryout SKD"}</Badge>
          <h1 className="mt-4 text-3xl font-medium leading-tight sm:text-5xl">{config.title}</h1>
          <p className="mt-3 text-sm text-muted">Simulasi mini SKD CPNS dengan format dan penilaian sesuai ketentuan 2026.</p>
          <div className="mt-8 grid grid-cols-3 gap-3">
            {[
              { icon: BookOpen, v: `${total}`, l: "soal" },
              { icon: Clock, v: `${config.durationMinutes}`, l: "menit" },
              { icon: Target, v: `${maxScore}`, l: "skor maks" },
            ].map((s) => (
              <div key={s.l} className="rounded-2xl bg-white p-4">
                <s.icon className="h-5 w-5 text-brand-600" />
                <div className="mt-3 font-display text-2xl font-medium">{s.v}</div>
                <div className="text-[11px] text-muted">{s.l}</div>
              </div>
            ))}
          </div>
          <Button variant="green" size="lg" className="mt-8 w-full sm:w-auto" onClick={onStart} disabled={starting}>
            {starting ? "Menyiapkan…" : "Mulai Tryout Sekarang"}
          </Button>
        </div>
        <div className="rounded-3xl bg-white p-6">
          <h2 className="font-sans text-base font-semibold">Aturan Tryout</h2>
          <ul className="mt-4 space-y-3">
            {rules.map((r) => (
              <li key={r} className="flex gap-2.5 text-sm text-muted">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 fill-brand-600 text-white" /> {r}
              </li>
            ))}
          </ul>
          <div className="mt-6 rounded-2xl bg-surface p-4 text-xs text-muted">
            <div className="flex items-center gap-2 font-semibold text-ink">
              <Flag className="h-4 w-4 text-amber-500" /> Ambang batas simulasi
            </div>
            <p className="mt-1">
              TWK {config.thresholds.TWK} · TIU {config.thresholds.TIU} · TKP {config.thresholds.TKP}. Harus lolos ketiganya.
            </p>
          </div>
        </div>
      </Panel>
    </main>
  );
}
