import clsx from "clsx";
import type { ReactNode } from "react";

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={clsx("inline-block rounded-full bg-surface px-3 py-1 text-[11px] font-medium text-muted", className)}>
      {children}
    </span>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  align = "center",
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: string;
  align?: "center" | "left";
  className?: string;
}) {
  return (
    <div className={clsx(align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-xl", className)}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2 className="mt-3 text-3xl font-medium leading-tight text-ink sm:text-4xl">{title}</h2>
      {subtitle && <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">{subtitle}</p>}
    </div>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={clsx("rounded-2xl border border-line bg-white", className)}>{children}</div>;
}

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={clsx("rounded-3xl bg-surface", className)}>{children}</div>;
}

type BadgeTone = "green" | "dark" | "grey" | "amber" | "red" | "white";

export function Badge({ children, tone = "grey", className }: { children: ReactNode; tone?: BadgeTone; className?: string }) {
  const tones: Record<BadgeTone, string> = {
    green: "bg-brand-100 text-brand-800",
    dark: "bg-ink text-white",
    grey: "bg-surface text-muted",
    amber: "bg-amber-100 text-amber-800",
    red: "bg-red-100 text-red-700",
    white: "bg-white text-ink",
  };
  return (
    <span className={clsx("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold", tones[tone], className)}>
      {children}
    </span>
  );
}

export function ProgressBar({
  value,
  max,
  marker,
  tone = "green",
  className,
}: {
  value: number;
  max: number;
  /** Optional threshold marker position (same unit as value). */
  marker?: number;
  tone?: "green" | "amber" | "red";
  className?: string;
}) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  const markerPct = marker !== undefined && max > 0 ? Math.min(100, (marker / max) * 100) : null;
  const fill = { green: "bg-brand-600", amber: "bg-amber-500", red: "bg-red-500" }[tone];
  return (
    <div className={clsx("relative h-2 w-full rounded-full bg-slate-200", className)}>
      <div className={clsx("h-2 rounded-full transition-all", fill)} style={{ width: `${pct}%` }} />
      {markerPct !== null && (
        <div className="absolute -top-1 h-4 w-0.5 rounded bg-ink" style={{ left: `${markerPct}%` }} title="Ambang batas" />
      )}
    </div>
  );
}

/** Reference-style stats strip: big numbers separated by dots. */
export function StatStrip({ items, className }: { items: { value: string; label: string }[]; className?: string }) {
  return (
    <div className={clsx("grid grid-cols-2 gap-y-6 rounded-3xl border border-line bg-white px-6 py-7 sm:px-10 md:flex md:items-center md:justify-between", className)}>
      {items.map((it, i) => (
        <div key={it.label} className="flex items-center gap-6 md:gap-10">
          {i > 0 && <span className="hidden h-1.5 w-1.5 rounded-full bg-ink md:block" />}
          <div>
            <div className="font-display text-3xl font-medium text-ink sm:text-4xl">{it.value}</div>
            <div className="mt-1 text-xs text-muted">{it.label}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
