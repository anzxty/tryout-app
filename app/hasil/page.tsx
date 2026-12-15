import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { ResultView } from "@/components/result/ResultView";

export const metadata: Metadata = { title: "Hasil Tryout | TryoutApp" };

/** /hasil shows the latest finished tryout; /hasil?attempt=<id> shows that attempt (from the dashboard history). */
export default async function HasilPage({ searchParams }: { searchParams: Promise<{ attempt?: string | string[] }> }) {
  const { attempt } = await searchParams;
  return (
    <>
      <Navbar variant="app" />
      <ResultView attemptId={typeof attempt === "string" ? attempt : undefined} />
    </>
  );
}
