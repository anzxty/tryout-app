"use client";

import clsx from "clsx";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  LayoutGrid,
  Lightbulb,
  Loader2,
  RotateCcw,
  Shuffle,
  X,
  Zap,
} from "lucide-react";
import { SUBTEST_NAMES } from "@/lib/scoring";
import { leaveIfSessionEnded } from "@/lib/session";
import { getPracticeAnswer, getPracticeQuestions, PracticeLockedError } from "@/lib/practice-api";
import {
  bestLabel,
  groupTopics,
  judge,
  shuffle,
  summarize,
  toRetry,
  topicKey,
  type PracticeItem,
  type PracticeQuestion,
  type Verdict,
} from "@/lib/practice";
import { useUser } from "@/lib/supabase/useUser";
import type { OptionLabel, Subtes } from "@/lib/types";
import { Logo } from "@/components/layout/Logo";
import { Badge, Card, Panel, ProgressBar } from "@/components/ui/primitives";
import { Button, CtaButton, buttonClass } from "@/components/ui/Button";

const SUBTITLES: Record<Subtes, string> = {
  TWK: "Nasionalisme, integritas, bela negara, empat konsensus, bahasa Indonesia",
  TIU: "Verbal, numerik, dan figural",
  TKP: "Pelayanan publik, jejaring kerja, sosial budaya, TIK, profesionalisme, anti radikalisme",
};

export function PracticePlayer({ subtes }: { subtes: Subtes }) {
  const { user } = useUser();
  // The middleware only lets signed-in users reach this page; wait for the session to load.
  if (!user) return <div className="min-h-screen" />;
  return <PracticeSession key={`${user.id}-${subtes}`} subtes={subtes} />;
}

type Phase = { name: "setup" } | { name: "play"; questions: PracticeQuestion[]; idx: number } | { name: "summary"; questions: PracticeQuestion[] };

function PracticeSession({ subtes }: { subtes: Subtes }) {
  const [pool, setPool] = useState<PracticeQuestion[] | null>(null);
  const [state, setState] = useState<"loading" | "locked" | "error" | "ready">("loading");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [phase, setPhase] = useState<Phase>({ name: "setup" });
  const [items, setItems] = useState<Record<string, PracticeItem>>({});

  useEffect(() => {
    let active = true;
    getPracticeQuestions(subtes)
      .then((qs) => {
        if (!active) return;
        setPool(qs);
        setState("ready");
      })
      .catch((e) => active && !leaveIfSessionEnded(e) && setState(e instanceof PracticeLockedError ? "locked" : "error"));
    return () => {
      active = false;
    };
  }, [subtes]);

  const topics = useMemo(() => groupTopics(pool ?? []), [pool]);
  const selected = (pool ?? []).filter((q) => !picked.size || picked.has(topicKey(q.subtopic)));

  const startWith = (qs: PracticeQuestion[]) => {
    // A new round: forget earlier picks and reveals for these questions.
    setItems((prev) => {
      const next = { ...prev };
      qs.forEach((q) => delete next[q.id]);
      return next;
    });
    setPhase({ name: "play", questions: shuffle(qs), idx: 0 });
    window.scrollTo({ top: 0 });
  };

  if (state === "loading") return <Shell />;
  if (state === "locked" || state === "error") {
    return (
      <Shell>
        <Card className="mx-auto max-w-lg p-8 text-center sm:p-10">
          <h1 className="text-2xl font-medium sm:text-3xl">
            {state === "locked" ? "Latihan per Kategori ada di Paket Lengkap" : "Latihan gagal dimuat"}
          </h1>
          <p className="mt-3 text-sm text-muted">
            {state === "locked"
              ? "Upgrade ke Paket Lengkap untuk berlatih TWK, TIU, dan TKP per materi tanpa timer, dengan kunci jawaban, pembahasan, dan cara cepat."
              : "Periksa koneksi internet, lalu muat ulang halaman."}
          </p>
          <div className="mt-8 flex justify-center">
            <CtaButton href={state === "locked" ? "/checkout/lengkap" : "/dashboard"} variant="green">
              {state === "locked" ? "Upgrade ke Lengkap" : "Ke Dashboard"}
            </CtaButton>
          </div>
        </Card>
      </Shell>
    );
  }

  if (phase.name === "play") {
    return (
      <PracticeScreen
        subtes={subtes}
        questions={phase.questions}
        idx={phase.idx}
        items={items}
        setItems={setItems}
        onGoTo={(i) => setPhase({ ...phase, idx: Math.max(0, Math.min(phase.questions.length - 1, i)) })}
        onFinish={() => {
          setPhase({ name: "summary", questions: phase.questions });
          window.scrollTo({ top: 0 });
        }}
      />
    );
  }

  if (phase.name === "summary") {
    return (
      <Summary
        subtes={subtes}
        questions={phase.questions}
        items={items}
        onRetry={(qs) => startWith(qs)}
        onReshuffle={() => startWith(phase.questions)}
        onSetup={() => setPhase({ name: "setup" })}
      />
    );
  }

  // Setup
  return (
    <Shell>
      <Panel className="mx-auto max-w-4xl p-6 sm:p-10 md:p-12">
        <Link href="/dashboard" className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> Dashboard
        </Link>
        <div className="mt-5 flex items-center gap-2">
          <Badge tone="green">Latihan per Kategori</Badge>
          <Badge tone="dark">Paket Lengkap</Badge>
        </div>
        <h1 className="mt-4 text-3xl font-medium sm:text-5xl">Latihan {subtes}</h1>
        <p className="mt-2 text-sm text-muted">{SUBTEST_NAMES[subtes]} · {SUBTITLES[subtes]}</p>
        <ul className="mt-6 grid gap-2 text-sm text-ink/80 sm:grid-cols-3">
          {["Tanpa timer, sepuasnya", "Cek jawaban kapan saja", "Pembahasan + cara cepat"].map((t) => (
            <li key={t} className="flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                <Check className="h-3 w-3" strokeWidth={3} />
              </span>
              {t}
            </li>
          ))}
        </ul>

        {pool && pool.length === 0 ? (
          <p className="mt-10 rounded-2xl bg-white p-5 text-sm text-muted">Soal {subtes} belum tersedia. Coba lagi setelah tryout baru terbit.</p>
        ) : (
          <>
            <h2 className="mt-10 font-sans text-sm font-semibold">Pilih materi</h2>
            <p className="mt-1 text-xs text-muted">Kosongkan untuk berlatih semua materi. Soal diambil dari semua Tryout SKD yang sudah terbit dan diacak.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Chip active={!picked.size} onClick={() => setPicked(new Set())}>
                Semua materi <span className="opacity-70">{pool?.length}</span>
              </Chip>
              {topics.map((t) => (
                <Chip
                  key={t.key}
                  active={picked.has(t.key)}
                  onClick={() =>
                    setPicked((prev) => {
                      const next = new Set(prev);
                      if (next.has(t.key)) next.delete(t.key);
                      else next.add(t.key);
                      return next;
                    })
                  }
                >
                  {t.label} <span className="opacity-70">{t.count}</span>
                </Chip>
              ))}
            </div>
            <Button variant="green" size="lg" className="mt-8 w-full sm:w-auto" onClick={() => startWith(selected)} disabled={!selected.length}>
              Mulai latihan · {selected.length} soal
            </Button>
          </>
        )}
      </Panel>
    </Shell>
  );
}

function Shell({ children }: { children?: ReactNode }) {
  return (
    <>
      <header className="container flex h-16 items-center">
        <Logo />
      </header>
      <main className="container pb-16 pt-2 md:pt-6">{children}</main>
    </>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={clsx(
        "inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-xs font-semibold transition-colors",
        active ? "border-brand-600 bg-brand-600 text-white" : "border-line bg-white text-ink hover:border-ink",
      )}
    >
      {children}
    </button>
  );
}

/* ───────────── Practice screen ───────────── */

function PracticeScreen({
  subtes,
  questions,
  idx,
  items,
  setItems,
  onGoTo,
  onFinish,
}: {
  subtes: Subtes;
  questions: PracticeQuestion[];
  idx: number;
  items: Record<string, PracticeItem>;
  setItems: (fn: (prev: Record<string, PracticeItem>) => Record<string, PracticeItem>) => void;
  onGoTo: (i: number) => void;
  onFinish: () => void;
}) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const q = questions[idx];
  const item = items[q.id] ?? {};
  const answer = item.answer;
  const verdict = judge(q, item);
  const best = answer ? bestLabel(q, answer) : undefined;
  const stats = summarize(questions, items);
  const done = questions.length - stats.open;

  useEffect(() => setError(null), [q.id]);

  const goTo = (i: number) => {
    onGoTo(i);
    setSheetOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const choose = (label: OptionLabel) => {
    if (answer) return; // locked after the reveal
    setItems((prev) => ({ ...prev, [q.id]: { ...prev[q.id], choice: label } }));
  };
  const reveal = async () => {
    if (answer || loading) return;
    setLoading(true);
    setError(null);
    try {
      const a = await getPracticeAnswer(q.id);
      setItems((prev) => ({ ...prev, [q.id]: { ...prev[q.id], answer: a } }));
    } catch (e) {
      if (!leaveIfSessionEnded(e)) setError("Jawaban gagal dimuat. Periksa koneksi internet lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  const nav = <PracticeNav questions={questions} items={items} current={idx} onSelect={goTo} />;

  return (
    <div className="min-h-screen bg-white pb-28 lg:pb-10">
      <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur">
        <div className="container flex h-16 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="hidden sm:block"><Logo /></span>
            <Badge tone="green" className="shrink-0">{subtes}</Badge>
            <span className="hidden truncate text-sm text-muted md:inline">Latihan {SUBTEST_NAMES[subtes]}</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-xs font-semibold sm:px-4 sm:text-sm" aria-live="polite">
            <span className="text-brand-700">Benar {stats.correct}</span>
            <span className="text-muted">·</span>
            <span className="text-red-600">Salah {stats.wrong}</span>
          </div>
          <Button variant="green" size="sm" onClick={onFinish}>
            Selesai
          </Button>
        </div>
      </header>

      <main className="container grid gap-6 pt-6 lg:grid-cols-[1fr_320px] lg:pt-10">
        <Card className="p-5 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold">
              Soal {idx + 1} <span className="font-normal text-muted">dari {questions.length}</span>
            </span>
            <div className="flex flex-wrap gap-1.5">
              <Badge tone="grey">{q.subtopic}</Badge>
              <Badge tone="white" className="ring-1 ring-line">Tryout #{q.tryoutNumber}</Badge>
            </div>
          </div>
          <p className="mt-5 whitespace-pre-line text-base leading-relaxed text-ink sm:text-lg">{q.stem}</p>
          {q.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- images from the question-images bucket
            <img src={q.imageUrl} alt="Gambar soal" className="mt-5 max-h-80 rounded-2xl border border-line" />
          )}

          <div className="mt-6 space-y-3" role="radiogroup" aria-label="Pilihan jawaban">
            {(answer?.options ?? q.options).map((o) => {
              const selected = item.choice === o.label;
              const isBest = !!answer && o.label === best;
              const isWrongPick = !!answer && selected && !isBest;
              return (
                <button
                  key={o.label}
                  role="radio"
                  aria-checked={selected}
                  onClick={() => choose(o.label)}
                  disabled={!!answer}
                  className={clsx(
                    "flex w-full items-start gap-3 rounded-2xl border p-4 text-left text-sm transition-colors sm:text-base",
                    isBest
                      ? "border-brand-600 bg-brand-50 text-brand-800"
                      : isWrongPick
                        ? "border-red-300 bg-red-50 text-red-800"
                        : selected
                          ? "border-brand-600 bg-brand-50 text-brand-800"
                          : answer
                            ? "border-line text-ink/70"
                            : "border-line hover:border-ink",
                  )}
                >
                  <span
                    className={clsx(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                      isBest ? "bg-brand-600 text-white" : isWrongPick ? "bg-red-500 text-white" : selected ? "bg-brand-600 text-white" : "bg-surface text-ink",
                    )}
                  >
                    {isBest ? <Check className="h-4 w-4" /> : isWrongPick ? <X className="h-4 w-4" /> : o.label}
                  </span>
                  <span className={clsx("flex-1 pt-0.5", (selected || isBest) && "font-semibold")}>{o.text}</span>
                  {answer && subtes === "TKP" && (
                    <span className={clsx("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold", isBest ? "bg-brand-600 text-white" : "bg-surface text-muted")}>
                      {o.points} poin
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {error && <p role="alert" className="mt-5 rounded-2xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}

          {!answer ? (
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Button variant="green" className="w-full sm:w-auto sm:flex-1" onClick={reveal} disabled={!item.choice || loading}>
                {loading && item.choice ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                {item.choice ? "Cek jawaban" : "Pilih jawaban dulu"}
              </Button>
              <Button variant="outline" className="w-full sm:w-auto" onClick={reveal} disabled={loading}>
                {loading && !item.choice ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4" />} Lihat jawaban
              </Button>
            </div>
          ) : (
            <div className="mt-6 space-y-3">
              <VerdictBanner verdict={verdict!} best={best!} subtes={subtes} />
              {answer.explanation && (
                <Accordion icon={<Lightbulb className="h-4 w-4 text-brand-600" />} title="Pembahasan" tone="grey">
                  {answer.explanation}
                </Accordion>
              )}
              {answer.quickTip && (
                <Accordion icon={<Zap className="h-4 w-4 fill-violet-600 text-violet-600" />} title="Cara Cepat" tone="violet">
                  {answer.quickTip}
                </Accordion>
              )}
            </div>
          )}

          <div className="mt-8 hidden items-center justify-between gap-3 lg:flex">
            <Button variant="outline" onClick={() => goTo(idx - 1)} disabled={idx === 0}>
              <ChevronLeft className="h-4 w-4" /> Sebelumnya
            </Button>
            {idx < questions.length - 1 ? (
              <Button variant="dark" onClick={() => goTo(idx + 1)}>
                Selanjutnya <ChevronRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button variant="green" onClick={onFinish}>
                Lihat hasil latihan
              </Button>
            )}
          </div>
        </Card>

        <aside className="hidden lg:block">
          <div className="sticky top-24 flex max-h-[calc(100vh-7rem)] flex-col rounded-3xl bg-surface p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-sans text-sm font-semibold">Nomor Soal</h2>
              <span className="text-xs text-muted">{done}/{questions.length} dicek</span>
            </div>
            <div className="-mx-3 mt-5 min-h-0 overflow-y-auto px-3 py-1">{nav}</div>
          </div>
        </aside>
      </main>

      {/* Mobile bottom bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white p-3 lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-2">
          <Button variant="outline" size="md" className="flex-1 px-3" onClick={() => goTo(idx - 1)} disabled={idx === 0} aria-label="Soal sebelumnya">
            <ChevronLeft className="h-4 w-4" /> Kembali
          </Button>
          <Button variant="outline" size="md" className="flex-1 px-3" onClick={() => setSheetOpen(true)}>
            <LayoutGrid className="h-4 w-4" /> {done}/{questions.length}
          </Button>
          {idx < questions.length - 1 ? (
            <Button variant="dark" size="md" className="flex-1 px-3" onClick={() => goTo(idx + 1)}>
              Lanjut <ChevronRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button variant="green" size="md" className="flex-1 px-3" onClick={onFinish}>
              Hasil
            </Button>
          )}
        </div>
      </div>

      {sheetOpen && (
        <div className="fixed inset-0 z-40 bg-ink/50 lg:hidden" onClick={() => setSheetOpen(false)}>
          <div
            className="absolute inset-x-0 bottom-0 flex max-h-[80vh] flex-col rounded-t-3xl bg-white"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Daftar nomor soal"
          >
            <div className="shrink-0 border-b border-line px-6 pb-4 pt-3">
              <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-slate-200" />
              <div className="flex items-center justify-between">
                <h2 className="font-sans text-base font-semibold">
                  Nomor Soal <span className="ml-1 text-xs font-normal text-muted">{done}/{questions.length} dicek</span>
                </h2>
                <button onClick={() => setSheetOpen(false)} className="flex h-9 w-9 items-center justify-center rounded-full bg-surface" aria-label="Tutup">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="min-h-0 overflow-y-auto px-6 pb-6 pt-4">{nav}</div>
          </div>
        </div>
      )}
    </div>
  );
}

function VerdictBanner({ verdict, best, subtes }: { verdict: Verdict; best: OptionLabel; subtes: Subtes }) {
  const bestText = subtes === "TKP" ? `Jawaban terbaik: ${best} (5 poin)` : `Jawaban benar: ${best}`;
  return (
    <div
      className={clsx(
        "flex items-center gap-3 rounded-2xl p-4 text-sm font-semibold",
        verdict === "correct" && "bg-brand-50 text-brand-800",
        verdict === "wrong" && "bg-red-50 text-red-700",
        verdict === "revealed" && "bg-surface text-ink",
      )}
    >
      <span
        className={clsx(
          "flex h-7 w-7 shrink-0 items-center justify-center rounded-full",
          verdict === "correct" ? "bg-brand-600 text-white" : verdict === "wrong" ? "bg-red-500 text-white" : "bg-white text-ink",
        )}
      >
        {verdict === "correct" ? <Check className="h-4 w-4" /> : verdict === "wrong" ? <X className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </span>
      {verdict === "correct" ? `Tepat! ${bestText}.` : verdict === "wrong" ? `Belum tepat. ${bestText}.` : `${bestText}.`}
    </div>
  );
}

function Accordion({ icon, title, tone, children }: { icon: ReactNode; title: string; tone: "grey" | "violet"; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={clsx("rounded-2xl", tone === "grey" ? "bg-surface" : "border border-violet-200 bg-violet-50")}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-2 p-4 text-left">
        {icon}
        <span className={clsx("flex-1 text-sm font-semibold", tone === "violet" && "text-violet-800")}>{title}</span>
        <ChevronDown className={clsx("h-4 w-4 text-muted transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <p className={clsx("-mt-1 whitespace-pre-line px-4 pb-4 text-sm leading-relaxed", tone === "grey" ? "text-muted" : "text-violet-900")}>{children}</p>
      )}
    </div>
  );
}

function PracticeNav({
  questions,
  items,
  current,
  onSelect,
}: {
  questions: PracticeQuestion[];
  items: Record<string, PracticeItem>;
  current: number;
  onSelect: (i: number) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    root.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "nearest" });
  }, [current]);

  return (
    <div ref={root}>
      <div className="grid grid-cols-5 gap-2">
        {questions.map((q, i) => {
          const v = judge(q, items[q.id]);
          const picked = !!items[q.id]?.choice;
          return (
            <button
              key={q.id}
              onClick={() => onSelect(i)}
              aria-label={`Soal ${i + 1}`}
              aria-current={i === current}
              className={clsx(
                "flex h-11 items-center justify-center rounded-xl text-sm font-semibold transition-colors",
                v === "correct"
                  ? "bg-brand-600 text-white"
                  : v === "wrong"
                    ? "bg-red-500 text-white"
                    : v === "revealed"
                      ? "bg-slate-300 text-ink"
                      : picked
                        ? "bg-brand-100 text-brand-800"
                        : i === current
                          ? "bg-white text-ink"
                          : "bg-white text-ink ring-1 ring-inset ring-line hover:bg-slate-200",
                i === current && "ring-2 ring-ink ring-offset-2",
              )}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
      <div className="mt-6 grid grid-cols-2 gap-2 text-[11px] text-muted">
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-brand-600" /> Benar</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-red-500" /> Salah</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-slate-300" /> Lihat jawaban</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-white ring-1 ring-line" /> Belum dicek</span>
      </div>
    </div>
  );
}

/* ───────────── Summary ───────────── */

function Summary({
  subtes,
  questions,
  items,
  onRetry,
  onReshuffle,
  onSetup,
}: {
  subtes: Subtes;
  questions: PracticeQuestion[];
  items: Record<string, PracticeItem>;
  onRetry: (qs: PracticeQuestion[]) => void;
  onReshuffle: () => void;
  onSetup: () => void;
}) {
  const s = summarize(questions, items);
  const retry = toRetry(questions, items);
  const checked = s.correct + s.wrong + s.revealed;
  const pct = checked ? Math.round((s.correct / checked) * 100) : 0;

  return (
    <Shell>
      <Panel className="mx-auto max-w-4xl p-6 sm:p-10 md:p-12">
        <Badge tone="green">Hasil latihan</Badge>
        <h1 className="mt-4 text-3xl font-medium sm:text-5xl">Latihan {subtes}</h1>
        <p className="mt-2 text-sm text-muted">
          {checked ? `${s.correct} dari ${checked} soal yang dicek tepat (${pct}%).` : "Belum ada soal yang dicek."}
          {s.open > 0 && ` ${s.open} soal belum dicek.`}
        </p>

        <div className="mt-8 grid grid-cols-3 gap-3 text-center">
          {[
            { n: s.correct, label: "Benar", cls: "bg-brand-50 text-brand-700" },
            { n: s.wrong, label: "Salah", cls: "bg-red-50 text-red-600" },
            { n: s.revealed, label: "Lihat jawaban", cls: "bg-white text-ink" },
          ].map((x) => (
            <div key={x.label} className={clsx("rounded-2xl p-4", x.cls)}>
              <div className="font-display text-3xl font-semibold">{x.n}</div>
              <div className="text-xs text-muted">{x.label}</div>
            </div>
          ))}
        </div>

        {s.topics.length > 0 && (
          <div className="mt-10">
            <h2 className="font-sans text-sm font-semibold">Per materi <span className="font-normal text-muted">(yang paling perlu dilatih di atas)</span></h2>
            <div className="mt-4 space-y-4">
              {s.topics.map((t) => {
                const n = t.correct + t.wrong + t.revealed;
                return (
                  <div key={t.key}>
                    <div className="mb-1.5 flex items-baseline justify-between text-sm">
                      <span className="font-semibold">{t.label}</span>
                      <span className="text-muted">{t.correct}/{n} tepat</span>
                    </div>
                    <ProgressBar value={t.correct} max={n} tone={t.correct / n >= 0.7 ? "green" : "amber"} />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          {retry.length > 0 && (
            <Button variant="green" onClick={() => onRetry(retry)}>
              <RotateCcw className="h-4 w-4" /> Ulangi yang salah ({retry.length})
            </Button>
          )}
          <Button variant="dark" onClick={onReshuffle}>
            <Shuffle className="h-4 w-4" /> Acak ulang ({questions.length} soal)
          </Button>
          <Button variant="outline" onClick={onSetup}>Ganti materi</Button>
          <Link href="/dashboard" className={buttonClass("outline", "md")}>Ke Dashboard</Link>
        </div>
      </Panel>
    </Shell>
  );
}
