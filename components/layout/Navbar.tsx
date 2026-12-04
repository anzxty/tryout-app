"use client";

import Link from "next/link";
import clsx from "clsx";
import { useRouter } from "next/navigation";
import { LogOut, Menu, ShieldCheck, X } from "lucide-react";
import { useState } from "react";
import { Logo } from "./Logo";
import { usePlan } from "@/lib/usePlan";
import { useIsAdmin } from "@/lib/admin";
import { getPlan } from "@/data/plans";
import { createClient } from "@/lib/supabase/client";

const publicLinks = [
  { href: "/#tentang", label: "Tentang" },
  { href: "/#tryout", label: "Tryout" },
  { href: "/#harga", label: "Harga" },
  { href: "/#materi", label: "Materi SKD" },
  { href: "/#faq", label: "FAQ" },
];

const appLinks = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/tryout", label: "Tryout SKD #1" },
  { href: "/dashboard#harga", label: "Paket" },
  { href: "/hasil", label: "Hasil Terakhir" },
];

function AdminPill() {
  return (
    <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-ink px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
      <ShieldCheck className="h-3 w-3" /> Admin
    </span>
  );
}

export function Navbar({ variant = "public" }: { variant?: "public" | "app" }) {
  const router = useRouter();
  const { user, plan } = usePlan();
  const isAdmin = useIsAdmin(user?.id);
  const [open, setOpen] = useState(false);
  const links =
    variant === "public"
      ? publicLinks
      : [
          ...appLinks.filter((l) => !(plan === "lengkap" && l.label === "Paket")),
          ...(isAdmin ? [{ href: "/dashboard/bank-soal", label: "Bank Soal" }] : []),
        ];

  async function logout() {
    await createClient().auth.signOut();
    setOpen(false);
    router.replace("/");
    router.refresh();
  }

  const primary = user ? { href: "/dashboard", label: "Dashboard" } : { href: "/masuk", label: "Masuk" };

  return (
    <header className="sticky top-0 z-40 border-b border-transparent bg-white/85 backdrop-blur supports-[backdrop-filter]:bg-white/70">
      <div className="container flex h-16 items-center justify-between">
        <Logo />

        <nav className="hidden items-center gap-8 md:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="text-sm text-ink/80 transition-colors hover:text-brand-700">
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {variant === "public" ? (
            <Link
              href={primary.href}
              className="hidden h-10 items-center rounded-full bg-ink px-5 text-sm font-semibold text-white hover:bg-slate-800 sm:inline-flex"
            >
              {primary.label}
            </Link>
          ) : (
            user && (
              <div className="hidden items-center gap-3 sm:flex">
                <div className="text-right">
                  <div className="max-w-[10rem] truncate text-sm font-semibold leading-tight">{user.name}</div>
                  <div className="flex items-center justify-end gap-1.5">
                    {isAdmin && <AdminPill />}
                    <span className={clsx("text-[11px]", plan && plan !== "gratis" ? "font-semibold text-brand-700" : "text-muted")}>
                      {plan ? `Paket ${getPlan(plan).name}` : " "}
                    </span>
                  </div>
                </div>
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-800">
                  {user.initials}
                </span>
                <button
                  onClick={logout}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-muted hover:border-ink hover:text-ink"
                  aria-label="Keluar"
                  title="Keluar"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            )
          )}
          <button
            onClick={() => setOpen((o) => !o)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-line md:hidden"
            aria-label={open ? "Tutup menu" : "Buka menu"}
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu sheet */}
      <div className={clsx("border-t border-line bg-white md:hidden", open ? "block" : "hidden")}>
        <nav className="container flex flex-col py-3">
          {user && variant === "app" && (
            <div className="mb-2 flex items-center gap-3 rounded-2xl bg-surface p-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-800">
                {user.initials}
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-sm font-semibold">{user.name}</span>
                  {isAdmin && <AdminPill />}
                </div>
                <div className="truncate text-[11px] text-muted">
                  {plan ? `Paket ${getPlan(plan).name} · ` : ""}
                  {user.email}
                </div>
              </div>
            </div>
          )}
          {links.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="rounded-xl px-2 py-3 text-sm font-medium hover:bg-surface">
              {l.label}
            </Link>
          ))}
          {variant === "public" || !user ? (
            <Link href={primary.href} onClick={() => setOpen(false)} className="mt-2 rounded-full bg-ink py-3 text-center text-sm font-semibold text-white">
              {primary.label}
            </Link>
          ) : (
            <button onClick={logout} className="mt-2 rounded-full border border-line py-3 text-center text-sm font-semibold">
              Keluar
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
