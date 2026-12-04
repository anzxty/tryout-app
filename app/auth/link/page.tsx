import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLinkHandler } from "@/components/auth/AuthLinkHandler";

export const metadata: Metadata = { title: "Memproses link | TryoutApp", robots: { index: false } };

export default function AuthLinkPage() {
  return (
    <main className="container flex min-h-[60vh] items-center justify-center py-16">
      <Suspense>
        <AuthLinkHandler />
      </Suspense>
    </main>
  );
}
