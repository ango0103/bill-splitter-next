-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.

create table if not exists public.splits (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now(),
  title       text not null default '',
  mode        text not null check (mode in ('equal', 'items')),
  total_cents integer not null check (total_cents >= 0),
  bill        jsonb not null,   -- the inputs, so a split can be reopened
  shares      jsonb not null    -- what each person paid, for the history list
);

create index if not exists splits_user_created_idx on public.splits (user_id, created_at desc);

-- Each signed-in user can only see, add and delete their own splits.
alter table public.splits enable row level security;

drop policy if exists "Users read own splits" on public.splits;
create policy "Users read own splits" on public.splits
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "Users add own splits" on public.splits;
create policy "Users add own splits" on public.splits
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "Users delete own splits" on public.splits;
create policy "Users delete own splits" on public.splits
  for delete to authenticated using (user_id = auth.uid());
