"use client";

import Link from "next/link";
import clsx from "clsx";
import { Check } from "lucide-react";
import { PLANS, formatRupiah, type Plan } from "@/data/plans";
import { planIncludes, type PlanId } from "@/lib/plan";
import { usePlan } from "@/lib/usePlan";

function cta(plan: Plan, current: PlanId | null, loggedIn: boolean): { label: string; href?: string } {
  if (current === plan.id) return { label: "Paket kamu" };
  if (current && planIncludes(current, plan.id)) return { label: "Sudah termasuk" };
  if (plan.id === "gratis") return loggedIn ? { label: "Mulai Tryout", href: "/tryout" } : { label: "Daftar Gratis", href: "/daftar?next=%2Ftryout" };
  return { label: current && current !== "gratis" ? "Upgrade" : "Pilih Paket", href: `/checkout/${plan.id}` };
}

function PlanCard({ plan, current, loggedIn }: { plan: Plan; current: PlanId | null; loggedIn: boolean }) {
  const action = cta(plan, current, loggedIn);
  const popular = !!plan.popular;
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
          ? "order-first border-brand-200 bg-brand-50 p-1.5 shadow-float md:order-none"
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
        {popular && "Direkomendasikan untuk kamu"}
      </div>
      <div className="flex-1">{body}</div>
    </div>
  );
}

/** Three plan cards. The middle (popular) card is framed in green and comes first on mobile. */
export function PricingCards({ className }: { className?: string }) {
  const { user, plan } = usePlan();
  return (
    <div className={clsx("grid gap-6 md:grid-cols-3 md:gap-5 lg:gap-7", className)}>
      {PLANS.map((p) => (
        <PlanCard key={p.id} plan={p} current={plan} loggedIn={!!user} />
      ))}
    </div>
  );
}
