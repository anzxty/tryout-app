import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { TryoutCheckout } from "@/components/checkout/TryoutCheckout";

export const metadata: Metadata = { title: "Pembayaran | TryoutApp" };

/** "Beli soal tambahan": one Tryout tambahan (#14 and up), paid with QRIS through Midtrans. */
export default function SoalTambahanCheckoutPage() {
  return (
    <>
      <Navbar variant="app" />
      <TryoutCheckout />
    </>
  );
}
