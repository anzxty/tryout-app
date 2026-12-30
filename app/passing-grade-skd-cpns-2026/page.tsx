import { GuideList, GuidePage, GuideSection, GuideTable } from "@/components/guide/GuidePage";
import { subtestInfo } from "@/data/mock";
import { EXAM_FORMAT } from "@/lib/exam-format";
import { pageMetadata } from "@/lib/seo";
import { GUIDES } from "@/lib/site";

const guide = GUIDES.passingGrade;
export const metadata = pageMetadata({ ...guide, article: guide });

const { thresholds, correctPoints } = EXAM_FORMAT;

export default function PassingGradePage() {
  return (
    <GuidePage
      guide={guide}
      heading="Passing Grade SKD CPNS 2026"
      intro={
        <>
          <p>
            Passing grade SKD CPNS 2026 untuk formasi umum adalah <strong>TWK {thresholds.TWK}, TIU {thresholds.TIU}, dan TKP {thresholds.TKP}</strong>.
            Ketiganya harus terpenuhi. Nilai tinggi di satu subtes tidak bisa menutup kekurangan di subtes lain.
          </p>
          <p>Nilai ambang batas ini ditetapkan dalam Keputusan Menteri PANRB Nomor 674 Tahun 2026.</p>
        </>
      }
      sources={[
        { name: "Metro TV News: rincian nilai ambang batas SKD CPNS 2026", href: "https://www.metrotvnews.com/read/NgxCldX1-passing-grade-skd-cpns-2026-resmi-ditetapkan-ini-rincian-nilai-twk-tiu-dan-tkp" },
        { name: "Berita Satu: ketentuan dan jadwal SKD CPNS 2026", href: "https://www.beritasatu.com/nasional/3050386/resmi-diperpanjang-cek-jadwal-skd-dan-skb-cpns-2026-terbaru" },
      ]}
    >
      <GuideSection title="Nilai ambang batas formasi umum">
        <GuideTable
          head={["Subtes", "Jumlah soal", "Nilai maksimal", "Passing grade"]}
          rows={subtestInfo.map((s) => [s.code, s.questions, s.max, <strong key="t" className="text-ink">{thresholds[s.code]}</strong>])}
        />
        <p>
          Totalnya {EXAM_FORMAT.questionsPerTryout} soal dengan nilai maksimal 550, dikerjakan dalam {EXAM_FORMAT.minutes} menit. Peserta disabilitas
          sensorik netra yang melamar di formasi disabilitas mendapat waktu 130 menit.
        </p>
      </GuideSection>

      <GuideSection title="Berapa jawaban benar yang dibutuhkan?">
        <GuideList
          items={[
            <><strong>TWK:</strong> minimal {thresholds.TWK / correctPoints} dari 30 soal benar. Setiap jawaban benar bernilai 5, salah atau kosong bernilai 0.</>,
            <><strong>TIU:</strong> minimal {thresholds.TIU / correctPoints} dari 35 soal benar, dengan penilaian yang sama.</>,
            <><strong>TKP:</strong> rata-rata sekitar 3,7 poin per soal. Setiap pilihan bernilai 1 sampai 5 dan soal kosong bernilai 0, jadi jangan ada yang dilewatkan.</>,
          ]}
        />
        <p>Tidak ada pengurangan nilai untuk jawaban salah. Kalau waktu hampir habis, tetap isi semua soal.</p>
      </GuideSection>

      <GuideSection title="Contoh menghitung kelulusan">
        <GuideTable
          head={["Peserta", "TWK", "TIU", "TKP", "Total", "Hasil"]}
          rows={[
            ["A", 70, 85, 170, 325, "Memenuhi ambang batas"],
            ["B", 100, 75, 190, 365, "Tidak memenuhi, TIU di bawah 80"],
          ]}
        />
        <p>Total nilai peserta B lebih tinggi, tetapi ia tidak lolos karena nilai TIU-nya kurang dari ambang batas.</p>
      </GuideSection>

      <GuideSection title="Passing grade formasi khusus">
        <GuideTable
          head={["Formasi", "Total minimal", "TIU minimal"]}
          rows={[
            ["Lulusan cum laude", 311, 85],
            ["Diaspora", 311, 85],
            ["Penyandang disabilitas", 286, 60],
            ["Putra/putri Papua", 286, 60],
          ]}
        />
        <p>Untuk olahragawan berprestasi, ambang batasnya mengikuti nilai terendah pelamar di formasi tersebut.</p>
      </GuideSection>

      <GuideSection title="Lolos passing grade, apakah pasti ikut SKB?">
        <p>
          Belum tentu. Peserta yang memenuhi ambang batas masih diperingkat. Yang lanjut ke SKB paling banyak tiga kali jumlah kebutuhan jabatan. Jika
          satu jabatan membutuhkan 2 orang, paling banyak 6 peserta dengan peringkat terbaik yang lanjut.
        </p>
        <p>Karena itu, jangan hanya mengejar batas minimal. Targetkan skor setinggi mungkin, terutama di TIU dan TKP yang nilai maksimalnya paling besar.</p>
      </GuideSection>
    </GuidePage>
  );
}
