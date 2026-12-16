"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowUpRight, X } from "lucide-react";
import { timeLeft } from "@/lib/countdown";

/** SSCASN registration closes 21 Dec 2026, 23:59:00 WIB. The banner disappears after that. */
const DEADLINE = Date.parse("2026-12-21T23:59:00+07:00");
const SSCASN_URL = "https://sscasn.bkn.go.id";
/** Remembers a closed banner (per deadline, so a new deadline shows again). */
const DISMISS_KEY = `deadline-banner-closed-${DEADLINE}`;
/** No banner where it would distract or lead away mid-task: the exam, checkout and the site gate. */
const HIDDEN_ON = ["/tryout", "/checkout", "/akses"];

export function DeadlineBanner() {
  const pathname = usePathname();
  // The countdown depends on the visitor's clock, so it renders only in the browser.
  const [now, setNow] = useState<number | null>(null);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    try {
      setClosed(localStorage.getItem(DISMISS_KEY) === "1");
    } catch {
      // Storage blocked: the banner just shows again next visit.
    }
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  if (now === null || closed || HIDDEN_ON.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;
  const left = timeLeft(DEADLINE, now);
  if (!left.total) return null;

  const close = () => {
    setClosed(true);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Storage blocked: closed for this page view only.
    }
  };

  const units = [
    { value: left.days, label: "hari" },
    { value: left.hours, label: "jam" },
    { value: left.minutes, label: "mnt" },
    { value: left.seconds, label: "dtk" },
  ];

  return (
    <div role="region" aria-label="Batas akhir pendaftaran SSCASN" className="relative bg-amber-400 text-ink">
      <div className="container flex flex-col gap-3 py-3 md:flex-row md:pr-12 md:items-center md:justify-center md:gap-5">
        {/* Room on the right for the close button (only the first line reaches it on phones). */}
        <p className="pr-8 text-sm md:pr-0">
          <span className="font-semibold">Pendaftaran SSCASN ditutup 21 Des 2026, 23:59 WIB</span>
          <span className="hidden text-amber-950/80 sm:inline"> · Selesaikan pendaftaranmu sebelum terlambat.</span>
        </p>
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          {/* Announced once a minute at most: the seconds box is hidden from screen readers. */}
          <div className="flex items-center gap-1 text-sm sm:gap-1.5" aria-label={`Sisa ${left.days} hari ${left.hours} jam ${left.minutes} menit`}>
            {units.map((u) => (
              <span key={u.label} className="flex items-center gap-0.5 sm:gap-1" aria-hidden="true">
                <span className="min-w-[1.75rem] rounded-md border border-amber-950/20 bg-white/60 px-1.5 py-0.5 text-center font-semibold tabular-nums">
                  {String(u.value).padStart(2, "0")}
                </span>
                <span className="text-[11px] text-amber-950/80 sm:text-xs">{u.label}</span>
              </span>
            ))}
          </div>
          <a
            href={SSCASN_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center gap-1 rounded-full bg-ink px-3.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-amber-400"
          >
            Daftar<span className="hidden sm:inline">&nbsp;di SSCASN</span> <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
      <button
        onClick={close}
        aria-label="Tutup pengumuman"
        className="absolute right-2 top-2.5 flex h-8 w-8 items-center justify-center rounded-full text-amber-950/70 transition-colors hover:bg-amber-950/10 hover:text-ink md:top-1/2 md:-translate-y-1/2"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
