import Link from "next/link";
import { Logo } from "./Logo";
import { CtaButton } from "@/components/ui/Button";
import { EXAM_FORMAT } from "@/lib/exam-format";
import { GUIDES } from "@/lib/site";
import { AnalyticsSwitch } from "@/components/layout/Analytics";
import { LegalLink } from "@/components/legal/LegalModal";

export function Footer() {
  return (
    <footer className="bg-ink text-white">
      <div className="container py-14 sm:py-16">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-medium sm:text-4xl">Mulai Persiapan SKD Hari Ini</h2>
          <p className="mt-3 text-sm text-slate-400">
            Kerjakan tryout gratis {EXAM_FORMAT.questionsPerTryout} soal selama {EXAM_FORMAT.minutes} menit, lengkap dengan pembahasan.
          </p>
          <CtaButton href="/tryout" variant="light" className="mt-7">
            Mulai Tryout Gratis
          </CtaButton>
        </div>

        <div className="mt-14 flex flex-col gap-8 border-t border-white/10 pt-8 md:flex-row md:items-center md:justify-between">
          <Logo light />
          <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-300">
            <Link href="/#tryout" className="hover:text-white">Tryout</Link>
            {Object.values(GUIDES).map((g) => (
              <Link key={g.path} href={g.path} className="hover:text-white">{g.label}</Link>
            ))}
            <Link href="/#faq" className="hover:text-white">FAQ</Link>
            <Link href="/dashboard" className="hover:text-white">Dashboard</Link>
          </nav>
        </div>

        <div className="mt-8 flex flex-col gap-2 text-xs text-slate-500 md:flex-row md:justify-between">
          <p>
            © {new Date().getFullYear()} TryoutApp. Semua hak dilindungi. ·{" "}
            <LegalLink doc="syarat" className="!font-normal !text-slate-400 hover:!text-white">Syarat & Ketentuan</LegalLink> ·{" "}
            <LegalLink doc="privasi" className="!font-normal !text-slate-400 hover:!text-white">Kebijakan Privasi</LegalLink>
            <AnalyticsSwitch className="text-slate-400 hover:text-white hover:underline" />
          </p>
          <p>TryoutApp bukan situs resmi BKN. Pendaftaran CASN resmi hanya di sscasn.bkn.go.id.</p>
        </div>
      </div>
    </footer>
  );
}
