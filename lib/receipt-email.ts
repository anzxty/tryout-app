import { formatRupiah, getPlan } from "@/data/plans";
import { MIDTRANS_IS_PRODUCTION } from "@/lib/midtrans";
import { SITE_URL } from "@/lib/site";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * "Pembayaran diterima" email, sent through Resend when an order becomes paid. Server only (RESEND_API_KEY).
 * Without the key nothing is sent. A failed email never affects the purchase.
 */

const FROM = "TryoutApp <noreply@tryoutapp.id>";
const REPLY_TO = "support@tryoutapp.id";
const RETRY_WAITS_MS = [1_000, 4_000];

export interface Receipt {
  orderId: string;
  name: string | null;
  item: "plan" | "tryout_tambahan";
  plan: "persiapan" | "lengkap" | null;
  /** The set a Soal tambahan purchase opened; null when the next one is not published yet. */
  tryout: { id: string; title: string } | null;
  amount: number;
  paidAt: string;
  sandbox: boolean;
}

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const wib = (iso: string) =>
  `${new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "long", year: "numeric" }).format(new Date(iso))}, ` +
  `${new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" }).format(new Date(iso))} WIB`;

/** Subject, HTML and plain text of the email. */
export function receiptContent(r: Receipt): { subject: string; html: string; text: string } {
  const isPlan = r.item === "plan" && r.plan !== null;
  const product = isPlan ? `Paket ${getPlan(r.plan!).name}` : "Soal tambahan";
  const opened = isPlan
    ? `${product} sudah aktif di akun kamu. Kamu bisa langsung mulai latihan.`
    : r.tryout
      ? `${r.tryout.title} sudah terbuka di akun kamu. Kamu bisa langsung mengerjakannya.`
      : "Tryout berikutnya akan otomatis terbuka di akun kamu begitu tersedia.";
  const button = !isPlan && r.tryout ? `Mulai ${r.tryout.title}` : "Buka dashboard";
  const url = `${SITE_URL}${!isPlan && r.tryout ? `/tryout/${encodeURIComponent(r.tryout.id)}` : "/dashboard"}`;
  // The first name only, and never long: it is whatever the buyer typed when signing up.
  const first = Array.from((r.name ?? "").trim().split(/\s+/)[0] ?? "").slice(0, 30).join("");
  const greeting = first ? `Halo ${first}, terima kasih!` : "Terima kasih!";
  const rows: [string, string][] = [
    ["Pembelian", isPlan || !r.tryout ? product : `${product} (${r.tryout.title})`],
    ["Total", formatRupiah(r.amount)],
    ["No. pesanan", r.orderId.slice(0, 8).toUpperCase()],
    ["Dibayar", wib(r.paidAt)],
  ];
  const subject = `${r.sandbox ? "[Uji coba] " : ""}Pembayaran diterima: ${product}`;
  const font = "font-family:'Segoe UI',Helvetica,Arial,sans-serif;";

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F1F5F9;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(opened)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F1F5F9;">
  <tr>
    <td align="center" style="padding:32px 16px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;">
        <tr>
          <td style="padding:0 8px 20px 8px;">
            <a href="${SITE_URL}" style="text-decoration:none;"><img src="${SITE_URL}/brand/full-logo-email.png" width="180" height="37" alt="TryoutApp" style="display:block;border:0;outline:none;width:180px;height:auto;"></a>
          </td>
        </tr>
        <tr>
          <td style="background-color:#FFFFFF;border-radius:16px;padding:36px 32px;${font}color:#0F172A;">
            <h1 style="margin:0 0 12px 0;font-size:22px;line-height:30px;font-weight:700;color:#0F172A;">Pembayaran diterima</h1>
            <p style="margin:0 0 24px 0;font-size:15px;line-height:24px;color:#334155;">${escapeHtml(greeting)} ${escapeHtml(opened)}</p>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px 0;border-top:1px solid #E2E8F0;">
${rows
  .map(
    ([k, v]) => `              <tr>
                <td style="white-space:nowrap;padding:10px 12px 10px 0;border-bottom:1px solid #E2E8F0;${font}font-size:14px;line-height:20px;color:#64748B;">${k}</td>
                <td align="right" style="padding:10px 0;border-bottom:1px solid #E2E8F0;${font}font-size:14px;line-height:20px;font-weight:600;color:#0F172A;">${escapeHtml(v)}</td>
              </tr>`,
  )
  .join("\n")}
            </table>
            <table role="presentation" cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td align="center" bgcolor="#16A34A" style="border-radius:999px;">
                  <a href="${url}" style="display:inline-block;padding:14px 28px;${font}font-size:15px;font-weight:700;color:#FFFFFF;text-decoration:none;border-radius:999px;">${escapeHtml(button)}</a>
                </td>
              </tr>
            </table>
            <p style="margin:24px 0 0 0;padding-top:20px;border-top:1px solid #E2E8F0;font-size:13px;line-height:20px;color:#64748B;">Simpan email ini sebagai bukti pembayaran. Pembayaran diproses oleh Midtrans.</p>
          </td>
        </tr>
        <tr>
          <td style="padding:20px 8px 0 8px;${font}font-size:12px;line-height:18px;color:#94A3B8;">
            Butuh bantuan? Balas email ini atau hubungi <a href="mailto:${REPLY_TO}" style="color:#64748B;">${REPLY_TO}</a>.<br>
            &copy; TryoutApp &middot; <a href="${SITE_URL}" style="color:#64748B;">tryoutapp.id</a>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;

  const text = [
    "Pembayaran diterima",
    "",
    `${greeting} ${opened}`,
    "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    "",
    `${button}: ${url}`,
    "",
    `Simpan email ini sebagai bukti pembayaran. Butuh bantuan? ${REPLY_TO}`,
  ].join("\n");

  return { subject, html, text };
}

/**
 * Hands the email to Resend, trying again when Resend is unreachable or busy. The order id is the idempotency
 * key: two confirmations at the same moment, or a retry after a lost answer, still make one email.
 */
export async function deliver(to: string, orderId: string, content: { subject: string; html: string; text: string }, waits = RETRY_WAITS_MS): Promise<boolean> {
  const key = (process.env.RESEND_API_KEY ?? "").trim();
  if (!key) return false;
  for (let attempt = 0; ; attempt++) {
    let problem: unknown;
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": `receipt-${orderId}` },
        body: JSON.stringify({ from: FROM, to: [to], reply_to: REPLY_TO, ...content }),
        signal: AbortSignal.timeout(8_000),
      });
      if (res.ok) return true;
      const { name, message } = (await res.json().catch(() => ({}))) as { name?: string; message?: string };
      problem = { status: res.status, name, message };
      // 409 on this key: the same email is being sent or was sent by the other confirmation.
      if (res.status === 409 && name !== "concurrent_idempotent_requests") return true;
      // A wrong key or address stays wrong: only a busy or failing Resend is worth another try.
      if (res.status < 500 && res.status !== 429 && res.status !== 409) attempt = waits.length;
    } catch (e) {
      problem = e instanceof Error ? e.message : e;
    }
    if (attempt >= waits.length) {
      // The buyer's address stays out of the logs.
      console.error("Receipt email not sent", { order_id: orderId, problem });
      return false;
    }
    await new Promise((r) => setTimeout(r, waits[attempt]));
  }
}

/** Sends the receipt of an order that just became paid. Never throws. */
export async function sendReceipt(orderId: string): Promise<void> {
  if (!(process.env.RESEND_API_KEY ?? "").trim()) return;
  try {
    const db = createAdminClient();
    const { data: o, error } = await db.from("orders").select("id, user_id, item, plan, amount, status, paid_at").eq("id", orderId).single();
    if (error) throw error;
    if (o.status !== "paid" || !o.paid_at) return;
    const { data: account, error: userError } = await db.auth.admin.getUserById(o.user_id);
    if (userError) throw userError;
    const to = account.user.email;
    if (!to) return;
    const name = account.user.user_metadata?.full_name;
    const content = receiptContent({
      orderId: o.id,
      name: typeof name === "string" ? name : null,
      item: o.item,
      plan: o.plan,
      tryout: o.item === "tryout_tambahan" ? await openedTryout(o.user_id, o.paid_at) : null,
      amount: o.amount,
      paidAt: o.paid_at,
      sandbox: !MIDTRANS_IS_PRODUCTION,
    });
    await deliver(to, o.id, content);
  } catch (e) {
    console.error("Receipt email not sent", { order_id: orderId, problem: e instanceof Error ? e.message : e });
  }
}

/** The n-th purchase opens the n-th published Tryout tambahan (same rule as can_open_tryout in the database). */
async function openedTryout(userId: string, paidAt: string): Promise<Receipt["tryout"]> {
  const db = createAdminClient();
  const [{ count, error }, { data, error: listError }] = await Promise.all([
    db.from("orders").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("item", "tryout_tambahan").eq("status", "paid").lte("paid_at", paidAt),
    db.from("tryouts").select("id, title").eq("min_plan", "tambahan").eq("status", "published").order("published_at").order("number"),
  ]);
  if (error || listError) throw error ?? listError;
  return (count && data?.[count - 1]) || null;
}
