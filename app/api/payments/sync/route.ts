import { NextResponse, type NextRequest } from "next/server";
import { isMidtransConfigured } from "@/lib/midtrans";
import { isSameOrigin, recoverOrder } from "@/lib/payments-server";
import { isAdminClientConfigured } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const LOOKBACK_MS = 3 * 24 * 3_600_000;
const MAX_ORDERS = 10;

/**
 * Called when the dashboard opens: settles the user's recent unpaid orders from Midtrans' records, for a
 * buyer who closed the checkout page while the notification got lost. Returns how many turned out paid.
 */
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Permintaan ditolak" }, { status: 403 });
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Silakan masuk dulu" }, { status: 401 });
  if (!isMidtransConfigured() || !isAdminClientConfigured()) return NextResponse.json({ paid: 0 });

  // Row level security: only the user's own orders. "expire" and "charge_error" can no longer be paid.
  const { data: orders } = await supabase
    .from("orders")
    .select("id, expires_at")
    .eq("user_id", user.id)
    .eq("provider", "midtrans")
    .neq("status", "paid")
    .eq("provider_status", "pending")
    .gt("created_at", new Date(Date.now() - LOOKBACK_MS).toISOString())
    .order("created_at", { ascending: false })
    .limit(MAX_ORDERS);
  const results = await Promise.allSettled((orders ?? []).map(recoverOrder));
  results.forEach((r) => r.status === "rejected" && console.error("Midtrans order recovery failed", r.reason));
  return NextResponse.json({ paid: results.filter((r) => r.status === "fulfilled" && r.value === "paid").length });
}
