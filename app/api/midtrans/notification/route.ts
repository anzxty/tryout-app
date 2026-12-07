import { NextResponse, type NextRequest } from "next/server";
import { verifySignature } from "@/lib/midtrans";
import { isUuid, settleFromMidtrans } from "@/lib/payments-server";

export const dynamic = "force-dynamic";

/**
 * Midtrans HTTP notification (set as "Payment Notification URL" in the Midtrans dashboard).
 * The signature proves it came from Midtrans; the order is then settled from Midtrans' status API.
 * Answers 200 when handled (Midtrans stops retrying), 500 on a temporary failure (it retries).
 */
export async function POST(request: NextRequest) {
  const n = (await request.json().catch(() => null)) as Record<string, string> | null;
  if (!n || !verifySignature(n)) return NextResponse.json({ error: "invalid signature" }, { status: 401 });

  // Midtrans' dashboard "test notification" and other merchants' ids are not our orders.
  if (!isUuid(n.order_id)) return NextResponse.json({ ok: true, ignored: true });

  try {
    const status = await settleFromMidtrans(n.order_id);
    return NextResponse.json({ ok: true, status });
  } catch (e) {
    if (e && typeof e === "object" && "code" in e && e.code === "P0002") return NextResponse.json({ ok: true, ignored: true });
    console.error("Midtrans notification failed", e);
    return NextResponse.json({ error: "temporary failure" }, { status: 500 });
  }
}
