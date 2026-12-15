"use client";

import clsx from "clsx";
import { Clock, Timer } from "lucide-react";
import { isBestAnswer, SUBTESTS, SUBTEST_NAMES } from "@/lib/scoring";
import { formatSeconds, type TimeStats } from "@/lib/time-stats";
import type { Answers, Question } from "@/lib/types";
import { Badge, Card } from "@/components/ui/primitives";

/**
 * Where the time went: average seconds per question in each subtest against the pace the tryout
 * allows (duration / number of questions), and the questions that took longest.
 */
export function TimeBreakdown({
  stats,
  pace,
  questions,
  answers,
  onOpen,
}: {
  stats: TimeStats;
  /** Seconds per question the tryout's duration allows. */
  pace: number;
  questions: Question[];
  answers: Answers;
  /** Opens a question in the review below. */
  onOpen: (id: string) => void;
}) {
  const byId = new Map(questions.map((q) => [q.id, q]));
  return (
    <section>
      <h2 className="text-2xl font-medium sm:text-3xl">Waktu per Soal</h2>
      <p className="mt-1 text-sm text-muted">
        Rata-rata <span className="font-semibold text-ink">{formatSeconds(stats.average)}</span> per soal. Agar semua soal terjawab, targetkan sekitar{" "}
        <span className="font-semibold text-ink">{formatSeconds(pace)}</span> per soal.
      </p>
      <div className="mt-6 grid gap-5 md:grid-cols-[1fr_1.2fr]">
        <Card className="min-w-0 p-6 sm:p-8">
          <h3 className="flex items-center gap-2 font-sans text-sm font-semibold">
            <Timer className="h-4 w-4 text-muted" /> Rata-rata per subtes
          </h3>
          <div className="mt-5 space-y-5">
            {SUBTESTS.map((s) => {
              const t = stats.perSubtest[s];
              const slow = t.average > pace;
              return (
                <div key={s}>
                  <div className="mb-2 flex items-baseline justify-between gap-3">
                    <div>
                      <span className="text-sm font-semibold">{s}</span>
                      <span className="ml-2 hidden text-xs text-muted sm:inline">{SUBTEST_NAMES[s]}</span>
                    </div>
                    <span className={clsx("text-sm font-semibold", slow ? "text-amber-600" : "text-brand-700")}>
                      {formatSeconds(t.average)}
                      <span className="font-normal text-muted"> / soal</span>
                    </span>
                  </div>
                  {/* The bar spans twice the target pace; the black line marks the target. */}
                  <div className="relative h-2 w-full rounded-full bg-slate-200">
                    <div
                      className={clsx("h-2 rounded-full", slow ? "bg-amber-500" : "bg-brand-600")}
                      style={{ width: `${Math.min(100, (t.average / (pace * 2)) * 100)}%` }}
                    />
                    <div className="absolute -top-1 left-1/2 h-4 w-0.5 rounded bg-ink" title="Target waktu per soal" />
                  </div>
                  <div className="mt-1.5 text-[11px] text-muted">
                    {t.seen ? `Total ${formatSeconds(t.total)} untuk ${t.seen} dari ${t.count} soal yang dibuka` : `Belum ada soal ${s} yang dibuka`}
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-5 text-[11px] text-muted">Garis hitam = target waktu per soal</p>
        </Card>

        <Card className="min-w-0 p-6 sm:p-8">
          <h3 className="flex items-center gap-2 font-sans text-sm font-semibold">
            <Clock className="h-4 w-4 text-muted" /> Paling lama dikerjakan
          </h3>
          <p className="mt-1 text-xs text-muted">Pelajari cara cepatnya agar waktu tidak habis di soal seperti ini.</p>
          <ol className="mt-4 divide-y divide-line">
            {stats.slowest.map(({ n, id, seconds }) => {
              const q = byId.get(id);
              if (!q) return null;
              const choice = answers[id]?.choice;
              const status = !choice ? "Kosong" : isBestAnswer(q, choice) ? "Tepat" : "Belum tepat";
              return (
                <li key={id}>
                  <button
                    onClick={() => onOpen(id)}
                    className="flex w-full items-center gap-3 py-3 text-left hover:bg-surface sm:px-2"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface text-xs font-semibold">{n}</span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs text-muted">{q.subtes} · {q.subtopic}</div>
                      <p className="truncate text-sm">{q.stem}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-sm font-semibold">{formatSeconds(seconds)}</div>
                      <Badge tone={status === "Tepat" ? "green" : status === "Kosong" ? "grey" : "red"} className="mt-1">{status}</Badge>
                    </div>
                  </button>
                </li>
              );
            })}
          </ol>
        </Card>
      </div>
    </section>
  );
}
