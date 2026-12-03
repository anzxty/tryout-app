"use client";

import clsx from "clsx";

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  className,
}: {
  tabs: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div className={clsx("no-scrollbar -mx-5 overflow-x-auto px-5 md:mx-0 md:px-0", className)}>
      <div role="tablist" className="flex min-w-max gap-6 border-b border-line">
        {tabs.map((t) => {
          const active = t.value === value;
          return (
            <button
              key={t.value}
              role="tab"
              aria-selected={active}
              onClick={() => onChange(t.value)}
              className={clsx(
                "-mb-px border-b-2 pb-3 text-sm transition-colors",
                active ? "border-brand-600 font-semibold text-brand-700" : "border-transparent text-muted hover:text-ink",
              )}
            >
              {t.label}
              {t.count !== undefined && <span className="ml-1.5 text-xs text-muted">({t.count})</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
