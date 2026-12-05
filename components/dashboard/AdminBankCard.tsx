"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Database, Download, Loader2, ShieldCheck } from "lucide-react";
import { listTryouts, type AdminTryout } from "@/lib/admin";
import { downloadTemplate } from "@/lib/xlsx-template";
import { tryouts as catalog } from "@/data/catalog";
import { Badge, Card } from "@/components/ui/primitives";
import { buttonClass } from "@/components/ui/Button";

/** Dashboard card for admins only: tryout upload status and a link to /dashboard/bank-soal. */
export function AdminBankCard() {
  const [tryouts, setTryouts] = useState<AdminTryout[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let active = true;
    listTryouts()
      .then((t) => active && setTryouts(t))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, []);

  const published = tryouts?.filter((t) => t.status === "published").length ?? 0;
  const drafts = tryouts?.filter((t) => t.status === "draft").length ?? 0;
  const empty = catalog.length - (tryouts?.filter((t) => t.number <= catalog.length).length ?? 0);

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
          <p className="mt-1 text-sm text-muted">Unggah file soal untuk setiap Tryout SKD, periksa, lalu terbitkan. Hanya admin yang melihat bagian ini.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {failed ? (
              <span className="text-xs text-red-700">Gagal memuat status tryout.</span>
            ) : !tryouts ? (
              <Badge tone="grey">…</Badge>
            ) : (
              <>
                <Badge tone="green">{published} terbit</Badge>
                {drafts > 0 && <Badge tone="amber">{drafts} draf</Badge>}
                <Badge tone="grey">{empty} belum diunggah</Badge>
              </>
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
