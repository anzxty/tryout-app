"use client";

import clsx from "clsx";
import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Clock, Flag, Lightbulb, X, Zap } from "lucide-react";
import { formatSeconds } from "@/lib/time-stats";
import { bestOption, isBestAnswer, scoreQuestion } from "@/lib/scoring";
import type { AnswerState, Question } from "@/lib/types";
import { Badge } from "@/components/ui/primitives";

export function ReviewItem({
  q,
  n,
  answer,
  correctPoints,
  focus = 0,
}: {
  q: Question;
  n: number;
  answer?: AnswerState;
  correctPoints: number;
  /** Changes (a timestamp) when this question should open and scroll into view. */
  focus?: number;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!focus) return;
    setOpen(true);
    root.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [focus]);
  const choice = answer?.choice;
  const best = bestOption(q);
  const ok = isBestAnswer(q, choice);
  const pts = scoreQuestion(q, choice, correctPoints);
  const status = !choice ? "blank" : ok ? "correct" : "wrong";

  return (
    <div ref={root} className="scroll-mt-24 rounded-2xl border border-line bg-white">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-4 p-4 text-left sm:px-6">
        <span
          className={clsx(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
            status === "correct" && "bg-brand-600 text-white",
            status === "wrong" && "bg-red-100 text-red-700",
            status === "blank" && "bg-surface text-muted",
          )}
        >
          {n}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="grey">{q.subtes}</Badge>
            <span className="text-[11px] text-muted">{q.subtopic}</span>
            {!!answer?.seconds && (
              <span className="flex items-center gap-1 text-[11px] text-muted">
                <Clock className="h-3 w-3" /> {formatSeconds(answer.seconds)}
              </span>
            )}
            {answer?.flagged && (
              <Badge tone="amber"><Flag className="h-3 w-3" /> Ragu</Badge>
            )}
          </div>
          <p className="mt-1 truncate text-sm text-ink">{q.stem}</p>
        </div>
        <span className="hidden shrink-0 text-sm font-semibold sm:block">+{pts}</span>
        <ChevronDown className={clsx("h-5 w-5 shrink-0 text-muted transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div className="border-t border-line px-4 pb-6 pt-5 sm:px-6">
          <p className="whitespace-pre-line text-sm leading-relaxed text-ink sm:text-base">{q.stem}</p>
          {q.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- admin-provided URLs from any host
            <img src={q.imageUrl} alt="Gambar soal" className="mt-4 max-h-72 rounded-2xl border border-line" />
          )}
          <div className="mt-4 space-y-2">
            {q.options.map((o) => {
              const isBest = o.label === best;
              const isChoice = o.label === choice;
              return (
                <div
                  key={o.label}
                  className={clsx(
                    "flex items-start gap-3 rounded-xl border p-3 text-sm",
                    isBest ? "border-brand-600 bg-brand-50" : isChoice ? "border-red-300 bg-red-50" : "border-line",
                  )}
                >
                  <span
                    className={clsx(
                      "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
                      isBest ? "bg-brand-600 text-white" : isChoice ? "bg-red-500 text-white" : "bg-surface",
                    )}
                  >
                    {isBest ? <Check className="h-3.5 w-3.5" /> : isChoice ? <X className="h-3.5 w-3.5" /> : o.label}
                  </span>
                  <span className="flex-1">{o.text}</span>
                  {q.subtes === "TKP" && (
                    <span className={clsx("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold", isBest ? "bg-brand-600 text-white" : "bg-surface text-muted")}>
                      {o.points} poin
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-3 text-xs text-muted">
            Jawabanmu: <span className="font-semibold text-ink">{choice ?? "Tidak dijawab"}</span> · Kunci: <span className="font-semibold text-brand-700">{best}</span> · Nilai: <span className="font-semibold text-ink">{pts}</span>
          </div>

          {q.explanation && (
          <div className="mt-5 rounded-2xl bg-surface p-4">
            <div className="flex items-center gap-2 text-sm font-semibold"><Lightbulb className="h-4 w-4 text-brand-600" /> Pembahasan</div>
            <p className="mt-2 text-sm leading-relaxed text-muted">{q.explanation}</p>
          </div>
          )}
          {q.quickTip && (
          <div className="mt-3 rounded-2xl border border-violet-200 bg-violet-50 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-violet-800"><Zap className="h-4 w-4 fill-violet-600 text-violet-600" /> Cara Cepat</div>
            <p className="mt-2 text-sm leading-relaxed text-violet-900">{q.quickTip}</p>
          </div>
          )}
        </div>
      )}
    </div>
  );
}
