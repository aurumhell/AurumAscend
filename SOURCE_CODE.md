# Исходный код AurumAscend

Полная версия всех файлов находится в этом архиве. Основные точки изменений:

- `index.html` — русскоязычный интерфейс, предпросмотр карточки, кнопки PNG/PDF, обязательный водяной знак и ссылка Telegram.
- `css/style.css` — оформление карточки 9:16, плотная сетка материалов, адаптивность и анимации.
- `js/app.js` — загрузка каталога и `asset_catalog`, расчёт по уровням/талантам, размещение материалов на карточке, рендер PNG 1080×1920 и переносы строк.
- `js/data.js` — персонажи, четыре beta-записи, темы стихий и категории материалов.
- `js/i18n.js`, `i18n/ru.json`, `i18n/en.json` — переключение языков и словари.
- `js/supabase-client.js`, `js/supabase-config.js` — клиентское чтение Supabase; в браузере только Publishable Key.
- `scripts/sync-catalog.mjs` — синхронизация каталога, сбор изображений GachaBase в Playwright, сопоставление иконок материалов, кеширование в Storage.
- `supabase/migrate-gachabase-assets.sql` — обязательная миграция для существующего проекта Supabase.
- `supabase/schema.sql` — полная схема для новой установки.
- `.github/workflows/sync-genshin-catalog.yml` — ежедневная/ручная синхронизация.
- `.github/workflows/deploy-pages.yml` — публикация GitHub Pages.

Настройку и порядок запуска см. в `README.md`.
