import type { Metadata } from "next";
import { ExamPlayer } from "@/components/exam/ExamPlayer";

export const metadata: Metadata = { title: "Tryout SKD #1 | TryoutApp" };

export default function TryoutPage() {
  return <ExamPlayer />;
}
