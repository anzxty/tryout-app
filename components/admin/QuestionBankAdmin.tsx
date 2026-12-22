"use client";

import clsx from "clsx";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, ArrowLeft, CheckCircle2, Download, FileArchive, FileSpreadsheet, ImageIcon, Loader2, Plus, Trash2, Upload } from "lucide-react";
import {
  PAGE_SIZE,
  deleteQuestion,
  discardTryout,
  importTryout,
  listQuestions,
  listTryouts,
  publishTryout,
  removeQuestionImages,
  uploadQuestionImages,
  type AdminTryout,
  type BankQuestion,
} from "@/lib/admin";
import { downloadTemplate, readSheet } from "@/lib/xlsx-template";
import { imageKey, isImageFileName, parseQuestionRows, type ImportRow, type ParseResult } from "@/lib/question-import";
import { isZip, readQuestionZip } from "@/lib/zip-upload";
import { EXAM_FORMAT } from "@/lib/exam-format";
import { SUBTESTS } from "@/lib/scoring";
import { EXTRA_TRYOUT_FROM, tryoutTierLabel, tryouts as catalog } from "@/data/catalog";
import { getPlan } from "@/data/plans";
import type { Subtes } from "@/lib/types";
import { Badge, Card, Panel } from "@/components/ui/primitives";
import { Button } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";

const errMsg = (e: unknown) => (e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : "Terjadi kesalahan.");

/**
 * Tryout tambahan numbers to list: #14 up to the highest one uploaded or added with "Tambah".
 * A cancelled draft in between keeps its row, so its number can be uploaded again.
 */
function extraNumbers(tryouts: AdminTryout[], addedTo: number): number[] {
  const last = Math.max(addedTo, ...tryouts.map((t) => t.number));
  return Array.from({ length: Math.max(0, last - EXTRA_TRYOUT_FROM + 1) }, (_, i) => EXTRA_TRYOUT_FROM + i);
}

export function QuestionBankAdmin() {
  const [tryouts, setTryouts] = useState<AdminTryout[] | null>(null);
  const [version, setVersion] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [target, setTarget] = useState<number | null>(null);
  const [openDraft, setOpenDraft] = useState<string | null>(null);
  // Highest Tryout tambahan row added by hand; nothing is saved until its file is uploaded.
  const [addedTo, setAddedTo] = useState(0);
  const extras = extraNumbers(tryouts ?? [], addedTo);
  const uploadRef = useRef<HTMLDivElement>(null);
  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let active = true;
    listTryouts()
      .then((t) => {
        if (!active) return;
        setTryouts(t);
        setLoadError(null);
      })
      .catch((e) => active && setLoadError(errMsg(e)));
    return () => {
      active = false;
    };
  }, [version]);

  return (
    <main className="container space-y-10 pb-20 pt-6 md:space-y-14 md:pt-10">
      <section>
        <Link href="/dashboard" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> Dashboard
        </Link>
        <div>
          <Badge tone="dark">Admin</Badge>
        </div>
        <h1 className="mt-3 text-3xl font-medium sm:text-5xl">Bank Soal</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Satu file = satu Tryout SKD ({EXAM_FORMAT.perSubtest.TWK} TWK · {EXAM_FORMAT.perSubtest.TIU} TIU · {EXAM_FORMAT.perSubtest.TKP} TKP).
          Pilih nomor tryout, unggah file-nya, periksa drafnya, lalu terbitkan. Soal tampil sesuai urutan di file.
        </p>
      </section>

      {loadError && <p role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">Gagal memuat data: {loadError}</p>}

      <div ref={uploadRef} className="scroll-mt-24">
        <UploadPanel
          tryouts={tryouts}
          extras={extras}
          target={target}
          onTarget={setTarget}
          onImported={(id) => {
            setOpenDraft(id);
            setTarget(null);
            refresh();
          }}
        />
      </div>

      <TryoutPanel
        tryouts={tryouts}
        extras={extras}
        onAddedTo={setAddedTo}
        openDraft={openDraft}
        onOpenDraft={setOpenDraft}
        onUpload={(n) => {
          setTarget(n);
          uploadRef.current?.scrollIntoView({ behavior: "smooth" });
        }}
        onChanged={refresh}
      />

      <QuestionList tryouts={tryouts} version={version} onChanged={refresh} />
    </main>
  );
}

/* ───────────── Upload ───────────── */

interface ZipInfo {
  images: Map<string, File>;
  problems: string[];
  sheetName: string | null;
}

function UploadPanel({
  tryouts,
  extras,
  target,
  onTarget,
  onImported,
}: {
  tryouts: AdminTryout[] | null;
  extras: number[];
  target: number | null;
  onTarget: (n: number) => void;
  onImported: (id: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  // Tryout numbers that have nothing yet (a draft must be cancelled before its number is free again),
  // including the Tryout tambahan rows (#14 and up), plus the next one.
  const free = tryouts
    ? [
        ...[...catalog.map((_, i) => i + 1), ...extras].filter((n) => !tryouts.some((t) => t.number === n)),
        EXTRA_TRYOUT_FROM + extras.length,
      ]
    : [];
  const number = target && free.includes(target) ? target : (free[0] ?? null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [parsed, setParsed] = useState<ParseResult | null>(null);
  const [zip, setZip] = useState<ZipInfo | null>(null);
  const [busy, setBusy] = useState<"read" | "save" | "template" | null>(null);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const reset = () => {
    setParsed(null);
    setZip(null);
    setFileName(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setMessage(null);
    setBusy("read");
    try {
      if (isZip(file)) {
        const z = await readQuestionZip(file);
        setZip({ images: z.images, problems: z.problems, sheetName: z.sheetName });
        setParsed(z.sheetName ? parseQuestionRows(z.records, z.images) : null);
      } else {
        setZip(null);
        setParsed(parseQuestionRows(await readSheet(file)));
      }
      setFileName(file.name);
    } catch (e) {
      setParsed(null);
      setZip(null);
      setMessage({ tone: "error", text: `File tidak bisa dibaca: ${errMsg(e)}` });
    } finally {
      setBusy(null);
    }
  };

  const save = async () => {
    if (!ready || !number) return;
    setBusy("save");
    setMessage(null);
    let uploaded: string[] = [];
    try {
      let rows = parsed.rows;
      if (zip) {
        const up = await uploadQuestionImages(rows, zip.images);
        rows = up.rows;
        uploaded = up.paths;
      }
      const res = await importTryout(number, rows).catch(async (e) => {
        await removeQuestionImages(uploaded);
        throw e;
      });
      if (res.duplicates?.length) {
        await removeQuestionImages(uploaded);
        setParsed({
          ...parsed!,
          errors: res.duplicates.map((row) => ({ row, message: "soal ini sudah ada di tryout lain" })),
        });
        setMessage({ tone: "error", text: `${res.duplicates.length} soal sudah ada di tryout lain. Tidak ada yang disimpan. Ganti soal tersebut lalu unggah lagi.` });
      } else {
        setMessage({
          tone: "ok",
          text: `Tryout SKD #${number} tersimpan sebagai draf (${rows.length} soal${uploaded.length ? `, ${uploaded.length} gambar` : ""}). Periksa soalnya di bawah, lalu terbitkan.`,
        });
        reset();
        onImported(res.id!);
      }
    } catch (e) {
      setMessage({ tone: "error", text: `Gagal menyimpan: ${errMsg(e)}` });
    } finally {
      setBusy(null);
    }
  };

  const perSubtes = SUBTESTS.map((s) => ({ s, n: parsed ? parsed.rows.filter((r) => r.subtes === s).length : 0, need: EXAM_FORMAT.perSubtest[s] }));
  const counts = perSubtes.map(({ s, n }) => `${n} ${s}`).join(" · ");
  // Only checked once every row is valid, so the counts are final.
  const wrongCount = !!parsed && !parsed.errors.length && perSubtes.some(({ n, need }) => n !== need);
  const ready =
    !!parsed && !!number && !parsed.missingColumns.length && !parsed.errors.length && parsed.rows.length > 0 && !wrongCount && !zip?.problems.length;
  const usedImages = useMemo(() => (parsed ? parsed.rows.filter((r) => r.image_url && isImageFileName(r.image_url)) : []), [parsed]);

  return (
    <Panel className="p-6 sm:p-10">
      <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
        <div>
          <h2 className="text-2xl font-medium sm:text-3xl">Unggah Tryout</h2>
          <p className="mt-1 max-w-xl text-sm text-muted">
            Isi template dengan {EXAM_FORMAT.questionsPerTryout} soal, lalu unggah file .xlsx atau .csv. Ada soal bergambar? Unggah ZIP berisi
            file Excel + gambarnya, dan tulis nama file gambar di kolom gambar_url. Semua baris dicek dulu; tidak ada yang disimpan jika masih ada kesalahan.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={async () => {
            setBusy("template");
            try {
              await downloadTemplate();
            } finally {
              setBusy(null);
            }
          }}
          disabled={busy !== null}
          className="shrink-0"
        >
          {busy === "template" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Unduh Template
        </Button>
      </div>

      <div className="mt-8 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
        <label htmlFor="upload-target" className="text-sm font-semibold">
          Untuk
        </label>
        {tryouts && !free.length ? (
          <span className="text-sm text-muted">Semua {catalog.length} tryout sudah dibuat. Batalkan sebuah draf untuk mengunggah ulang.</span>
        ) : (
          <select
            id="upload-target"
            value={number ?? ""}
            onChange={(e) => onTarget(Number(e.target.value))}
            disabled={!tryouts || busy !== null}
            className="h-11 rounded-full border border-line bg-white px-4 text-sm font-semibold focus:border-brand-600 focus:outline-none sm:w-80"
          >
            {free.map((n) => (
              <option key={n} value={n}>
                Tryout SKD #{n} · {tryoutTierLabel(n)}
              </option>
            ))}
          </select>
        )}
      </div>

      <label
        className={clsx(
          "mt-4 flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-line bg-white p-8 text-center transition-colors hover:border-brand-600",
          busy && "pointer-events-none opacity-60",
        )}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void onFile(e.dataTransfer.files[0]);
        }}
      >
        {busy === "read" ? <Loader2 className="h-8 w-8 animate-spin text-brand-600" /> : <FileSpreadsheet className="h-8 w-8 text-brand-600" />}
        <span className="text-sm font-semibold">{fileName ?? "Pilih file atau tarik ke sini"}</span>
        <span className="text-xs text-muted">.xlsx, .xls, .csv, atau .zip (Excel + gambar) · sheet &quot;Soal&quot; atau sheet pertama</span>
        <input
          ref={inputRef}
          type="file"
          accept=".zip,.xlsx,.xls,.csv"
          className="sr-only"
          onChange={(e) => void onFile(e.target.files?.[0])}
        />
      </label>

      {message && (
        <p
          role={message.tone === "error" ? "alert" : "status"}
          className={clsx("mt-5 flex items-start gap-2 rounded-2xl p-4 text-sm", message.tone === "ok" ? "bg-brand-50 text-brand-800" : "bg-red-50 text-red-700")}
        >
          {message.tone === "ok" ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
          {message.text}
        </p>
      )}

      {zip && zip.problems.length > 0 && (
        <ul role="alert" className="mt-5 space-y-1 rounded-2xl bg-red-50 p-4 text-sm text-red-700">
          {zip.problems.map((p) => (
            <li key={p} className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {p}
            </li>
          ))}
        </ul>
      )}

      {zip && !parsed && (
        <div className="mt-5">
          <Button variant="outline" onClick={reset} disabled={busy !== null}>
            Batal
          </Button>
        </div>
      )}

      {parsed && (
        <div className="mt-6 space-y-4">
          {zip && (
            <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
              <FileArchive className="h-4 w-4 text-brand-600" />
              <span>
                <b className="text-ink">{zip.sheetName}</b> · {zip.images.size} gambar ditemukan · {usedImages.length} soal bergambar
              </span>
            </p>
          )}
          {parsed.missingColumns.length > 0 ? (
            <p role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">
              Kolom tidak ditemukan: <b>{parsed.missingColumns.join(", ")}</b>. Gunakan template agar nama kolom sesuai.
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <Badge tone={parsed.errors.length ? "red" : "green"}>
                {parsed.errors.length ? `${parsed.errors.length} baris bermasalah` : "Semua baris valid"}
              </Badge>
              <span className="text-muted">
                {parsed.rows.length} soal valid ({counts})
              </span>
            </div>
          )}

          {wrongCount && (
            <p role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">
              Satu tryout harus berisi tepat {EXAM_FORMAT.perSubtest.TWK} TWK, {EXAM_FORMAT.perSubtest.TIU} TIU, dan {EXAM_FORMAT.perSubtest.TKP} TKP.
              File ini berisi {counts}.
            </p>
          )}

          {parsed.errors.length > 0 && (
            <div className="max-h-72 overflow-y-auto rounded-2xl border border-red-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-red-50 text-xs text-red-800">
                  <tr>
                    <th className="w-20 px-4 py-2 font-semibold">Baris</th>
                    <th className="px-4 py-2 font-semibold">Masalah</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {parsed.errors.map((e, i) => (
                    <tr key={`${e.row}-${i}`}>
                      <td className="px-4 py-2 font-semibold">{e.row}</td>
                      <td className="px-4 py-2 text-muted">{e.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {zip && usedImages.length > 0 && !parsed.errors.length && <ImagePreview rows={usedImages} images={zip.images} />}

          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <Button variant="outline" onClick={reset} disabled={busy !== null}>
              Batal
            </Button>
            <Button variant="green" onClick={save} disabled={!ready || busy !== null} className="sm:flex-1">
              {busy === "save" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              {ready ? `Simpan sebagai draf Tryout SKD #${number}` : number ? "Perbaiki file lalu unggah lagi" : "Tidak ada nomor tryout yang kosong"}
            </Button>
          </div>
        </div>
      )}
    </Panel>
  );
}

/** Thumbnails of the ZIP images, each with the spreadsheet row that uses it. */
function ImagePreview({ rows, images }: { rows: ImportRow[]; images: Map<string, File> }) {
  const [urls, setUrls] = useState<Map<string, string>>(new Map());
  useEffect(() => {
    const m = new Map<string, string>();
    for (const r of rows) {
      const key = imageKey(r.image_url!);
      const file = images.get(key);
      if (file && !m.has(key)) m.set(key, URL.createObjectURL(file));
    }
    setUrls(m);
    return () => m.forEach((u) => URL.revokeObjectURL(u));
  }, [rows, images]);

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
      {rows.map((r) => {
        const url = urls.get(imageKey(r.image_url!));
        return (
          <figure key={r.row} className="overflow-hidden rounded-xl border border-line bg-white">
            {url && (
              <img src={url} alt={r.image_url!} className="aspect-[4/3] w-full bg-surface object-contain" />
            )}
            <figcaption className="truncate px-2 py-1.5 text-[11px] text-muted">
              <b className="text-ink">Baris {r.row}</b> · {r.image_url}
            </figcaption>
          </figure>
        );
      })}
    </div>
  );
}

/* ───────────── Tryouts ───────────── */

function TryoutPanel({
  tryouts,
  extras,
  onAddedTo,
  openDraft,
  onOpenDraft,
  onUpload,
  onChanged,
}: {
  tryouts: AdminTryout[] | null;
  extras: number[];
  onAddedTo: (n: number) => void;
  openDraft: string | null;
  onOpenDraft: (id: string | null) => void;
  onUpload: (n: number) => void;
  onChanged: () => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const byNumber = new Map((tryouts ?? []).map((t) => [t.number, t]));
  // #1–#13, then the Tryout tambahan rows.
  const numbers = [...catalog.map((_, i) => i + 1), ...extras];
  const nextExtra = EXTRA_TRYOUT_FROM + extras.length;

  const run = async (key: string, fn: () => Promise<unknown>) => {
    setBusy(key);
    setError(null);
    try {
      await fn();
      onChanged();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <section>
      <h2 className="text-2xl font-medium sm:text-3xl">Tryout SKD</h2>
      <p className="mt-1 text-sm text-muted">
        Draf bisa diperiksa dan dibatalkan (soal dan gambarnya dihapus, lalu file bisa diunggah ulang). Tryout yang sudah terbit dikunci. #14 dan seterusnya adalah Tryout tambahan yang dibeli satuan.
      </p>
      {error && <p role="alert" className="mt-4 rounded-2xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}

      <Card className="mt-6 divide-y divide-line">
        {numbers.map((n) => {
          const t = byNumber.get(n);
          return (
            <div key={n} className="p-4 sm:px-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface font-display font-semibold">{n}</span>
                  <div>
                    <div className="text-sm font-semibold">Tryout SKD #{n}</div>
                    <div className="text-xs text-muted">{tryoutTierLabel(n)}</div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {t?.status === "published" && <Badge tone="green">Terbit</Badge>}
                  {t?.status === "draft" && <Badge tone="amber">Draf</Badge>}
                  {t && (
                    <Button size="sm" variant="outline" onClick={() => onOpenDraft(openDraft === t.id ? null : t.id)}>
                      {openDraft === t.id ? "Tutup" : "Lihat soal"}
                    </Button>
                  )}
                  {t?.status === "draft" && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy !== null}
                        onClick={() => {
                          if (window.confirm(`Batalkan draf ${t.title}? Semua soal dan gambarnya dihapus, lalu file bisa diunggah ulang.`))
                            void run(t.id, () => discardTryout(t.id));
                        }}
                      >
                        Batalkan
                      </Button>
                      <Button
                        size="sm"
                        variant="green"
                        disabled={busy !== null}
                        onClick={() => {
                          if (window.confirm(`Terbitkan ${t.title}? ${n >= EXTRA_TRYOUT_FROM ? "Peserta langsung bisa membelinya" : `Peserta paket ${getPlan(catalog[n - 1].minPlan).name} langsung bisa mengerjakannya`} dan soalnya dikunci.`))
                            void run(t.id, () => publishTryout(t.id));
                        }}
                      >
                        {busy === t.id ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Terbitkan
                      </Button>
                    </>
                  )}
                  {!t && tryouts && (
                    <>
                      <span className="text-xs text-muted">Belum diunggah</span>
                      <Button size="sm" variant="outline" onClick={() => onUpload(n)}>
                        <Upload className="h-4 w-4" /> Unggah file
                      </Button>
                      {n >= EXTRA_TRYOUT_FROM && n === nextExtra - 1 && (
                        <button
                          type="button"
                          aria-label={`Hapus baris Tryout SKD #${n}`}
                          title="Hapus baris"
                          onClick={() => onAddedTo(n - 1)}
                          className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-ink"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
              {t && openDraft === t.id && <DraftQuestions tryoutId={t.id} />}
            </div>
          );
        })}
        {tryouts && (
          <div className="p-4 sm:px-6">
            <Button variant="outline" className="w-full" onClick={() => onAddedTo(nextExtra)}>
              <Plus className="h-4 w-4" /> Tambah Tryout SKD #{nextExtra}
            </Button>
          </div>
        )}
      </Card>
    </section>
  );
}

function DraftQuestions({ tryoutId }: { tryoutId: string }) {
  const [rows, setRows] = useState<BankQuestion[] | null>(null);
  useEffect(() => {
    let active = true;
    // A tryout has at most 110 questions; fetch them in pages of PAGE_SIZE.
    (async () => {
      const all: BankQuestion[] = [];
      for (let page = 0; ; page++) {
        const { rows: r, count } = await listQuestions({ tryoutId, page });
        all.push(...r);
        if (all.length >= count || !r.length) break;
      }
      if (active) setRows(all);
    })().catch(() => active && setRows([]));
    return () => {
      active = false;
    };
  }, [tryoutId]);

  if (!rows) return <Loader2 className="mt-4 h-5 w-5 animate-spin text-muted" />;
  return (
    <ol className="mt-4 space-y-2 rounded-2xl bg-surface p-4 text-sm">
      {rows.map((q) => (
        <li key={q.id} className="flex gap-3">
          <span className="w-6 shrink-0 text-right font-semibold">{q.position}</span>
          <Badge tone="grey" className="shrink-0">{q.subtes}</Badge>
          <span className="shrink-0 text-xs text-muted">{q.subtopic}</span>
          <span className="truncate">{q.stem}</span>
          {q.image_url && (
            <a href={q.image_url} target="_blank" rel="noreferrer" className="ml-auto shrink-0 text-brand-700" aria-label="Lihat gambar">
              <ImageIcon className="h-4 w-4" />
            </a>
          )}
        </li>
      ))}
    </ol>
  );
}

/* ───────────── Question list ───────────── */

type SubtesFilter = "semua" | Subtes;
/** "semua", "unused" (old pool questions not in any tryout), or a tryout id. */
type TryoutFilter = string;

function QuestionList({ tryouts, version, onChanged }: { tryouts: AdminTryout[] | null; version: number; onChanged: () => void }) {
  const [subtes, setSubtes] = useState<SubtesFilter>("semua");
  const [tryout, setTryout] = useState<TryoutFilter>("semua");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<{ rows: BankQuestion[]; count: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listQuestions({
      subtes: subtes === "semua" ? undefined : subtes,
      status: tryout === "unused" ? "unused" : undefined,
      tryoutId: tryout !== "semua" && tryout !== "unused" ? tryout : undefined,
      page,
    })
      .then((d) => active && setData(d))
      .catch((e) => active && setError(errMsg(e)));
    return () => {
      active = false;
    };
  }, [subtes, tryout, page, version]);

  const pages = data ? Math.max(1, Math.ceil(data.count / PAGE_SIZE)) : 1;

  const remove = async (q: BankQuestion) => {
    if (!window.confirm(`Hapus soal ini dari bank?\n\n${q.stem.slice(0, 140)}`)) return;
    setDeleting(q.id);
    setError(null);
    try {
      await deleteQuestion(q.id);
      onChanged();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setDeleting(null);
    }
  };

  return (
    <section>
      <h2 className="text-2xl font-medium sm:text-3xl">Daftar Soal</h2>
      <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs
          value={subtes}
          onChange={(v) => {
            setSubtes(v);
            setPage(0);
          }}
          tabs={[
            { value: "semua", label: "Semua" },
            { value: "TWK", label: "TWK" },
            { value: "TIU", label: "TIU" },
            { value: "TKP", label: "TKP" },
          ]}
        />
        <select
          aria-label="Filter tryout"
          value={tryout}
          onChange={(e) => {
            setTryout(e.target.value);
            setPage(0);
          }}
          className="h-11 rounded-full border border-line bg-white px-4 text-sm font-semibold focus:border-brand-600 focus:outline-none"
        >
          <option value="semua">Semua tryout</option>
          {(tryouts ?? []).map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
              {t.status === "draft" ? " (draf)" : ""}
            </option>
          ))}
          <option value="unused">Belum masuk tryout</option>
        </select>
      </div>
      {error && <p role="alert" className="mt-4 rounded-2xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}

      <Card className="mt-5 divide-y divide-line">
        {data?.rows.length === 0 && <p className="p-8 text-center text-sm text-muted">Belum ada soal di sini.</p>}
        {!data && <div className="p-8"><Loader2 className="mx-auto h-5 w-5 animate-spin text-muted" /></div>}
        {data?.rows.map((q) => (
          <div key={q.id} className="flex items-start gap-3 p-4 sm:px-6">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="grey">{q.subtes}</Badge>
                <span className="text-[11px] text-muted">{q.subtopic}</span>
                {q.tryout_id ? (
                  <Badge tone="green">{q.tryout_id.replace("skd-", "Tryout #")}</Badge>
                ) : (
                  <Badge tone="white" className="ring-1 ring-line">Belum masuk tryout</Badge>
                )}
                {q.correct && <span className="text-[11px] text-muted">Kunci {q.correct}</span>}
                {q.image_url && (
                  <a href={q.image_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-700 hover:underline">
                    <ImageIcon className="h-3.5 w-3.5" /> Gambar
                  </a>
                )}
              </div>
              <p className="mt-1.5 line-clamp-2 text-sm">{q.stem}</p>
            </div>
            {!q.tryout_id && (
              <button
                onClick={() => void remove(q)}
                disabled={deleting !== null}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                aria-label="Hapus soal"
              >
                {deleting === q.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              </button>
            )}
          </div>
        ))}
      </Card>

      {data && data.count > PAGE_SIZE && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-muted">
            {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, data.count)} dari {data.count}
          </span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>Sebelumnya</Button>
            <Button size="sm" variant="outline" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>Berikutnya</Button>
          </div>
        </div>
      )}
    </section>
  );
}
