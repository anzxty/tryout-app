# TryoutApp

Latihan SKD CPNS (TWK, TIU, TKP) dengan tampilan seperti CAT BKN: landing, dashboard, tryout gratis 110 soal / 100 menit, hasil + pembahasan, bank soal untuk admin. Data di Supabase.

## Setup Supabase (wajib untuk login)

1. Buat project gratis di supabase.com.
2. Salin `.env.example` menjadi `.env.local`, isi URL dan anon key dari Project Settings → API.
3. Di SQL Editor, jalankan isi `supabase/migrations/0001_profiles.sql`.
4. Authentication → URL Configuration: Site URL `http://localhost:3000`, tambahkan Redirect URL `http://localhost:3000/auth/callback`.

Tanpa langkah ini, halaman `/tryout`, `/latihan`, `/hasil`, dan `/dashboard` selalu diarahkan ke halaman masuk.

Project yang dipakai: **TryoutApp** (`ykosxzzzxzrnbpaycgzj`, org anzxty, region Singapore). Migration sudah dijalankan.

**Email verifikasi:** sebelum dipakai pengguna sungguhan, pasang SMTP Resend (lihat di bawah). Layanan bawaan Supabase hanya mengirim ke anggota tim dan dibatasi beberapa email per jam.

## Domain produksi (tryoutapp.id)

Vercel men-deploy `main` otomatis. Kode tidak menyimpan domain kecuali `SITE_URL` di `lib/site.ts` (canonical, robots, sitemap); tautan email mengikuti domain tempat pengguna membuka situs.

1. **Vercel** → Settings → Domains: tambahkan `tryoutapp.id` dan `www.tryoutapp.id` (www dialihkan ke tryoutapp.id).
2. **Hostinger** → DNS: hapus record parkir `@` dan `www`, lalu isi A `@` dan CNAME `www` persis seperti yang ditampilkan Vercel. Tunggu sampai Vercel menulis *Valid Configuration*.
3. **Supabase** → Authentication → URL Configuration: Site URL `https://tryoutapp.id`, Redirect URLs `https://tryoutapp.id/**` (biarkan `http://localhost:3000/**` untuk pengembangan).

### Email dengan Resend

- **Domain:** Resend → Domains → tambahkan `tryoutapp.id` (region Tokyo). Salin record MX, SPF (TXT) dan DKIM (TXT) yang ditampilkan Resend ke DNS Hostinger, plus DMARC TXT `_dmarc` = `v=DMARC1; p=none;`. Tunggu status *Verified*.
- **Email konfirmasi dan reset:** Supabase → Authentication → SMTP Settings: host `smtp.resend.com`, port `465`, username `resend`, password = API key Resend, pengirim `noreply@tryoutapp.id`, nama `TryoutApp`. Lalu naikkan batas email di Authentication → Rate Limits.
- **Email pembayaran diterima:** buat API key kedua di Resend → API Keys (izin **Sending access**, domain `tryoutapp.id`) dan isi ke `RESEND_API_KEY` di Vercel (Production), lalu Redeploy. Dikirim sekali saat pesanan menjadi lunas (`lib/receipt-email.ts`); gagal kirim tidak memengaruhi pembelian dan tercatat di log sebagai `Receipt email not sent`.
- **support@tryoutapp.id:** Resend hanya mengirim. Untuk menerima, teruskan `support@` ke inbox pribadi (Hostinger Email Forwarders atau ImprovMX; MX-nya di `@`, tidak bentrok dengan MX Resend di `send`). Untuk membalas sebagai `support@`, tambahkan di Gmail → Settings → Accounts → "Send mail as" dengan SMTP Resend yang sama.

### Kata sandi akses (sebelum rilis)

Selama situs belum siap, setiap halaman di **tryoutapp.id** meminta satu kata sandi bersama di `/akses`. Alamat `tryout-app-roan.vercel.app` (dan preview/localhost) tetap terbuka tanpa kata sandi. Gerbang aktif bila env `SITE_PASSWORD` diisi (Vercel → Settings → Environment Variables, scope Production, lalu Redeploy). Kata sandi tidak disimpan di repo. Cookie akses berlaku 30 hari; mengganti kata sandi mengeluarkan semua orang dari gerbang. Saat rilis (dan sebelum review Midtrans), hapus variabel itu dan redeploy.

## Pembayaran (Midtrans)

Checkout memakai **halaman pembayaran Midtrans (Snap)**. Di komputer, halaman menampilkan kode QR yang dipindai dengan kamera HP; HP membuka halaman Midtrans, lalu pembeli membayar lewat aplikasi GoPay atau transfer bank. Metode yang tampil diatur di Midtrans → Settings → Snap Checkout. `MIDTRANS_PAYMENT_METHOD=gopay` atau `qris` mengganti ke kode QR pembayaran di halaman kita sendiri (Core API); di produksi itu butuh aktivasi Core API dan GoPay Dynamic QRIS dari Midtrans. Halaman checkout menunggu; pesanan hanya menjadi lunas di server, setelah server bertanya langsung ke Midtrans (status API) atau menerima notifikasi bertanda tangan. Harga dihitung di database (`create_order`), bukan dari browser. `fulfil_order` hanya bisa dipanggil server (service_role) dan aman dipanggil berulang. Tanpa kunci Midtrans, checkout menampilkan pesan bahwa pembayaran belum tersedia.

**Variabel (server saja, jangan pernah di-commit):** `MIDTRANS_SERVER_KEY`, `MIDTRANS_SIGNATURE_KEY`, `MIDTRANS_IS_PRODUCTION`, `MIDTRANS_PAYMENT_METHOD` (opsional), `SUPABASE_SERVICE_ROLE_KEY` (lihat `.env.example`). Isi di `.env.local` dan di Vercel → Settings → Environment Variables, lalu Redeploy.

**Sandbox (uji coba):**
1. Dashboard Midtrans, pilih lingkungan **Sandbox** → Settings → Access Keys → salin Server Key (`SB-Mid-server-…`).
2. Settings → Configuration → Payment Notification URL: `https://tryoutapp.id/api/midtrans/notification` (rute ini dilewatkan dari kata sandi akses).
3. Beli paket atau soal tambahan, pindai kode QR dengan kamera HP, pilih bank di halaman Midtrans, lalu bayar nomor VA-nya di [simulator Midtrans](https://simulator.sandbox.midtrans.com). Halaman checkout lanjut sendiri ke halaman sukses.

**Go-live:** setelah akun merchant disetujui, buat Server Key produksi (Settings → Access Keys → Generate server key; izin **Snap Checkout: Write** dan **Core API: Write**, dan di Capability **Cancel transaction: Write**, lainnya None) dan isi ke `MIDTRANS_SERVER_KEY`. Isi `MIDTRANS_SIGNATURE_KEY` dengan **Signature Secret Key** dari halaman yang sama: sejak 28 Okt 2026 Midtrans menandatangani notifikasi dengan kunci itu, bukan Server Key. Set `MIDTRANS_IS_PRODUCTION=true`, lalu isi Notification URL di dashboard produksi. Fungsi demo pembayaran sudah dihapus (migration 0015).

## Menjalankan

Butuh Node.js 20+.

```powershell
npm install
npm run dev
```

Buka http://localhost:3000.

| Halaman | Isi |
|---|---|
| `/` | Landing page, CTA ke tryout gratis |
| `/dashboard` | Dashboard pengguna: riwayat skor, katalog Tryout SKD #1–#13 & latihan per kategori (terkunci sesuai paket), pilihan paket |
| `/checkout/[plan]` | Pembayaran lewat Midtrans (GoPay di HP atau transfer bank); paket aktif setelah server mengonfirmasi pembayaran (`fulfil_order`) |
| `/checkout/sukses` | Konfirmasi paket aktif |
| `/pembayaran/selesai` | Tujuan setelah halaman Midtrans (publik, karena HP pembeli sering belum masuk): lanjut ke halaman sukses, atau minta kembali ke komputer |

Data akun di Supabase (semua dengan RLS, hanya pemilik yang bisa membaca): `profiles` (nama), `user_plans` + `orders` (paket & pembayaran), `attempts` (tryout yang sedang dikerjakan, hasil, dan riwayat). Tidak ada data akun di localStorage. Migrasi ada di `supabase/migrations/`.

Paket: Gratis (Tryout SKD #1), Persiapan Rp 50.000 (#1–#6), Lengkap Rp 100.000 (#1–#13 + latihan per kategori). Sekali bayar, akses sampai SKD 2026. Format tryout (110 soal: 30 TWK, 35 TIU, 45 TKP; 100 menit; ambang batas 65/80/166) diatur di `lib/exam-format.ts` dan dipakai saat admin membuat tryout baru. Setiap tryout diunggah sebagai satu file berisi 110 soal baru.
| `/dashboard/bank-soal` | **Admin saja** (tabel `admins`; `/admin/soal` diarahkan ke sini): unduh template Excel, pilih Tryout SKD #N lalu unggah file-nya (satu file = satu tryout, tepat 30/35/45 soal, urutan sesuai file): .xlsx/.csv, atau ZIP berisi Excel + folder gambar untuk soal bergambar (kolom `gambar_url` berisi nama file, mis. `tiu_figural_01.png`; gambar disimpan di bucket Supabase Storage `question-images`, maks. 2 MB per gambar). Semua baris dicek dulu dan disimpan hanya jika tidak ada kesalahan, sebagai draf (`import_tryout`). Draf bisa diperiksa, dibatalkan (soal + gambar dihapus, lalu unggah ulang), atau diterbitkan (dikunci). Daftar soal bisa difilter per tryout |
| `/tryout/[id]` | Tryout SKD #2–#13 setelah diterbitkan, dan Tryout tambahan (#14 dst.) yang sudah dibeli |
| `/checkout/soal-tambahan` | Tombol "Beli soal" di dashboard: bayar Rp 15.000 lewat Midtrans untuk satu Tryout tambahan (#14 dst.), lalu `/checkout/sukses?item=soal-tambahan`. Untuk semua paket; bukan bagian paket mana pun dan tidak masuk Latihan per Kategori. Pembelian ke-n membuka Tryout tambahan ke-n menurut urutan terbit; jika belum ada yang terbit, akses terbuka otomatis begitu terbit. Admin mengunggahnya lewat Bank Soal seperti tryout lain |
| `/latihan/twk` · `/tiu` · `/tkp` | **Paket Lengkap** (dan admin): Latihan per Kategori. Soal satu subtes dari semua Tryout SKD yang sudah terbit, diacak; bisa dipilih per materi. Tanpa timer; "Cek jawaban" / "Lihat jawaban" per soal, pembahasan + cara cepat dalam accordion, ringkasan per materi di akhir ("Ulangi yang salah", "Acak ulang"). Progres hanya per sesi (tidak disimpan) |
| `/tryout` | Tryout SKD #1: 110 soal (30 TWK, 35 TIU, 45 TKP), 100 menit, autosave. Urutan soal **diacak per percobaan** (blok TWK, TIU, TKP tetap berurutan; soal di dalam tiap blok diacak), dipilih database saat mulai dan disimpan di `attempts.question_order` (migration 0017), jadi tetap sama saat dimuat ulang dan di pembahasan. Paket Gratis: **satu kali percobaan** (konfirmasi sebelum mulai; tryout yang belum selesai dilanjutkan, bukan diulang; waktu berjalan terus). Setelah selesai, halaman ini menampilkan hasilnya dan ajakan upgrade. Ditegakkan di database (`attempts_set_clock`, migration 0016); paket berbayar dan admin bisa mengulang |
| `/hasil` | Skor per subtes, ambang batas, pembahasan + cara cepat |

## Jenis pengguna

- **Normal** (bawaan): paket sesuai pendaftaran atau pembelian.
- **Admin**: otomatis mendapat Paket Lengkap tanpa membayar (`my_plan()`), lencana Admin di profil, dan kartu Bank Soal di dashboard.
- Menambah admin: Supabase → Table Editor → `admins` → Insert row, isi `user_id` (lihat di Authentication → Users). Hapus barisnya untuk mencabut. Paket yang benar-benar dibeli tetap tersimpan di `user_plans`.

**Satu perangkat per akun:** login terbaru menang. Setiap kali masuk (password, link konfirmasi, link reset), aplikasi memanggil `end_other_sessions()` sehingga sesi akun di perangkat lain dihapus; perangkat lama diarahkan ke `/masuk?alasan=perangkat-lain` pada klik berikutnya, dan penyimpanan jawaban tryout ditolak (`require_active_session()`, migration 0013). Admin dikecualikan.

## Struktur

- Soal ada di Supabase (`questions`, `tryouts`), bukan di kode. Peserta menerima soal tanpa kunci (`get_tryout`); nilai dihitung di database (`submit_attempt`); kunci + pembahasan hanya untuk attempt yang sudah selesai (`get_attempt_review`). Latihan memakai `get_practice_questions` (soal tanpa kunci) dan `get_practice_answer` (kunci + pembahasan satu soal, saat diminta); keduanya menolak paket di bawah Lengkap. Akses tryout dicek oleh `can_open_tryout` (admin; Tryout tambahan menurut jumlah pembelian `item = 'tryout_tambahan'` di `orders`, lihat `get_extra_tryouts`; selain itu menurut paket).
- `data/free-tryout.ts`: salinan soal Tryout SKD #1 untuk tes saja (jangan di-import dari kode aplikasi).
- `lib/question-import.ts`: kolom template dan validasi unggahan.
- `data/mock.ts`: info subtes dan FAQ landing page.
- `lib/scoring.ts`: penilaian sesuai SKD 2026. Tes: `npm test`.
- `components/ui`: komponen desain (tombol pill, kartu, badge, tab, accordion).
