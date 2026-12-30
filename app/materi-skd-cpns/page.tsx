import Link from "next/link";
import { GuideList, GuidePage, GuideSection, GuideTable } from "@/components/guide/GuidePage";
import { subtestInfo } from "@/data/mock";
import { EXAM_FORMAT } from "@/lib/exam-format";
import { pageMetadata } from "@/lib/seo";
import { GUIDES } from "@/lib/site";

const guide = GUIDES.materi;
export const metadata = pageMetadata({ ...guide, article: guide });

/** A sample question written for this page (not from the question bank, so no tryout is given away). */
function Sample({ stem, options, answer, children }: { stem: string; options: string[]; answer: string; children: React.ReactNode }) {
  return (
    <div className="rounded-3xl border border-line p-5 sm:p-6">
      <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-brand-700">Contoh soal</h3>
      <p className="mt-2 font-medium">{stem}</p>
      <ol className="mt-3 list-[upper-alpha] space-y-1.5 pl-6 text-sm text-muted">
        {options.map((o) => <li key={o}>{o}</li>)}
      </ol>
      <div className="mt-4 rounded-2xl bg-surface p-4 text-sm leading-relaxed">
        <p className="font-semibold">{answer}</p>
        <div className="mt-1 text-muted">{children}</div>
      </div>
    </div>
  );
}

export default function MateriPage() {
  return (
    <GuidePage
      guide={guide}
      heading="Materi SKD CPNS 2026 dan Contoh Soalnya"
      intro={
        <p>
          SKD CPNS 2026 terdiri dari tiga subtes: <strong>TWK, TIU, dan TKP</strong>. Totalnya {EXAM_FORMAT.questionsPerTryout} soal yang dikerjakan dalam{" "}
          {EXAM_FORMAT.minutes} menit dengan sistem CAT. Berikut kisi-kisi tiap subtes, contoh soal, dan cara mempelajarinya.
        </p>
      }
      sources={[
        { name: "Metro TV News: materi dan jumlah soal SKD CPNS 2026", href: "https://www.metrotvnews.com/read/NgxCldX1-passing-grade-skd-cpns-2026-resmi-ditetapkan-ini-rincian-nilai-twk-tiu-dan-tkp" },
        { name: "PanduASN: isi KepmenPANRB Nomor 674 Tahun 2026", href: "https://panduasn.com/artikel/kepmenpanrb-674-2026-passing-grade-skd-cpns" },
      ]}
    >
      <GuideSection title="Ringkasan subtes SKD">
        <GuideTable
          head={["Subtes", "Soal", "Nilai maksimal", "Penilaian"]}
          rows={subtestInfo.map((s) => [s.code, s.questions, s.max, s.code === "TKP" ? "1–5 per pilihan, kosong 0" : "Benar 5, salah atau kosong 0"])}
        />
        <p>
          Kamu harus memenuhi ambang batas di ketiganya. Lihat angkanya di halaman{" "}
          <Link href={GUIDES.passingGrade.path} className="font-semibold text-brand-700 hover:underline">passing grade SKD CPNS 2026</Link>.
        </p>
      </GuideSection>

      <GuideSection title="Materi TWK (Tes Wawasan Kebangsaan)" id="twk">
        <GuideList
          items={[
            <><strong>Nasionalisme:</strong> mengutamakan kepentingan bangsa dan menjaga identitas nasional.</>,
            <><strong>Integritas:</strong> kejujuran, komitmen, dan konsistensi antara ucapan dan tindakan.</>,
            <><strong>Bela negara:</strong> peran warga dalam menjaga keberlangsungan bangsa dan negara.</>,
            <><strong>Empat konsensus kebangsaan:</strong> Pancasila, UUD 1945, NKRI, dan Bhinneka Tunggal Ika.</>,
            <><strong>Bahasa Indonesia:</strong> memahami bacaan dan memakai bahasa Indonesia dengan baik dan benar.</>,
          ]}
        />
        <Sample
          stem="Di grup percakapan warga beredar kabar yang memicu kebencian antarsuku dan belum jelas sumbernya. Sikap yang paling mencerminkan bela negara adalah…"
          options={[
            "Keluar dari grup agar tidak ikut terlibat",
            "Meneruskan kabar itu supaya warga lain waspada",
            "Memeriksa kebenarannya, meluruskannya dengan sumber tepercaya, dan mengajak warga tidak menyebarkannya",
            "Menunggu sampai ada warga lain yang menanggapi",
            "Membalas dengan kabar tentang suku lain",
          ]}
          answer="Jawaban: C"
        >
          Bela negara di kehidupan sehari-hari berarti aktif menjaga persatuan. Pilihan A dan D pasif, sedangkan B dan E justru memperluas perpecahan.
        </Sample>
        <p>
          <strong>Tips:</strong> pahami makna dan penerapan setiap sila serta pasal penting UUD 1945, bukan hanya bunyinya. Banyak soal berbentuk kasus.
        </p>
      </GuideSection>

      <GuideSection title="Materi TIU (Tes Intelegensia Umum)" id="tiu">
        <GuideList
          items={[
            <><strong>Verbal:</strong> silogisme, penalaran induktif, dan penalaran analitis.</>,
            <><strong>Numerik:</strong> berhitung, deret angka, perbandingan kuantitatif, dan soal cerita.</>,
            <><strong>Figural:</strong> serial, analogi, dan matriks gambar.</>,
          ]}
        />
        <Sample stem="4, 6, 10, 18, 34, …" options={["50", "58", "64", "66", "68"]} answer="Jawaban: D (66)">
          Selisih antarangka adalah 2, 4, 8, 16, jadi selalu dikali dua. Selisih berikutnya 32, sehingga 34 + 32 = 66. Cara cepat: tulis selisihnya dulu
          sebelum mencari pola yang lebih rumit.
        </Sample>
        <p>
          <strong>Tips:</strong> TIU paling sering menghabiskan waktu. Kerjakan soal yang polanya langsung terlihat, tandai yang ragu-ragu, lalu kembali lagi
          di akhir.
        </p>
      </GuideSection>

      <GuideSection title="Materi TKP (Tes Karakteristik Pribadi)" id="tkp">
        <GuideList items={["Pelayanan publik", "Jejaring kerja", "Sosial budaya", "Teknologi informasi dan komunikasi", "Profesionalisme", "Anti radikalisme"]} />
        <Sample
          stem="Lima menit sebelum loket tutup, seorang warga lanjut usia datang dengan berkas yang belum lengkap. Apa yang kamu lakukan?"
          options={[
            "Memintanya kembali besok karena loket hampir tutup",
            "Memeriksa berkasnya, menjelaskan dan menuliskan syarat yang kurang, lalu membantu mencari cara melengkapinya hari itu juga jika memungkinkan",
            "Menjelaskan syarat yang kurang dan memintanya datang lagi besok",
            "Memintanya membaca daftar syarat di papan pengumuman",
            "Mengatakan berkasnya ditolak karena tidak lengkap",
          ]}
          answer="Nilai tertinggi: B"
        >
          Di TKP semua pilihan punya nilai. B paling tinggi karena proaktif, ramah, dan mencari solusi tanpa melanggar aturan. C masih membantu, tetapi tidak
          mencari jalan keluar. E paling rendah karena menolak tanpa memberi solusi.
        </Sample>
        <p>
          <strong>Tips:</strong> pilih tindakan yang paling proaktif, sesuai aturan, dan berpihak pada kepentingan umum. Jangan kosongkan jawaban, karena pilihan
          terendah pun tetap bernilai 1.
        </p>
      </GuideSection>

      <GuideSection title="Cara belajar menjelang SKD">
        <GuideList
          items={[
            "Kerjakan satu tryout penuh dulu untuk tahu subtes mana yang masih di bawah ambang batas.",
            "Pelajari pembahasan soal yang salah sebelum mengerjakan tryout berikutnya.",
            "Dahulukan subtes yang paling lemah, karena ketiga ambang batas harus terpenuhi.",
            "Berlatih dengan waktu sebenarnya: 100 menit untuk 110 soal berarti kurang dari satu menit per soal.",
          ]}
        />
      </GuideSection>
    </GuidePage>
  );
}
