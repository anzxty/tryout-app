import { NextResponse } from "next/server";
import { isUuid, settleFromMidtrans } from "@/lib/payments-server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** Status of the signed-in user's order. While pending, asks Midtrans and settles it if paid. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) return NextResponse.json({ error: "Pesanan tidak ditemukan" }, { status: 404 });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Silakan masuk dulu" }, { status: 401 });

  // Row level security: only the owner's order comes back.
  const { data: order } = await supabase.from("orders").select("id, status, item, provider").eq("id", id).maybeSingle();
  if (!order) return NextResponse.json({ error: "Pesanan tidak ditemukan" }, { status: 404 });

  let status: string = order.status;
  if (order.provider === "midtrans" && (status === "pending" || status === "expired")) {
    try {
      status = (await settleFromMidtrans(id)) ?? status;
    } catch (e) {
      console.error("Midtrans status check failed", e);
    }
  }
  return NextResponse.json({ status, item: order.item });
}
