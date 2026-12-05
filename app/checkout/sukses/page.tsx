import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { CheckoutSuccess } from "@/components/checkout/CheckoutSuccess";

export const metadata: Metadata = { title: "Pembayaran Berhasil | TryoutApp" };

type Props = { searchParams: Promise<{ tryout?: string }> };

export default async function CheckoutSuccessPage({ searchParams }: Props) {
  const { tryout } = await searchParams;
  return (
    <>
      <Navbar variant="app" />
      <CheckoutSuccess tryoutId={tryout && /^skd-\d+$/.test(tryout) ? tryout : undefined} />
    </>
  );
}
