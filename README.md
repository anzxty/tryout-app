# TryoutApp

Latihan SKD CPNS (TWK, TIU, TKP) dengan tampilan seperti CAT BKN: landing, dashboard, tryout gratis 110 soal / 100 menit, hasil + pembahasan, bank soal untuk admin. Data di Supabase.

## Setup Supabase (wajib untuk login)

1. Buat project gratis di supabase.com.
2. Salin `.env.example` menjadi `.env.local`, isi URL dan anon key dari Project Settings → API.
3. Di SQL Editor, jalankan isi `supabase/migrations/0001_profiles.sql`.
4. Authentication → URL Configuration: Site URL `http://localhost:3000`, tambahkan Redirect URL `http://localhost:3000/auth/callback`.

Tanpa langkah ini, halaman `/tryout`, `/hasil`, dan `/dashboard` selalu diarahkan ke halaman masuk.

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

Paket: Gratis (Tryout SKD #1), Persiapan Rp 50.000 (#1–#6), Lengkap Rp 100.000 (#1–#13 + latihan per kategori). Sekali bayar, akses sampai SKD 2026. Format tryout (110 soal: 30 TWK, 35 TIU, 45 TKP; 100 menit; ambang batas 65/80/166) diatur di `lib/exam-format.ts` dan dipakai saat admin membuat tryout baru. Setiap tryout butuh 110 soal baru di bank soal.
| `/dashboard/bank-soal` | **Admin saja** (tabel `admins`; `/admin/soal` diarahkan ke sini): unduh template Excel, unggah soal (dicek per baris, disimpan hanya jika tidak ada kesalahan), buat Tryout SKD #N otomatis dari soal yang belum terpakai, terbitkan, daftar soal |
| `/tryout/[id]` | Tryout SKD #2–#13 setelah diterbitkan |
| `/tryout` | Tryout SKD #1: 110 soal (30 TWK, 35 TIU, 45 TKP), 100 menit, autosave |
| `/hasil` | Skor per subtes, ambang batas, pembahasan + cara cepat |

## Jenis pengguna

- **Normal** (bawaan): paket sesuai pendaftaran atau pembelian.
- **Admin**: otomatis mendapat Paket Lengkap tanpa membayar (`my_plan()`), lencana Admin di profil, dan kartu Bank Soal di dashboard.
- Menambah admin: Supabase → Table Editor → `admins` → Insert row, isi `user_id` (lihat di Authentication → Users). Hapus barisnya untuk mencabut. Paket yang benar-benar dibeli tetap tersimpan di `user_plans`.

## Struktur

- Soal ada di Supabase (`questions`, `tryouts`), bukan di kode. Peserta menerima soal tanpa kunci (`get_tryout`); nilai dihitung di database (`submit_attempt`); kunci + pembahasan hanya untuk attempt yang sudah selesai (`get_attempt_review`).
- `data/free-tryout.ts`: salinan soal Tryout SKD #1 untuk tes saja (jangan di-import dari kode aplikasi).
- `lib/question-import.ts`: kolom template dan validasi unggahan.
- `data/mock.ts`: paket tryout, testimoni (placeholder, ganti sebelum rilis), FAQ, riwayat contoh.
- `lib/scoring.ts`: penilaian sesuai SKD 2026. Tes: `npm test`.
- `components/ui`: komponen desain (tombol pill, kartu, badge, tab, accordion).
