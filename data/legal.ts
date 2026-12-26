/**
 * Syarat & Ketentuan and Kebijakan Privasi, shown in LegalModal (sign-up form and footer).
 * Text in **double asterisks** is shown bold.
 */

export type LegalBlock =
  | { p: string }
  | { ul: (string | { text: string; sub: string[] })[] }
  | { table: { head: [string, string]; rows: [string, string][] } };

export interface LegalSection {
  title: string;
  blocks: LegalBlock[];
}

export type LegalDocId = "syarat" | "privasi";

export const LEGAL_DOCS: Record<LegalDocId, { title: string; sections: LegalSection[] }> = {
  syarat: {
    title: "Syarat & Ketentuan",
    sections: [
      {
        title: "1. Ketentuan penggunaan",
        blocks: [
          {
            p: 'TryoutApp ("kami") adalah platform latihan Seleksi Kompetensi Dasar (SKD) CPNS. Layanan ini disediakan untukmu dengan syarat kamu menerima seluruh ketentuan di halaman ini, beserta ketentuan tambahan yang berlaku pada halaman atau fitur tertentu.',
          },
          {
            p: "TryoutApp **bukan situs resmi BKN** dan tidak berafiliasi dengan BKN, KemenPAN-RB, atau instansi pemerintah mana pun. Pendaftaran CASN resmi hanya melalui sscasn.bkn.go.id.",
          },
        ],
      },
      {
        title: "2. Persetujuan",
        blocks: [
          {
            p: "Dengan mendaftar atau memakai TryoutApp, kamu menyetujui Syarat & Ketentuan ini serta Kebijakan Privasi kami. Bacalah dengan saksama. Jika tidak setuju, mohon tidak melanjutkan pendaftaran dan berhenti memakai TryoutApp.",
          },
        ],
      },
      {
        title: "3. Perubahan layanan, harga, dan ketentuan",
        blocks: [
          {
            ul: [
              "Kami dapat mengubah, menambah, atau menghentikan fitur, konten, harga, dan ketentuan ini sewaktu-waktu. Perubahan penting akan diberitahukan di situs atau melalui email.",
              "Perubahan harga tidak memengaruhi paket atau tryout yang sudah kamu bayar.",
              "Jika terjadi kesalahan pencantuman harga, kami berhak menolak atau membatalkan pesanan tersebut dan mengembalikan dana yang sudah dibayarkan.",
              "Dengan tetap memakai TryoutApp setelah perubahan, kamu dianggap menyetujuinya.",
            ],
          },
        ],
      },
      {
        title: "4. Pendaftaran dan akun",
        blocks: [
          {
            ul: [
              "Kamu perlu mendaftar dengan nama dan alamat email untuk mengerjakan tryout dan membeli paket. Isilah data yang benar dan terbaru.",
              "Kamu bertanggung jawab menjaga kerahasiaan password dan atas semua aktivitas yang terjadi di akunmu.",
              "Satu akun hanya untuk satu orang. Akun tidak boleh dipinjamkan, dibagikan, atau diperjualbelikan, dan kamu tidak boleh mengaku sebagai orang lain.",
              "TryoutApp ditujukan untuk pengguna berusia 18 tahun ke atas, atau yang lebih muda dengan izin orang tua/wali.",
            ],
          },
        ],
      },
      {
        title: "5. Deskripsi produk",
        blocks: [
          { p: "TryoutApp menjual akses digital ke soal latihan, bukan barang fisik. Tidak ada pengiriman barang." },
          {
            ul: [
              "**Paket Gratis**: Tryout SKD #1.",
              "**Paket Persiapan**: Tryout SKD #1–#6.",
              "**Paket Lengkap**: Tryout SKD #1–#13 dan Latihan per Kategori (TWK, TIU, TKP).",
              "**Tryout tambahan** (Tryout SKD #14 dan seterusnya): dibeli satuan seharga Rp 15.000, untuk pengguna paket apa pun. Setiap pembelian membuka satu tryout tambahan, berurutan sesuai urutan terbit; jika belum ada yang terbit, akses terbuka otomatis begitu terbit.",
              "Setiap tryout berisi 110 soal (30 TWK, 35 TIU, 45 TKP) dengan waktu 100 menit, dilengkapi skor, pembahasan, dan cara cepat. Tryout yang belum terbit ditandai \"Soal segera tersedia\".",
              "Akses paket berbayar dan tryout tambahan berlaku sampai berakhirnya SKD CPNS 2026.",
            ],
          },
        ],
      },
      {
        title: "6. Harga dan pembayaran",
        blocks: [
          {
            ul: [
              "Harga tercantum dalam Rupiah di halaman paket dan pembayaran. Paket dan tryout tambahan dibayar **sekali**, bukan langganan.",
              "Upgrade dari Persiapan ke Lengkap cukup membayar selisih harganya.",
              "Pembayaran dilakukan melalui GoPay, QRIS, atau transfer bank yang diproses Midtrans. Kami tidak menerima atau menyimpan data kartu, rekening, atau PIN kamu.",
              "Akses aktif otomatis setelah pembayaran berhasil.",
            ],
          },
        ],
      },
      {
        title: "7. Pengembalian dana",
        blocks: [
          {
            ul: [
              {
                text: "Karena akses langsung aktif setelah pembayaran, pembayaran **tidak dapat dikembalikan**, kecuali:",
                sub: [
                  "kamu terkena tagihan ganda untuk paket atau tryout yang sama,",
                  "akses tidak aktif dalam 1×24 jam setelah pembayaran berhasil dan kami tidak dapat memperbaikinya, atau",
                  "pesanan dibatalkan karena kesalahan harga (poin 3).",
                ],
              },
              "Ajukan melalui support@tryoutapp.id paling lambat 7 hari setelah pembayaran, dengan bukti pembayaran. Dana dikembalikan melalui metode yang tersedia untuk pembayaran tersebut.",
            ],
          },
        ],
      },
      {
        title: "8. Hak cipta dan penggunaan konten",
        blocks: [
          {
            ul: [
              "TryoutApp beserta soal, pembahasan, gambar, logo, dan materi lainnya adalah milik TryoutApp dan dilindungi hukum hak cipta Indonesia.",
              "Konten hanya untuk latihan pribadi. Kamu **tidak boleh** menyalin, merekam, menyebarkan, mengunggah ulang, atau menjual ulang konten TryoutApp, sebagian maupun seluruhnya, termasuk lewat tangkapan layar massal atau grup berbayar, tanpa izin tertulis dari kami.",
              "Dilarang mengganggu sistem, misalnya mengakses data pengguna lain, memakai bot, atau mencoba membobol keamanan.",
            ],
          },
        ],
      },
      {
        title: "9. Komunikasi elektronik",
        blocks: [
          {
            p: "Kamu setuju kami mengirim email terkait akun dan layanan, seperti verifikasi, reset password, bukti pembayaran, dan pemberitahuan perubahan penting. Email promosi hanya dikirim dengan persetujuanmu dan bisa dihentikan kapan saja.",
          },
        ],
      },
      {
        title: "10. Privasi",
        blocks: [
          {
            p: "Kami hanya memakai data pribadimu untuk menjalankan layanan dan memproses pesananmu, dan tidak menjualnya kepada pihak lain. Rinciannya ada di Kebijakan Privasi.",
          },
        ],
      },
      {
        title: "11. Penangguhan dan penghentian akun",
        blocks: [
          {
            p: "Kami dapat menangguhkan atau menutup akun yang melanggar ketentuan ini, misalnya membagikan akun, menyebarkan konten, atau mengganggu sistem. Akses yang ditutup karena pelanggaran tidak mendapat pengembalian dana.",
          },
        ],
      },
      {
        title: "12. Batasan tanggung jawab",
        blocks: [
          {
            ul: [
              "Soal TryoutApp disusun mengikuti kisi-kisi SKD, tetapi **bukan soal asli** ujian. Skor tryout adalah simulasi dan tidak menjamin kelulusan SKD.",
              "Kami berusaha menjaga konten tetap akurat dan layanan tetap tersedia, tetapi tidak menjamin layanan selalu bebas gangguan atau kesalahan.",
              "Jika menemukan kesalahan soal atau kunci jawaban, laporkan ke support@tryoutapp.id dan kami akan memperbaikinya.",
            ],
          },
        ],
      },
      {
        title: "13. Ganti rugi",
        blocks: [
          {
            p: "Kamu setuju untuk membebaskan TryoutApp dari tuntutan, kerugian, atau biaya (termasuk biaya hukum yang wajar) dari pihak ketiga yang timbul karena kamu melanggar ketentuan ini atau menyalahgunakan TryoutApp.",
          },
        ],
      },
      {
        title: "14. Hukum yang berlaku",
        blocks: [{ p: "Ketentuan ini tunduk pada hukum Republik Indonesia. Perselisihan diselesaikan secara musyawarah terlebih dahulu." }],
      },
      {
        title: "15. Pertanyaan dan masukan",
        blocks: [
          {
            p: "Pertanyaan, keluhan, atau masukan tentang layanan, pembayaran, maupun privasi dapat dikirim ke support@tryoutapp.id.",
          },
        ],
      },
    ],
  },
  privasi: {
    title: "Kebijakan Privasi",
    sections: [
      {
        title: "1. Data yang kami kumpulkan",
        blocks: [
          {
            table: {
              head: ["Data", "Kegunaan"],
              rows: [
                ["Nama lengkap", "Ditampilkan di akun dan dashboard kamu"],
                ["Alamat email", "Login, verifikasi, reset password, dan pemberitahuan penting"],
                ["Password", "Login. Disimpan dalam bentuk terenkripsi (hash); kami tidak bisa melihatnya"],
                ["Paket, tryout tambahan yang dibeli, dan riwayat pembayaran (jumlah, status, waktu)", "Mengaktifkan akses dan pencatatan transaksi"],
                ["Jawaban, skor, dan riwayat tryout", "Menampilkan hasil, pembahasan, dan perkembangan skormu"],
                ["Data teknis (alamat IP, jenis perangkat/browser, waktu akses)", "Keamanan dan perbaikan gangguan; dicatat oleh penyedia hosting"],
              ],
            },
          },
          { p: "Kami **tidak** mengumpulkan NIK, nomor HP, atau data kartu/rekening. Pembayaran ditangani langsung oleh penyedia pembayaran." },
        ],
      },
      {
        title: "2. Cookie",
        blocks: [
          { p: "**Cookie yang diperlukan** menjaga agar kamu tetap masuk ke akun. Cookie ini selalu aktif." },
          {
            p: "**Cookie analitik (Google Analytics)** aktif sejak kamu membuka situs, kecuali kamu mematikannya. Dengan cookie ini, Google menerima halaman yang kamu buka, asal kunjungan, jenis perangkat, perkiraan lokasi (kota), tryout yang dimulai atau selesai, serta nominal dan nomor pesanan saat kamu membeli. Kami memakainya untuk memahami penggunaan situs dan memperbaikinya. Data ini dapat diproses Google di server di luar Indonesia.",
          },
          { p: "Kami **tidak** mengirim nama, email, jawaban, atau skormu ke Google, dan tidak memakai cookie iklan." },
          { p: "Kamu bisa mematikan cookie analitik kapan saja lewat **Matikan Cookie Analitik** di bagian bawah halaman utama. Setelah dimatikan, pengiriman data dari browser itu berhenti dan cookie analitiknya dihapus. Semua fitur tetap bisa dipakai." },
        ],
      },
      {
        title: "3. Keamanan",
        blocks: [
          {
            p: "Data dikirim melalui koneksi terenkripsi (HTTPS). Akses ke data dibatasi per akun, sehingga setiap pengguna hanya bisa melihat datanya sendiri. Tidak ada sistem yang 100% aman. Jika terjadi kebocoran data, kami akan memberi tahu kamu sesuai ketentuan hukum yang berlaku.",
          },
        ],
      },
      {
        title: "4. Penyimpanan data",
        blocks: [
          {
            p: "Data disimpan selama akunmu aktif. Jika akun dihapus, data akun dan riwayat tryout dihapus dalam 30 hari. Catatan transaksi dapat disimpan lebih lama jika diwajibkan oleh hukum, misalnya untuk keperluan pajak.",
          },
        ],
      },
      {
        title: "5. Hak kamu",
        blocks: [
          { p: "Sesuai UU Pelindungan Data Pribadi, kamu berhak untuk:" },
          {
            ul: [
              "mengakses dan meminta salinan data pribadimu,",
              "memperbaiki data yang salah,",
              "meminta penghapusan akun dan data,",
              "menarik persetujuan pemrosesan data.",
            ],
          },
        ],
      },
    ],
  },
};
