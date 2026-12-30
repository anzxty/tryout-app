import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { buttonClass } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Halaman tidak ditemukan | TryoutApp" };

export default function NotFound() {
  return (
    <>
      <Navbar />
      <main className="container flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
        <h1 className="text-3xl font-medium sm:text-4xl">Halaman tidak ditemukan</h1>
        <p className="mt-3 max-w-md text-sm text-muted">Alamatnya mungkin salah ketik atau halamannya sudah dipindahkan.</p>
        <Link href="/" className={buttonClass("green", "lg", "mt-7")}>Ke beranda</Link>
      </main>
      <Footer />
    </>
  );
}
