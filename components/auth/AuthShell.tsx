import { BarChart3, BookOpen, CheckCircle2, Zap } from "lucide-react";
import type { ReactNode } from "react";
import { Logo } from "@/components/layout/Logo";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { EXAM_FORMAT } from "@/lib/exam-format";

const benefits = [
  { icon: BookOpen, title: `Tryout SKD #1 gratis (${EXAM_FORMAT.questionsPerTryout} soal)`, text: "TWK, TIU, dan TKP sesuai kisi-kisi SKD 2026." },
  { icon: Zap, title: "Pembahasan + cara cepat", text: "Kunci jawaban dan trik menjawab di setiap soal." },
  { icon: BarChart3, title: "Riwayat skor tersimpan", text: "Pantau perkembangan per subtes di dashboard." },
];

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-white">
      <header className="container flex h-16 items-center">
        <Logo />
      </header>
      <main className="container grid gap-8 pb-16 pt-4 md:grid-cols-[1fr_1fr] md:items-stretch md:pt-8">
        <div className="mx-auto w-full max-w-md md:py-8">
          <h1 className="text-3xl font-medium leading-tight sm:text-4xl">{title}</h1>
          <p className="mt-2 text-sm text-muted">{subtitle}</p>
          {!isSupabaseConfigured && (
            <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              Login belum aktif: isi <code className="font-semibold">NEXT_PUBLIC_SUPABASE_URL</code> dan{" "}
              <code className="font-semibold">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> di <code>.env.local</code>, lalu jalankan ulang server.
            </div>
          )}
          <div className="mt-8">{children}</div>
        </div>

        <aside className="relative hidden overflow-hidden rounded-3xl bg-brand-600 p-10 text-white md:flex md:flex-col md:justify-between lg:p-14">
          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10" aria-hidden />
          <div className="absolute -bottom-24 -left-10 h-72 w-72 rounded-full bg-brand-700/60" aria-hidden />
          <div className="relative">
            <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-[11px] font-medium">Gratis untuk semua</span>
            <h2 className="mt-4 text-3xl font-medium leading-tight lg:text-4xl">Satu akun untuk semua latihan SKD kamu</h2>
          </div>
          <ul className="relative mt-10 space-y-5">
            {benefits.map((b) => (
              <li key={b.title} className="flex gap-4 rounded-2xl border border-white/15 bg-white/15 p-4 backdrop-blur-md">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-brand-700">
                  <b.icon className="h-5 w-5" />
                </span>
                <div>
                  <div className="text-sm font-semibold">{b.title}</div>
                  <div className="mt-0.5 text-xs text-brand-100">{b.text}</div>
                </div>
              </li>
            ))}
          </ul>
          <p className="relative mt-10 flex items-center gap-2 text-xs text-brand-100">
            <CheckCircle2 className="h-4 w-4" /> Bukan situs resmi BKN. Data kamu hanya dipakai untuk akun TryoutApp.
          </p>
        </aside>
      </main>
    </div>
  );
}
