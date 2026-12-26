/**
 * Google Analytics 4, only after the visitor agrees and only on tryoutapp.id (localhost and previews never count).
 * Google gets page paths, the events below and purchase amounts: never names, emails, answers or scores.
 * The advertising features stay off.
 */

import { SITE_URL } from "@/lib/site";
import { isGatedHost as isPublicHost } from "@/lib/site-gate";

/** GA4 Measurement ID (Admin → Data streams). Not a secret. Empty: no analytics and no consent banner. */
export const GA_ID: string = "G-KZ8L4ZSJJ0";

const CONSENT_KEY = "analytics-consent";
const PURCHASE_KEY = "analytics-purchase";
const CHECKOUT_KEY = "analytics-checkout";
/** Fired by "Pengaturan cookie" to show the consent banner again. */
export const OPEN_CONSENT_EVENT = "analytics-consent-open";
/** Pages that are never reported: the site gate, sign-in links and the admin's question bank. */
const PRIVATE_PATHS = ["/akses", "/auth", "/dashboard/bank-soal"];

export type Consent = "granted" | "denied";
export interface Purchase {
  orderId: string;
  item: string;
  plan?: string | null;
  amount: number;
}

type Gtag = (...args: unknown[]) => void;
type AnalyticsWindow = Window & { dataLayer?: unknown[]; gtag?: Gtag } & Record<string, unknown>;
const win = () => window as unknown as AnalyticsWindow;

export function isAnalyticsAvailable(): boolean {
  return /^G-[A-Z0-9]+$/.test(GA_ID) && typeof window !== "undefined" && isPublicHost(window.location.host);
}

function read(storage: "localStorage" | "sessionStorage", key: string): string | null {
  try {
    return window[storage].getItem(key);
  } catch {
    return null; // Storage blocked.
  }
}

function write(storage: "localStorage" | "sessionStorage", key: string, value: string | null): void {
  try {
    if (value === null) window[storage].removeItem(key);
    else window[storage].setItem(key, value);
  } catch {
    // Storage blocked: asked again next visit.
  }
}

export function getConsent(): Consent | null {
  const v = read("localStorage", CONSENT_KEY);
  return v === "granted" || v === "denied" ? v : null;
}

/** The address without anything personal: order numbers, sign-in tokens and the like are dropped, campaign tags stay. */
export function cleanUrl(href: string): string {
  const url = new URL(href);
  const kept = new URLSearchParams();
  url.searchParams.forEach((v, k) => /^utm_[a-z_]+$/.test(k) && kept.set(k, v));
  const query = kept.toString();
  return `${url.origin}${url.pathname}${query ? `?${query}` : ""}`;
}

/** Only the site a visitor came from. Midtrans is part of paying here, not where the buyer came from. */
export function cleanReferrer(referrer: string): string {
  try {
    const { origin, hostname } = new URL(referrer);
    return hostname === "midtrans.com" || hostname.endsWith(".midtrans.com") ? "" : `${origin}/`;
  } catch {
    return "";
  }
}

export const isReportedPath = (path: string) => !PRIVATE_PATHS.some((p) => path === p || path.startsWith(`${p}/`));

/** What was bought, in GA4's item format. */
export function analyticsItem(item: string, plan: string | null | undefined, price: number) {
  const id = item === "plan" ? `paket-${plan}` : "soal-tambahan";
  return { item_id: id, item_name: item === "plan" ? `Paket ${plan === "lengkap" ? "Lengkap" : "Persiapan"}` : "Soal tambahan", price, quantity: 1 };
}

function load(): void {
  const w = win();
  w[`ga-disable-${GA_ID}`] = false;
  if (w.gtag) return;
  const dataLayer = (w.dataLayer = w.dataLayer ?? []);
  // gtag.js needs the real `arguments` object, not an array.
  const gtag: Gtag = function () {
    // eslint-disable-next-line prefer-rest-params
    dataLayer.push(arguments);
  };
  w.gtag = gtag;
  gtag("consent", "default", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
  gtag("set", { page_location: cleanUrl(window.location.href), page_referrer: cleanReferrer(document.referrer) });
  gtag("js", new Date());
  gtag("config", GA_ID, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false });
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(script);
}

export function setConsent(consent: Consent): void {
  write("localStorage", CONSENT_KEY, consent);
  if (consent === "granted") return;
  win()[`ga-disable-${GA_ID}`] = true;
  write("sessionStorage", PURCHASE_KEY, null);
  // Google's cookies (_ga, _ga_…) sit on the main domain.
  for (const name of document.cookie.split("; ").map((c) => c.split("=")[0])) {
    if (name !== "_ga" && !name.startsWith("_ga_")) continue;
    for (const domain of ["", `; Domain=${window.location.hostname}`, `; Domain=.${new URL(SITE_URL).hostname}`]) {
      document.cookie = `${name}=; Path=/; Max-Age=0${domain}`;
    }
  }
}

/** Sends an event. Does nothing without consent, so callers never need to check. */
export function track(event: string, params: Record<string, unknown> = {}): void {
  if (!isAnalyticsAvailable() || getConsent() !== "granted" || !isReportedPath(window.location.pathname)) return;
  load();
  win().gtag?.("event", event, params);
}

/** `previous`: the page before this one within the site, if any. */
export function trackPageView(previous: string | null): void {
  if (!isAnalyticsAvailable() || getConsent() !== "granted" || !isReportedPath(window.location.pathname)) return;
  load();
  const page = {
    page_location: cleanUrl(window.location.href),
    page_referrer: previous ?? cleanReferrer(document.referrer),
    page_title: document.title,
  };
  // Also for the events that follow on this page.
  win().gtag?.("set", page);
  win().gtag?.("event", "page_view", page);
}

/** Once per order, also when the page is reloaded. */
export function trackCheckout(p: Purchase): void {
  if (read("sessionStorage", CHECKOUT_KEY) === p.orderId) return;
  if (!isAnalyticsAvailable() || getConsent() !== "granted") return;
  write("sessionStorage", CHECKOUT_KEY, p.orderId);
  track("begin_checkout", { currency: "IDR", value: p.amount, items: [analyticsItem(p.item, p.plan, p.amount)] });
}

/**
 * Called when the server confirmed a payment. Reported on the success page that follows, because the page
 * that calls this is about to close. Opening the success page by hand reports nothing.
 */
export function rememberPurchase(p: Purchase): void {
  if (!isAnalyticsAvailable() || getConsent() !== "granted") return;
  write("sessionStorage", PURCHASE_KEY, JSON.stringify(p));
}

export function reportPurchase(): void {
  const saved = read("sessionStorage", PURCHASE_KEY);
  if (!saved) return;
  write("sessionStorage", PURCHASE_KEY, null);
  try {
    const p = JSON.parse(saved) as Purchase;
    track("purchase", { transaction_id: p.orderId, currency: "IDR", value: p.amount, items: [analyticsItem(p.item, p.plan, p.amount)] });
  } catch {
    // Not ours.
  }
}
