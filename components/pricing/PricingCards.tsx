"use client";

import Link from "next/link";
import clsx from "clsx";
import { ArrowRight, Check, CheckCircle2 } from "lucide-react";
import { PLANS, formatRupiah, getPlan, type Plan } from "@/data/plans";
import { LinkButton } from "@/components/ui/Button";
import { highlightedPlan, planIncludes, type PlanId } from "@/lib/plan";
import { usePlan } from "@/lib/usePlan";

function cta(plan: Plan, current: PlanId | null, loggedIn: boolean): { label: string; href?: string } {
  if (current === plan.id) return { label: "Paket kamu" };
  if (current && planIncludes(current, plan.id)) return { label: "Sudah termasuk" };
  if (plan.id === "gratis") return loggedIn ? { label: "Mulai Tryout", href: "/tryout" } : { label: "Daftar Gratis", href: "/daftar?next=%2Ftryout" };
  return { label: current && current !== "gratis" ? "Upgrade" : "Pilih Paket", href: `/checkout/${plan.id}` };
}

function PlanCard({
  plan,
  current,
  loggedIn,
  highlighted,
}: {
  plan: Plan;
  current: PlanId | null;
  loggedIn: boolean;
  highlighted: boolean;
}) {
  const action = cta(plan, current, loggedIn);
  const popular = highlighted;
  const isOwn = current === plan.id;
  const btn = clsx(
    "mt-7 inline-flex h-12 w-full items-center justify-center rounded-full text-sm font-semibold transition-colors",
    !action.href
      ? "cursor-default border border-line bg-surface text-muted"
      : popular
        ? "bg-brand-600 text-white hover:bg-brand-700"
        : "border border-ink/80 bg-white text-ink hover:bg-ink hover:text-white",
  );

  const body = (
    <div
      className={clsx(
        "flex h-full flex-col rounded-[1.6rem] p-7 sm:p-8 md:p-6 lg:p-8",
        popular ? "border border-brand-200 bg-white" : "border border-line bg-white",
      )}
    >
      <div className="flex items-center justify-between">
        <span className={clsx("rounded-full px-3 py-1 text-xs font-semibold", popular ? "bg-brand-600 text-white" : "bg-surface text-ink")}>
          {plan.name}
        </span>
        {current === plan.id && <span className="text-[11px] font-semibold text-brand-700">Aktif</span>}
      </div>

      <div className="mt-6 flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="whitespace-nowrap font-display text-4xl font-semibold tracking-tight text-ink md:text-[1.75rem] lg:text-[2.6rem]">
          {plan.price === 0 ? "Rp 0" : formatRupiah(plan.price)}
        </span>
        <span className="whitespace-nowrap text-sm text-muted">{plan.price === 0 ? "/selamanya" : "/sekali bayar"}</span>
      </div>
      <p className="mt-3 text-sm text-muted">{plan.description}</p>

      {action.href ? (
        <Link href={action.href} className={btn}>
          {action.label}
        </Link>
      ) : (
        <span className={btn} aria-disabled>
          {action.label}
        </span>
      )}

      <div className="mt-8 text-sm font-semibold text-ink">Termasuk:</div>
      <ul className="mt-4 flex-1 space-y-3.5">
        {plan.features.map((f) => (
          <li key={f} className="flex items-start gap-3 text-sm text-ink/80">
            <span
              className={clsx(
                "mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
                popular ? "bg-brand-100 text-brand-700" : "bg-surface text-muted",
              )}
            >
              <Check className="h-3 w-3" strokeWidth={3} />
            </span>
            {f}
          </li>
        ))}
      </ul>
    </div>
  );

  // Every card sits in the same frame (header + padding) so all three stretch to the tallest one.
  // Only the popular frame is visible; the others keep the spacing on md+ so the cards line up.
  return (
    <div
      className={clsx(
        "flex flex-col rounded-[2rem] border",
        popular
          ? "border-brand-200 bg-brand-50 p-1.5 shadow-float"
          : "border-transparent md:p-1.5",
      )}
    >
      <div
        className={clsx(
          "flex h-9 shrink-0 items-center justify-center text-xs font-semibold text-brand-800",
          !popular && "invisible hidden md:flex",
        )}
        aria-hidden={!popular}
      >
        {popular && (isOwn ? "Paket aktif kamu" : current === "persiapan" ? "Upgrade paket kamu" : "Direkomendasikan untuk kamu")}
      </div>
      <div className="flex-1">{body}</div>
    </div>
  );
}

/** Shown instead of the cards to Lengkap users (and admins): nothing left to buy. */
function FullAccessBanner({ className }: { className?: string }) {
  const lengkap = getPlan("lengkap");
  const items = [`${lengkap.tryouts} Tryout SKD`, "Latihan per kategori TWK, TIU, TKP", "Pembahasan + cara cepat", "Analisis subtes yang lemah"];
  return (
    <div className={clsx("rounded-[2rem] border border-brand-200 bg-brand-50 p-1.5 shadow-float", className)}>
      <div className="flex flex-col gap-6 rounded-[1.6rem] bg-white p-7 sm:p-8 md:flex-row md:items-center md:justify-between md:gap-10">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-3 py-1 text-xs font-semibold text-white">
            <CheckCircle2 className="h-3.5 w-3.5" /> Paket {lengkap.name} aktif
          </span>
          <h3 className="mt-4 text-2xl font-medium sm:text-3xl">Kamu sudah punya akses penuh</h3>
          <p className="mt-2 text-sm text-muted">Semua tryout dan latihan terbuka sampai SKD 2026.</p>
          <ul className="mt-5 grid gap-x-6 gap-y-2.5 sm:grid-cols-2">
            {items.map((f) => (
              <li key={f} className="flex items-center gap-2.5 text-sm text-ink/80">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
                {f}
              </li>
            ))}
          </ul>
        </div>
        <LinkButton href="/dashboard" variant="green" size="lg" className="w-full shrink-0 md:w-auto">
          Buka Dashboard <ArrowRight className="h-4 w-4" />
        </LinkButton>
      </div>
    </div>
  );
}

/**
 * Three plan cards in plan order (Gratis first). The next plan up from the user's own is framed in green
 * with the green button (logged out: Persiapan). Lengkap users get FullAccessBanner instead.
 */
export function PricingCards({ className }: { className?: string }) {
  const { user, plan } = usePlan();
  if (plan === "lengkap") return <FullAccessBanner className={className} />;
  const highlight = highlightedPlan(plan);
  return (
    <div className={clsx("grid gap-6 md:grid-cols-3 md:gap-5 lg:gap-7", className)}>
      {PLANS.map((p) => (
        <PlanCard key={p.id} plan={p} current={plan} loggedIn={!!user} highlighted={p.id === highlight} />
      ))}
    </div>
  );
}
