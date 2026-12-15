# AurumAscend — источники и импорт изображений

## Разделение источников

Чтобы не скачивать дубликаты и не зависеть от одного каталога, используем источники по назначению:

| Источник | Что берём |
|---|---|
| Skowt | Полнофигурные арты персонажей, портреты и варианты без фона |
| GachaBase | Иконки материалов возвышения и талантов, редкость, названия и данные калькулятора |
| Локальные переопределения | Только отсутствующие или спорные изображения, после ручной проверки |

Skowt не используем как основной каталог материалов. GachaBase уже является источником для материалов в `scripts/sync-catalog.mjs`: сборщик открывает Upgrade Materials, собирает иконки и варианты редкости, затем кеширует найденные изображения в Supabase Storage. После успешной синхронизации workflow переносит эти записи в нормализованные таблицы AurumAssetManager.

## Арты персонажей Skowt

В подготовленном архиве `aurumascend-character-art-ready.zip` находятся 138 WebP-изображений — по одному на каждую запись персонажа в текущем `aa_characters`.

При выборе изображения применён порядок:
1. `Portrait` — прозрачный полнофигурный арт;
2. `No Background` — вырезанный персонаж без фона;
3. отдельный полнофигурный арт;
4. Wish Splash Art — только если для персонажа не нашлось предыдущих вариантов.

Изображения приведены к WebP с максимальной стороной 1400 px, альфа-канал сохранён. Основные пути:
```text
characters/furina/splash-art.webp
characters/raiden/splash-art.webp
characters/aino/splash-art.webp
```

Архив содержит `manifest.csv` с исходным именем, типом выбранного изображения, размерами и контрольной суммой.

### Загрузка архива в Supabase

Используй загрузчик из репозитория. Он сам отправит WebP-файлы в Storage `aurum-assets` и добавит строки в `public.aa_assets`.

PowerShell:
```powershell
$env:SUPABASE_URL = "https://wbovmojglwjwfabejpxg.supabase.co"
$env:SUPABASE_SECRET_KEY = "sb_secret_..."
python scripts/upload-asset-archive.py .\aurumascend-character-art-ready.zip --dry-run
python scripts/upload-asset-archive.py .\aurumascend-character-art-ready.zip
```

macOS / Linux:
```bash
export SUPABASE_URL="https://wbovmojglwjwfabejpxg.supabase.co"
export SUPABASE_SECRET_KEY="sb_secret_..."
python3 scripts/upload-asset-archive.py ./aurumascend-character-art-ready.zip --dry-run
python3 scripts/upload-asset-archive.py ./aurumascend-character-art-ready.zip
```

Вместо `sb_secret_...` подставь собственный серверный ключ Supabase. Не присылай его в чат и не добавляй в `js/supabase-config.js` или GitHub-файлы. Для архива с WebP не нужны сторонние Python-библиотеки.

Сначала запусти `--dry-run`: он проверит ZIP и покажет число файлов. Обычный запуск загрузит файлы и зарегистрирует их в `aa_assets`. Повторный запуск безопасен: используется upsert.

## Именные карточки дружбы и элементы

Дополнительный подготовленный архив `aurumascend-elements-namecards-ready.zip` содержит 127 WebP-файлов:
- 120 фоновых изображений именных карточек дружбы для персонажей, чьи карточки присутствуют в ZIP;
- 7 иконок стихий: Anemo, Cryo, Dendro, Electro, Geo, Hydro, Pyro.

Основные пути:
```text
characters/furina/namecard-background.webp
characters/raiden/namecard-background.webp
elements/hydro.webp
elements/pyro.webp
```

Скопируй ZIP в ту же локальную папку, где находится `upload-asset-archive.py`, и запусти сначала проверку, затем обычную загрузку:
```powershell
py .\\upload-asset-archive.py .\\aurumascend-elements-namecards-ready.zip --dry-run
py .\\upload-asset-archive.py .\\aurumascend-elements-namecards-ready.zip
```

Загрузчик сам создаст записи:
- `character / namecard-background` — фон карточки дружбы, используемый позади персонажа в предпросмотре и PNG;
- `element / icon` — иконка стихии для панели фильтра и эмблемы на карточке.

В этом архиве 120 namecard-фонов, а не 138: для части персонажей исходных карточек нет. Для таких записей сайт оставляет штатный декоративный фон и символ стихии. Перед загрузкой можно выполнить `--dry-run`: ожидается `Validated 127 image files`.

В исходных ZIP сохранены NOTICE-файлы. Эти игровые материалы предназначены для личного некоммерческого фан-использования в рамках применимых правил правообладателя; не используйте их коммерчески без разрешения.

## Иконки предметов Skowt для карточек материалов

Категория [Genshin Impact Items на Skowt](https://skowt.cc/games/genshin-impact/items) содержит сотни файлов. Скачай её через **Sign in → Download All**; загрузка файлов на Skowt требует авторизации. В ZIP ожидаются пути вида `genshin-impact/items/Название предмета · Genshin Impact.png`.

Подготовка ZIP к структуре AurumAscend:
```powershell
py .\\prepare-skowt-items.py .\\genshin-impact-items.zip -o .\\aurumascend-items-ready.zip
```

Скрипт:
- берёт изображения только из папки `items`;
- убирает суффикс `· Genshin Impact` и технические дубликаты `-2`, `-3`;
- создаёт ключи по тому же правилу slug, что использует `js/app.js`;
- если в архиве есть дубликаты одного ключа, оставляет крупнейший файл;
- сохраняет `manifest.csv` и исходный `NOTICE.txt`, если он был в ZIP.

Проверка и загрузка:
```powershell
py .\\upload-asset-archive.py .\\aurumascend-items-ready.zip --dry-run --source skowt-items
py .\\upload-asset-archive.py .\\aurumascend-items-ready.zip --source skowt-items
```

Загрузчик регистрирует каждый файл как `owner_type=material`, `asset_type=icon` в `aa_assets`, а URL сохраняет в публичном Storage `aurum-assets`. В интерфейсе `materialAsset()` сопоставляет эти ключи с `item.key` и названием предмета из расчёта; поэтому лишние предметы из общей категории не попадут в план, если они не используются калькулятором.

Для этой команды нужен тот же локальный `SUPABASE_URL` и `SUPABASE_SECRET_KEY`, что и для загрузки артов персонажей. Не вставляй ключ в GitHub или в файлы сайта. Уведомление `NOTICE.txt` нужно сохранить; правила использования игровых файлов смотри в карточках Skowt и в условиях правообладателя.

## Изображения материалов и талантов из GachaBase

Открой GitHub → Actions → **Sync Genshin character catalog** → **Run workflow**.

Workflow:
1. Получает каталог персонажей.
2. Открывает GachaBase BETA через Playwright.
3. Собирает картинки из Upgrade Materials и их редкость по фильтрам.
4. Загружает найденные изображения в `aurum-assets`.
5. При успешной синхронизации запускает `scripts/aurum-asset-manager/import-legacy.mjs`, который переносит персонажей, материалы, связи и зарегистрированные изображения в `aa_*`.

Для workflow нужны GitHub Actions secrets:
- `SUPABASE_URL`
- `SUPABASE_SECRET_KEY` — серверный ключ Supabase.

Сборщик намеренно проверяет минимальное число найденных портретов и иконок материалов. При неудачной загрузке он завершится с ошибкой и не заменит рабочий legacy-каталог неполным снимком. Открой лог Actions и проверь строки `Проверка медиа` и `Медиа-каталог Supabase Storage`.

## Сопоставление на сайте

Фронтенд читает `aa_assets`:
- `character / splash-art` — полнофигурное изображение, центрируется и показывается через `object-fit: contain`;
- `character / skill-normal`, `skill-elemental`, `skill-burst` — иконки трёх активных талантов, если источник их предоставит;
- `material / icon` — иконка материала в блоках возвышения и талантов;
- `element / icon` — изображение стихии за персонажем. Если отдельного файла нет, сайт показывает стилизованный символ стихии.

## Права и атрибуция

В исходном архиве Skowt находится `NOTICE.txt`: изображения принадлежат COGNOSPHERE/соответствующим правообладателям, а указанный режим использования — личный некоммерческий фанатский контент по правилам издателя. Сохраняй атрибуцию Skowt и авторов фан-арта. Не используй изображения коммерчески без разрешения правообладателя.

Справка источников:
- https://skowt.cc/faq
- https://skowt.cc/games/genshin-impact/splash-art
- https://gi.gachabase.net/inventory/upgrade-materials/beta?lang=en
- https://gi.gachabase.net/characters/beta?lang=en
