import { CheckCircle2, Sparkles } from "lucide-react";
import { formatRupiah, getPlan } from "@/data/plans";
import { formatDate } from "@/lib/format";
import type { FinishedSummary } from "@/lib/attempts";
import { Badge, Card } from "@/components/ui/primitives";
import { CtaButton } from "@/components/ui/Button";

/** Shown instead of the exam intro once the free plan's one attempt is finished. */
export function FreeTryUsed({ title, result }: { title: string; result: FinishedSummary }) {
  const persiapan = getPlan("persiapan");
  return (
    <main className="container py-10 md:py-16">
      <Card className="mx-auto max-w-xl p-8 text-center sm:p-10">
        <Badge tone="green">Tryout Gratis</Badge>
        <h1 className="mt-4 text-2xl font-medium sm:text-3xl">Kesempatan gratis sudah dipakai</h1>
        <p className="mt-3 text-sm text-muted">
          Kamu sudah mengerjakan {title} pada {formatDate(result.finishedAt)}. Paket Gratis berisi satu kali percobaan.
        </p>
        <div className="mx-auto mt-6 flex max-w-xs items-center justify-center gap-3 rounded-2xl bg-white p-4">
          <span className="font-display text-3xl font-semibold">{result.total}</span>
          <span className="text-left text-xs text-muted">
            dari {result.maxTotal}
            <br />
            {result.passed ? "Lulus ambang batas" : "Belum lulus ambang batas"}
          </span>
        </div>
        <div className="mt-6 flex justify-center">
          <CtaButton href="/hasil" variant="dark">
            Lihat hasil & pembahasan
          </CtaButton>
        </div>

        <div className="mt-8 rounded-2xl bg-brand-50 p-5 text-left">
          <div className="flex items-center gap-2 text-sm font-semibold text-brand-800">
            <Sparkles className="h-4 w-4" /> Mau coba lagi?
          </div>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            {[
              `Ulangi ${title} sesukamu`,
              `${persiapan.tryouts - 1} Tryout SKD lain dengan variasi soal baru`,
              "Pembahasan + cara cepat di setiap soal",
            ].map((t) => (
              <li key={t} className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 fill-brand-600 text-white" /> {t}
              </li>
            ))}
          </ul>
          <CtaButton href="/dashboard#harga" variant="green" className="mt-5 w-full">
            Lihat Paket mulai {formatRupiah(persiapan.price)}
          </CtaButton>
        </div>
      </Card>
    </main>
  );
}
