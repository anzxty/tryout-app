import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { Checkout } from "@/components/checkout/Checkout";

export const metadata: Metadata = { title: "Pembayaran | TryoutApp" };

export default async function CheckoutPage({ params }: { params: Promise<{ plan: string }> }) {
  const { plan } = await params;
  if (plan !== "persiapan" && plan !== "lengkap") notFound();
  return (
    <>
      <Navbar variant="app" />
      <Checkout planId={plan} />
    </>
  );
}
