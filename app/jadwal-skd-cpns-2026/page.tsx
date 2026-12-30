import Link from "next/link";
import { GuideList, GuidePage, GuideSection, GuideTable } from "@/components/guide/GuidePage";
import { pageMetadata } from "@/lib/seo";
import { GUIDES } from "@/lib/site";

const guide = GUIDES.jadwal;
export const metadata = pageMetadata({ ...guide, article: guide });

export default function JadwalPage() {
  return (
    <GuidePage
      guide={guide}
      heading="Jadwal SKD CPNS 2026"
      intro={
        <>
          <p>
            SKD CPNS 2026 dilaksanakan pada <strong>2 sampai 21 Februari 2027</strong>. Rentang ini berlaku nasional. Setiap peserta hanya ujian satu kali, pada
            hari, sesi, dan lokasi yang diumumkan instansinya.
          </p>
          <p>Jadwal di bawah sudah mengikuti penyesuaian BKN setelah pendaftaran diperpanjang sampai 27 Desember 2026.</p>
        </>
      }
      sources={[
        { name: "Berita Satu: jadwal SKD dan SKB CPNS 2026 terbaru", href: "https://www.beritasatu.com/nasional/3050386/resmi-diperpanjang-cek-jadwal-skd-dan-skb-cpns-2026-terbaru" },
        { name: "RRI: SKD CPNS 2026 digelar 2–21 Februari 2027", href: "https://rri.co.id/mamuju/nasional/3016478/skd-cpns-2026-digelar-2-21-februari-2027" },
      ]}
    >
      <GuideSection title="Tahapan sampai SKD">
        <GuideTable
          head={["Tahap", "Tanggal"]}
          rows={[
            ["Seleksi administrasi", "Sampai 4 Januari 2027"],
            ["Pengumuman hasil administrasi", "5–8 Januari 2027"],
            ["Masa sanggah", "9–11 Januari 2027"],
            ["Pengumuman pascasanggah", "14–16 Januari 2027"],
            ["Pengumuman peserta, waktu, dan tempat SKD", "27 Januari–1 Februari 2027"],
            ["Pelaksanaan SKD", <strong key="d" className="text-ink">2–21 Februari 2027</strong>],
            ["Pengumuman hasil SKD", "1–7 Maret 2027"],
          ]}
        />
      </GuideSection>

      <GuideSection title="Tahapan setelah SKD">
        <GuideTable
          head={["Tahap", "Tanggal"]}
          rows={[
            ["Pemilihan lokasi SKB CAT oleh peserta", "18–20 Maret 2027"],
            ["Pengumuman peserta, waktu, dan tempat SKB CAT", "24–29 Maret 2027"],
            ["Pelaksanaan SKB CAT", "30 Maret–6 April 2027"],
            ["Pelaksanaan SKB tambahan (non-CAT)", "3–12 April 2027"],
            ["Pengumuman hasil akhir", "15–20 April 2027"],
            ["Masa sanggah hasil akhir", "21–23 April 2027"],
            ["Pengumuman pascasanggah hasil akhir", "29–30 April 2027"],
          ]}
        />
      </GuideSection>

      <GuideSection title="Yang perlu kamu lakukan sekarang">
        <GuideList
          items={[
            "Cek hasil administrasi di akun SSCASN mulai 5 Januari. Jika tidak lolos padahal berkasmu sesuai syarat, ajukan sanggahan pada 9–11 Januari.",
            "Pantau pengumuman jadwal dan lokasi ujian mulai 27 Januari di SSCASN dan situs instansimu.",
            <>
              Mulai berlatih dari sekarang. Kenali dulu{" "}
              <Link href={GUIDES.materi.path} className="font-semibold text-brand-700 hover:underline">materi SKD</Link> dan{" "}
              <Link href={GUIDES.passingGrade.path} className="font-semibold text-brand-700 hover:underline">passing grade</Link>-nya.
            </>,
          ]}
        />
      </GuideSection>
    </GuidePage>
  );
}
