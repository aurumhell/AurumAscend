-- AurumAssetManager v1: нормализованный каталог поверх существующей character_catalog.
-- Безопасно запускать повторно. Старую таблицу и данные не удаляет.

create table if not exists public.aa_characters (
  id text primary key,
  name_en text not null,
  name_ru text,
  element text,
  weapon text,
  rarity smallint check (rarity between 1 and 5),
  region text,
  stats jsonb not null default '{}'::jsonb,
  talents jsonb not null default '{}'::jsonb,
  source_url text,
  source_revision text,
  data_status text,
  updated_at timestamptz not null default now()
);

create table if not exists public.aa_materials (
  id text primary key,
  name_en text not null,
  name_ru text,
  category text not null default 'other',
  rarity smallint check (rarity between 1 and 5),
  description text,
  source_url text,
  updated_at timestamptz not null default now()
);

create table if not exists public.aa_character_materials (
  character_id text not null references public.aa_characters(id) on delete cascade,
  material_id text not null references public.aa_materials(id) on delete cascade,
  purpose text not null check (purpose in ('ascension','talent','level','shared')),
  quantity integer not null check (quantity >= 0),
  source text,
  confidence text not null default 'verified',
  primary key (character_id, material_id, purpose)
);

create table if not exists public.aa_assets (
  id text primary key,
  owner_type text not null check (owner_type in ('character','material','element','weapon','ui')),
  owner_id text not null,
  asset_type text not null,
  storage_path text not null unique,
  public_url text not null,
  source_url text,
  mime_type text,
  file_size bigint,
  checksum text,
  source text,
  updated_at timestamptz not null default now()
);

create table if not exists public.aa_catalog_state (
  singleton boolean primary key default true check (singleton),
  active_version text,
  status text not null default 'empty',
  character_count integer not null default 0,
  material_count integer not null default 0,
  asset_count integer not null default 0,
  last_success_at timestamptz,
  source_revision text,
  updated_at timestamptz not null default now()
);

create table if not exists public.aa_sync_runs (
  id bigint generated always as identity primary key,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  status text not null,
  source text,
  characters_count integer default 0,
  materials_count integer default 0,
  assets_count integer default 0,
  error_message text
);

insert into public.aa_catalog_state(singleton,status)
values (true,'empty')
on conflict (singleton) do nothing;

alter table public.aa_characters enable row level security;
alter table public.aa_materials enable row level security;
alter table public.aa_character_materials enable row level security;
alter table public.aa_assets enable row level security;
alter table public.aa_catalog_state enable row level security;

grant select on public.aa_characters, public.aa_materials,
  public.aa_character_materials, public.aa_assets, public.aa_catalog_state
to anon, authenticated;

drop policy if exists "aa public read characters" on public.aa_characters;
create policy "aa public read characters" on public.aa_characters
for select to anon, authenticated using (true);
drop policy if exists "aa public read materials" on public.aa_materials;
create policy "aa public read materials" on public.aa_materials
for select to anon, authenticated using (true);
drop policy if exists "aa public read character materials" on public.aa_character_materials;
create policy "aa public read character materials" on public.aa_character_materials
for select to anon, authenticated using (true);
drop policy if exists "aa public read assets" on public.aa_assets;
create policy "aa public read assets" on public.aa_assets
for select to anon, authenticated using (true);
drop policy if exists "aa public read catalog state" on public.aa_catalog_state;
create policy "aa public read catalog state" on public.aa_catalog_state
for select to anon, authenticated using (true);

-- Загрузка/изменение разрешены только service_role из GitHub Actions.
grant all on public.aa_characters, public.aa_materials,
  public.aa_character_materials, public.aa_assets,
  public.aa_catalog_state, public.aa_sync_runs to service_role;
grant usage, select on all sequences in schema public to service_role;

-- Публичное чтение Storage для карточек; запись только серверным ключом.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('aurum-assets','aurum-assets',true,10485760,
  array['image/png','image/jpeg','image/webp','image/avif'])
on conflict(id) do update set public=true,file_size_limit=10485760,
  allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "Aurum public asset read" on storage.objects;
create policy "Aurum public asset read" on storage.objects
for select to anon, authenticated
using (bucket_id = 'aurum-assets');

-- Секреты не создаются в SQL и никогда не помещаются во фронтенд.
