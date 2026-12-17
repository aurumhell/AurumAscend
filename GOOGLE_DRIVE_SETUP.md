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

**Не добавляйте Client Secret, refresh token или access token в репозиторий.** Client ID допустимо хранить в публичном JavaScript. Кнопка запрашивает только область `drive.file`: сайт создаёт и обновляет свой файл резервной копии, а не получает общий доступ ко всему содержимому вашего Диска.

## Как это работает

- При нажатии Google открывает окно входа и запрашивает разрешение на сохранение файла.
- В корне Google Drive создаётся `AurumAscend-Wish-History-UIGF-v4.2.json`.
- При следующих сохранениях приложение обновляет этот же файл, если он ещё доступен приложению.
- Access token используется только в памяти текущей вкладки и не записывается в localStorage или IndexedDB.
- Кнопка скачивания UIGF остаётся доступной как локальная резервная копия.
