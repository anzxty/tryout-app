"use client";

import { useActionState } from "react";
import { Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { unlock } from "./actions";

export function GateForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(unlock, null);
  return (
    <form action={action} className="mt-8 space-y-3 text-left">
      <input type="hidden" name="next" value={next} />
      <label htmlFor="site-password" className="text-sm font-semibold">
        Kata sandi akses
      </label>
      <input
        id="site-password"
        name="password"
        type="password"
        required
        autoFocus
        autoComplete="current-password"
        aria-invalid={!!state?.error}
        aria-describedby={state?.error ? "site-password-error" : undefined}
        className="h-12 w-full rounded-full border border-line bg-white px-5 text-sm focus:border-brand-600 focus:outline-none"
      />
      {state?.error && (
        <p id="site-password-error" role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
      <Button type="submit" variant="green" size="lg" className="w-full" disabled={pending}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />} Masuk ke situs
      </Button>
    </form>
  );
}
