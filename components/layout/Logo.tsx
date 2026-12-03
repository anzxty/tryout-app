import Link from "next/link";
import { GraduationCap } from "lucide-react";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2" aria-label="TryoutApp beranda">
      <span className={`flex h-8 w-8 items-center justify-center rounded-full ${light ? "bg-white text-ink" : "bg-ink text-white"}`}>
        <GraduationCap className="h-4 w-4" />
      </span>
      <span className={`font-display text-lg font-semibold ${light ? "text-white" : "text-ink"}`}>TryoutApp</span>
    </Link>
  );
}
