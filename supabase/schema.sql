-- Genshin Card Generator: публичный каталог персонажей.
-- Выполнить один раз в Supabase → SQL Editor → New query.

create table if not exists public.character_catalog (
  id smallint primary key check (id = 1),
  characters jsonb not null default '[]'::jsonb,
  source text not null default 'genshin-api.deve.sh',
  source_updated_at timestamptz,
  synced_at timestamptz not null default now(),
  character_count integer not null default 0
);

comment on table public.character_catalog is
  'Единый снимок каталога персонажей Genshin Impact, автоматически синхронизируемый GitHub Actions.';

alter table public.character_catalog enable row level security;
grant usage on schema public to anon, authenticated;

-- Браузеру разрешено только читать публичный каталог.
revoke all on table public.character_catalog from anon, authenticated;
grant select on table public.character_catalog to anon, authenticated;

drop policy if exists "Public can read character catalog" on public.character_catalog;
create policy "Public can read character catalog"
  on public.character_catalog
  for select
  to anon, authenticated
  using (true);

-- Запись выполняется только GitHub Actions с серверным service_role ключом.
-- Не добавляйте политики INSERT/UPDATE для anon или authenticated.
