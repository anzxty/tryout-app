"use client";

import { useState } from "react";
import { AlertTriangle, BookOpen, CheckCircle2, Clock, Flag, Target } from "lucide-react";
import { Badge, Panel } from "@/components/ui/primitives";
import { Button } from "@/components/ui/Button";
import type { ExamConfig } from "@/lib/types";

export function ExamIntro({
  config,
  total,
  onStart,
  starting = false,
  freeTry = false,
}: {
  config: ExamConfig;
  total: number;
  onStart: () => void;
  starting?: boolean;
  /** The free plan's one attempt: warn, and confirm before the clock starts. */
  freeTry?: boolean;
}) {
  const [confirming, setConfirming] = useState(false);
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
          <p className="mt-3 text-sm text-muted">Simulasi SKD CPNS lengkap dengan format dan penilaian sesuai ketentuan 2026.</p>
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
          {freeTry && (
            <div className="mt-8 flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" role="note">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <p>
                <span className="font-semibold">Ini satu-satunya kesempatan gratis kamu.</span> Waktu {config.durationMinutes} menit berjalan
                terus sejak kamu mulai, termasuk jika halaman ditutup. Jawaban yang tersimpan tetap dinilai saat waktu habis.
              </p>
            </div>
          )}
          {freeTry && confirming ? (
            <div className="mt-6 rounded-2xl bg-white p-5" role="alertdialog" aria-labelledby="confirm-start">
              <p id="confirm-start" className="font-semibold">Mulai sekarang?</p>
              <p className="mt-1 text-sm text-muted">Setelah dimulai, waktu tidak bisa dijeda dan tryout ini tidak bisa diulang di paket Gratis.</p>
              <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row">
                <Button variant="outline" size="md" onClick={() => setConfirming(false)} disabled={starting}>
                  Batal
                </Button>
                <Button variant="green" size="md" className="sm:flex-1" onClick={onStart} disabled={starting}>
                  {starting ? "Menyiapkan…" : "Ya, mulai"}
                </Button>
              </div>
            </div>
          ) : (
            <Button
              variant="green"
              size="lg"
              className={`${freeTry ? "mt-6" : "mt-8"} w-full sm:w-auto`}
              onClick={freeTry ? () => setConfirming(true) : onStart}
              disabled={starting}
            >
              {starting ? "Menyiapkan…" : "Mulai Tryout Sekarang"}
            </Button>
          )}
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
              <Flag className="h-4 w-4 text-amber-500" /> Ambang batas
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
