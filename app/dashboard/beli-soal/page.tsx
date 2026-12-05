import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { ExtraTryoutShop } from "@/components/dashboard/ExtraTryoutShop";

export const metadata: Metadata = { title: "Beli Soal Tambahan | TryoutApp" };

export default function BeliSoalPage() {
  return (
    <>
      <Navbar variant="app" />
      <ExtraTryoutShop />
    </>
  );
}
