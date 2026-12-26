"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { cleanUrl, isAnalyticsAvailable, isTrackingAllowed, reportPurchase, setTrackingAllowed, trackPageView } from "@/lib/analytics";

/** Reports page views. Renders nothing. */
export function Analytics() {
  const pathname = usePathname();
  const previous = useRef<string | null>(null);

  useEffect(() => {
    // The new page's title is set just after the address changes.
    const t = window.setTimeout(() => {
      trackPageView(previous.current);
      previous.current = cleanUrl(window.location.href);
      if (pathname === "/checkout/sukses") reportPurchase();
    }, 100);
    return () => window.clearTimeout(t);
  }, [pathname]);

  return null;
}

/** Footer link that turns analytics off (or on again) in this browser, as the privacy policy promises. */
export function AnalyticsSwitch({ className }: { className?: string }) {
  const [allowed, setAllowed] = useState<boolean | null>(null);
  useEffect(() => {
    if (isAnalyticsAvailable()) setAllowed(isTrackingAllowed());
  }, []);
  if (allowed === null) return null;
  return (
    <>
      {" "}·{" "}
      <button
        type="button"
        className={className}
        onClick={() => {
          setTrackingAllowed(!allowed);
          setAllowed(!allowed);
        }}
      >
        {allowed ? "Matikan" : "Aktifkan"} Cookie Analitik
      </button>
    </>
  );
}
