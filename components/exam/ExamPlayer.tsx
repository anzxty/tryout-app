"use client";

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Clock, Flag, LayoutGrid, Loader2, X } from "lucide-react";
import { SUBTEST_NAMES } from "@/lib/scoring";
import { getTryout, TryoutLockedError } from "@/lib/tryouts";
import { formatRupiah } from "@/data/plans";
import { EXTRA_TRYOUT_PRICE } from "@/data/catalog";
import { finishAttempt, getFinishedAttempt, getOpenAttempt, saveProgress, startAttempt, type FinishedSummary } from "@/lib/attempts";
import { FREE_TRYOUT_ID, isFreeAttemptUsed, tryState } from "@/lib/free-try";
import type { PlanId } from "@/lib/plan";
import { usePlan } from "@/lib/usePlan";
import { isSessionEnded, sessionEndedUrl } from "@/lib/session";

/** This account logged in on another device: leave for the sign-in page (answers saved so far stay). */
function leaveIfSessionEnded(e: unknown): boolean {
  if (!isSessionEnded(e)) return false;
  window.location.assign(sessionEndedUrl(window.location.pathname));
  return true;
}
import { formatClock } from "@/lib/format";
import type { ExamConfig, ExamQuestion, InProgressAttempt, OptionLabel } from "@/lib/types";
import { Logo } from "@/components/layout/Logo";
import { Badge, Card } from "@/components/ui/primitives";
import { Button, CtaButton } from "@/components/ui/Button";
import { ExamIntro } from "./ExamIntro";
import { orderQuestions } from "@/lib/question-order";
import { addSeconds } from "@/lib/time-stats";
import { FreeTryUsed } from "./FreeTryUsed";
import { QuestionNav } from "./QuestionNav";
import { FinishDialog } from "./FinishDialog";

export function ExamPlayer({ tryoutId = FREE_TRYOUT_ID }: { tryoutId?: string }) {
  const { user, plan } = usePlan();
  // The middleware only lets signed-in users reach this page; wait for the session and plan to load.
  if (!user || !plan) return <div className="min-h-screen" />;
  return <ExamSession key={`${user.id}-${tryoutId}-${plan}`} tryoutId={tryoutId} plan={plan} />;
}

const SAVE_DELAY_MS = 500;
/** Longest gap between clock ticks still counted as time on a question. */
const MAX_TICK_GAP_S = 5;
/** Save counted question time at least this often (seconds). */
const TIME_SAVE_EVERY_S = 15;

function ExamSession({ tryoutId, plan }: { tryoutId: string; plan: PlanId }) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [tryout, setTryout] = useState<{ config: ExamConfig; questions: ExamQuestion[] } | null>(null);
  const [unavailable, setUnavailable] = useState<"missing" | "locked" | "buy" | null>(null);
  const [attempt, setAttempt] = useState<InProgressAttempt | null>(null);
  /** Free plan, and its one attempt is finished: show that result instead of the intro. */
  const [used, setUsed] = useState<FinishedSummary | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const submitted = useRef(false);
  const saveTimer = useRef<number | undefined>(undefined);
  // Time per question: seconds on screen not yet merged into the answers, and when time was last counted.
  const pendingTime = useRef<Record<string, number>>({});
  const countedUntil = useRef(0);

  const finish = useCallback(
    async (a: InProgressAttempt) => {
      if (submitted.current) return;
      submitted.current = true;
      window.clearTimeout(saveTimer.current);
      setBusy(true);
      try {
        await finishAttempt(a);
        router.push("/hasil");
      } catch (e) {
        if (leaveIfSessionEnded(e)) return;
        submitted.current = false;
        setBusy(false);
        setSaveError("Gagal mengirim jawaban. Periksa koneksi internet, lalu tekan Selesai lagi.");
      }
    },
    [router],
  );

  // Restore an open attempt from the database (any device), or submit it if time ran out while away.
  useEffect(() => {
    let active = true;
    Promise.all([getTryout(tryoutId), getOpenAttempt(tryoutId), getFinishedAttempt(tryoutId)])
      .then(([t, saved, finished]) => {
        if (!active) return;
        if (!t) return setUnavailable("missing");
        setTryout(t);
        if (saved && saved.deadline > Date.now()) setAttempt(saved);
        else if (saved) void finish(saved);
        else if (finished && tryState(plan, false, true) === "used") setUsed(finished);
      })
      .catch((e) => {
        if (!active || leaveIfSessionEnded(e)) return;
        // A Tryout tambahan (#14+) is bought, not part of a plan.
        if (e instanceof TryoutLockedError) setUnavailable(e.message.includes("tambahan") ? "buy" : "locked");
        else setSaveError("Gagal memuat tryout. Muat ulang halaman.");
      })
      .finally(() => active && setMounted(true));
    return () => {
      active = false;
    };
  }, [finish, plan, tryoutId]);

  /** Adds the time since the last count to the question on screen (only while the tab is visible). */
  const countTime = (a: InProgressAttempt) => {
    const t = Date.now();
    const since = countedUntil.current;
    countedUntil.current = t;
    if (!since || !tryout || submitted.current || document.visibilityState !== "visible") return;
    const id = orderQuestions(tryout.questions, a.order)[a.current]?.id;
    // Ticks come every second; a longer gap means the device slept, which is not time spent.
    if (id) pendingTime.current[id] = (pendingTime.current[id] ?? 0) + Math.min(MAX_TICK_GAP_S, (t - since) / 1000);
  };
  /** The attempt with all counted time merged into its answers. */
  const withTime = (a: InProgressAttempt): InProgressAttempt => {
    countTime(a);
    const pending = pendingTime.current;
    pendingTime.current = {};
    return { ...a, answers: addSeconds(a.answers, pending) };
  };

  // Autosave shortly after the last change.
  const scheduleSave = (a: InProgressAttempt) => {
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      saveProgress(a)
        .then(() => setSaveError(null))
        .catch((e) => {
          if (!leaveIfSessionEnded(e)) setSaveError("Jawaban belum tersimpan. Periksa koneksi internet.");
        });
    }, SAVE_DELAY_MS);
  };
  useEffect(() => () => window.clearTimeout(saveTimer.current), []);

  // Tick the clock and auto-submit at 0.
  useEffect(() => {
    if (!attempt) return;
    const id = window.setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= attempt.deadline) return void finish(withTime(attempt));
      countTime(attempt);
      // Save the time now and then, so closing the page loses little of it.
      const pending = Object.values(pendingTime.current).reduce((s, v) => s + v, 0);
      if (pending >= TIME_SAVE_EVERY_S) update((a) => a);
    }, 1000);
    return () => window.clearInterval(id);
  }, [attempt, finish]);

  const update = (fn: (a: InProgressAttempt) => InProgressAttempt) => {
    // Count time against the question on screen before the change (e.g. before moving on).
    if (attempt) countTime(attempt);
    const pending = pendingTime.current;
    pendingTime.current = {};
    setAttempt((prev) => {
      if (!prev) return prev;
      const next = fn({ ...prev, answers: addSeconds(prev.answers, pending) });
      scheduleSave(next);
      return next;
    });
  };

  // Hidden tab: count up to now and save. Visible again: start counting from now.
  useEffect(() => {
    if (!attempt) return;
    const onVisibility = () => {
      if (document.visibilityState === "visible") countedUntil.current = Date.now();
      else update((a) => a);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  });

  const start = async () => {
    if (busy || !tryout) return;
    setBusy(true);
    setSaveError(null);
    try {
      const { config } = tryout;
      const a = await startAttempt(config.id, config.title, config.durationMinutes);
      setNow(Date.now());
      setAttempt(a);
    } catch (e) {
      if (leaveIfSessionEnded(e)) return;
      // Finished in another tab or device meanwhile: show that result.
      if (isFreeAttemptUsed(e)) {
        const finished = await getFinishedAttempt(tryout.config.id).catch(() => null);
        if (finished) return setUsed(finished);
      }
      setSaveError("Gagal memulai tryout. Periksa koneksi internet lalu coba lagi.");
    } finally {
      setBusy(false);
    }
  };

  if (!mounted) return <div className="min-h-screen" />;

  if (unavailable) {
    return (
      <>
        <header className="container flex h-16 items-center">
          <Logo />
        </header>
        <main className="container py-16">
          <Card className="mx-auto max-w-lg p-8 text-center sm:p-10">
            <h1 className="text-2xl font-medium sm:text-3xl">
              {unavailable === "buy" ? "Tryout tambahan ini belum kamu beli" : unavailable === "locked" ? "Tryout ini belum termasuk paketmu" : "Tryout belum tersedia"}
            </h1>
            <p className="mt-3 text-sm text-muted">
              {unavailable === "buy"
                ? `Tryout tambahan dibuka berurutan, satu tryout per pembelian seharga ${formatRupiah(EXTRA_TRYOUT_PRICE)}.`
                : unavailable === "locked"
                ? "Upgrade paket untuk membuka tryout ini dan variasi soal lainnya."
                : "Soal untuk tryout ini sedang disiapkan. Coba tryout lain dulu, ya."}
            </p>
            <div className="mt-8 flex justify-center">
              <CtaButton href={unavailable === "buy" ? "/checkout/soal-tambahan" : unavailable === "locked" ? "/dashboard#harga" : "/dashboard"} variant="green">
                {unavailable === "buy" ? "Beli soal tambahan" : unavailable === "locked" ? "Lihat Paket" : "Ke Dashboard"}
              </CtaButton>
            </div>
          </Card>
        </main>
      </>
    );
  }

  if (!tryout) {
    return (
      <>
        <header className="container flex h-16 items-center">
          <Logo />
        </header>
        {saveError && (
          <p role="alert" className="container mt-4 rounded-2xl bg-red-50 p-4 text-sm text-red-700">{saveError}</p>
        )}
      </>
    );
  }

  const { config } = tryout;
  // Every attempt shows the questions in its own random order (blocks stay TWK, TIU, TKP).
  const questions = orderQuestions(tryout.questions, attempt?.order);

  if (!attempt && used) {
    return (
      <>
        <header className="container flex h-16 items-center">
          <Logo />
        </header>
        <FreeTryUsed title={config.title} result={used} />
      </>
    );
  }

  if (!attempt) {
    return (
      <>
        <header className="container flex h-16 items-center">
          <Logo />
        </header>
        {saveError && (
          <p role="alert" className="container mt-4 rounded-2xl bg-red-50 p-4 text-sm text-red-700">{saveError}</p>
        )}
        <ExamIntro config={config} total={questions.length} onStart={start} starting={busy} freeTry={plan === "gratis"} />
      </>
    );
  }

  const idx = attempt.current;
  const q = questions[idx];
  const ans = attempt.answers[q.id] ?? {};
  const remaining = Math.max(0, (attempt.deadline - now) / 1000);
  const answered = questions.filter((x) => attempt.answers[x.id]?.choice).length;
  const flagged = questions.filter((x) => attempt.answers[x.id]?.flagged).length;

  const goTo = (i: number) => {
    update((a) => ({ ...a, current: Math.max(0, Math.min(questions.length - 1, i)) }));
    setSheetOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const choose = (label: OptionLabel) =>
    update((a) => ({ ...a, answers: { ...a.answers, [q.id]: { ...a.answers[q.id], choice: label } } }));
  const toggleFlag = () =>
    update((a) => ({ ...a, answers: { ...a.answers, [q.id]: { ...a.answers[q.id], flagged: !a.answers[q.id]?.flagged } } }));

  return (
    <div className="min-h-screen bg-white pb-28 lg:pb-10">
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur">
        <div className="container flex h-16 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="hidden sm:block"><Logo /></span>
            <Badge tone="green" className="shrink-0">{q.subtes}</Badge>
            <span className="hidden truncate text-sm text-muted md:inline">{SUBTEST_NAMES[q.subtes]}</span>
          </div>
          <div
            className={clsx(
              "flex items-center gap-1.5 rounded-full px-4 py-2 font-display text-base font-semibold tabular-nums",
              remaining < 60 ? "animate-pulse bg-red-100 text-red-700" : "bg-ink text-white",
            )}
            aria-live="polite"
            aria-label="Sisa waktu"
          >
            <Clock className="h-4 w-4" /> {formatClock(remaining)}
          </div>
          <Button variant="green" size="sm" onClick={() => setConfirmOpen(true)} disabled={busy}>
            {busy ? <><Loader2 className="h-4 w-4 animate-spin" /> Mengirim…</> : "Selesai"}
          </Button>
        </div>
      </header>

      {saveError && (
        <div role="alert" className="container mt-4">
          <p className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">{saveError}</p>
        </div>
      )}

      <main className="container grid gap-6 pt-6 lg:grid-cols-[1fr_320px] lg:pt-10">
        {/* Question */}
        <Card className="p-5 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold">
              Soal {idx + 1} <span className="font-normal text-muted">dari {questions.length}</span>
            </span>
            <Badge tone="grey">{q.subtopic}</Badge>
          </div>
          <p className="mt-5 whitespace-pre-line text-base leading-relaxed text-ink sm:text-lg">{q.stem}</p>
          {q.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- admin-provided URLs from any host
            <img src={q.imageUrl} alt="Gambar soal" className="mt-5 max-h-80 rounded-2xl border border-line" />
          )}

          <div className="mt-6 space-y-3" role="radiogroup" aria-label="Pilihan jawaban">
            {q.options.map((o) => {
              const selected = ans.choice === o.label;
              return (
                <button
                  key={o.label}
                  role="radio"
                  aria-checked={selected}
                  onClick={() => choose(o.label)}
                  className={clsx(
                    "flex w-full items-start gap-3 rounded-2xl border p-4 text-left text-sm transition-colors sm:text-base",
                    selected ? "border-brand-600 bg-brand-50 text-brand-800" : "border-line hover:border-ink",
                  )}
                >
                  <span
                    className={clsx(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                      selected ? "bg-brand-600 text-white" : "bg-surface text-ink",
                    )}
                  >
                    {o.label}
                  </span>
                  <span className={clsx("pt-0.5", selected && "font-semibold")}>{o.text}</span>
                </button>
              );
            })}
          </div>

          {/* Phones/tablets: previous/next live in the bottom bar; flagging stays here. */}
          <Button
            variant="outline"
            size="md"
            onClick={toggleFlag}
            aria-pressed={!!ans.flagged}
            className={clsx("mt-6 w-full lg:hidden", ans.flagged && "!border-amber-400 !bg-amber-50 !text-amber-800")}
          >
            <Flag className="h-4 w-4" /> {ans.flagged ? "Batal Ragu" : "Ragu-ragu"}
          </Button>

          <div className="mt-8 hidden items-center justify-between gap-3 lg:flex">
            <Button variant="outline" onClick={() => goTo(idx - 1)} disabled={idx === 0}>
              <ChevronLeft className="h-4 w-4" /> Sebelumnya
            </Button>
            <Button
              variant="outline"
              onClick={toggleFlag}
              // "!" so the flagged colours win over the outline variant's white background.
              className={clsx(ans.flagged && "!border-amber-400 !bg-amber-50 !text-amber-800")}
            >
              <Flag className="h-4 w-4" /> {ans.flagged ? "Batal Ragu" : "Ragu-ragu"}
            </Button>
            {idx < questions.length - 1 ? (
              <Button variant="dark" onClick={() => goTo(idx + 1)}>
                Selanjutnya <ChevronRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button variant="green" onClick={() => setConfirmOpen(true)}>
                Selesai
              </Button>
            )}
          </div>
        </Card>

        {/* Desktop navigator */}
        <aside className="hidden lg:block">
          {/* 110 numbers are taller than the screen: the panel fits the viewport and scrolls inside. */}
          <div className="sticky top-24 flex max-h-[calc(100vh-7rem)] flex-col rounded-3xl bg-surface p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-sans text-sm font-semibold">Nomor Soal</h2>
              <span className="text-xs text-muted">{answered}/{questions.length} dijawab</span>
            </div>
            <div className="-mx-3 mt-5 min-h-0 overflow-y-auto px-3 py-1">
              <QuestionNav questions={questions} answers={attempt.answers} current={idx} onSelect={goTo} />
            </div>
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
            <LayoutGrid className="h-4 w-4" /> {answered}/{questions.length}
          </Button>
          {idx < questions.length - 1 ? (
            <Button variant="dark" size="md" className="flex-1 px-3" onClick={() => goTo(idx + 1)}>
              Lanjut <ChevronRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button variant="green" size="md" className="flex-1 px-3" onClick={() => setConfirmOpen(true)}>
              Selesai
            </Button>
          )}
        </div>
      </div>

      {/* Mobile bottom sheet navigator */}
      {sheetOpen && (
        <div className="fixed inset-0 z-40 bg-ink/50 lg:hidden" onClick={() => setSheetOpen(false)}>
          <div
            className="absolute inset-x-0 bottom-0 flex max-h-[80vh] flex-col rounded-t-3xl bg-white"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Daftar nomor soal"
          >
            {/* Header stays put; only the numbers scroll, so the close button is always reachable. */}
            <div className="shrink-0 border-b border-line px-6 pb-4 pt-3">
              <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-slate-200" />
              <div className="flex items-center justify-between">
                <h2 className="font-sans text-base font-semibold">
                  Nomor Soal <span className="ml-1 text-xs font-normal text-muted">{answered}/{questions.length} dijawab</span>
                </h2>
                <button onClick={() => setSheetOpen(false)} className="flex h-9 w-9 items-center justify-center rounded-full bg-surface" aria-label="Tutup">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="min-h-0 overflow-y-auto px-6 pb-6 pt-4">
              <QuestionNav questions={questions} answers={attempt.answers} current={idx} onSelect={goTo} />
            </div>
          </div>
        </div>
      )}

      {confirmOpen && (
        <FinishDialog
          answered={answered}
          flagged={flagged}
          total={questions.length}
          onCancel={() => setConfirmOpen(false)}
          onConfirm={() => {
            setConfirmOpen(false);
            void finish(withTime(attempt));
          }}
        />
      )}
    </div>
  );
}
