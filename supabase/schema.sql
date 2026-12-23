create extension if not exists "pgcrypto";

-- 1. User profiles & roles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  role text not null default 'user' check (role in ('admin', 'user')),
  created_at timestamptz not null default now()
);

-- 2. System settings (rent percentage, etc.)
create table if not exists public.system_settings (
  id integer primary key default 1,
  rent_percentage numeric(5, 2) not null default 10.00 check (rent_percentage >= 0 and rent_percentage <= 100),
  updated_at timestamptz not null default now(),
  updated_by text
);

insert into public.system_settings (id, rent_percentage)
values (1, 10.00)
on conflict (id) do nothing;

-- 3. Transactions table (income / rent / expense)
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  user_email text,
  title text not null,
  amount numeric(12, 2) not null check (amount > 0),
  type text not null check (type in ('income', 'rent', 'expense')),
  category text not null default 'General',
  occurred_on date not null default current_date,
  notes text,
  created_at timestamptz not null default now()
);

-- 4. Audit logs (who logged in, added/deleted users, deleted transactions, etc.)
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  actor_email text not null,
  action text not null,
  details text,
  created_at timestamptz not null default now()
);

-- 5. Password Reset OTPs table
create table if not exists public.password_reset_otps (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  otp_hash text not null,
  expires_at timestamptz not null,
  used boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_password_reset_otps_email
  on public.password_reset_otps (email, created_at desc);

-- Enable RLS
alter table public.profiles enable row level security;
alter table public.system_settings enable row level security;
alter table public.transactions enable row level security;
alter table public.audit_logs enable row level security;
alter table public.password_reset_otps enable row level security;

-- Grant full privileges to service_role (server-side API routes)
grant usage on schema public to service_role;
grant all privileges on table public.profiles to service_role;
grant all privileges on table public.system_settings to service_role;
grant all privileges on table public.transactions to service_role;
grant all privileges on table public.audit_logs to service_role;
grant all privileges on table public.password_reset_otps to service_role;

-- Refresh schema cache
notify pgrst, 'reload schema';
