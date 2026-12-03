import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ExamPlayer } from "@/components/exam/ExamPlayer";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const n = /^skd-(\d+)$/.exec(id)?.[1];
  return { title: n ? `Tryout SKD #${n} | TryoutApp` : "Tryout | TryoutApp" };
}

export default async function TryoutByIdPage({ params }: Props) {
  const { id } = await params;
  if (!/^skd-\d+$/.test(id)) notFound();
  if (id === "skd-1") redirect("/tryout");
  return <ExamPlayer tryoutId={id} />;
}
