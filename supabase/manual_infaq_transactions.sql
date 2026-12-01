-- Transaksi infaq yang diinput manual (per member, per batch).
-- Jalankan di Supabase SQL Editor SETELAH admin_roles.sql (aman dijalankan ulang).
-- Baca: semua akun yang login. Tambah / hapus: hanya super_admin.

create table if not exists public.manual_infaq_transactions (
  id uuid primary key default gen_random_uuid(),
  member_id bigint not null,
  member_name text,
  batch_id bigint not null,
  class_id bigint,
  amount numeric(12, 0) not null check (amount > 0),
  transaction_date date not null default current_date,
  notes text,
  created_by text,
  created_by_id uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.manual_infaq_transactions
  add column if not exists created_by_id uuid default auth.uid() references auth.users (id) on delete set null;

-- Foto bukti transfer (path Storage + URL publik untuk tampilan)
alter table public.manual_infaq_transactions
  add column if not exists proof_path text,
  add column if not exists proof_url text;

create index if not exists manual_infaq_transactions_batch_member_idx
  on public.manual_infaq_transactions (batch_id, member_id);

alter table public.manual_infaq_transactions enable row level security;

drop policy if exists "anon read manual infaq" on public.manual_infaq_transactions;
drop policy if exists "anon insert manual infaq" on public.manual_infaq_transactions;
drop policy if exists "anon delete manual infaq" on public.manual_infaq_transactions;

drop policy if exists "authenticated read manual infaq" on public.manual_infaq_transactions;
create policy "authenticated read manual infaq" on public.manual_infaq_transactions
  for select to authenticated using (true);

drop policy if exists "authenticated insert manual infaq" on public.manual_infaq_transactions;
drop policy if exists "super admin insert manual infaq" on public.manual_infaq_transactions;
create policy "super admin insert manual infaq" on public.manual_infaq_transactions
  for insert to authenticated
  with check (public.is_super_admin() and amount > 0 and created_by_id = auth.uid());

drop policy if exists "authenticated update manual infaq" on public.manual_infaq_transactions;
drop policy if exists "super admin update manual infaq" on public.manual_infaq_transactions;
create policy "super admin update manual infaq" on public.manual_infaq_transactions
  for update to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin() and amount > 0);

drop policy if exists "authenticated delete manual infaq" on public.manual_infaq_transactions;
drop policy if exists "delete own manual infaq or super admin" on public.manual_infaq_transactions;
drop policy if exists "super admin delete manual infaq" on public.manual_infaq_transactions;
create policy "super admin delete manual infaq" on public.manual_infaq_transactions
  for delete to authenticated using (public.is_super_admin());

-- ============================================================
-- Storage: foto bukti transaksi manual
-- Bucket publik baca (URL langsung), upload/hapus hanya super_admin.
-- ============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'manual-infaq-proofs',
  'manual-infaq-proofs',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "authenticated read manual infaq proofs" on storage.objects;
create policy "authenticated read manual infaq proofs" on storage.objects
  for select to authenticated
  using (bucket_id = 'manual-infaq-proofs');

drop policy if exists "public read manual infaq proofs" on storage.objects;
create policy "public read manual infaq proofs" on storage.objects
  for select to public
  using (bucket_id = 'manual-infaq-proofs');

drop policy if exists "super admin upload manual infaq proofs" on storage.objects;
create policy "super admin upload manual infaq proofs" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'manual-infaq-proofs' and public.is_super_admin());

drop policy if exists "super admin delete manual infaq proofs" on storage.objects;
create policy "super admin delete manual infaq proofs" on storage.objects
  for delete to authenticated
  using (bucket_id = 'manual-infaq-proofs' and public.is_super_admin());
