import type { ExamConfig, Question } from "@/lib/types";

/**
 * The original Tryout SKD #1 questions. The live copy is in Supabase (seeded by
 * supabase/migrations/0004_question_bank.sql); this file is only used by the scoring tests.
 * Do not import it from app code: it contains the answer key.
 *
 * Free mini tryout: 5 TWK, 5 TIU, 5 TKP.
 * Scoring follows the 2026 SKD rules (TWK/TIU: 5 per correct; TKP: 1–5 per option).
 * Thresholds are scaled from the full SKD (65/150, 80/175, 166/225) for this 25-point-per-subtest simulation.
 */
export const freeTryoutConfig: ExamConfig = {
  id: "skd-1",
  title: "Tryout SKD #1",
  durationMinutes: 15,
  thresholds: { TWK: 11, TIU: 12, TKP: 19 },
  correctPoints: 5,
};

export const freeTryoutQuestions: Question[] = [
  // ───────── TWK ─────────
  {
    id: "twk-1",
    subtes: "TWK",
    subtopic: "Empat Konsensus Kebangsaan",
    stem: "Dalam rapat RT, warga berdiskusi untuk menentukan jadwal kerja bakti dan akhirnya menyepakati satu keputusan bersama. Sikap tersebut merupakan pengamalan Pancasila sila ke-…",
    options: [
      { label: "A", text: "Pertama" },
      { label: "B", text: "Kedua" },
      { label: "C", text: "Ketiga" },
      { label: "D", text: "Keempat" },
      { label: "E", text: "Kelima" },
    ],
    correct: "D",
    explanation:
      "Sila keempat berbunyi “Kerakyatan yang Dipimpin oleh Hikmat Kebijaksanaan dalam Permusyawaratan/Perwakilan”. Musyawarah untuk mencapai mufakat adalah inti dari sila ini.",
    quickTip: "Lihat kata kuncinya: musyawarah, mufakat, rapat, voting → selalu sila ke-4.",
  },
  {
    id: "twk-2",
    subtes: "TWK",
    subtopic: "Bela Negara",
    stem: "Ketentuan bahwa setiap warga negara berhak dan wajib ikut serta dalam upaya pembelaan negara tercantum dalam UUD NRI Tahun 1945 pasal…",
    options: [
      { label: "A", text: "Pasal 27 ayat (3)" },
      { label: "B", text: "Pasal 28A" },
      { label: "C", text: "Pasal 29 ayat (2)" },
      { label: "D", text: "Pasal 31 ayat (1)" },
      { label: "E", text: "Pasal 33 ayat (3)" },
    ],
    correct: "A",
    explanation:
      "Pasal 27 ayat (3) menyatakan: “Setiap warga negara berhak dan wajib ikut serta dalam upaya pembelaan negara.” Pasal 28A tentang hak hidup, 29 ayat (2) kebebasan beragama, 31 ayat (1) hak pendidikan, 33 ayat (3) penguasaan bumi, air, dan kekayaan alam.",
    quickTip: "Hafalkan pasangan: “bela negara” = 27(3), “pertahanan & keamanan” = 30(1).",
  },
  {
    id: "twk-3",
    subtes: "TWK",
    subtopic: "Nasionalisme",
    stem: "Semboyan Bhinneka Tunggal Ika diambil dari kitab Sutasoma yang ditulis oleh…",
    options: [
      { label: "A", text: "Mpu Prapanca" },
      { label: "B", text: "Mpu Tantular" },
      { label: "C", text: "Mpu Sedah" },
      { label: "D", text: "Mpu Kanwa" },
      { label: "E", text: "Mpu Panuluh" },
    ],
    correct: "B",
    explanation:
      "Kitab Sutasoma ditulis oleh Mpu Tantular pada masa Kerajaan Majapahit. Mpu Prapanca menulis Negarakertagama, Mpu Kanwa menulis Arjunawiwaha, sedangkan Mpu Sedah dan Mpu Panuluh menulis Bharatayudha.",
    quickTip: "Jembatan keledai: “SuTAsoma – TAntular” (sama-sama ada “TA”).",
  },
  {
    id: "twk-4",
    subtes: "TWK",
    subtopic: "Integritas",
    stem: "Seorang pegawai menemukan bahwa rekan satu timnya memanipulasi laporan perjalanan dinas. Sikap yang paling mencerminkan integritas adalah…",
    options: [
      { label: "A", text: "Diam saja karena bukan urusannya" },
      { label: "B", text: "Ikut melakukan hal yang sama agar tidak dikucilkan" },
      { label: "C", text: "Mengingatkan rekannya dan melaporkan melalui mekanisme pengaduan resmi bila tidak diperbaiki" },
      { label: "D", text: "Menyebarkan masalah tersebut di media sosial" },
      { label: "E", text: "Meminta bagian dari hasil manipulasi sebagai uang tutup mulut" },
    ],
    correct: "C",
    explanation:
      "Integritas berarti keselarasan pikiran, perkataan, dan tindakan berdasarkan kejujuran dan tanggung jawab. Mengingatkan lalu menggunakan jalur resmi menjaga kejujuran tanpa melanggar etika (tidak mempermalukan di publik).",
    quickTip: "Pilih jawaban yang jujur + lewat jalur resmi. Hindari opsi pasif (diam) atau berlebihan (viral di medsos).",
  },
  {
    id: "twk-5",
    subtes: "TWK",
    subtopic: "Bahasa Indonesia",
    stem: "Penulisan kata baku yang benar sesuai KBBI adalah…",
    options: [
      { label: "A", text: "Resiko" },
      { label: "B", text: "Apotik" },
      { label: "C", text: "Praktik" },
      { label: "D", text: "Kwalitas" },
      { label: "E", text: "Nasehat" },
    ],
    correct: "C",
    explanation:
      "Bentuk baku: risiko, apotek, praktik, kualitas, nasihat. Dari pilihan yang ada, hanya “praktik” yang ditulis dengan benar.",
    quickTip: "Pola cepat: serapan “-tik/-tek” biasanya praktik, apotek; “kw” dalam serapan hampir selalu menjadi “ku” (kualitas).",
  },

  // ───────── TIU ─────────
  {
    id: "tiu-1",
    subtes: "TIU",
    subtopic: "Silogisme",
    stem: "Semua pegawai yang disiplin mendapat bonus. Sebagian pegawai bagian keuangan adalah pegawai yang disiplin. Kesimpulan yang tepat adalah…",
    options: [
      { label: "A", text: "Semua pegawai bagian keuangan mendapat bonus" },
      { label: "B", text: "Sebagian pegawai bagian keuangan mendapat bonus" },
      { label: "C", text: "Semua pegawai yang mendapat bonus bekerja di bagian keuangan" },
      { label: "D", text: "Sebagian pegawai bagian keuangan tidak disiplin" },
      { label: "E", text: "Tidak dapat ditarik kesimpulan" },
    ],
    correct: "B",
    explanation:
      "Premis 1: Disiplin → bonus. Premis 2: Sebagian keuangan → disiplin. Maka sebagian pegawai keuangan (yang disiplin itu) pasti mendapat bonus. Opsi D tidak bisa dipastikan dari premis.",
    quickTip: "Rumus: “Semua A = B” + “Sebagian C = A” → “Sebagian C = B”. Kuantor ikut premis yang “sebagian”.",
  },
  {
    id: "tiu-2",
    subtes: "TIU",
    subtopic: "Deret Angka",
    stem: "2, 5, 11, 23, 47, …",
    options: [
      { label: "A", text: "88" },
      { label: "B", text: "94" },
      { label: "C", text: "95" },
      { label: "D", text: "96" },
      { label: "E", text: "99" },
    ],
    correct: "C",
    explanation: "Polanya ×2 lalu +1: 2→5→11→23→47→(47×2+1) = 95.",
    quickTip: "Selisihnya 3, 6, 12, 24 (dobel) → suku berikutnya 47 + 48 = 95. Cek selisih dulu sebelum mencari rumus.",
  },
  {
    id: "tiu-3",
    subtes: "TIU",
    subtopic: "Berhitung",
    stem: "Hasil dari 25% × 480 + ¾ × 120 adalah…",
    options: [
      { label: "A", text: "180" },
      { label: "B", text: "200" },
      { label: "C", text: "210" },
      { label: "D", text: "220" },
      { label: "E", text: "240" },
    ],
    correct: "C",
    explanation: "25% × 480 = 120. ¾ × 120 = 90. Jumlahnya 120 + 90 = 210.",
    quickTip: "25% = ¼, jadi cukup bagi 4: 480 ÷ 4 = 120. Ubah persen ke pecahan supaya tidak perlu kalkulasi panjang.",
  },
  {
    id: "tiu-4",
    subtes: "TIU",
    subtopic: "Perbandingan Kuantitatif",
    stem: "x = 15% dari 60, y = 60% dari 15. Hubungan x dan y yang benar adalah…",
    options: [
      { label: "A", text: "x > y" },
      { label: "B", text: "x < y" },
      { label: "C", text: "x = y" },
      { label: "D", text: "2x = y" },
      { label: "E", text: "Hubungan tidak dapat ditentukan" },
    ],
    correct: "C",
    explanation: "x = 0,15 × 60 = 9 dan y = 0,60 × 15 = 9, sehingga x = y.",
    quickTip: "a% dari b selalu sama dengan b% dari a. Langsung pilih “x = y” tanpa menghitung.",
  },
  {
    id: "tiu-5",
    subtes: "TIU",
    subtopic: "Soal Cerita",
    stem: "Andi dapat menyelesaikan sebuah pekerjaan dalam 6 hari, sedangkan Budi dalam 12 hari. Jika bekerja bersama, pekerjaan itu selesai dalam…",
    options: [
      { label: "A", text: "3 hari" },
      { label: "B", text: "4 hari" },
      { label: "C", text: "5 hari" },
      { label: "D", text: "8 hari" },
      { label: "E", text: "9 hari" },
    ],
    correct: "B",
    explanation: "Per hari: Andi 1/6, Budi 1/12. Bersama 1/6 + 1/12 = 3/12 = 1/4 pekerjaan per hari, jadi selesai dalam 4 hari.",
    quickTip: "Rumus cepat dua orang: (a × b) ÷ (a + b) = (6 × 12) ÷ 18 = 4 hari.",
  },

  // ───────── TKP ─────────
  {
    id: "tkp-1",
    subtes: "TKP",
    subtopic: "Pelayanan Publik",
    stem: "Anda bertugas di loket pelayanan dan antrean sedang panjang. Seorang warga lanjut usia datang dan tampak kesulitan berdiri lama. Yang Anda lakukan…",
    options: [
      { label: "A", text: "Meminta beliau mengambil nomor antrean seperti warga lain", points: 3 },
      { label: "B", text: "Mengarahkan beliau ke kursi/loket prioritas sesuai SOP dan segera melayaninya", points: 5 },
      { label: "C", text: "Melayani beliau setelah jam istirahat agar antrean lain tidak protes", points: 1 },
      { label: "D", text: "Mempersilakan beliau duduk sementara keluarganya mengantre untuk beliau", points: 4 },
      { label: "E", text: "Menyarankan beliau datang lagi besok saat antrean sepi", points: 2 },
    ],
    explanation:
      "Pelayanan publik yang baik ramah, cekatan, dan memperhatikan kelompok rentan sesuai prosedur. Mengarahkan ke layanan prioritas memenuhi kebutuhan beliau tanpa melanggar aturan antrean.",
    quickTip: "Di TKP pelayanan, nilai 5 biasanya: melayani langsung + sesuai SOP + empati. Opsi menunda/menolak bernilai rendah.",
  },
  {
    id: "tkp-2",
    subtes: "TKP",
    subtopic: "Jejaring Kerja",
    stem: "Anda pegawai baru dan ditugaskan dalam proyek lintas unit. Anda belum mengenal anggota tim dari unit lain. Sikap Anda…",
    options: [
      { label: "A", text: "Fokus menyelesaikan bagian sendiri tanpa perlu berkenalan", points: 2 },
      { label: "B", text: "Menunggu anggota lain yang memulai komunikasi", points: 1 },
      { label: "C", text: "Proaktif memperkenalkan diri, membuat grup koordinasi, dan menyepakati pembagian tugas", points: 5 },
      { label: "D", text: "Berkenalan hanya dengan anggota yang seusia", points: 3 },
      { label: "E", text: "Meminta atasan yang mengatur semua komunikasi", points: 4 },
    ],
    explanation:
      "Jejaring kerja menuntut kemampuan membangun kolaborasi internal dan eksternal secara aktif. Inisiatif berkenalan dan menyepakati koordinasi mempercepat tujuan tim.",
    quickTip: "Kata kunci nilai 5 di jejaring kerja: proaktif, kolaborasi, koordinasi bersama.",
  },
  {
    id: "tkp-3",
    subtes: "TKP",
    subtopic: "Sosial Budaya",
    stem: "Rekan kerja Anda berasal dari suku dan agama yang berbeda. Saat ia merayakan hari besar keagamaannya, Anda…",
    options: [
      { label: "A", text: "Mengucapkan selamat dan menghormati perayaannya sesuai keyakinan Anda", points: 5 },
      { label: "B", text: "Bersikap biasa saja dan tidak membahasnya", points: 3 },
      { label: "C", text: "Menghindari berinteraksi dengannya selama perayaan", points: 1 },
      { label: "D", text: "Hanya mengucapkan selamat jika rekan lain juga melakukannya", points: 2 },
      { label: "E", text: "Menawarkan diri menggantikan tugasnya bila ia perlu cuti", points: 4 },
    ],
    explanation:
      "Sosial budaya menilai kemampuan membangun hubungan positif dengan menghargai keragaman. Menghormati dan memberi selamat (sesuai keyakinan sendiri) adalah wujud toleransi paling langsung.",
    quickTip: "Pilih opsi yang menunjukkan toleransi aktif tanpa paksaan. Menghindar/ikut-ikutan = nilai rendah.",
  },
  {
    id: "tkp-4",
    subtes: "TKP",
    subtopic: "Teknologi Informasi & Komunikasi",
    stem: "Kantor Anda mulai menggunakan aplikasi persuratan digital yang baru. Anda belum terbiasa menggunakannya. Sikap Anda…",
    options: [
      { label: "A", text: "Tetap memakai surat kertas sampai aplikasi lama tidak bisa dipakai", points: 1 },
      { label: "B", text: "Meminta rekan yang paham untuk mengerjakan bagian Anda", points: 2 },
      { label: "C", text: "Menunggu pelatihan resmi sebelum mencoba", points: 3 },
      { label: "D", text: "Mempelajari panduan, mencoba langsung, dan bertanya bila menemui kendala", points: 5 },
      { label: "E", text: "Mencoba fitur dasar yang dibutuhkan saja", points: 4 },
    ],
    explanation:
      "Adaptasi TIK berarti menerima dan memanfaatkan teknologi secara bijak untuk mempermudah pekerjaan. Belajar mandiri sambil bertanya adalah sikap adaptif paling baik.",
    quickTip: "TKP TIK: pilih yang mau belajar dan memakai teknologi secara mandiri. Menolak/menunda = nilai rendah.",
  },
  {
    id: "tkp-5",
    subtes: "TKP",
    subtopic: "Profesionalisme",
    stem: "Atasan memberi tugas mendesak, padahal Anda sedang menyelesaikan laporan lain dengan tenggat besok. Yang Anda lakukan…",
    options: [
      { label: "A", text: "Menolak tugas baru karena masih ada pekerjaan", points: 1 },
      { label: "B", text: "Menerima, menyusun prioritas, lalu mengomunikasikan rencana penyelesaian kedua tugas kepada atasan", points: 5 },
      { label: "C", text: "Mengerjakan tugas baru dan menunda laporan tanpa memberi tahu siapa pun", points: 2 },
      { label: "D", text: "Menerima dan mengerjakan keduanya dengan lembur", points: 4 },
      { label: "E", text: "Meminta rekan lain mengerjakan tugas mendesak tersebut", points: 3 },
    ],
    explanation:
      "Profesionalisme menuntut komitmen dan akuntabilitas. Menyusun prioritas dan berkomunikasi transparan dengan atasan memastikan kedua tugas tetap terkendali.",
    quickTip: "Nilai 5 profesionalisme: terima tanggung jawab + atur prioritas + komunikasikan. Lembur saja = 4, karena kurang komunikasi.",
  },
];
