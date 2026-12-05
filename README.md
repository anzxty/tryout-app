# TryoutApp

Latihan SKD CPNS (TWK, TIU, TKP) dengan tampilan seperti CAT BKN: landing, dashboard, tryout gratis 110 soal / 100 menit, hasil + pembahasan, bank soal untuk admin. Data di Supabase.

## Setup Supabase (wajib untuk login)

1. Buat project gratis di supabase.com.
2. Salin `.env.example` menjadi `.env.local`, isi URL dan anon key dari Project Settings → API.
3. Di SQL Editor, jalankan isi `supabase/migrations/0001_profiles.sql`.
4. Authentication → URL Configuration: Site URL `http://localhost:3000`, tambahkan Redirect URL `http://localhost:3000/auth/callback`.

Tanpa langkah ini, halaman `/tryout`, `/latihan`, `/hasil`, dan `/dashboard` selalu diarahkan ke halaman masuk.

Project yang dipakai: **TryoutApp** (`ykosxzzzxzrnbpaycgzj`, org anzxty, region Singapore). Migration sudah dijalankan.

**Email verifikasi:** layanan email bawaan Supabase hanya mengirim ke alamat anggota tim Supabase dan dibatasi beberapa email per jam. Sebelum dipakai pengguna sungguhan, pasang SMTP sendiri (mis. Resend) di Authentication → Emails → SMTP Settings.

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
| `/checkout/[plan]` | Pembayaran QRIS **demo** (tidak ada uang ditarik); paket diaktifkan lewat fungsi `demo_activate_plan` |
| `/checkout/sukses` | Konfirmasi paket aktif (demo) |

Data akun di Supabase (semua dengan RLS, hanya pemilik yang bisa membaca): `profiles` (nama), `user_plans` + `orders` (paket & pembayaran demo), `attempts` (tryout yang sedang dikerjakan, hasil, dan riwayat). Tidak ada data akun di localStorage. Migrasi ada di `supabase/migrations/`.

Paket: Gratis (Tryout SKD #1), Persiapan Rp 50.000 (#1–#6), Lengkap Rp 100.000 (#1–#13 + latihan per kategori). Sekali bayar, akses sampai SKD 2026. Format tryout (110 soal: 30 TWK, 35 TIU, 45 TKP; 100 menit; ambang batas 65/80/166) diatur di `lib/exam-format.ts` dan dipakai saat admin membuat tryout baru. Setiap tryout diunggah sebagai satu file berisi 110 soal baru.
| `/dashboard/bank-soal` | **Admin saja** (tabel `admins`; `/admin/soal` diarahkan ke sini): unduh template Excel, pilih Tryout SKD #N lalu unggah file-nya (satu file = satu tryout, tepat 30/35/45 soal, urutan sesuai file): .xlsx/.csv, atau ZIP berisi Excel + folder gambar untuk soal bergambar (kolom `gambar_url` berisi nama file, mis. `tiu_figural_01.png`; gambar disimpan di bucket Supabase Storage `question-images`, maks. 2 MB per gambar). Semua baris dicek dulu dan disimpan hanya jika tidak ada kesalahan, sebagai draf (`import_tryout`). Draf bisa diperiksa, dibatalkan (soal + gambar dihapus, lalu unggah ulang), atau diterbitkan (dikunci). Daftar soal bisa difilter per tryout |
| `/tryout/[id]` | Tryout SKD #2–#13 setelah diterbitkan, dan Tryout tambahan (#14 dst.) yang sudah dibeli |
| `/checkout/soal-tambahan` | Tombol "Beli soal" di dashboard: bayar Rp 15.000 (QRIS demo, `demo_buy_tryout`) untuk satu Tryout tambahan (#14 dst.), lalu `/checkout/sukses?item=soal-tambahan`. Untuk semua paket; bukan bagian paket mana pun dan tidak masuk Latihan per Kategori. Pembelian ke-n membuka Tryout tambahan ke-n menurut urutan terbit; jika belum ada yang terbit, akses terbuka otomatis begitu terbit. Admin mengunggahnya lewat Bank Soal seperti tryout lain |
| `/latihan/twk` · `/tiu` · `/tkp` | **Paket Lengkap** (dan admin): Latihan per Kategori. Soal satu subtes dari semua Tryout SKD yang sudah terbit, diacak; bisa dipilih per materi. Tanpa timer; "Cek jawaban" / "Lihat jawaban" per soal, pembahasan + cara cepat dalam accordion, ringkasan per materi di akhir ("Ulangi yang salah", "Acak ulang"). Progres hanya per sesi (tidak disimpan) |
| `/tryout` | Tryout SKD #1: 110 soal (30 TWK, 35 TIU, 45 TKP), 100 menit, autosave |
| `/hasil` | Skor per subtes, ambang batas, pembahasan + cara cepat |

## Jenis pengguna

- **Normal** (bawaan): paket sesuai pendaftaran atau pembelian.
- **Admin**: otomatis mendapat Paket Lengkap tanpa membayar (`my_plan()`), lencana Admin di profil, dan kartu Bank Soal di dashboard.
- Menambah admin: Supabase → Table Editor → `admins` → Insert row, isi `user_id` (lihat di Authentication → Users). Hapus barisnya untuk mencabut. Paket yang benar-benar dibeli tetap tersimpan di `user_plans`.

## Struktur

- Soal ada di Supabase (`questions`, `tryouts`), bukan di kode. Peserta menerima soal tanpa kunci (`get_tryout`); nilai dihitung di database (`submit_attempt`); kunci + pembahasan hanya untuk attempt yang sudah selesai (`get_attempt_review`). Latihan memakai `get_practice_questions` (soal tanpa kunci) dan `get_practice_answer` (kunci + pembahasan satu soal, saat diminta); keduanya menolak paket di bawah Lengkap. Akses tryout dicek oleh `can_open_tryout` (admin; Tryout tambahan menurut jumlah pembelian `item = 'tryout_tambahan'` di `orders`, lihat `get_extra_tryouts`; selain itu menurut paket).
- `data/free-tryout.ts`: salinan soal Tryout SKD #1 untuk tes saja (jangan di-import dari kode aplikasi).
- `lib/question-import.ts`: kolom template dan validasi unggahan.
- `data/mock.ts`: info subtes dan FAQ landing page.
- `lib/scoring.ts`: penilaian sesuai SKD 2026. Tes: `npm test`.
- `components/ui`: komponen desain (tombol pill, kartu, badge, tab, accordion).
