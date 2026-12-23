import Link from "next/link";
import clsx from "clsx";
import { BookOpen, Clock, FileText, Lock, PlayCircle, Plus, ShoppingCart } from "lucide-react";
import { EXTRA_TRYOUT_PRICE, type CatalogItem } from "@/data/catalog";
import { formatRupiah, getPlan } from "@/data/plans";
import { canAccess, type PlanId } from "@/lib/plan";
import { EXAM_FORMAT } from "@/lib/exam-format";

/** `used`: the free plan's one attempt at this tryout is finished, so the card opens its result instead. */
export function CatalogCard({ item, plan, used = false }: { item: CatalogItem; plan: PlanId; used?: boolean }) {
  const open = item.owned || canAccess(plan, item);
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
        {item.owned ? (
          <span className="rounded-full bg-brand-100 px-2.5 py-1 text-[11px] font-semibold text-brand-800">Tambahan</span>
        ) : !open ? (
          <span className="flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-muted">
            <Lock className="h-3 w-3" /> {getPlan(item.minPlan).name}
          </span>
        ) : item.minPlan === "gratis" ? (
          <span className="rounded-full bg-brand-100 px-2.5 py-1 text-[11px] font-semibold text-brand-800">Gratis</span>
        ) : null}
      </div>
      <div className={clsx("mt-4 font-semibold", !open && "text-ink/60")}>{item.title}</div>
      {item.subtitle && <div className="mt-0.5 text-xs text-muted">{item.subtitle}</div>}
      {isTryout && (
        <div className="mt-3 flex gap-3 text-[11px] text-muted">
          <span className="flex items-center gap-1"><BookOpen className="h-3.5 w-3.5" /> {EXAM_FORMAT.questionsPerTryout} soal</span>
          <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {EXAM_FORMAT.minutes} mnt</span>
        </div>
      )}
      <div className="mt-auto pt-5">
        {ready && used ? (
          <Link href="/hasil" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line px-4 text-xs font-semibold text-ink hover:border-ink">
            <FileText className="h-3.5 w-3.5" /> Lihat hasil
          </Link>
        ) : ready ? (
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

/** Last card of the Tryout SKD grid: buy extra tryouts one by one, for users who finished their plan's tryouts. */
export function ExtraTryoutCard({ pending = 0 }: { pending?: number }) {
  return (
    <div className="flex flex-col rounded-2xl border border-brand-200 bg-brand-50 p-5">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-600 text-white">
        <Plus className="h-5 w-5" strokeWidth={2.5} />
      </span>
      <div className="mt-4 font-semibold">Beli soal tambahan</div>
      <div className="mt-0.5 text-xs text-muted">Sudah selesai semua? Tambah Tryout SKD satuan.</div>
      <div className="mt-3 text-[11px] text-muted">
        <span className="font-semibold text-brand-800">{formatRupiah(EXTRA_TRYOUT_PRICE)}</span> / tryout · {EXAM_FORMAT.questionsPerTryout} soal
      </div>
      {pending > 0 && (
        <div className="mt-2 text-[11px] font-semibold text-brand-800">{pending} tryout sudah dibayar, terbuka otomatis begitu terbit</div>
      )}
      <div className="mt-auto pt-5">
        <Link
          href="/checkout/soal-tambahan"
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700"
        >
          <ShoppingCart className="h-3.5 w-3.5" /> Beli soal
        </Link>
      </div>
    </div>
  );
}
