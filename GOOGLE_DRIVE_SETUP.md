# Настройка сохранения истории AurumAscend в Google Drive

Кнопка «Сохранить в Google Drive» использует официальный Google Identity Services и Drive API. Для работы нужен OAuth Client ID владельца сайта. Это публичный идентификатор приложения, а не пароль или Client Secret.

## Одноразовая настройка Google Cloud

1. Откройте [Google Cloud Console](https://console.cloud.google.com/) и выберите или создайте проект для AurumAscend.
2. В **APIs & Services → Library** найдите **Google Drive API** и нажмите **Enable**.
3. Откройте **Google Auth Platform** и настройте экран согласия (бренд приложения и контакт разработчика). Для внешнего приложения в режиме Testing добавьте Google-аккаунт, с которого будете сохранять резервные копии, в список Test users.
4. В **APIs & Services → Credentials** нажмите **Create Credentials → OAuth client ID** и выберите тип **Web application**.
5. В **Authorized JavaScript origins** добавьте:
   - `https://aurumhell.github.io`
   - `http://localhost:8000` — только для локального тестирования, если нужно.
   Redirect URI для потока Google Identity Services не требуется.
6. Скопируйте значение **Client ID** (оно заканчивается на `.apps.googleusercontent.com`).
7. В репозитории откройте `js/google-drive-config.js` и вставьте Client ID в поле `clientId`:
   ```js
   window.AURUM_GOOGLE_DRIVE_CONFIG = {
     clientId: 'ВАШ_CLIENT_ID.apps.googleusercontent.com'
   };
   ```
8. Сохраните изменение и опубликуйте сайт.

**Не добавляйте Client Secret, refresh token или access token в репозиторий.** Client ID допустимо хранить в публичном JavaScript. Кнопка запрашивает только область `drive.file`: сайт создаёт и обновляет свой файл резервной копии, а не получает общий доступ ко всему содержимому вашего Диска. При каждом сохранении Google предлагает выбрать аккаунт; существующая копия ищется только среди файлов, владельцем которых является выбранный аккаунт. Общего аккаунта или серверного хранилища копий нет.

## Подтверждение сайта в Google Search Console

HTML-файл подтверждения Google уже находится в корне репозитория и включён в сборку GitHub Pages:

- Файл: `google8bf8b021d55e0a6a.html`
- Публичный адрес: `https://aurumhell.github.io/AurumAscend/google8bf8b021d55e0a6a.html`

В Google Search Console выберите тот же ресурс типа **URL prefix** — `https://aurumhell.github.io/AurumAscend/` — и метод подтверждения **HTML file**. После публикации откройте указанный выше адрес в браузере: страница должна содержать только строку подтверждения, которую выдал Google. Затем вернитесь в Search Console и нажмите **Verify / Подтвердить**.

Не удаляйте HTML-файл из корня сайта и не переименовывайте его после подтверждения: Google может периодически перепроверять наличие файла.

## Настройка страницы Branding перед публикацией OAuth

После публикации страницы политики откройте [Google Auth Platform → Branding](https://console.cloud.google.com/auth/branding) и укажите:

- **App name:** AurumAscend
- **User support email:** адрес, который вы регулярно проверяете (например, `pestnik9@gmail.com`, если он доступен в списке Google).
- **Application homepage:** `https://aurumhell.github.io/AurumAscend/`
- **Privacy policy:** `https://aurumhell.github.io/AurumAscend/privacy-policy.html`

Ссылка на эту политику должна быть добавлена и в поле Privacy policy на странице Branding, и оставаться доступной с главной страницы. Не указывайте фиктивный адрес или страницу, которая не описывает реальные практики обработки данных.

**Проверка домена:** актуальные требования Google OAuth предусматривают подтверждение владения доменом через Google Search Console. Для homepage, privacy policy и JavaScript origin должен использоваться домен, который вы можете подтвердить. `github.io` — общий домен GitHub Pages; Google может не принять его как домен, принадлежащий разработчику. Если Search Console не позволяет подтвердить `aurumhell.github.io`, понадобится собственный домен, подключённый в GitHub Pages. После перехода на собственный домен нужно будет обновить Authorized JavaScript origin в OAuth Client и разрешённый Origin в функции `supabase/functions/wish-history-proxy/index.ts`.

Google относит `drive.file` к несекретным разрешениям; оно уже используется приложением вместо широкого доступа ко всему Диску. Но публикация в Production, бренд-проверка и подтверждение домена — отдельные статусы Google. Наличие политики конфиденциальности само по себе не означает, что OAuth-приложение уже прошло проверку.

## Как это работает

- При нажатии Google открывает окно входа и запрашивает разрешение на сохранение файла.
- В корне Google Drive создаётся `AurumAscend-Wish-History-UIGF-v4.2.json`.
- При следующих сохранениях приложение обновляет этот же файл, если он ещё доступен приложению.
- Access token используется только в памяти текущей вкладки и не записывается в localStorage или IndexedDB.
- Кнопка скачивания UIGF остаётся доступной как локальная резервная копия.
