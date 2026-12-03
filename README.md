# TryoutApp

Latihan SKD CPNS (TWK, TIU, TKP) dengan tampilan seperti CAT BKN. Frontend draft: landing, dashboard, tryout gratis 15 soal, dan halaman hasil + pembahasan. Data masih mock (localStorage), belum ada backend.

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

Paket: Gratis (Tryout SKD #1), Persiapan Rp 50.000 (#1–#6), Lengkap Rp 100.000 (#1–#13 + latihan per kategori). Sekali bayar, akses sampai SKD 2026. Ukuran tryout diatur di `lib/exam-format.ts` (15 soal sekarang, 110 soal untuk versi rilis).
| `/tryout` | Ujian 15 soal (5 TWK, 5 TIU, 5 TKP), 15 menit, autosave |
| `/hasil` | Skor per subtes, ambang batas, pembahasan + cara cepat |

## Struktur

- `data/free-tryout.ts`: soal dan konfigurasi tryout gratis (ganti dengan soal asli).
- `data/mock.ts`: paket tryout, testimoni (placeholder, ganti sebelum rilis), FAQ, riwayat contoh.
- `lib/scoring.ts`: penilaian sesuai SKD 2026. Tes: `npm test`.
- `components/ui`: komponen desain (tombol pill, kartu, badge, tab, accordion).
