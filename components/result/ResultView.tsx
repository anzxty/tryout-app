"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle2, Clock, Crown, RotateCcw, XCircle } from "lucide-react";
import { isBestAnswer, SUBTESTS, SUBTEST_NAMES } from "@/lib/scoring";
import { getAttemptResult, getLatestResult } from "@/lib/attempts";
import { getAttemptReview, tryoutHref } from "@/lib/tryouts";
import { EXAM_FORMAT } from "@/lib/exam-format";
import { usePlan } from "@/lib/usePlan";
import { FREE_TRYOUT_ID } from "@/lib/free-try";
import { formatDuration } from "@/lib/format";
import type { AttemptResult, Question, Subtes } from "@/lib/types";
import { Badge, Card, Panel, ProgressBar } from "@/components/ui/primitives";
import { CtaButton, buttonClass } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";
import { ReviewItem } from "./ReviewItem";
import { TimeBreakdown } from "./TimeBreakdown";
import { timeStats } from "@/lib/time-stats";

type Filter = "semua" | "salah" | "ragu" | Subtes;

function ScoreRing({ value, max, passed }: { value: number; max: number; passed: boolean }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const pct = max ? value / max : 0;
  return (
    <div className="relative h-36 w-36 shrink-0 sm:h-44 sm:w-44">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" stroke="#E5E7EB" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke={passed ? "#16A34A" : "#F59E0B"}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-4xl font-semibold sm:text-5xl">{value}</span>
        <span className="text-xs text-muted">dari {max}</span>
      </div>
    </div>
  );
}

export function ResultView({ attemptId }: { attemptId?: string }) {
  const { user, plan } = usePlan();
  const userId = user?.id;
  const [result, setResult] = useState<AttemptResult | null | undefined>(undefined);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [filter, setFilter] = useState<Filter>("semua");
  /** A question opened from "Paling lama dikerjakan": opened and scrolled to in the review. */
  const [focus, setFocus] = useState<{ id: string; at: number } | null>(null);

  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    (attemptId ? getAttemptResult(attemptId) : getLatestResult())
      .then(async (r) => {
        const qs = r ? await getAttemptReview(r.id) : [];
        if (!active) return;
        setQuestions(qs);
        setResult(r);
      })
      .catch(() => active && setLoadError(true));
    return () => {
      active = false;
    };
  }, [attemptId, userId]);

  if (loadError) {
    return (
      <main className="container py-20">
        <Panel className="mx-auto max-w-xl p-10 text-center">
          <h1 className="text-3xl font-medium">Gagal memuat hasil</h1>
          <p className="mt-3 text-sm text-muted">Periksa koneksi internet, lalu muat ulang halaman.</p>
        </Panel>
      </main>
    );
  }

  if (result === undefined) return <div className="min-h-[60vh]" />;

  if (!result) {
    return (
      <main className="container py-20">
        <Panel className="mx-auto max-w-xl p-10 text-center">
          <h1 className="text-3xl font-medium">Belum ada hasil tryout</h1>
          <p className="mt-3 text-sm text-muted">Kerjakan tryout gratis dulu untuk melihat skor dan pembahasan.</p>
          <div className="mt-8 flex justify-center">
            <CtaButton href="/tryout" variant="green">Mulai Tryout Gratis</CtaButton>
          </div>
        </Panel>
      </main>
    );
  }

  // The free plan has one attempt at its tryout: offer an upgrade instead of a retake.
  const freeTryUsed = plan === "gratis" && result.tryoutId === FREE_TRYOUT_ID;
  const correctTotal = SUBTESTS.reduce((s, k) => s + result.subtests[k].correct, 0);

  const filtered = questions
    .map((q, i) => ({ q, n: i + 1 }))
    .filter(({ q }) => {
      const a = result.answers[q.id];
      if (filter === "semua") return true;
      if (filter === "salah") return !isBestAnswer(q, a?.choice);
      if (filter === "ragu") return !!a?.flagged;
      return q.subtes === filter;
    });

  // Time per question (null for attempts from before time was recorded).
  const times = timeStats(questions, result.answers);
  const pace = questions.length ? (result.deadline - result.startedAt) / 1000 / questions.length : 0;

  const wrongCount = questions.filter((q) => !isBestAnswer(q, result.answers[q.id]?.choice)).length;
  const flaggedCount = questions.filter((q) => result.answers[q.id]?.flagged).length;

  return (
    <main className="container space-y-10 pb-20 pt-6 md:space-y-14 md:pt-10">
      {/* Summary */}
      <Panel className="grid items-center gap-8 p-6 sm:p-10 md:grid-cols-[auto_1fr] md:gap-12 md:p-14">
        <ScoreRing value={result.total} max={result.maxTotal} passed={result.passed} />
        <div>
          <Badge tone={result.passed ? "green" : "amber"}>
            {result.passed ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
            {result.passed ? "Lulus ambang batas" : "Belum lulus ambang batas"}
          </Badge>
          <h1 className="mt-4 text-3xl font-medium leading-tight sm:text-5xl">
            {result.passed ? "Mantap! Kamu siap naik level." : "Hampir! Yuk perkuat bagian yang lemah."}
          </h1>
          <p className="mt-3 text-sm text-muted">{result.title}</p>
          <div className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-sm">
            <span><span className="font-semibold">{correctTotal}</span> <span className="text-muted">jawaban terbaik dari {questions.length}</span></span>
            <span className="flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-muted" />
              <span className="font-semibold">{formatDuration(result.finishedAt - result.startedAt)}</span>
            </span>
          </div>
        </div>
      </Panel>

      {/* Subtest cards */}
      <section className="grid gap-5 md:grid-cols-3">
        {SUBTESTS.map((s) => {
          const r = result.subtests[s];
          return (
            <Card key={s} className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-display text-3xl font-medium">{s}</div>
                  <div className="mt-1 text-xs text-muted">{SUBTEST_NAMES[s]}</div>
                </div>
                <Badge tone={r.passed ? "green" : "red"}>{r.passed ? "Lulus" : "Belum"}</Badge>
              </div>
              <div className="mt-6 flex items-baseline gap-1">
                <span className="font-display text-4xl font-semibold">{r.score}</span>
                <span className="text-sm text-muted">/ {r.max}</span>
              </div>
              <ProgressBar className="mt-3" value={r.score} max={r.max} marker={r.threshold} tone={r.passed ? "green" : "red"} />
              <div className="mt-2 text-[11px] text-muted">Ambang batas: {r.threshold}</div>
              <div className="mt-5 grid grid-cols-3 gap-2 border-t border-line pt-4 text-center text-xs">
                <div><div className="font-semibold text-brand-700">{r.correct}</div><div className="text-muted">{s === "TKP" ? "Poin 5" : "Benar"}</div></div>
                <div><div className="font-semibold text-red-600">{r.wrong}</div><div className="text-muted">{s === "TKP" ? "< 5" : "Salah"}</div></div>
                <div><div className="font-semibold">{r.blank}</div><div className="text-muted">Kosong</div></div>
              </div>
            </Card>
          );
        })}
      </section>

      {times && (
        <TimeBreakdown
          stats={times}
          pace={pace}
          questions={questions}
          answers={result.answers}
          onOpen={(id) => {
            setFilter("semua");
            setFocus({ id, at: Date.now() });
          }}
        />
      )}

      {/* Review */}
      <section>
        <h2 className="text-2xl font-medium sm:text-3xl">Pembahasan & Cara Cepat</h2>
        <p className="mt-1 text-sm text-muted">Ketuk soal untuk melihat kunci jawaban, pembahasan, dan trik menjawab cepat.</p>
        <Tabs
          className="mt-6"
          value={filter}
          onChange={setFilter}
          tabs={[
            { value: "semua", label: "Semua", count: questions.length },
            { value: "salah", label: "Belum Tepat", count: wrongCount },
            { value: "ragu", label: "Ragu-ragu", count: flaggedCount },
            { value: "TWK", label: "TWK" },
            { value: "TIU", label: "TIU" },
            { value: "TKP", label: "TKP" },
          ]}
        />
        <div className="mt-6 space-y-3">
          {filtered.length === 0 ? (
            <p className="rounded-2xl bg-surface p-6 text-center text-sm text-muted">Tidak ada soal di kategori ini.</p>
          ) : (
            filtered.map(({ q, n }) => (
              <ReviewItem key={q.id} q={q} n={n} answer={result.answers[q.id]} correctPoints={EXAM_FORMAT.correctPoints} focus={focus?.id === q.id ? focus.at : 0} />
            ))
          )}
        </div>
      </section>

      {/* Next steps */}
      <section className="grid gap-5 md:grid-cols-[1fr_1.2fr]">
        <Card className="flex flex-col justify-between gap-6 p-6 sm:p-8">
          <div>
            <h2 className="text-2xl font-medium">Coba lagi?</h2>
            <p className="mt-2 text-sm text-muted">
              {freeTryUsed
                ? "Paket Gratis berisi satu kali percobaan. Upgrade paket untuk mengulang tryout ini dan membuka variasi soal lain."
                : "Ulangi tryout untuk melihat perkembangan skormu."}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {freeTryUsed ? (
              <Link href="/dashboard#harga" className={buttonClass("dark", "md")}>
                Lihat Paket
              </Link>
            ) : (
              <Link href={tryoutHref(result.tryoutId)} className={buttonClass("dark", "md")}>
                <RotateCcw className="h-4 w-4" /> Ulangi Tryout
              </Link>
            )}
            <Link href="/dashboard" className={buttonClass("outline", "md")}>
              Ke Dashboard
            </Link>
          </div>
        </Card>
        <div className="relative overflow-hidden rounded-2xl bg-ink p-6 text-white sm:p-8">
          <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-brand-600/40" aria-hidden />
          <div className="relative">
            <Badge tone="green"><Crown className="h-3 w-3" /> Mulai Rp 50.000</Badge>
            <h2 className="mt-3 text-2xl font-medium">Latihan lagi dengan soal baru</h2>
            <p className="mt-2 text-sm text-slate-300">
              Buka sampai 12 Tryout SKD tambahan dengan variasi soal berbeda, plus latihan per kategori. Sekali bayar.
            </p>
            <Link href="/dashboard#harga" className={buttonClass("light", "md", "mt-6")}>
              Lihat Paket
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
