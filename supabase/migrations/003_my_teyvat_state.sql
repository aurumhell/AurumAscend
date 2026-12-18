-- One versioned JSON document per Supabase Auth user.
-- The same shape can be consumed by the future native mobile client.
create table if not exists public.my_teyvat_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  state jsonb not null default '{"schemaVersion":1,"profile":{"nickname":"","server":"Europe"},"roster":{},"materials":{}}'::jsonb,
  revision bigint not null default 1 check (revision >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint my_teyvat_state_state_object check (jsonb_typeof(state) = 'object')
);

alter table public.my_teyvat_state enable row level security;

drop policy if exists "my_teyvat_state_select_own" on public.my_teyvat_state;
create policy "my_teyvat_state_select_own"
  on public.my_teyvat_state
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "my_teyvat_state_insert_own" on public.my_teyvat_state;
create policy "my_teyvat_state_insert_own"
  on public.my_teyvat_state
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "my_teyvat_state_update_own" on public.my_teyvat_state;
create policy "my_teyvat_state_update_own"
  on public.my_teyvat_state
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "my_teyvat_state_delete_own" on public.my_teyvat_state;
create policy "my_teyvat_state_delete_own"
  on public.my_teyvat_state
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.my_teyvat_state to authenticated;
revoke all on public.my_teyvat_state from anon;
