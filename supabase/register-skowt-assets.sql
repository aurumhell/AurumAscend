-- Register images uploaded to the public aurum-assets bucket.
-- File layout:
--   characters/<character-slug>/<asset-type>.<ext>
--   materials/<material-slug>.<ext>
--   elements/<element-slug>.<ext>
--
-- Character asset types:
--   splash-art, portrait, card, icon,
--   skill-normal, skill-elemental, skill-burst,
--   talent-passive-1, talent-passive-2, talent-passive-3
--
-- Example:
--   characters/furina/splash-art.webp
--   characters/furina/skill-elemental.webp
--   materials/whopperflower-nectar.webp
--   elements/hydro.webp

with source_objects as (
  select
    o.name as storage_path,
    o.metadata,
    split_part(o.name, '/', 1) as folder_name,
    split_part(o.name, '/', 2) as owner_slug,
    regexp_replace(split_part(o.name, '/', 3), '[.][^.]+$', '') as character_asset_type,
    regexp_replace(split_part(o.name, '/', 2), '[.][^.]+$', '') as root_asset_slug,
    lower(substring(o.name from '[.]([^.]+)$')) as file_extension,
    array_length(string_to_array(o.name, '/'), 1) as path_depth
  from storage.objects o
  where o.bucket_id = 'aurum-assets'
    -- Existing legacy placeholder, not a Genshin item image.
    and o.name <> 'materials/gi-gachabase-net.webp'
),
parsed as (
  select
    case
      when folder_name = 'characters' then 'character'
      when folder_name = 'materials' then 'material'
      when folder_name = 'elements' then 'element'
    end as owner_type,
    case
      when folder_name = 'characters' then owner_slug
      when folder_name in ('materials', 'elements') then root_asset_slug
    end as owner_id,
    case
      when folder_name = 'characters' then character_asset_type
      else 'icon'
    end as asset_type,
    storage_path,
    coalesce(metadata->>'mimetype', metadata->>'contentType',
      case file_extension
        when 'png' then 'image/png'
        when 'jpg' then 'image/jpeg'
        when 'jpeg' then 'image/jpeg'
        when 'webp' then 'image/webp'
        when 'avif' then 'image/avif'
      end
    ) as mime_type,
    nullif(metadata->>'size', '')::bigint as file_size,
    file_extension
  from source_objects
  where
    (folder_name = 'characters' and path_depth = 3 and character_asset_type <> '')
    or (folder_name in ('materials', 'elements') and path_depth = 2 and root_asset_slug <> '')
),
ranked as (
  select
    case owner_type
      when 'character' then 'character:' || owner_id || ':' || asset_type
      when 'material' then 'material:' || owner_id || ':icon'
      when 'element' then 'element:' || owner_id || ':icon'
    end as id,
    owner_type, owner_id, asset_type, storage_path, mime_type, file_size,
    row_number() over (
      partition by owner_type, owner_id, asset_type
      order by case file_extension
        when 'webp' then 1
        when 'avif' then 2
        when 'png' then 3
        when 'jpg' then 4
        when 'jpeg' then 5
        else 9
      end,
      storage_path
    ) as preference
  from parsed
)
insert into public.aa_assets (
  id, owner_type, owner_id, asset_type, storage_path, public_url,
  mime_type, file_size, source, source_url, updated_at
)
select
  r.id, r.owner_type, r.owner_id, r.asset_type, r.storage_path,
  'https://wbovmojglwjwfabejpxg.supabase.co/storage/v1/object/public/aurum-assets/' || r.storage_path,
  r.mime_type, r.file_size, 'skowt.cc',
  'https://skowt.cc/games/genshin-impact', now()
from ranked r
where r.preference = 1
on conflict (id) do update set
  owner_type = excluded.owner_type,
  owner_id = excluded.owner_id,
  asset_type = excluded.asset_type,
  storage_path = excluded.storage_path,
  public_url = excluded.public_url,
  mime_type = excluded.mime_type,
  file_size = excluded.file_size,
  source = excluded.source,
  source_url = excluded.source_url,
  updated_at = now();
    regexp_replace(split_part(o.name, '/', 3), '[.][^.]+$', '') as character_asset_type,
    regexp_replace(split_part(o.name, '/', 2), '[.][^.]+$', '') as root_asset_slug,
    lower(substring(o.name from '[.]([^.]+)$')) as file_extension,
    array_length(string_to_array(o.name, '/'), 1) as path_depth
  from storage.objects o
  where o.bucket_id = 'aurum-assets'
),
parsed as (
  select
    case
      when folder_name = 'characters' then 'character'
      when folder_name = 'materials' then 'material'
      when folder_name = 'elements' then 'element'
    end as owner_type,
    case
      when folder_name = 'characters' then owner_slug
      when folder_name in ('materials', 'elements') then root_asset_slug
    end as owner_id,
    case
      when folder_name = 'characters' then character_asset_type
      else 'icon'
    end as asset_type,
    storage_path,
    coalesce(metadata->>'mimetype', metadata->>'contentType',
      case file_extension
        when 'png' then 'image/png'
        when 'jpg' then 'image/jpeg'
        when 'jpeg' then 'image/jpeg'
        when 'webp' then 'image/webp'
        when 'avif' then 'image/avif'
      end
    ) as mime_type,
    nullif(metadata->>'size', '')::bigint as file_size,
    file_extension
  from source_objects
  where
    (folder_name = 'characters' and path_depth = 3 and character_asset_type <> '')
    or (folder_name in ('materials', 'elements') and path_depth = 2 and root_asset_slug <> '')
),
ranked as (
  select
    case owner_type
      when 'character' then 'character:' || owner_id || ':' || asset_type
      when 'material' then 'material:' || owner_id || ':icon'
      when 'element' then 'element:' || owner_id || ':icon'
    end as id,
    owner_type, owner_id, asset_type, storage_path, mime_type, file_size,
    row_number() over (
      partition by owner_type, owner_id, asset_type
      order by case file_extension
        when 'webp' then 1
        when 'avif' then 2
        when 'png' then 3
        when 'jpg' then 4
        when 'jpeg' then 5
        else 9
      end,
      storage_path
    ) as preference
  from parsed
)
insert into public.aa_assets (
  id, owner_type, owner_id, asset_type, storage_path, public_url,
  mime_type, file_size, source, source_url, updated_at
)
select
  r.id, r.owner_type, r.owner_id, r.asset_type, r.storage_path,
  'https://wbovmojglwjwfabejpxg.supabase.co/storage/v1/object/public/aurum-assets/' || r.storage_path,
  r.mime_type, r.file_size, 'skowt.cc',
  'https://skowt.cc/games/genshin-impact', now()
from ranked r
where r.preference = 1
on conflict (id) do update set
  owner_type = excluded.owner_type,
  owner_id = excluded.owner_id,
  asset_type = excluded.asset_type,
  storage_path = excluded.storage_path,
  public_url = excluded.public_url,
  mime_type = excluded.mime_type,
  file_size = excluded.file_size,
  source = excluded.source,
  source_url = excluded.source_url,
  updated_at = now();
    regexp_replace(split_part(o.name, '/', 2), '[.][^.]+$', '') as root_asset_slug,
    lower(substring(o.name from '[.]([^.]+)$')) as file_extension,
    array_length(string_to_array(o.name, '/'), 1) as path_depth
  from storage.objects o
  where o.bucket_id = 'aurum-assets'
),
parsed as (
  select
    case
      when folder_name = 'characters' then 'character'
      when folder_name = 'materials' then 'material'
      when folder_name = 'elements' then 'element'
    end as owner_type,
    case
      when folder_name = 'characters' then owner_slug
      when folder_name in ('materials', 'elements') then root_asset_slug
    end as owner_id,
    case
      when folder_name = 'characters' then character_asset_type
      else 'icon'
    end as asset_type,
    storage_path,
    coalesce(metadata->>'mimetype', metadata->>'contentType',
      case file_extension
        when 'png' then 'image/png'
        when 'jpg' then 'image/jpeg'
        when 'jpeg' then 'image/jpeg'
        when 'webp' then 'image/webp'
        when 'avif' then 'image/avif'
      end
    ) as mime_type,
    nullif(metadata->>'size', '')::bigint as file_size,
    file_extension
  from source_objects
  where
    (folder_name = 'characters' and path_depth = 3 and character_asset_type <> '')
    or (folder_name in ('materials', 'elements') and path_depth = 2 and root_asset_slug <> '')
),
ranked as (
  select
    case owner_type
      when 'character' then 'character:' || owner_id || ':' || asset_type
      when 'material' then 'material:' || owner_id || ':icon'
      when 'element' then 'element:' || owner_id || ':icon'
    end as id,
    owner_type, owner_id, asset_type, storage_path, mime_type, file_size,
    row_number() over (
      partition by owner_type, owner_id, asset_type
      order by case file_extension
        when 'webp' then 1
        when 'avif' then 2
        when 'png' then 3
        when 'jpg' then 4
        when 'jpeg' then 5
        else 9
      end,
      storage_path
    ) as preference
  from parsed
)
insert into public.aa_assets (
  id, owner_type, owner_id, asset_type, storage_path, public_url,
  mime_type, file_size, source, source_url, updated_at
)
select
  r.id, r.owner_type, r.owner_id, r.asset_type, r.storage_path,
  'https://wbovmojglwjwfabejpxg.supabase.co/storage/v1/object/public/aurum-assets/' || r.storage_path,
  r.mime_type, r.file_size, 'skowt.cc',
  'https://skowt.cc/games/genshin-impact', now()
from ranked r
where r.preference = 1
on conflict (id) do update set
  owner_type = excluded.owner_type,
  owner_id = excluded.owner_id,
  asset_type = excluded.asset_type,
  storage_path = excluded.storage_path,
  public_url = excluded.public_url,
  mime_type = excluded.mime_type,
  file_size = excluded.file_size,
  source = excluded.source,
  source_url = excluded.source_url,
  updated_at = now();
