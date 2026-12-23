import { NextResponse, type NextRequest } from "next/server";
import { MIDTRANS_IS_PRODUCTION, isMidtransConfigured, isSignatureKeySet, midtransSetup, verifySignature } from "@/lib/midtrans";
import { isUuid, settleFromMidtrans } from "@/lib/payments-server";

export const dynamic = "force-dynamic";

/**
 * Midtrans HTTP notification (set as "Payment Notification URL" in the Midtrans dashboard).
 * The signature proves it came from Midtrans; the order is then settled from Midtrans' status API.
 * Answers 200 when handled (Midtrans stops retrying), 503 on a temporary failure (it retries four times; a 500 only once).
 */
export async function POST(request: NextRequest) {
  const n = (await request.json().catch(() => null)) as Record<string, string> | null;
  if (!n || !verifySignature(n)) {
    // Never logs the key or the signature: only what tells the reason apart.
    console.warn("Midtrans notification rejected", {
      reason: !n
        ? "body is not JSON"
        : !isMidtransConfigured()
          ? "MIDTRANS_SERVER_KEY not set"
          : !n.order_id || !n.status_code || !n.gross_amount || !n.signature_key
            ? "fields missing"
            : isSignatureKeySet()
              ? "signature mismatch (MIDTRANS_SIGNATURE_KEY differs from the Signature Secret Key)"
              : "signature mismatch (set MIDTRANS_SIGNATURE_KEY to the Signature Secret Key)",
      order_id: n?.order_id,
      status_code: n?.status_code,
      gross_amount: n?.gross_amount,
      transaction_status: n?.transaction_status,
      merchant_id: n?.merchant_id,
      production: MIDTRANS_IS_PRODUCTION,
      setup: midtransSetup(),
    });
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }

  // Midtrans' dashboard "test notification" and other merchants' ids are not our orders.
  if (!isUuid(n.order_id)) {
    console.info("Midtrans notification ignored (not our order id)", { order_id: n.order_id });
    return NextResponse.json({ ok: true, ignored: true });
  }

  try {
    const status = await settleFromMidtrans(n.order_id);
    console.info("Midtrans notification handled", { order_id: n.order_id, transaction_status: n.transaction_status, order_status: status });
    return NextResponse.json({ ok: true, status });
  } catch (e) {
    if (e && typeof e === "object" && "code" in e && e.code === "P0002") {
      console.info("Midtrans notification ignored (order not found)", { order_id: n.order_id });
      return NextResponse.json({ ok: true, ignored: true });
    }
    console.error("Midtrans notification failed", e);
    return NextResponse.json({ error: "temporary failure" }, { status: 503 });
  }
}
