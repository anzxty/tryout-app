import Link from "next/link";
import clsx from "clsx";
import { BookOpen, Clock, Lock, PlayCircle } from "lucide-react";
import type { CatalogItem } from "@/data/catalog";
import { getPlan } from "@/data/plans";
import { canAccess, type PlanId } from "@/lib/plan";
import { EXAM_FORMAT } from "@/lib/exam-format";

export function CatalogCard({ item, plan }: { item: CatalogItem; plan: PlanId }) {
  const open = canAccess(plan, item);
  const ready = open && item.available && item.href;
  const isTryout = item.kind === "tryout";

  return (
    <div className={clsx("flex flex-col rounded-2xl border p-5 transition-shadow", open ? "border-line bg-white hover:shadow-soft" : "border-dashed border-line bg-surface/60")}>
      <div className="flex items-start justify-between gap-3">
        <span
          className={clsx(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-display text-lg font-semibold",
            open ? "bg-brand-100 text-brand-800" : "bg-white text-muted",
          )}
        >
          {isTryout ? item.title.split("#")[1] : item.subtes}
        </span>
        {!open ? (
          <span className="flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-muted">
            <Lock className="h-3 w-3" /> {getPlan(item.minPlan).name}
          </span>
        ) : item.minPlan === "gratis" ? (
          <span className="rounded-full bg-brand-100 px-2.5 py-1 text-[11px] font-semibold text-brand-800">Gratis</span>
        ) : null}
      </div>
      <div className={clsx("mt-4 font-semibold", !open && "text-ink/60")}>{item.title}</div>
      <div className="mt-0.5 text-xs text-muted">{item.subtitle}</div>
      {isTryout && (
        <div className="mt-3 flex gap-3 text-[11px] text-muted">
          <span className="flex items-center gap-1"><BookOpen className="h-3.5 w-3.5" /> {EXAM_FORMAT.questionsPerTryout} soal</span>
          <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {EXAM_FORMAT.minutes} mnt</span>
        </div>
      )}
      <div className="mt-auto pt-5">
        {ready ? (
          <Link href={item.href!} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-ink px-4 text-xs font-semibold text-white hover:bg-slate-800">
            <PlayCircle className="h-3.5 w-3.5" /> Mulai
          </Link>
        ) : open ? (
          <span className="inline-flex h-9 items-center rounded-full bg-surface px-4 text-xs font-semibold text-muted">Soal segera tersedia</span>
        ) : (
          <Link href="#harga" className="inline-flex h-9 items-center rounded-full border border-line px-4 text-xs font-semibold text-ink hover:border-ink">
            Buka akses
          </Link>
        )}
      </div>
    </div>
  );
}
