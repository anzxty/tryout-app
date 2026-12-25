import Link from "next/link";
import clsx from "clsx";
import type { ComponentProps, ReactNode } from "react";

type Variant = "dark" | "green" | "outline" | "outlineGreen" | "ghost" | "light" | "waiting";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50";

const variants: Record<Variant, string> = {
  dark: "bg-ink text-white hover:bg-slate-800",
  green: "bg-brand-600 text-white hover:bg-brand-700",
  outline: "border border-line bg-white text-ink hover:border-ink",
  outlineGreen: "border border-brand-600 bg-white text-brand-700 hover:bg-brand-50",
  ghost: "text-ink hover:bg-surface",
  light: "bg-white text-ink hover:bg-brand-50",
  /** A status shown in a button's place: always used with disabled, but kept readable. */
  waiting: "bg-slate-200 text-slate-600 disabled:!opacity-100",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-xs",
  md: "h-11 px-5 text-sm",
  lg: "h-12 px-6 text-sm sm:text-base",
};

export function buttonClass(variant: Variant = "dark", size: Size = "md", className?: string) {
  return clsx(base, variants[variant], sizes[size], className);
}

type ButtonProps = ComponentProps<"button"> & { variant?: Variant; size?: Size };

export function Button({ variant, size, className, ...props }: ButtonProps) {
  return <button className={buttonClass(variant, size, className)} {...props} />;
}

type LinkButtonProps = { href: string; variant?: Variant; size?: Size; className?: string; children: ReactNode };

export function LinkButton({ href, variant, size, className, children }: LinkButtonProps) {
  return (
    <Link href={href} className={buttonClass(variant, size, className)}>
      {children}
    </Link>
  );
}

/** Main call-to-action: a large uppercase pill link. */
export function CtaButton({
  href,
  children,
  variant = "dark",
  className,
}: {
  href: string;
  children: ReactNode;
  variant?: "dark" | "green" | "light";
  className?: string;
}) {
  const pill = {
    dark: "bg-ink text-white hover:bg-slate-800",
    green: "bg-brand-600 text-white hover:bg-brand-700",
    light: "bg-white text-ink hover:bg-brand-50",
  }[variant];
  return (
    <Link
      href={href}
      className={clsx(
        "inline-flex h-12 shrink-0 items-center whitespace-nowrap rounded-full px-6 text-sm font-semibold uppercase tracking-wide transition-colors",
        pill,
        className,
      )}
    >
      {children}
    </Link>
  );
}
