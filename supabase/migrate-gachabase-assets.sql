-- Однократная миграция для уже существующего проекта AurumAscend.
-- Выполнить в Supabase → SQL Editor → New query ДО повторной синхронизации.

-- Колонка с URL портретов, иконок, переводов и бета-снимков GachaBase.
ALTER TABLE public.character_catalog
  ADD COLUMN IF NOT EXISTS asset_catalog jsonb NOT NULL
  DEFAULT '{"characters":{},"materials":{},"betaPlans":{},"betaCharacterDetails":{}}'::jsonb;

-- Публичный bucket разрешает просмотр картинок по public URL.
-- Загрузка остаётся только серверной: через SUPABASE_SECRET_KEY в GitHub Actions.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'aurum-assets',
  'aurum-assets',
  true,
  8388608,
  ARRAY['image/png','image/jpeg','image/webp','image/avif']
)
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = 8388608,
    allowed_mime_types = ARRAY['image/png','image/jpeg','image/webp','image/avif'];

-- Серверный ключ GitHub Actions уже используется скриптом синхронизации.
GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE ON TABLE public.character_catalog TO service_role;

-- Проверка результата миграции.
SELECT
  column_name,
  data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'character_catalog'
  AND column_name = 'asset_catalog';

SELECT id, name, public
FROM storage.buckets
WHERE id = 'aurum-assets';
