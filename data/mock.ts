import type { Subtes } from "@/lib/types";
import { EXAM_FORMAT } from "@/lib/exam-format";

export const subtestInfo: { code: Subtes; name: string; questions: number; max: number; points: string[] }[] = [
  {
    code: "TWK",
    name: "Tes Wawasan Kebangsaan",
    questions: 30,
    max: 150,
    points: ["Nasionalisme", "Integritas", "Bela negara", "Empat konsensus kebangsaan", "Bahasa Indonesia"],
  },
  {
    code: "TIU",
    name: "Tes Intelegensia Umum",
    questions: 35,
    max: 175,
    points: ["Verbal: silogisme, induktif, analitis", "Numerik: berhitung, deret, perbandingan, soal cerita", "Figural: serial, analogi, matriks"],
  },
  {
    code: "TKP",
    name: "Tes Karakteristik Pribadi",
    questions: 45,
    max: 225,
    points: ["Pelayanan publik", "Jejaring kerja", "Sosial budaya", "Teknologi informasi & komunikasi", "Profesionalisme", "Anti radikalisme"],
  },
];

export const testimonials = [
  { name: "Rina A.", role: "Pejuang CPNS 2026", text: "Pembahasannya jelas banget, dan bagian cara cepatnya bikin TIU jauh lebih santai." },
  { name: "Dimas P.", role: "Fresh graduate", text: "Tampilan ujiannya mirip CAT asli, jadi saya terbiasa dengan timer dan navigasi soal." },
  { name: "Sari W.", role: "Guru honorer", text: "Saya jadi tahu subtes mana yang masih lemah. Skor TKP saya naik setelah latihan rutin." },
  { name: "Yoga R.", role: "Pejuang CPNS 2026", text: "Bisa latihan dari HP di sela kerja. Ringan dan tidak ribet." },
  { name: "Maya K.", role: "Mahasiswa tingkat akhir", text: "Tryout gratisnya sudah cukup buat tahu gambaran soal SKD tahun ini." },
  { name: "Andre S.", role: "Karyawan swasta", text: "Analisis per subtes membantu saya fokus belajar di bagian yang paling perlu." },
];

export const faqs = [
  {
    q: "Apakah TryoutApp situs resmi BKN?",
    a: "Bukan. TryoutApp adalah platform latihan mandiri. Pendaftaran CASN resmi hanya melalui sscasn.bkn.go.id.",
  },
  {
    q: "Apa isi tryout gratis?",
    a: `Tryout SKD #1: ${EXAM_FORMAT.questionsPerTryout} soal (${EXAM_FORMAT.perSubtest.TWK} TWK, ${EXAM_FORMAT.perSubtest.TIU} TIU, ${EXAM_FORMAT.perSubtest.TKP} TKP) dengan waktu ${EXAM_FORMAT.minutes} menit, lengkap dengan skor, pembahasan, dan cara cepat untuk setiap soal. Cukup daftar akun gratis untuk mulai.`,
  },
  {
    q: "Bagaimana sistem penilaiannya?",
    a: "Mengikuti ketentuan SKD 2026: TWK dan TIU bernilai 5 untuk jawaban benar dan 0 untuk salah/kosong. TKP bernilai 1â€“5 untuk setiap pilihan, dan 0 jika tidak dijawab.",
  },
  {
    q: "Apakah bisa dikerjakan lewat HP?",
    a: "Bisa. Semua halaman dirancang responsif untuk HP, tablet, dan laptop.",
  },
  {
    q: "Apa bedanya paket Gratis, Persiapan, dan Lengkap?",
    a: "Gratis berisi Tryout SKD #1. Persiapan (Rp 50.000) menambah 5 Tryout SKD dengan variasi soal berbeda. Lengkap (Rp 100.000) menambah 12 Tryout SKD plus latihan per kategori TWK, TIU, dan TKP. Semua tryout memakai format yang sama dan dilengkapi pembahasan.",
  },
  {
    q: "Apakah pembayarannya berlangganan?",
    a: "Tidak. Paket berbayar cukup dibayar sekali lewat QRIS, dan aksesnya berlaku sampai SKD 2026. Saat ini pembayaran masih dalam mode demo.",
  },
];
