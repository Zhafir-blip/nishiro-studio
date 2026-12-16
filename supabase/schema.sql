-- NISHIRO STUDIO — Supabase Postgres & Storage Schema (Free Tier Rp 0/bulan)
-- Jalankan SQL ini di Supabase -> SQL Editor -> New Query

create table if not exists public.users (
  id text primary key,
  name text not null,
  email text not null unique,
  password_hash text not null,
  role text not null default 'user' check (role in ('user', 'admin')),
  avatar_initials text not null,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.sessions (
  token text primary key,
  user_id text not null references public.users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id text primary key,
  code text not null unique,
  user_id text not null,
  type text not null check (type in ('preset', 'quota')),
  target_order_id text,
  items_json jsonb not null,
  subtotal integer not null,
  discount integer not null default 0,
  unique_code integer not null default 0,
  total_paid integer not null,
  status text not null check (status in ('PENDING', 'LUNAS')),
  provider text not null default 'qris_dynamic',
  provider_ref text,
  qr_string text,
  rrn_claim text,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.owned_orders (
  order_id text primary key,
  user_id text not null,
  slug text not null,
  remaining_quota integer not null default 3,
  total_quota integer not null default 3,
  config_json jsonb not null,
  purchased_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.render_jobs (
  id text primary key,
  order_id text not null references public.owned_orders(order_id) on delete cascade,
  user_id text not null references public.users(id) on delete cascade,
  slug text not null,
  preset_name text not null,
  engine text not null,
  resolution text not null,
  fps_label text not null,
  render_preset_id text not null,
  test_clip boolean not null default false,
  status text not null check (status in ('queued', 'rendering', 'completed', 'failed', 'cancelled')),
  progress integer not null default 0,
  stage text not null,
  current_frame integer not null default 0,
  total_frames integer not null default 0,
  eta_sec integer not null default 0,
  output_file text,
  error_message text,
  created_at timestamptz not null default now(),
  expires_at timestamptz
);

create index if not exists idx_transactions_user on public.transactions(user_id);
create index if not exists idx_owned_orders_user on public.owned_orders(user_id);
create index if not exists idx_render_jobs_order on public.render_jobs(order_id);

-- Public Storage bucket untuk hasil render MP4 (bisa di-autodelete tiap 48 jam via cron)
insert into storage.buckets (id, name, public)
values ('renders', 'renders', true)
on conflict (id) do nothing;

-- Katalog preset kustom & override yang dikelola dari Admin Dashboard
create table if not exists public.catalog_presets (
  slug text primary key,
  data_json jsonb not null,
  is_deleted boolean not null default false,
  updated_at timestamptz not null default now()
);

grant usage on schema public to anon, authenticated, service_role;
grant all on table public.catalog_presets to service_role;
grant select on table public.catalog_presets to anon, authenticated;

-- Public Storage bucket untuk video preview & thumbnail preset dari Admin
insert into storage.buckets (id, name, public)
values ('presets', 'presets', true)
on conflict (id) do nothing;

-- Antrean & status Cloud Render Job lintas instance Vercel + GitHub Actions
create table if not exists public.cloud_render_jobs (
  id text primary key,
  order_id text not null,
  user_id text not null,
  slug text not null,
  preset_name text not null,
  engine text not null,
  resolution text not null,
  fps_label text not null,
  render_preset_id text not null,
  test_clip boolean not null default false,
  status text not null,
  progress integer not null default 0,
  stage text not null,
  current_frame integer not null default 0,
  total_frames integer not null default 0,
  eta_sec integer not null default 0,
  output_file text,
  error_message text,
  created_at timestamptz not null default now(),
  expires_at timestamptz
);

create index if not exists idx_cloud_render_jobs_order on public.cloud_render_jobs(order_id);
grant all on table public.cloud_render_jobs to service_role;
grant select on table public.cloud_render_jobs to anon, authenticated;

-- Hak akses penuh untuk service_role pada tabel transaksi & akun (terlindungi dari anon)
create index if not exists idx_users_email on public.users(email);
create index if not exists idx_transactions_status on public.transactions(status);
create index if not exists idx_owned_orders_user_slug on public.owned_orders(user_id, slug);
grant all on table public.users to service_role;
grant all on table public.transactions to service_role;
grant all on table public.owned_orders to service_role;
revoke all on table public.users from anon, authenticated;
revoke all on table public.transactions from anon, authenticated;
revoke all on table public.owned_orders from anon, authenticated;
