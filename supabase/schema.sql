-- ============================================================================
-- MagnumAI Care — PT Magnum Sentosa
-- Supabase PostgreSQL Schema, RBAC Row Level Security (RLS) & Seed Data
-- Penyusun: Muhammad Galih Huttaqi (241011701029 — Sistem Informasi)
-- Jalankan seluruh script ini di Supabase Dashboard -> SQL Editor -> Run
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. TABEL PROFILES (Role-Based Access Control: manager | agent)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  role text not null default 'agent' check (role in ('manager', 'agent')),
  created_at timestamptz not null default now()
);

-- 2. TABEL KNOWLEDGE_BASE (SOP & FAQ Resmi untuk RAG AI Chatbot)
create table if not exists public.knowledge_base (
  id uuid primary key default gen_random_uuid(),
  title text not null unique,
  category text not null,
  keywords text not null,
  answer text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. TABEL TICKETS (Manajemen Tiket & Hasil Auto-Triage AI)
create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_code text not null unique,
  customer_name text not null,
  channel text not null default 'Web Chat' check (channel in ('Web Chat', 'WhatsApp', 'Email')),
  subject text not null,
  intent text not null,
  sentiment text not null default 'Netral' check (sentiment in ('Positif', 'Netral', 'Negatif')),
  priority text not null default 'Sedang' check (priority in ('Tinggi', 'Sedang', 'Rendah')),
  status text not null default 'Eskalasi' check (status in ('Eskalasi', 'Diproses', 'Selesai AI', 'Selesai Agen')),
  handler text not null default 'MagnumAI Bot',
  reply text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Auto-update updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_kb_updated_at on public.knowledge_base;
create trigger trg_kb_updated_at
  before update on public.knowledge_base
  for each row execute function public.set_updated_at();

drop trigger if exists trg_tickets_updated_at on public.tickets;
create trigger trg_tickets_updated_at
  before update on public.tickets
  for each row execute function public.set_updated_at();

-- Auto-create profile when a new Supabase Auth user registers
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  v_role text;
  v_name text;
begin
  v_role := coalesce(new.raw_user_meta_data->>'role', 'agent');
  if v_role not in ('manager', 'agent') then
    v_role := 'agent';
  end if;
  v_name := coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1));

  insert into public.profiles (id, full_name, email, role)
  values (new.id, v_name, new.email, v_role)
  on conflict (id) do update set full_name = excluded.full_name, role = excluded.role;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES — KEAMANAN LEVEL DATABASE
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.knowledge_base enable row level security;
alter table public.tickets enable row level security;

create or replace function public.is_manager()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'manager'
  );
$$;

-- Profiles
drop policy if exists "Authenticated can view profiles" on public.profiles;
create policy "Authenticated can view profiles"
  on public.profiles for select to authenticated using (true);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update to authenticated using (auth.uid() = id);

-- Tickets (Manager & Agent: Select/Insert/Update | ONLY Manager: Delete)
drop policy if exists "Authenticated can view tickets" on public.tickets;
create policy "Authenticated can view tickets"
  on public.tickets for select to authenticated using (true);

drop policy if exists "Authenticated can insert tickets" on public.tickets;
create policy "Authenticated can insert tickets"
  on public.tickets for insert to authenticated with check (true);

drop policy if exists "Authenticated can update tickets" on public.tickets;
create policy "Authenticated can update tickets"
  on public.tickets for update to authenticated using (true);

drop policy if exists "Only manager can delete tickets" on public.tickets;
create policy "Only manager can delete tickets"
  on public.tickets for delete to authenticated using (public.is_manager());

grant select, insert, update, delete on table public.tickets to authenticated;

-- Knowledge Base (Manager & Agent: Select/Insert/Update | ONLY Manager: Delete)
drop policy if exists "Authenticated can view kb" on public.knowledge_base;
create policy "Authenticated can view kb"
  on public.knowledge_base for select to authenticated using (true);

drop policy if exists "Authenticated can insert kb" on public.knowledge_base;
create policy "Authenticated can insert kb"
  on public.knowledge_base for insert to authenticated with check (true);

drop policy if exists "Authenticated can update kb" on public.knowledge_base;
create policy "Authenticated can update kb"
  on public.knowledge_base for update to authenticated using (true);

drop policy if exists "Only manager can delete kb" on public.knowledge_base;
create policy "Only manager can delete kb"
  on public.knowledge_base for delete to authenticated using (public.is_manager());

grant select, insert, update, delete on table public.knowledge_base to authenticated;

-- ============================================================================
-- SEED DATA AWAL — PT MAGNUM SENTOSA
-- ============================================================================
insert into public.knowledge_base (title, category, keywords, answer)
values
  (
    'Cara Melacak Status Pengiriman Pesanan',
    'Pelacakan Pengiriman',
    'resi, kirim, pengiriman, lacak, paket, status, pesanan',
    'Masukkan nomor pesanan (contoh: #MG-8821) di portal Lacak Pesanan PT Magnum Sentosa. Pengiriman reguler Jabodetabek 1–2 hari kerja dan luar kota 2–4 hari kerja.'
  ),
  (
    'Syarat & Prosedur Klaim Garansi Resmi 2 Tahun',
    'Klaim Garansi',
    'garansi, klaim, service, servis, tukar, kartu garansi',
    'Seluruh produk elektronik PT Magnum Sentosa dilindungi Garansi Resmi 2 Tahun. Siapkan foto invoice & nomor seri (S/N) di belakang unit untuk layanan penjemputan gratis.'
  ),
  (
    'Panduan Reset Smart AC Magnum (Kode Error E4)',
    'Bantuan Teknis',
    'ac, error, e4, reset, dingin, remote, teknis, panduan',
    'Kode error E4 menandakan sensor suhu indoor perlu kalibrasi ulang. Cabut listrik 3 menit, bersihkan filter udara, sambungkan kembali, lalu tekan ECO + MODE selama 5 detik.'
  ),
  (
    'Jam Operasional Service Center & Cabang Resmi',
    'Informasi Produk',
    'jam, buka, alamat, cabang, lokasi, showroom',
    'MagnumAI Care aktif 24/7. Service Center & Showroom PT Magnum Sentosa (Jakarta, Bandung, Surabaya, Medan) buka Senin–Sabtu pukul 08.30–17.30 WIB.'
  )
on conflict (title) do nothing;

insert into public.tickets (ticket_code, customer_name, channel, subject, intent, sentiment, priority, status, handler, reply)
values
  ('TKT-2041', 'Andi Wijaya', 'WhatsApp', 'Pesanan Smart TV #MG-8790 datang layar retak, minta penggantian cepat!', 'Komplain & Refund', 'Negatif', 'Tinggi', 'Eskalasi', 'Antrean Agen Prioritas', 'Dieskalasi otomatis oleh AI (Sentimen Negatif + Klaim Kerusakan).'),
  ('TKT-2040', 'Siti Rahmawati', 'Web Chat', 'Cara reset kode error E4 di Smart AC Magnum tipe Pro', 'Bantuan Teknis', 'Netral', 'Rendah', 'Selesai AI', 'MagnumAI Bot', 'Dijawab otomatis dari KB: Panduan Reset Smart AC (Confidence 94%).'),
  ('TKT-2039', 'Darmawan Putra', 'Web Chat', 'Cek status pengiriman paket Air Purifier #MG-8812', 'Pelacakan Pengiriman', 'Positif', 'Rendah', 'Selesai AI', 'MagnumAI Bot', 'Dijawab otomatis dari KB: Cara Melacak Pengiriman (Confidence 96%).'),
  ('TKT-2038', 'Melisa Kusuma', 'Email', 'Pengajuan klaim garansi mesin kopi Magnum seri M2', 'Klaim Garansi', 'Netral', 'Sedang', 'Diproses', 'CS Agent - Dimas', 'Menunggu foto nomor seri (S/N) dan invoice pembelian.'),
  ('TKT-2037', 'Hendra Gunawan', 'WhatsApp', 'Terima kasih, servis cepat dan produk berfungsi normal lagi', 'Klaim Garansi', 'Positif', 'Rendah', 'Selesai Agen', 'CS Agent - Rina', 'Tiket ditutup dengan rating kepuasan 5/5.'),
  ('TKT-2036', 'Nabila Putri', 'Web Chat', 'Apakah Freezer Magnum F1 bisa dipasang di ruangan ber-AC?', 'Informasi Produk', 'Netral', 'Rendah', 'Selesai AI', 'MagnumAI Bot', 'Dijawab otomatis oleh AI dengan panduan pemasangan produk dan kebutuhan ventilasi.'),
  ('TKT-2035', 'Rudi Hartono', 'Email', 'Pesanan Kulkas #MG-8834 belum memiliki pembaruan resi selama 3 hari', 'Pelacakan Pengiriman', 'Negatif', 'Sedang', 'Diproses', 'CS Agent - Dimas', 'Sedang dikonfirmasi dengan tim logistik dan pelanggan akan diberi pembaruan.'),
  ('TKT-2034', 'Lestari Dewi', 'WhatsApp', 'Remote AC Magnum tidak merespons meskipun baterai sudah diganti', 'Bantuan Teknis', 'Netral', 'Sedang', 'Diproses', 'CS Agent - Rina', 'Menunggu pelanggan melakukan reset remote dan mengirimkan video hasil uji coba.'),
  ('TKT-2033', 'Fajar Pratama', 'Web Chat', 'Pesanan Blender #MG-8841 tiba dengan box rusak dan unit bocor', 'Komplain & Refund', 'Negatif', 'Tinggi', 'Eskalasi', 'Antrean Agen Prioritas', 'Dieskalasi otomatis oleh AI (Sentimen Negatif + Dugaan Kerusakan Produk).'),
  ('TKT-2032', 'Ayu Lestari', 'Email', 'Terima kasih atas penggantian unit mesin kopi dalam garansi', 'Klaim Garansi', 'Positif', 'Rendah', 'Selesai Agen', 'CS Agent - Dimas', 'Tiket ditutup dan pelanggan memberikan rating kepuasan 5/5.')
on conflict (ticket_code) do nothing;
