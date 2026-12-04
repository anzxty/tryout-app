"use client";

import clsx from "clsx";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowLeft, CheckCircle2, Download, FileSpreadsheet, Loader2, Sparkles, Trash2, Upload } from "lucide-react";
import {
  PAGE_SIZE,
  deleteQuestion,
  discardTryout,
  generateTryout,
  getBankStats,
  importQuestions,
  listQuestions,
  listTryouts,
  publishTryout,
  type AdminTryout,
  type BankQuestion,
  type BankStats,
} from "@/lib/admin";
import { downloadTemplate, readSheet } from "@/lib/xlsx-template";
import { parseQuestionRows, type ParseResult } from "@/lib/question-import";
import { EXAM_FORMAT } from "@/lib/exam-format";
import { SUBTESTS, SUBTEST_NAMES } from "@/lib/scoring";
import { tryouts as catalog } from "@/data/catalog";
import { getPlan } from "@/data/plans";
import type { Subtes } from "@/lib/types";
import { Badge, Card, Panel } from "@/components/ui/primitives";
import { Button } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";

const errMsg = (e: unknown) => (e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : "Terjadi kesalahan.");

export function QuestionBankAdmin() {
  const [stats, setStats] = useState<BankStats | null>(null);
  const [tryouts, setTryouts] = useState<AdminTryout[]>([]);
  const [version, setVersion] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let active = true;
    Promise.all([getBankStats(), listTryouts()])
      .then(([s, t]) => {
        if (!active) return;
        setStats(s);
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
          Unggah soal dari Excel atau Google Sheets. Sistem menyusun setiap Tryout SKD dari soal yang belum terpakai
          ({EXAM_FORMAT.perSubtest.TWK} TWK · {EXAM_FORMAT.perSubtest.TIU} TIU · {EXAM_FORMAT.perSubtest.TKP} TKP), dan setiap soal hanya dipakai di satu tryout.
        </p>
      </section>

      {loadError && <p role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">Gagal memuat data: {loadError}</p>}

      {/* Stats */}
      <section className="grid gap-4 sm:grid-cols-3">
        {SUBTESTS.map((s) => {
          const st = stats?.[s];
          const need = EXAM_FORMAT.perSubtest[s];
          return (
            <Card key={s} className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-display text-2xl font-medium">{s}</div>
                  <div className="text-xs text-muted">{SUBTEST_NAMES[s]}</div>
                </div>
                {st && <Badge tone={st.unused >= need ? "green" : "amber"}>{Math.floor(st.unused / need)} tryout lagi</Badge>}
              </div>
              <div className="mt-5 flex items-baseline gap-2">
                <span className="font-display text-3xl font-semibold">{st?.unused ?? "–"}</span>
                <span className="text-sm text-muted">tersedia</span>
              </div>
              <div className="mt-1 text-xs text-muted">{st ? `${st.total - st.unused} terpakai · ${st.total} total` : " "}</div>
            </Card>
          );
        })}
      </section>

      <UploadPanel onImported={refresh} />

      <TryoutPanel stats={stats} tryouts={tryouts} onChanged={refresh} />

      <QuestionList version={version} onChanged={refresh} />
    </main>
  );
}

/* ───────────── Upload ───────────── */

function UploadPanel({ onImported }: { onImported: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [parsed, setParsed] = useState<ParseResult | null>(null);
  const [busy, setBusy] = useState<"read" | "save" | "template" | null>(null);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const reset = () => {
    setParsed(null);
    setFileName(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setMessage(null);
    setBusy("read");
    try {
      const records = await readSheet(file);
      setFileName(file.name);
      setParsed(parseQuestionRows(records));
    } catch (e) {
      setParsed(null);
      setMessage({ tone: "error", text: `File tidak bisa dibaca: ${errMsg(e)}` });
    } finally {
      setBusy(null);
    }
  };

  const save = async () => {
    if (!parsed || parsed.errors.length || !parsed.rows.length) return;
    setBusy("save");
    setMessage(null);
    try {
      const res = await importQuestions(parsed.rows);
      if (res.duplicates?.length) {
        setParsed({
          ...parsed,
          errors: res.duplicates.map((row) => ({ row, message: "soal ini sudah ada di bank soal" })),
        });
        setMessage({ tone: "error", text: `${res.duplicates.length} soal sudah ada di bank. Tidak ada yang disimpan. Hapus baris tersebut lalu unggah lagi.` });
      } else {
        setMessage({ tone: "ok", text: `${res.inserted} soal tersimpan di bank soal.` });
        reset();
        onImported();
      }
    } catch (e) {
      setMessage({ tone: "error", text: `Gagal menyimpan: ${errMsg(e)}` });
    } finally {
      setBusy(null);
    }
  };

  const counts = parsed ? SUBTESTS.map((s) => `${parsed.rows.filter((r) => r.subtes === s).length} ${s}`).join(" · ") : "";
  const ready = parsed && !parsed.missingColumns.length && !parsed.errors.length && parsed.rows.length > 0;

  return (
    <Panel className="p-6 sm:p-10">
      <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
        <div>
          <h2 className="text-2xl font-medium sm:text-3xl">Unggah Soal</h2>
          <p className="mt-1 max-w-xl text-sm text-muted">
            Isi template, lalu unggah file .xlsx atau .csv. Semua baris dicek dulu; soal baru disimpan jika tidak ada kesalahan sama sekali.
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

      <label
        className={clsx(
          "mt-8 flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-line bg-white p-8 text-center transition-colors hover:border-brand-600",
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
        <span className="text-xs text-muted">.xlsx, .xls, atau .csv · sheet &quot;Soal&quot; atau sheet pertama</span>
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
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

      {parsed && (
        <div className="mt-6 space-y-4">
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

          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <Button variant="outline" onClick={reset} disabled={busy !== null}>
              Batal
            </Button>
            <Button variant="green" onClick={save} disabled={!ready || busy !== null} className="sm:flex-1">
              {busy === "save" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              {ready ? `Simpan ${parsed.rows.length} soal ke bank` : "Perbaiki file lalu unggah lagi"}
            </Button>
          </div>
        </div>
      )}
    </Panel>
  );
}

/* ───────────── Tryouts ───────────── */

function TryoutPanel({ stats, tryouts, onChanged }: { stats: BankStats | null; tryouts: AdminTryout[]; onChanged: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openDraft, setOpenDraft] = useState<string | null>(null);

  const byNumber = new Map(tryouts.map((t) => [t.number, t]));
  const nextNumber = catalog.map((_, i) => i + 1).find((n) => !byNumber.has(n));
  const hasDraft = tryouts.some((t) => t.status === "draft");
  const enough = !!stats && SUBTESTS.every((s) => stats[s].unused >= EXAM_FORMAT.perSubtest[s]);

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
        Buat tryout berikutnya dari soal yang tersedia, periksa drafnya, lalu terbitkan. Tryout yang sudah terbit dikunci dan tidak diacak ulang.
      </p>
      {error && <p role="alert" className="mt-4 rounded-2xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}

      <Card className="mt-6 divide-y divide-line">
        {catalog.map((c, i) => {
          const n = i + 1;
          const t = byNumber.get(n);
          const isNext = n === nextNumber;
          return (
            <div key={c.id} className="p-4 sm:px-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface font-display font-semibold">{n}</span>
                  <div>
                    <div className="text-sm font-semibold">{c.title}</div>
                    <div className="text-xs text-muted">Paket {getPlan(c.minPlan).name}</div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {t?.status === "published" && <Badge tone="green">Terbit</Badge>}
                  {t?.status === "draft" && (
                    <>
                      <Badge tone="amber">Draf</Badge>
                      <Button size="sm" variant="outline" onClick={() => setOpenDraft(openDraft === t.id ? null : t.id)}>
                        {openDraft === t.id ? "Tutup" : "Lihat soal"}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy !== null}
                        onClick={() => {
                          if (window.confirm(`Batalkan draf ${t.title}? Soalnya kembali ke bank.`)) void run(t.id, () => discardTryout(t.id));
                        }}
                      >
                        Batalkan
                      </Button>
                      <Button
                        size="sm"
                        variant="green"
                        disabled={busy !== null}
                        onClick={() => {
                          if (window.confirm(`Terbitkan ${t.title}? Peserta paket ${getPlan(c.minPlan).name} langsung bisa mengerjakannya dan soalnya dikunci.`))
                            void run(t.id, () => publishTryout(t.id));
                        }}
                      >
                        {busy === t.id ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Terbitkan
                      </Button>
                    </>
                  )}
                  {!t && isNext && (
                    <>
                      {!enough && (
                        <span className="text-xs text-muted">
                          Butuh {EXAM_FORMAT.perSubtest.TWK} TWK · {EXAM_FORMAT.perSubtest.TIU} TIU · {EXAM_FORMAT.perSubtest.TKP} TKP tersedia
                        </span>
                      )}
                      {hasDraft && <span className="text-xs text-muted">Terbitkan atau batalkan draf dulu</span>}
                      <Button
                        size="sm"
                        variant="dark"
                        disabled={!enough || hasDraft || busy !== null}
                        onClick={() =>
                          void run(`gen-${n}`, async () => {
                            const id = await generateTryout(n);
                            setOpenDraft(id);
                          })
                        }
                      >
                        {busy === `gen-${n}` ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} Buat {c.title}
                      </Button>
                    </>
                  )}
                  {!t && !isNext && <span className="text-xs text-muted">Belum dibuat</span>}
                </div>
              </div>
              {t && openDraft === t.id && <DraftQuestions tryoutId={t.id} />}
            </div>
          );
        })}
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
        </li>
      ))}
    </ol>
  );
}

/* ───────────── Question list ───────────── */

type SubtesFilter = "semua" | Subtes;
type StatusFilter = "semua" | "unused" | "used";

function QuestionList({ version, onChanged }: { version: number; onChanged: () => void }) {
  const [subtes, setSubtes] = useState<SubtesFilter>("semua");
  const [status, setStatus] = useState<StatusFilter>("semua");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<{ rows: BankQuestion[]; count: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listQuestions({ subtes: subtes === "semua" ? undefined : subtes, status: status === "semua" ? undefined : status, page })
      .then((d) => active && setData(d))
      .catch((e) => active && setError(errMsg(e)));
    return () => {
      active = false;
    };
  }, [subtes, status, page, version]);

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
        <Tabs
          value={status}
          onChange={(v) => {
            setStatus(v);
            setPage(0);
          }}
          tabs={[
            { value: "semua", label: "Semua status" },
            { value: "unused", label: "Tersedia" },
            { value: "used", label: "Terpakai" },
          ]}
        />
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
                  <Badge tone="white" className="ring-1 ring-line">Tersedia</Badge>
                )}
                {q.correct && <span className="text-[11px] text-muted">Kunci {q.correct}</span>}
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
