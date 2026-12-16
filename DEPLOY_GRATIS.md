# Panduan Deploy Gratis Rp 0/Bulan — NISHIRO STUDIO

Dokumen ini disiapkan khusus supaya **NISHIRO STUDIO** bisa jalan 24 jam penuh di internet dengan **biaya Rp 0/bulan** dan **tanpa kartu kredit**, memakai akun GitHub **`Zhafir-blip`**.

---

## Opsi Tercepat — 1-Klik Deploy via Render Blueprint (Frontend + Backend Jadi Satu)

File [`render.yaml`](render.yaml) sudah disiapkan agar **Frontend (`dist/`)** dan **Backend API (`/api/*`)** berjalan di satu service gratis (`https://nishiro-studio.onrender.com`, same-origin cookies langsung aman):

1. Pastikan repo `Zhafir-blip/nishiro-studio` sudah ter-push ke GitHub.
2. Buka link 1-klik Render Blueprint berikut:
   `https://render.com/deploy?repo=https://github.com/Zhafir-blip/nishiro-studio`
3. Login pakai GitHub `Zhafir-blip`, lalu isi `STATIC_QRIS_PAYLOAD` (dan token opsional seperti `GITHUB_TOKEN`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`) dari `.env` lokal kamu.
4. Klik **Apply** -> tunggu build ~2 menit -> website langsung live!

---

## Arsitektur Alternatif (Vercel + Supabase + GitHub Actions)

1. **Frontend (React + Vite)** -> **Vercel Hobby** (Gratis selamanya, deploy otomatis dari GitHub, domain gratis `*.vercel.app`).
2. **Backend API (Express + SQLite / Render API)** -> **Koyeb** atau **Render Free Web Service** (Rp 0, tanpa kartu kredit).
3. **Cloud Video Render (Remotion + Chromium 1080x1920)** -> **GitHub Actions Ubuntu Runner** (Gratis 2.000 menit/bulan untuk repo private, **unlimited** kalau repo public; tidak membebani laptop sama sekali!).
4. **Penyimpanan Video & Database Backup** -> **Supabase Free Tier** (Storage 1 GB gratis untuk file MP4 hasil render).
5. **Pembayaran QRIS (`NISHIRO_STORE`)** -> **EMVCo Dynamic QRIS** (nominal + kode unik otomatis terisi saat pembeli scan QRIS!) + **Telegram Bot Notifikasi** ke HP admin saat ada order masuk / klaim RRN.

---

## Langkah 1 — Upload Project ke GitHub (`Zhafir-blip/nishiro-studio`)

> File rahasia `.env`, database lokal `server/data/`, dan foto sementara sudah otomatis diabaikan lewat `.gitignore`. Aman!

Di folder `d:\my_project_preset`, buka terminal lalu jalankan:

```powershell
git init
git add .
git commit -m "Initial commit NISHIRO STUDIO + Dynamic QRIS + Cloud Render Kit"
git branch -M main
git remote add origin https://github.com/Zhafir-blip/nishiro-studio.git
git push -u origin main
```

---

## Langkah 2 — Siapkan Storage Video Gratis di Supabase

1. Daftar / login gratis di **supabase.com** pakai akun GitHub `Zhafir-blip`.
2. Klik **New Project** (nama misal `nishiro-studio`, region `Singapore`).
3. Buka menu **SQL Editor** -> copy seluruh isi file [`supabase/schema.sql`](supabase/schema.sql) -> klik **Run**.
4. Cek menu **Storage** -> pastikan bucket **`renders`** sudah terbuat dan berstatus **Public**.
5. Buka **Project Settings -> API** dan catat:
   - `Project URL` (`SUPABASE_URL`)
   - `service_role` secret key (`SUPABASE_SERVICE_ROLE_KEY`)

---

## Langkah 3 — Aktifkan Secret di GitHub Actions (Untuk Render Video di Cloud)

1. Buka repo GitHub kamu: `https://github.com/Zhafir-blip/nishiro-studio`.
2. Masuk ke **Settings -> Secrets and variables -> Actions -> New repository secret**.
3. Tambahkan 2 secret dari Supabase tadi:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Buat **Personal Access Token** di GitHub (**Settings -> Developer settings -> Personal access tokens -> Fine-grained tokens**):
   - Beri akses ke repo `nishiro-studio`: **Actions (Read and write)** & **Contents (Read-only)**.
   - Simpan tokennya sebagai `GITHUB_TOKEN`.

---

## Langkah 4 — Bikin Bot Telegram Notif Admin (Opsional, Gratis!)

Supaya tiap ada pembeli checkout QRIS atau kirim RRN langsung masuk chat HP kamu:

1. Chat **@BotFather** di Telegram -> ketik `/newbot` -> beri nama `Nishiro Studio Alert`. Dapat `TELEGRAM_BOT_TOKEN`.
2. Chat bot baru kamu sekali (klik **Start**), lalu cek Chat ID lewat **@userinfobot** -> dapat `TELEGRAM_CHAT_ID`.

---

## Langkah 5 — Deploy Backend & Frontend (Rp 0/Bulan)

### A. Backend (Koyeb / Render Free Web Service)
1. Hubungkan repo `Zhafir-blip/nishiro-studio` ke Koyeb atau Render (pilih **Free**).
2. Build command: `npm install`
3. Start command: `npm run server`
4. Masukkan Environment Variables dari file `.env` lokal kamu, tambahkan:
   - `PUBLIC_API_ORIGIN=https://<url-backend-kamu>`
   - `RENDER_ENGINE=github_actions`
   - `GITHUB_TOKEN=<token_dari_langkah_3>`
   - `GITHUB_REPO=Zhafir-blip/nishiro-studio`
   - `RENDER_WEBHOOK_SECRET=<acak_misal_nishiro_rahasia_2026>`
   - `ALLOW_SANDBOX_CONFIRM=false` *(matikan tombol bypass dev saat live!)*
   - `STATIC_QRIS_PAYLOAD=<copy_dari_.env_lokal_kamu>`
   - `TELEGRAM_BOT_TOKEN=...` dan `TELEGRAM_CHAT_ID=...`

### B. Frontend (Vercel Hobby)
1. Buka [`vercel.json`](vercel.json) dan ganti `https://CHANGE_TO_YOUR_BACKEND_URL` menjadi URL backend dari Langkah 5A. Push lagi ke GitHub.
2. Buka **vercel.com** (login pakai GitHub `Zhafir-blip`) -> **Add New Project** -> pilih `nishiro-studio` -> klik **Deploy**.
3. Selesai! Website toko kamu live di `https://nishiro-studio.vercel.app`.

---

## Cara Terima Uang QRIS & Acc Order Pembeli (Harian)

1. Pembeli memilih preset -> klik **Buat Tagihan QRIS**.
2. Server membuat QRIS dinamis atas nama **`NISHIRO_STORE`** (`NMID: ID1026650792520`) dengan nominal persis + kode unik 3 digit (contoh: `Rp 15.342`).
3. Pembeli scan dari GoPay/DANA/OVO/BCA/BRI/Mandiri -> nominal otomatis terisi **tanpa perlu ketik manual**.
4. Notifikasi masuk ke aplikasi **GoPay Merchant** dan **Telegram** kamu.
5. Pembeli masukkan 12 digit nomor RRN -> kamu buka `/#admin` -> cek mutasi cocok -> klik **Setujui & Buka Akses ✓**.
6. Dalam hitungan detik, modal pembeli otomatis terbuka ke Studio Editor dan video siap dirender lewat server cloud!
