"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Database, Download, Loader2, ShieldCheck } from "lucide-react";
import { getBankStats, type BankStats } from "@/lib/admin";
import { downloadTemplate } from "@/lib/xlsx-template";
import { SUBTESTS } from "@/lib/scoring";
import { Badge, Card } from "@/components/ui/primitives";
import { buttonClass } from "@/components/ui/Button";

/** Dashboard card for admins only: question bank counts and a link to /dashboard/bank-soal. */
export function AdminBankCard() {
  const [stats, setStats] = useState<BankStats | null>(null);
  const [failed, setFailed] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let active = true;
    getBankStats()
      .then((s) => active && setStats(s))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, []);

  return (
    <Card className="flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-start gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-white">
          <Database className="h-5 w-5" />
        </span>
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-sans text-base font-semibold">Bank Soal</h2>
            <Badge tone="dark">
              <ShieldCheck className="h-3 w-3" /> Admin
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted">Unggah soal, susun Tryout SKD baru, lalu terbitkan. Hanya admin yang melihat bagian ini.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {failed ? (
              <span className="text-xs text-red-700">Gagal memuat jumlah soal.</span>
            ) : (
              SUBTESTS.map((s) => (
                <Badge key={s} tone="grey">
                  {s}{" "}
                  <span className="text-ink">
                    {stats ? `${stats[s].unused} belum terpakai / ${stats[s].total}` : "…"}
                  </span>
                </Badge>
              ))
            )}
          </div>
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap gap-3">
        <button
          type="button"
          onClick={async () => {
            setDownloading(true);
            try {
              await downloadTemplate();
            } finally {
              setDownloading(false);
            }
          }}
          disabled={downloading}
          className={buttonClass("outline", "md")}
        >
          {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Unduh Template
        </button>
        <Link href="/dashboard/bank-soal" className={buttonClass("dark", "md")}>
          Kelola Bank Soal
        </Link>
      </div>
    </Card>
  );
}
