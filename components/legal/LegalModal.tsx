"use client";

import clsx from "clsx";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { LEGAL_DOCS, type LegalBlock, type LegalDocId } from "@/data/legal";

/** Renders **bold** inside a line of legal text. */
function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*)/).map((part, i) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <strong key={i} className="font-semibold text-ink">
            {part.slice(2, -2)}
          </strong>
        ) : (
          part
        ),
      )}
    </>
  );
}

function Block({ block }: { block: LegalBlock }) {
  if ("p" in block) return <p><Rich text={block.p} /></p>;
  if ("ul" in block)
    return (
      <ul className="list-disc space-y-1.5 pl-5 marker:text-slate-400">
        {block.ul.map((item, i) =>
          typeof item === "string" ? (
            <li key={i}><Rich text={item} /></li>
          ) : (
            <li key={i}>
              <Rich text={item.text} />
              <ul className="mt-1.5 list-[circle] space-y-1 pl-5">
                {item.sub.map((s) => (
                  <li key={s}><Rich text={s} /></li>
                ))}
              </ul>
            </li>
          ),
        )}
      </ul>
    );
  return (
    <div className="overflow-x-auto rounded-2xl border border-line">
      <table className="w-full min-w-[28rem] text-left text-[13px]">
        <thead className="bg-surface text-xs text-ink">
          <tr>
            {block.table.head.map((h) => (
              <th key={h} className="px-4 py-2.5 font-semibold">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {block.table.rows.map(([a, b]) => (
            <tr key={a}>
              <td className="w-2/5 px-4 py-2.5 align-top font-medium text-ink">{a}</td>
              <td className="px-4 py-2.5 align-top">{b}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Syarat & Ketentuan / Kebijakan Privasi in one dialog with two tabs. Closes with ✕, Esc or a click outside. */
export function LegalModal({ initial, onClose }: { initial: LegalDocId; onClose: () => void }) {
  const [tab, setTab] = useState<LegalDocId>(initial);
  const bodyRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
  }, [tab]);

  const doc = LEGAL_DOCS[tab];

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-ink/50 sm:items-center sm:p-6"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="legal-title"
        className="flex max-h-[88vh] w-full max-w-2xl flex-col rounded-t-3xl bg-white shadow-float sm:max-h-[85vh] sm:rounded-3xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-8">
          <div className="flex gap-1 rounded-full bg-surface p-1" role="tablist">
            {(Object.keys(LEGAL_DOCS) as LegalDocId[]).map((id) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={clsx(
                  "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors sm:px-4 sm:text-sm",
                  tab === id ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink",
                )}
              >
                {LEGAL_DOCS[id].title}
              </button>
            ))}
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div ref={bodyRef} className="overflow-y-auto px-5 pb-8 pt-6 sm:px-8">
          <h2 id="legal-title" className="text-2xl font-medium sm:text-3xl">{doc.title}</h2>
          <div className="mt-6 space-y-7">
            {doc.sections.map((s) => (
              <section key={s.title}>
                <h3 className="font-sans text-sm font-semibold text-ink">{s.title}</h3>
                <div className="mt-2 space-y-3 text-sm leading-relaxed text-muted">
                  {s.blocks.map((b, i) => (
                    <Block key={i} block={b} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** A text button that opens LegalModal on the given tab. Safe inside a <label> or <form>. */
export function LegalLink({ doc, className, children }: { doc: LegalDocId; className?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault(); // don't toggle the checkbox of a surrounding <label>
          setOpen(true);
        }}
        className={clsx("font-semibold text-brand-700 underline-offset-2 hover:underline", className)}
      >
        {children}
      </button>
      {open && <LegalModal initial={doc} onClose={() => setOpen(false)} />}
    </>
  );
}
