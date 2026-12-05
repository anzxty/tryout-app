import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { CheckoutSuccess } from "@/components/checkout/CheckoutSuccess";

export const metadata: Metadata = { title: "Pembayaran Berhasil | TryoutApp" };

type Props = { searchParams: Promise<{ item?: string }> };

export default async function CheckoutSuccessPage({ searchParams }: Props) {
  const { item } = await searchParams;
  return (
    <>
      <Navbar variant="app" />
      <CheckoutSuccess extra={item === "soal-tambahan"} />
    </>
  );
}
