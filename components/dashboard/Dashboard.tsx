"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BookOpen, Clock, Crown, Flame, PlayCircle, ShieldCheck, Target, Trophy, TrendingUp } from "lucide-react";
import { useIsAdmin } from "@/lib/admin";
import { latihan, tryouts } from "@/data/catalog";
import { getPlan } from "@/data/plans";
import { getFinishedAttempt, getHistory, getLatestResult, getOpenAttempt } from "@/lib/attempts";
import { FREE_TRYOUT_ID, tryState } from "@/lib/free-try";
import { usePlan } from "@/lib/usePlan";
import { canAccess } from "@/lib/plan";
import { isBestAnswer, SUBTESTS, SUBTEST_NAMES } from "@/lib/scoring";
import { getAttemptReview, getExtraTryouts, getPublishedTryoutIds, tryoutHref, type ExtraTryout } from "@/lib/tryouts";
import { formatDate } from "@/lib/format";
import { EXAM_FORMAT } from "@/lib/exam-format";
import type { AttemptResult, HistoryEntry, InProgressAttempt, Question } from "@/lib/types";
import { Badge, Card, Panel, ProgressBar } from "@/components/ui/primitives";
import { CtaButton, buttonClass } from "@/components/ui/Button";
import { PricingCards } from "@/components/pricing/PricingCards";
import { CatalogCard, ExtraTryoutCard } from "./CatalogCard";
import { AdminBankCard } from "./AdminBankCard";

/** Consecutive days (ending today or yesterday) with at least one finished tryout. */
function dayStreak(history: HistoryEntry[]): number {
  const days = new Set(history.map((h) => new Date(h.date).toDateString()));
  const d = new Date();
  if (!days.has(d.toDateString())) d.setDate(d.getDate() - 1);
  let streak = 0;
  while (days.has(d.toDateString())) {
    streak += 1;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

export function Dashboard() {
  const { user, plan } = usePlan();
  const userId = user?.id;
  const isAdmin = useIsAdmin(userId);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [last, setLast] = useState<AttemptResult | null>(null);
  const [inProgress, setInProgress] = useState<InProgressAttempt | null>(null);
  const [freeFinished, setFreeFinished] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [reviewed, setReviewed] = useState<Question[]>([]);
  const [published, setPublished] = useState<string[]>(["skd-1"]);
  const [extras, setExtras] = useState<ExtraTryout[]>([]);
  const [pendingExtras, setPendingExtras] = useState(0);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    Promise.all([getHistory(), getLatestResult(), getOpenAttempt(FREE_TRYOUT_ID), getPublishedTryoutIds(), getFinishedAttempt(FREE_TRYOUT_ID)])
      .then(async ([h, r, a, p, f]) => {
        if (!active) return;
        setHistory(h);
        setLast(r);
        setInProgress(a && a.deadline > Date.now() ? a : null);
        setFreeFinished(!!f);
        setPublished(p);
        const qs = r ? await getAttemptReview(r.id) : [];
        if (active) setReviewed(qs);
      })
      .catch(() => active && setLoadError(true));
    // Tryout tambahan the user owns; failing to load them must not break the dashboard.
    getExtraTryouts()
      .then((e) => {
        if (!active) return;
        setExtras(e.tryouts.filter((t) => t.owned));
        setPendingExtras(e.pending);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [userId]);

  const maxScore = last?.maxTotal ?? EXAM_FORMAT.questionsPerTryout * EXAM_FORMAT.correctPoints;
  const best = history.length ? Math.max(...history.map((h) => h.total)) : 0;
  const avg = history.length ? Math.round(history.reduce((s, h) => s + h.total, 0) / history.length) : 0;

  // Subtopics missed in the last attempt (one badge per subtopic)
  const weak = last
    ? [...new Map(reviewed.filter((q) => !isBestAnswer(q, last.answers[q.id]?.choice)).map((q) => [`${q.subtes}-${q.subtopic}`, q])).values()].slice(0, 4)
    : [];

  // The free plan has one attempt at Tryout SKD #1: once finished, its buttons open the result.
  const freeTry = plan ? tryState(plan, !!inProgress, freeFinished) : "start";

  const answeredInProgress = inProgress ? Object.values(inProgress.answers).filter((a) => a.choice).length : 0;

  return (
    <main className="container space-y-10 pb-20 pt-6 md:space-y-14 md:pt-10">
      {/* Greeting */}
      <section className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex flex-wrap gap-2">
            {isAdmin && (
              <Badge tone="dark">
                <ShieldCheck className="h-3 w-3" /> Admin
              </Badge>
            )}
            {plan && (
              <Badge tone={plan === "gratis" ? "grey" : "green"}>
                {plan !== "gratis" && <Crown className="h-3 w-3" />} Paket {getPlan(plan).name}
              </Badge>
            )}
            <Badge tone="grey">Target: CPNS 2026</Badge>
          </div>
          <h1 className="mt-3 text-3xl font-medium sm:text-5xl">Halo, {user?.name.split(" ")[0] ?? "…"} 👋</h1>
          <p className="mt-2 text-sm text-muted">Yuk lanjutkan latihan. Konsisten sedikit setiap hari lebih baik daripada sekali banyak.</p>
        </div>
        <CtaButton href={freeTry === "used" ? "/hasil" : "/tryout"} variant="green">
          {freeTry === "continue" ? "Lanjutkan Tryout" : freeTry === "used" ? "Lihat hasil & pembahasan" : "Mulai Tryout SKD #1"}
        </CtaButton>
      </section>

      {isAdmin && <AdminBankCard />}

      {loadError && (
        <p role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">
          Gagal memuat riwayat tryout. Periksa koneksi internet, lalu muat ulang halaman.
        </p>
      )}

      {/* Stats */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { icon: BookOpen, label: "Tryout selesai", value: String(history.length) },
          { icon: Trophy, label: "Skor terbaik", value: `${best}/${maxScore}` },
          { icon: Target, label: "Rata-rata skor", value: `${avg}/${maxScore}` },
          { icon: Flame, label: "Hari beruntun", value: String(dayStreak(history)) },
        ].map((s) => (
          <Card key={s.label} className="p-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 text-brand-700">
              <s.icon className="h-5 w-5" />
            </span>
            <div className="mt-4 font-display text-2xl font-medium sm:text-3xl">{s.value}</div>
            <div className="mt-1 text-xs text-muted">{s.label}</div>
          </Card>
        ))}
      </section>

      {/* Continue + progress */}
      <section className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
        <Panel className="flex flex-col p-6 sm:p-8">
          <div className="flex items-center justify-between">
            <Badge tone="green">Gratis</Badge>
            <span className="flex items-center gap-1 text-xs text-muted">
              <Clock className="h-3.5 w-3.5" /> {EXAM_FORMAT.minutes} menit
            </span>
          </div>
          <h2 className="mt-4 text-2xl font-medium sm:text-3xl">Tryout SKD #1</h2>
          <p className="mt-2 text-sm text-muted">
            {EXAM_FORMAT.perSubtest.TWK} TWK · {EXAM_FORMAT.perSubtest.TIU} TIU · {EXAM_FORMAT.perSubtest.TKP} TKP, dengan pembahasan dan cara cepat di setiap soal.
          </p>
          {inProgress ? (
            <div className="mt-6">
              <div className="mb-2 flex justify-between text-xs">
                <span className="font-semibold">Sedang dikerjakan</span>
                <span className="text-muted">{answeredInProgress}/{EXAM_FORMAT.questionsPerTryout} dijawab</span>
              </div>
              <ProgressBar value={answeredInProgress} max={EXAM_FORMAT.questionsPerTryout} />
            </div>
          ) : last ? (
            <p className="mt-6 text-sm">
              Skor terakhir: <span className="font-semibold">{last.total}/{last.maxTotal}</span>{" "}
              <Badge tone={last.passed ? "green" : "amber"} className="ml-1">{last.passed ? "Lulus" : "Belum lulus"}</Badge>
            </p>
          ) : null}
          {freeTry === "used" ? (
            <div className="mt-auto flex flex-wrap gap-3 pt-8">
              <Link href="/hasil" className={buttonClass("dark", "md")}>
                Lihat Pembahasan
              </Link>
              <Link href="#harga" className={buttonClass("outline", "md")}>
                Upgrade untuk mengulang
              </Link>
            </div>
          ) : (
            <div className="mt-auto flex flex-wrap gap-3 pt-8">
              <Link href="/tryout" className={buttonClass("dark", "md")}>
                <PlayCircle className="h-4 w-4" /> {inProgress ? "Lanjutkan" : last ? "Ulangi Tryout" : "Mulai Sekarang"}
              </Link>
              {last && (
                <Link href="/hasil" className={buttonClass("outline", "md")}>
                  Lihat Pembahasan
                </Link>
              )}
            </div>
          )}
        </Panel>

        <Card className="p-6 sm:p-8">
          <div className="flex items-center justify-between">
            <h2 className="font-sans text-base font-semibold">Skor per Subtes</h2>
            <span className="text-[11px] text-muted">Garis hitam = ambang batas</span>
          </div>
          <div className="mt-6 space-y-5">
            {SUBTESTS.map((s) => {
              const v = last?.subtests[s].score ?? 0;
              const t = last?.subtests[s].threshold ?? EXAM_FORMAT.thresholds[s];
              const m = last?.subtests[s].max ?? EXAM_FORMAT.perSubtest[s] * EXAM_FORMAT.correctPoints;
              return (
                <div key={s}>
                  <div className="mb-2 flex items-baseline justify-between">
                    <div>
                      <span className="text-sm font-semibold">{s}</span>
                      <span className="ml-2 hidden text-xs text-muted sm:inline">{SUBTEST_NAMES[s]}</span>
                    </div>
                    <span className={`text-sm font-semibold ${v >= t ? "text-brand-700" : "text-amber-600"}`}>{v}/{m}</span>
                  </div>
                  <ProgressBar value={v} max={m} marker={t} tone={v >= t ? "green" : "amber"} />
                </div>
              );
            })}
          </div>
          {weak.length > 0 && (
            <div className="mt-8 border-t border-line pt-6">
              <h3 className="font-sans text-sm font-semibold">Perlu dipelajari lagi</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {weak.map((q) => (
                  <Badge key={q.id} tone="amber">{q.subtes} · {q.subtopic}</Badge>
                ))}
              </div>
            </div>
          )}
        </Card>
      </section>

      {/* History */}
      <section>
        <div className="flex items-end justify-between">
          <h2 className="text-2xl font-medium sm:text-3xl">Riwayat Tryout</h2>
          {history.length > 1 && history[0].total > history[1].total && (
            <span className="flex items-center gap-1 text-xs text-brand-700">
              <TrendingUp className="h-4 w-4" /> Skor naik {history[0].total - history[1].total} poin!
            </span>
          )}
        </div>
        <Card className="mt-5 divide-y divide-line">
          {history.length === 0 && (
            <div className="p-8 text-center">
              <p className="text-sm text-muted">Belum ada riwayat. Kerjakan tryout gratis pertamamu untuk melihat skor di sini.</p>
              <Link href="/tryout" className={buttonClass("green", "md", "mt-5")}>
                <PlayCircle className="h-4 w-4" /> Mulai Tryout Gratis
              </Link>
            </div>
          )}
          {history.slice(0, 5).map((h, i) => (
            <div key={`${h.date}-${i}`} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-sm font-semibold">{h.title}</div>
                <div className="text-xs text-muted">{formatDate(h.date)}</div>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:gap-4">
                {SUBTESTS.map((s) => (
                  <span key={s} className="text-xs text-muted">
                    {s} <span className="font-semibold text-ink">{h.scores[s]}</span>
                  </span>
                ))}
                <span className="font-display text-lg font-semibold">{h.total}/{h.maxTotal}</span>
                <Badge tone={h.passed ? "green" : "amber"}>{h.passed ? "Lulus" : "Belum lulus"}</Badge>
              </div>
            </div>
          ))}
        </Card>
      </section>

      {/* Tryout SKD catalog */}
      {plan && (
        <section>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-2xl font-medium sm:text-3xl">Tryout SKD</h2>
              <p className="mt-1 text-sm text-muted">
                {plan === "lengkap"
                  ? `Semua ${tryouts.length} tryout terbuka di paket ${getPlan(plan).name}.`
                  : `${getPlan(plan).tryouts} tryout terbuka di paket ${getPlan(plan).name}. Upgrade paket atau beli soal tambahan untuk variasi baru.`}
              </p>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {/* Only the tryouts the user's plan includes; more come from upgrading or buying extras. */}
            {tryouts.filter((t) => canAccess(plan, t)).map((t) => (
              <CatalogCard key={t.id} item={{ ...t, available: published.includes(t.id) }} plan={plan} used={t.id === FREE_TRYOUT_ID && freeTry === "used"} />
            ))}
            {extras.map((t) => (
              <CatalogCard
                key={t.id}
                item={{ id: t.id, kind: "tryout", title: t.title, subtitle: "Tryout tambahan", minPlan: "lengkap", available: true, href: tryoutHref(t.id), owned: true }}
                plan={plan}
              />
            ))}
            <ExtraTryoutCard pending={pendingExtras} />
          </div>

          <h2 className="mt-12 text-2xl font-medium sm:text-3xl">Latihan per Kategori</h2>
          <p className="mt-1 text-sm text-muted">Latihan tanpa timer per materi. Cek jawaban kapan saja, lengkap dengan pembahasan dan cara cepat.</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {latihan.map((l) => (
              <CatalogCard key={l.id} item={{ ...l, available: published.length > 0 }} plan={plan} />
            ))}
          </div>
        </section>
      )}

      {/* Plans */}
      {plan && plan !== "lengkap" && (
        <section id="harga" className="scroll-mt-20">
          <h2 className="text-2xl font-medium sm:text-3xl">{plan === "gratis" ? "Buka Lebih Banyak Tryout" : "Upgrade ke Paket Lengkap"}</h2>
          <p className="mt-1 text-sm text-muted">Sekali bayar, akses sampai SKD 2026.</p>
          <PricingCards className="mt-8" />
        </section>
      )}
    </main>
  );
}
