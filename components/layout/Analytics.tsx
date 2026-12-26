"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  OPEN_CONSENT_EVENT,
  cleanUrl,
  getConsent,
  isAnalyticsAvailable,
  reportPurchase,
  setConsent,
  trackPageView,
  type Consent,
} from "@/lib/analytics";
import { LegalLink } from "@/components/legal/LegalModal";
import { Button } from "@/components/ui/Button";

/** Not asked in the middle of a task: the exam, practice, paying and the site gate. */
const NOT_ASKED_ON = ["/tryout", "/latihan", "/checkout", "/pembayaran", "/akses", "/auth"];

/** Reports page views once the visitor agreed, and asks for that agreement. */
export function Analytics() {
  const pathname = usePathname();
  const [consent, setChoice] = useState<Consent | null>(null);
  const [asking, setAsking] = useState(false);
  const previous = useRef<string | null>(null);

  useEffect(() => {
    if (!isAnalyticsAvailable()) return;
    const saved = getConsent();
    setChoice(saved);
    setAsking(saved === null);
    const open = () => setAsking(true);
    window.addEventListener(OPEN_CONSENT_EVENT, open);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, open);
  }, []);

  useEffect(() => {
    if (consent !== "granted") return;
    // The new page's title is set just after the address changes.
    const t = window.setTimeout(() => {
      trackPageView(previous.current);
      previous.current = cleanUrl(window.location.href);
      if (pathname === "/checkout/sukses") reportPurchase();
    }, 100);
    return () => window.clearTimeout(t);
  }, [consent, pathname]);

  if (!asking || NOT_ASKED_ON.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;

  const choose = (c: Consent) => {
    setConsent(c);
    setChoice(c);
    setAsking(false);
  };

  return (
    <div
      role="region"
      aria-label="Persetujuan cookie"
      className="fixed inset-x-3 bottom-3 z-40 rounded-3xl border border-line bg-white p-5 shadow-float sm:inset-x-auto sm:bottom-5 sm:left-5 sm:max-w-sm"
    >
      <p className="text-sm font-semibold">Boleh kami pakai cookie analitik?</p>
      <p className="mt-1.5 text-xs leading-relaxed text-muted">
        Google Analytics membantu kami tahu halaman mana yang dipakai dan apa yang perlu diperbaiki. Nama, email, dan jawabanmu tidak
        dikirim. <LegalLink doc="privasi">Kebijakan Privasi</LegalLink>
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <Button variant="outline" size="sm" onClick={() => choose("denied")}>Tolak</Button>
        <Button variant="green" size="sm" onClick={() => choose("granted")}>Setuju</Button>
      </div>
    </div>
  );
}

/** Footer link to change the choice later. Shown only where analytics runs. */
export function CookieSettingsLink({ className }: { className?: string }) {
  const [available, setAvailable] = useState(false);
  useEffect(() => setAvailable(isAnalyticsAvailable()), []);
  if (!available) return null;
  return (
    <>
      {" "}·{" "}
      <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(OPEN_CONSENT_EVENT))}>
        Pengaturan Cookie
      </button>
    </>
  );
}
