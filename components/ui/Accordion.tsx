"use client";

import clsx from "clsx";
import { Plus } from "lucide-react";
import { useState, type ReactNode } from "react";

export function AccordionItem({
  title,
  children,
  defaultOpen = false,
  className,
}: {
  title: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={clsx("rounded-2xl border border-line bg-white", className)}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left sm:px-6"
      >
        <span className="flex-1 text-sm font-medium text-ink sm:text-base">{title}</span>
        <span
          className={clsx(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-all",
            open ? "rotate-45 bg-ink text-white" : "text-ink",
          )}
        >
          <Plus className="h-4 w-4" />
        </span>
      </button>
      {/* Always in the page, so search engines can read closed answers too. */}
      <div hidden={!open} className="px-5 pb-5 text-sm leading-relaxed text-muted sm:px-6">{children}</div>
    </div>
  );
}
