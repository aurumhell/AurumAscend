# Genshin Card Generator — GitHub Pages + Supabase

Статический генератор карточек прокачки Genshin Impact. Сборка и npm не нужны. GitHub Pages раздаёт HTML/CSS/JS, Supabase хранит общий снимок каталога персонажей, а GitHub Actions автоматически обновляет этот снимок из открытого Genshin API.

## Архитектура

- **GitHub Pages** — бесплатный статический хостинг.
- **Supabase PostgreSQL** — одна публично читаемая JSONB-запись с каталогом персонажей.
- **GitHub Actions** — ежедневно забирает каталог из `https://genshin-api.deve.sh/characters?details=true&sort=name&order=asc` и обновляет строку Supabase.
- **Genshin API Planner** — выполняет расчёт ресурсов по выбранным уровням и талантам во время работы сайта. Его результат не подменяется непроверенными локальными данными.
- **Регистрация пользователей** — не используется.

## 1. Создать проект Supabase

1. Откройте [supabase.com](https://supabase.com/) и создайте проект на Free plan.
2. Откройте **SQL Editor → New query**.
3. Скопируйте содержимое `supabase/schema.sql` и выполните запрос.
4. Убедитесь, что в `public.character_catalog` появилась таблица. Первую запись добавит GitHub Actions при первой синхронизации.
5. В **Project Settings → API** скопируйте Project URL и публичный `publishable` key (или legacy `anon` key).

В таблице включён RLS. Роль `anon` может только читать каталог; публичной записи и изменения нет. Запись выполняется только серверным ключом из GitHub Actions. Новые API-ключи передаются в заголовке `apikey`, не в `Authorization: Bearer`, поскольку `sb_publishable_*` и `sb_secret_*` не являются JWT.

## 2. Настроить сайт для Supabase

Откройте `js/supabase-config.js` и заполните два поля:

```js
const SUPABASE_CONFIG = {
  url: 'https://ВАШ_PROJECT_REF.supabase.co',
  publishableKey: 'sb_publishable_ВАШ_ПУБЛИЧНЫЙ_КЛЮЧ'
};
```

Публичный ключ предназначен для браузера. **Не вставляйте** `service_role`, `sb_secret` или пароль базы данных в этот файл. Для REST API новый `sb_publishable_...` отправляется в заголовке `apikey`. После этого закоммитьте изменения в GitHub.

Если Supabase не настроен или временно недоступен, приложение попробует загрузить список непосредственно из Genshin API.

## 3. Добавить секреты для автоматического обновления

В Supabase откройте **Project Settings → API Keys** и скопируйте серверный **Secret key** (`sb_secret_...`). Он предназначен для backend-задач и обходит RLS. Для старых проектов допускается legacy `service_role` JWT-ключ. Используйте только один из этих ключей; он не должен попадать в браузер.

В GitHub откройте репозиторий → **Settings → Secrets and variables → Actions → New repository secret**. Создайте два секрета:

| Имя секрета | Значение |
|---|---|
| `SUPABASE_URL` | Project URL, например `https://xxxxx.supabase.co` |
| `SUPABASE_SECRET_KEY` | Серверный `sb_secret_...` ключ Supabase (или legacy `service_role`) |

Не публикуйте значения секретов и не добавляйте их в код или коммиты.

## 4. Автоматическое обновление каталога

В репозитории есть workflow:

`.github/workflows/sync-genshin-catalog.yml`

Он запускается ежедневно в **06:23 UTC**, а также вручную:

1. GitHub → вкладка **Actions**.
2. Выберите **Sync Genshin character catalog**.
3. Нажмите **Run workflow**.

Выполняется один запрос к источнику, проверяется корректность ответа и количество записей. Если источник вернул подозрительно мало персонажей или вернул ошибку, существующий каталог не перезаписывается. При успешном ответе JSON-снимок целиком обновляется в Supabase.

Планировщик GitHub Actions работает по расписанию с возможными задержками. Для публичных репозиториев GitHub может отключить расписание после 60 дней без активности репозитория; workflow остаётся доступен для ручного запуска. Подробности — в [документации GitHub Actions](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows).

## 5. Опубликовать на GitHub Pages

В проект уже добавлен workflow `.github/workflows/deploy-pages.yml`.

1. Загрузите файлы проекта в репозиторий GitHub, основная ветка должна называться `main`.
2. Откройте **Settings → Pages**.
3. В разделе **Build and deployment → Source** выберите **GitHub Actions**.
4. После push в `main` сайт автоматически развернётся. Адрес будет показан в **Settings → Pages** и в результате workflow Deploy static site to GitHub Pages.

## 6. Локальный запуск

Можно открыть `index.html` напрямую, но для корректных сетевых запросов удобнее запустить статический сервер:

```bash
python -m http.server 8000
```

Затем откройте `http://localhost:8000`.

## 7. Изображения и водяной знак

В `js/data.js` находятся:

- `CHARACTER_OVERRIDES` — ссылки на портреты и фоны персонажей;
- `MATERIAL_IMAGE_OVERRIDES` — ссылки на иконки материалов;
- `APP_CONFIG.defaultWatermark` — ник/водяной знак по умолчанию.

Изображения также можно вставлять через поля в интерфейсе. Введённые настройки хранятся в `localStorage` конкретного браузера.

## 8. Состав проекта

```text
genshin-card-generator/
├── .github/workflows/
│   ├── deploy-pages.yml
│   └── sync-genshin-catalog.yml
├── assets/
│   ├── characters/
│   └── materials/
├── css/style.css
├── js/
│   ├── app.js
│   ├── data.js
│   ├── supabase-config.js
│   └── supabase-client.js
├── scripts/sync-catalog.mjs
├── supabase/schema.sql
├── index.html
└── README.md
```

## Важные ограничения и безопасность

- Supabase Free на текущей странице тарифов указан как $0, с базой 500 MB и лимитом 5 GB исходящего трафика; бесплатные проекты могут приостанавливаться после недели бездействия. Ежедневная GitHub-синхронизация помогает поддерживать активность, но не отменяет лимиты тарифа. Проверяйте актуальные условия на [странице тарифов Supabase](https://supabase.com/pricing).
- GitHub Actions расписание не является гарантированным запуском ровно в указанную минуту.
- Каталог обновляется из стороннего неофициального API. Если upstream API перестанет работать, каталог останется на последней успешной версии, но сам планировщик материалов может временно быть недоступен.
- Расчёт ресурсов по-прежнему зависит от `/planner/plan` стороннего API. Supabase здесь кэширует каталог персонажей, а не становится источником истинных рецептов/количеств.
- Неофициальный фанатский проект, не связан с HoYoverse. Права на игру, персонажей и визуальные материалы принадлежат правообладателям.
