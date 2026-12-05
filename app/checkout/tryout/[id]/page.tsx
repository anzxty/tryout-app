import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { TryoutCheckout } from "@/components/checkout/TryoutCheckout";

export const metadata: Metadata = { title: "Pembayaran | TryoutApp" };

/** Buying one Tryout tambahan (#14 and up). */
export default async function TryoutCheckoutPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^skd-\d+$/.test(id)) notFound();
  return (
    <>
      <Navbar variant="app" />
      <TryoutCheckout tryoutId={id} />
    </>
  );
}
