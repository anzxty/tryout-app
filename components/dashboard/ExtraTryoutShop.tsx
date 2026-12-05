"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, BookOpen, Check, Clock, PlayCircle, ShoppingCart } from "lucide-react";
import { formatRupiah } from "@/data/plans";
import { EXTRA_TRYOUT_FROM, EXTRA_TRYOUT_PRICE } from "@/data/catalog";
import { EXAM_FORMAT } from "@/lib/exam-format";
import { getExtraTryouts, tryoutHref, type ExtraTryout } from "@/lib/tryouts";
import { useUser } from "@/lib/supabase/useUser";
import { Badge, Panel } from "@/components/ui/primitives";

/** /dashboard/beli-soal: Tryout tambahan (#14 and up), Rp 15.000 each, for any plan. */
export function ExtraTryoutShop() {
  const { user } = useUser();
  const [list, setList] = useState<ExtraTryout[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!user) return;
    let active = true;
    getExtraTryouts()
      .then((l) => active && setList(l))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [user]);

  const forSale = list?.filter((t) => !t.owned) ?? [];
  const owned = list?.filter((t) => t.owned) ?? [];

  return (
    <main className="container pb-20 pt-6 md:pt-10">
      <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Dashboard
      </Link>
      <h1 className="mt-4 text-3xl font-medium sm:text-5xl">Beli soal tambahan</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted">
        Sudah menyelesaikan semua tryout di paketmu? Tambah Tryout SKD baru satu per satu, {formatRupiah(EXTRA_TRYOUT_PRICE)} per
        tryout. Soalnya berbeda dari Tryout SKD #1–#{EXTRA_TRYOUT_FROM - 1}, dengan pembahasan dan cara cepat.
      </p>

      {failed ? (
        <p role="alert" className="mt-10 rounded-2xl bg-red-50 p-5 text-sm text-red-700">Daftar tryout gagal dimuat. Periksa koneksi lalu muat ulang halaman.</p>
      ) : !list ? (
        <div className="mt-10 h-48 rounded-3xl bg-surface" />
      ) : (
        <>
          {forSale.length === 0 ? (
            <Panel className="mt-10 p-8 text-center sm:p-10">
              <h2 className="text-xl font-medium">{owned.length ? "Semua tryout tambahan sudah kamu miliki" : "Tryout tambahan segera hadir"}</h2>
              <p className="mt-2 text-sm text-muted">
                {owned.length
                  ? "Tryout tambahan berikutnya akan muncul di sini."
                  : "Kami sedang menyiapkan variasi soal baru. Tryout tambahan akan muncul di sini begitu tersedia."}
              </p>
            </Panel>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {forSale.map((t) => (
                <ShopCard key={t.id} tryout={t} />
              ))}
            </div>
          )}

          {owned.length > 0 && (
            <>
              <h2 className="mt-12 text-2xl font-medium">Sudah kamu miliki</h2>
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {owned.map((t) => (
                  <ShopCard key={t.id} tryout={t} />
                ))}
              </div>
            </>
          )}
        </>
      )}
    </main>
  );
}

function ShopCard({ tryout }: { tryout: ExtraTryout }) {
  return (
    <div className="flex flex-col rounded-2xl border border-line bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-100 font-display text-lg font-semibold text-brand-800">
          {tryout.number}
        </span>
        {tryout.owned ? (
          <Badge tone="green"><Check className="h-3 w-3" /> Dimiliki</Badge>
        ) : (
          <span className="font-display text-lg font-semibold">{formatRupiah(EXTRA_TRYOUT_PRICE)}</span>
        )}
      </div>
      <div className="mt-4 font-semibold">{tryout.title}</div>
      <div className="mt-0.5 text-xs text-muted">Tryout tambahan · variasi soal baru</div>
      <div className="mt-3 flex gap-3 text-[11px] text-muted">
        <span className="flex items-center gap-1"><BookOpen className="h-3.5 w-3.5" /> {EXAM_FORMAT.questionsPerTryout} soal</span>
        <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {EXAM_FORMAT.minutes} mnt</span>
      </div>
      <div className="mt-auto pt-5">
        {tryout.owned ? (
          <Link href={tryoutHref(tryout.id)} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-ink px-4 text-xs font-semibold text-white hover:bg-slate-800">
            <PlayCircle className="h-3.5 w-3.5" /> Mulai
          </Link>
        ) : (
          <Link
            href={`/checkout/tryout/${tryout.id}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700"
          >
            <ShoppingCart className="h-3.5 w-3.5" /> Beli · {formatRupiah(EXTRA_TRYOUT_PRICE)}
          </Link>
        )}
      </div>
    </div>
  );
}
