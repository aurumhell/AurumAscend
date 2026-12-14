# AurumAscend — исходный код

Это полный исходный проект с раздельными разделами материалов и CORS-безопасным подключением иллюстраций из Supabase Storage. Откройте папку в VS Code; структура и инструкции находятся в `README.md`.

- `index.html` — интерфейс и карточка.
- `css/style.css` — оформление и адаптивная композиция.
- `js/app.js` — логика интерфейса, получение каталога, материалы по отдельным этапам (уровень/возвышение, таланты, общие ресурсы), подсчёт моры и книг опыта, PNG Canvas 1080×1920.
- `js/data.js` — настройки, BETA-записи и ручные переопределения изображений.
- `js/i18n.js`, `i18n/*.json` — локализация.
- `js/supabase-client.js`, `js/supabase-config.js` — клиентское чтение Supabase; только публичный ключ.
- `scripts/sync-catalog.mjs` — сбор каталога и медиа GachaBase, кеширование изображений в Supabase Storage.
- `.github/workflows/sync-genshin-catalog.yml` — ручная и ежедневная синхронизация.
- `.github/workflows/deploy-pages.yml` — публикация Pages.
- `supabase/migrate-gachabase-assets.sql` — обязательная однократная миграция существующей базы для изображений.
- `supabase/schema.sql` — схема для новой установки.
- `CHANGELOG-REFRESH.md` — описание последних исправлений.

Важно: сначала выполните `supabase/migrate-gachabase-assets.sql` в существующем Supabase, затем запустите workflow синхронизации. Секретный Supabase key храните только в GitHub Secrets.
