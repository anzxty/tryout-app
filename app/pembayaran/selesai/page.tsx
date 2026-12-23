import type { Metadata } from "next";
import { PaymentReturn } from "@/components/checkout/PaymentReturn";

export const metadata: Metadata = { title: "Status Pembayaran | TryoutApp", robots: { index: false } };

type Props = { searchParams: Promise<{ order_id?: string | string[] }> };

/** Where Midtrans sends the buyer afterwards. Public: the phone that paid is often not signed in. */
export default async function PaymentReturnPage({ searchParams }: Props) {
  const { order_id } = await searchParams;
  return <PaymentReturn orderId={typeof order_id === "string" ? order_id : null} />;
}
