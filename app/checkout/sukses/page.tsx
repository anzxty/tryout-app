import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { CheckoutSuccess } from "@/components/checkout/CheckoutSuccess";

export const metadata: Metadata = { title: "Pembayaran Berhasil | TryoutApp" };

export default function CheckoutSuccessPage() {
  return (
    <>
      <Navbar variant="app" />
      <CheckoutSuccess />
    </>
  );
}
