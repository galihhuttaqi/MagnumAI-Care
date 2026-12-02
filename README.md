# MagnumAI Care — PT Magnum Sentosa

Platform Otomatisasi Layanan Pelanggan Berbasis Kecerdasan Buatan (AI) & Cloud Computing (**Muhammad Galih Huttaqi — NIM 241011701029 — Sistem Informasi**).

## Fitur Utama
- **Dashboard AI & SVG Donut Ring:** Menampilkan efektivitas resolusi otomatis AI, ringkasan sentimen pelanggan (Positif/Netral/Negatif), antrean eskalasi prioritas, dan distribusi topik keluhan (Intent NLP).
- **Simulator Live Chat AI (Slide-Over Drawer):** Terhubung langsung ke **Knowledge Base AI (RAG)** — otomatis menjawab pertanyaan pelanggan berdasarkan artikel SOP resmi atau membuat tiket eskalasi prioritas tinggi saat mendeteksi sentimen negatif.
- **CRUD Tiket Pelanggan (Mode Kartu & Tabel):** Tambah, cari, filter, balas/update status, dan hapus tiket dengan proteksi **RBAC** (`CS Manager` vs `CS Agent`).
- **CRUD Knowledge Base AI (RAG):** Kelola artikel SOP/FAQ & kata kunci pemicu AI secara real-time.
- **Laporan SLA & Export:** Matriks penyelesaian AI vs Agen per kategori serta Export CSV & Cetak PDF.

## Panduan Deploy Gratis ke Cloud (Supabase + GitHub + Vercel)

### 1. Setup Database di Supabase (Gratis)
1. Buka [supabase.com](https://supabase.com) → klik **New Project** (beri nama `magnumai-care`, region **Singapore**).
2. Buka **SQL Editor** → **New Query** → salin seluruh isi `supabase/schema.sql` → klik **Run**.
3. Buka **Authentication → Providers → Email** → matikan **Confirm email** → klik **Save**.
4. Buka **Project Settings → API** → salin `Project URL` dan `anon public` key.

### 2. Upload ke GitHub & Deploy di Vercel (Gratis)
1. Upload isi folder `magnumai-care` ke repository GitHub baru bernama `magnumai-care`.
2. Buka [vercel.com](https://vercel.com) → **Add New → Project** → pilih repo `magnumai-care`.
3. Tambahkan **Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Klik **Deploy** → selesai! Website live otomatis dengan HTTPS & CI/CD.
