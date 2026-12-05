import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PracticePlayer } from "@/components/practice/PracticePlayer";
import type { Subtes } from "@/lib/types";

type Props = { params: Promise<{ subtes: string }> };

const SUBTESTS: Record<string, Subtes> = { twk: "TWK", tiu: "TIU", tkp: "TKP" };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = SUBTESTS[(await params).subtes];
  return { title: s ? `Latihan ${s} | TryoutApp` : "Latihan | TryoutApp", robots: { index: false } };
}

/** Latihan per Kategori (Paket Lengkap). The plan is checked by the database functions. */
export default async function LatihanPage({ params }: Props) {
  const s = SUBTESTS[(await params).subtes];
  if (!s) notFound();
  return <PracticePlayer subtes={s} />;
}
