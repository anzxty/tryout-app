import { NextResponse } from "next/server";
import { isQrImageUrl } from "@/lib/midtrans";
import { isUuid } from "@/lib/payments-server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** The signed-in buyer's QRIS code as a file. Midtrans' image can't be saved from another website directly. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const notFound = () => NextResponse.json({ error: "Kode QR tidak ditemukan" }, { status: 404 });
  if (!isUuid(id)) return notFound();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Silakan masuk dulu" }, { status: 401 });

  // user_id: admins can read every order, but a payment code is only for its buyer.
  const { data: order } = await supabase.from("orders").select("qr_url").eq("id", id).eq("user_id", user.id).maybeSingle();
  if (!isQrImageUrl(order?.qr_url)) return notFound();
  const res = await fetch(order.qr_url, { cache: "no-store", signal: AbortSignal.timeout(10_000) }).catch(() => null);
  const type = res?.headers.get("content-type") ?? "";
  if (!res?.ok || !type.startsWith("image/")) return NextResponse.json({ error: "Kode QR gagal diunduh" }, { status: 502 });
  return new NextResponse(await res.arrayBuffer(), {
    headers: { "Content-Type": type, "Content-Disposition": `attachment; filename="tryoutapp-qris-${id.slice(0, 8)}.png"`, "Cache-Control": "no-store" },
  });
}
