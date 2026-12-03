import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { ResultView } from "@/components/result/ResultView";

export const metadata: Metadata = { title: "Hasil Tryout | TryoutApp" };

export default function HasilPage() {
  return (
    <>
      <Navbar variant="app" />
      <ResultView />
    </>
  );
}
