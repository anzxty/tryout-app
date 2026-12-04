import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function FinishDialog({
  answered,
  flagged,
  total,
  onCancel,
  onConfirm,
}: {
  answered: number;
  flagged: number;
  total: number;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const empty = total - answered;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="finish-title">
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-float sm:p-8">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-600">
          <AlertCircle className="h-6 w-6" />
        </span>
        <h2 id="finish-title" className="mt-4 text-2xl font-medium">Selesaikan tryout?</h2>
        <p className="mt-2 text-sm text-muted">Setelah dikumpulkan, jawaban tidak bisa diubah lagi.</p>
        <div className="mt-6 grid grid-cols-3 gap-3 text-center">
          <div className="rounded-2xl bg-brand-50 p-3">
            <div className="font-display text-2xl font-semibold text-brand-700">{answered}</div>
            <div className="text-[11px] text-muted">Dijawab</div>
          </div>
          <div className="rounded-2xl bg-amber-50 p-3">
            <div className="font-display text-2xl font-semibold text-amber-600">{flagged}</div>
            <div className="text-[11px] text-muted">Ragu-ragu</div>
          </div>
          <div className="rounded-2xl bg-surface p-3">
            <div className="font-display text-2xl font-semibold">{empty}</div>
            <div className="text-[11px] text-muted">Kosong</div>
          </div>
        </div>
        <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row">
          <Button variant="outline" className="w-full sm:w-auto sm:flex-1" onClick={onCancel}>
            Kembali ke Soal
          </Button>
          <Button variant="green" className="w-full sm:w-auto sm:flex-1" onClick={onConfirm}>
            Ya, Kumpulkan
          </Button>
        </div>
      </div>
    </div>
  );
}
