-- ============================================================================
-- YAWMATIC Vault — Zero-Cost Supabase Metadata, Push & Expiry Cron Schema
-- Run this SQL inside your free-tier Supabase SQL Editor.
-- Note: Files (PDFs/images) remain 100% local in IndexedDB on the user's device.
-- ============================================================================

create table if not exists public.vault_documents (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  category text not null check (category in ('Vehicle', 'ID & Travel', 'Home & Bills', 'Warranties', 'Other')),
  expiry_date date,
  reminders jsonb not null default '[]'::jsonb,
  quick_pin_slot text check (quick_pin_slot in ('rc', 'license', 'insurance')),
  document_sub_type text,
  reminders_sent jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.vault_documents
  add column if not exists reminders_sent jsonb not null default '[]'::jsonb;

create index if not exists idx_vault_documents_user_expiry
  on public.vault_documents (user_id, expiry_date);

create or replace function public.set_vault_document_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_vault_documents_updated_at on public.vault_documents;
create trigger trg_vault_documents_updated_at
  before update on public.vault_documents
  for each row execute function public.set_vault_document_updated_at();

alter table public.vault_documents enable row level security;

drop policy if exists "Users can view their own vault metadata" on public.vault_documents;
create policy "Users can view their own vault metadata"
  on public.vault_documents for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own vault metadata" on public.vault_documents;
create policy "Users can insert their own vault metadata"
  on public.vault_documents for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own vault metadata" on public.vault_documents;
create policy "Users can update their own vault metadata"
  on public.vault_documents for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own vault metadata" on public.vault_documents;
create policy "Users can delete their own vault metadata"
  on public.vault_documents for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ============================================================================
-- Web Push Subscriptions (for Background Expiry Alerts via Daily Cron)
-- ============================================================================
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, endpoint)
);

create index if not exists idx_push_subscriptions_user_id
  on public.push_subscriptions (user_id);

drop trigger if exists trg_push_subscriptions_updated_at on public.push_subscriptions;
create trigger trg_push_subscriptions_updated_at
  before update on public.push_subscriptions
  for each row execute function public.set_vault_document_updated_at();

alter table public.push_subscriptions enable row level security;

drop policy if exists "Users can view their own push subscriptions" on public.push_subscriptions;
create policy "Users can view their own push subscriptions"
  on public.push_subscriptions for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own push subscriptions" on public.push_subscriptions;
create policy "Users can insert their own push subscriptions"
  on public.push_subscriptions for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own push subscriptions" on public.push_subscriptions;
create policy "Users can update their own push subscriptions"
  on public.push_subscriptions for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own push subscriptions" on public.push_subscriptions;
create policy "Users can delete their own push subscriptions"
  on public.push_subscriptions for delete to authenticated
  using ((select auth.uid()) = user_id);
