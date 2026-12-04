"use client";

import clsx from "clsx";
import { useEffect, useRef } from "react";
import { SUBTESTS } from "@/lib/scoring";
import type { Answers, ExamQuestion } from "@/lib/types";

export function QuestionNav({
  questions,
  answers,
  current,
  onSelect,
}: {
  questions: ExamQuestion[];
  answers: Answers;
  current: number;
  onSelect: (i: number) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  // Keep the current number visible when the list scrolls (110 questions).
  useEffect(() => {
    root.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "nearest" });
  }, [current]);

  return (
    <div ref={root}>
      <div className="space-y-5">
        {SUBTESTS.map((s) => (
          <div key={s}>
            <div className="mb-2 text-xs font-semibold text-muted">{s}</div>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, i) => {
                if (q.subtes !== s) return null;
                const a = answers[q.id];
                return (
                  <button
                    key={q.id}
                    onClick={() => onSelect(i)}
                    aria-label={`Soal ${i + 1}`}
                    aria-current={i === current}
                    className={clsx(
                      "flex h-11 items-center justify-center rounded-xl text-sm font-semibold transition-colors",
                      a?.flagged
                        ? "bg-amber-400 text-ink"
                        : a?.choice
                          ? "bg-brand-600 text-white"
                          : "bg-surface text-ink hover:bg-slate-200",
                      i === current && "ring-2 ring-ink ring-offset-2",
                    )}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-6 grid grid-cols-3 gap-2 text-[11px] text-muted">
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-brand-600" /> Dijawab</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-amber-400" /> Ragu-ragu</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-surface ring-1 ring-line" /> Kosong</span>
      </div>
    </div>
  );
}
