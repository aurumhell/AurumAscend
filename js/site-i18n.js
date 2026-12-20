(() => {
  'use strict';

  // Site-wide translation fallback for pages that have their own legacy renderers.
  // The shared i18n JSON remains the source of truth for the common UI dictionary.
  const EXTRA = [
    ["AurumAscend — Аккаунт","AurumAscend — Account"],
    ["Аккаунт — AurumAscend","Account — AurumAscend"],
    ["Твой Тейват","Your Teyvat"],
    ["с тобой","with you"],
    ["Войти","Sign in"],
    ["Создать аккаунт","Create account"],
    ["Вход в AurumAscend","Sign in to AurumAscend"],
    ["Имя в AurumAscend","Display name"],
    ["Получить код","Get code"],
    ["Получить код для входа","Get sign-in code"],
    ["Отправить код для регистрации","Send sign-up code"],
    ["Проверь почту","Check your email"],
    ["Введи шестизначный код из письма.","Enter the six-digit code from the email."],
    ["Код из письма","Email code"],
    ["Подтвердить код","Verify code"],
    ["Отправить код повторно","Resend code"],
    ["Изменить почту","Change email"],
    ["Ты вошёл в AurumAscend","You are signed in to AurumAscend"],
    ["Коллекция и цели синхронизируются с твоим аккаунтом, когда есть интернет. Локальная копия остаётся на устройстве для офлайн-доступа.","Your collection and goals sync with your account when you are online. A local copy stays on this device for offline access."],
    ["Открыть «Мой Тейват»","Open My Teyvat"],
    ["Выйти","Sign out"],
    ["Перейти к планировщику без входа","Continue to the planner without signing in"],
    ["Установить приложение","Install app"],
    ["Проверяем сессию…","Checking session…"],
    ["Сервис авторизации недоступен. Обнови страницу и попробуй снова.","The sign-in service is unavailable. Refresh the page and try again."],
    ["Не удалось загрузить модуль авторизации. Проверь соединение и обнови страницу.","Could not load the sign-in module. Check your connection and refresh the page."],
    ["Введи адрес электронной почты.","Enter your email address."],
    ["Имя должно быть не длиннее 60 символов.","The name must be 60 characters or fewer."],
    ["Отправляем код для регистрации…","Sending your sign-up code…"],
    ["Отправляем код для входа…","Sending your sign-in code…"],
    ["Не удалось отправить код. Попробуй позже.","Could not send the code. Try again later."],
    ["Код отправлен. Проверь входящие и папку «Спам».","Code sent. Check your inbox and spam folder."],
    ["Повторить через ","Try again in "],
    [" с"," s"],
    ["Сначала запроси код на электронную почту.","Request an email code first."],
    ["Введи все 6 цифр из письма.","Enter all 6 digits from the email."],
    ["Проверяем код…","Verifying code…"],
    ["Код принят, но сессию создать не удалось. Попробуй войти ещё раз.","The code was accepted, but a session could not be created. Please sign in again."],
    ["Код неверный или срок его действия истёк. Запроси новый код.","The code is incorrect or has expired. Request a new code."],
    ["Не удалось отправить новый код.","Could not send a new code."],
    ["Аккаунт подтверждён","Account verified"],
    ["Ты вышел из аккаунта.","You have signed out."],
    ["Не удалось выйти из аккаунта.","Could not sign out."],
    ["Не удалось проверить сессию. Обнови страницу.","Could not check the session. Refresh the page."],
    ["Не удалось загрузить Supabase Auth. Проверь соединение или настройки подключения.","Could not load Supabase Auth. Check your connection or configuration."],
    ["Не удалось открыть аккаунт. Обнови страницу.","Could not open the account page. Refresh the page."],

    ["История круток — AurumAscend","Wish History — AurumAscend"],
    ["AURUMASCEND · ИНСТРУМЕНТ","AURUMASCEND · TOOL"],
    ["История","History"],
    ["круток","pulls"],
    ["Сохраняй историю молитв, считай пити, отслеживай гарантии и выпадения 5★, сравнивай свою удачу по фактической истории.","Save your Wish history, track pity and guarantees, review 5-star drops, and explore statistics based on your actual pulls."],
    ["ИСТОРИЯ ХРАНИТСЯ ЛОКАЛЬНО · БЕЗ АККАУНТА","HISTORY STORED LOCALLY · NO ACCOUNT REQUIRED"],
    ["Импорт и резервная копия","Import and backup"],
    ["Крутки","Wishes"],
    ["Автоматический импорт","Automatic import"],
    ["Вставь временную ссылку истории молитв из игры. AurumAscend запросит доступные страницы по всем типам баннеров, объединит новые записи со старой историей и пересчитает статистику. Повторный импорт добавляет только отсутствующие крутки.","Paste the temporary Wish History URL from the game. AurumAscend will request the available pages for each banner type, merge new records with your saved history, and recalculate your statistics. Re-importing adds only pulls that are not already saved."],
    ["Игровой сервер","Game server"],
    ["Европа","Europe"],
    ["Америка","America"],
    ["Азия","Asia"],
    ["Китай","China"],
    ["Временная ссылка истории молитв","Temporary Wish History URL"],
    ["Импортировать историю из HoYoverse","Import history from HoYoverse"],
    ["Остановить","Stop"],
    ["Подготовка запроса…","Preparing request…"],
    ["Временный ключ используется только для обращения к HoYoverse во время импорта и нигде не сохраняется. Сама история остаётся в этом браузере.","The temporary key is used only to request data from HoYoverse during import and is not stored. Your history stays in this browser."],
    ["Как получить ссылку истории на Windows (PC)?","How to get your Wish History URL on Windows (PC)"],
    ["Запусти Genshin Impact под нужным аккаунтом. Если аккаунтов несколько — перезапусти игру и войди в нужный.","Launch Genshin Impact with the account you want to import. If you use multiple accounts, restart the game and sign in to the correct one."],
    ["Открой меню молитв → «История» и дождись, пока список полностью загрузится.","Open the Wish menu → History and wait for the list to finish loading."],
    ["Открой PowerShell и выполни команду ниже. Она запускает скрипт извлечения временной ссылки из кеша игры.","Open PowerShell and run the command below. It downloads and runs the helper that extracts the temporary URL from the game cache."],
    ["Скопируй полученную ссылку, вернись сюда и вставь её в поле выше.","Copy the URL, return to this page, and paste it into the field above."],
    ["Скопировать команду","Copy command"],
    ["Команда скачивает открытый","The command downloads the open-source"],
    ["скрипт AurumAscend","AurumAscend script"],
    ["из репозитория и запускает его в текущем окне. Перед первым запуском можешь открыть и проверить исходный файл. Скрипт читает лог и кеш игры в режиме только чтения, проверяет временную ссылку запросом к HoYoverse, копирует её в буфер обмена и не запрашивает права администратора.","from the repository and runs it in the current window. You can inspect the source before the first run. The script reads the game log and cache without modifying them, validates the temporary URL with HoYoverse, copies it to your clipboard, and does not require administrator privileges."],
    ["Для Android и iOS способы получения URL отличаются. Смотри","The steps for Android and iOS are different. See the"],
    ["инструкцию Paimon.moe","Paimon.moe instructions"],
    ["; сама ссылка истории одинакова для одного аккаунта на разных устройствах.","; the Wish History URL is the same for the same account across devices."],
    ["Важно: ссылка содержит временный ключ доступа только для чтения и обычно действует около суток. HoYoverse API отдаёт только тот период, который ещё доступен в игре (в течение ограниченного срока). AurumAscend сохраняет уже полученные крутки, чтобы они не исчезали после удаления старых страниц на стороне игры. История не обновляется сама в фоне — для новых круток повтори импорт.","Important: the URL contains a temporary read-only access key and usually remains valid for about a day. The HoYoverse API only returns the period still available in the game. AurumAscend saves imported pulls locally so they remain available after older pages expire on HoYoverse's side. History is not refreshed in the background; import again to add new pulls."],
    ["Импорт файла или резервной копии","Import a file or backup"],
    ["Перетащи файл сюда","Drop a file here"],
    ["или нажми, чтобы выбрать на устройстве","or click to choose a file from your device"],
    ["Поддерживаются Paimon.moe JSON, UIGF JSON v3/v4, JSON API/AurumAscend, полная копия AurumAscend JSON, XLSX, XLS и CSV · обработка в браузере","Supports Paimon.moe JSON, UIGF JSON v3/v4, AurumAscend JSON/API, full AurumAscend backups, XLSX, XLS, and CSV · processed in your browser"],
    ["Выбери аккаунт из экспорта","Choose an account from the export"],
    ["В одном JSON Paimon.moe может быть несколько UID. Выбери один — его записи будут объединены с локальной историей только этого UID.","A Paimon.moe JSON file can contain multiple UIDs. Choose one UID; only its records will be merged into that account's local history."],
    ["Игровой аккаунт","Game account"],
    ["Импортировать выбранный UID","Import selected UID"],
    ["Отмена","Cancel"],
    ["Переносишь историю из Paimon.moe? Открой","Moving your history from Paimon.moe? Open"],
    [", затем загрузи полученный JSON сюда. Если в нём несколько UID, можно выбрать нужный отдельно. Файл обрабатывается в этом браузере.",", then upload the JSON file here. If it contains multiple UIDs, you can choose the one you need. The file is processed in this browser."],
    ["ИЛИ ВСТАВЬ JSON","OR PASTE JSON"],
    ["Данные истории","History data"],
    ["Добавить записи","Add records"],
    ["Очистить","Clear"],
    ["Файлы разбираются локально. Импорт объединяется с сохранённой историей, а дубликаты удаляются; можно скачать UIGF JSON для других сервисов или полную копию AurumAscend JSON.","Files are parsed locally. Imported records are merged with your saved history and duplicates are removed. You can download a UIGF JSON for other services or a full AurumAscend JSON backup."],
    ["Скачать JSON (UIGF 4.2) ↓","Download JSON (UIGF 4.2) ↓"],
    ["Скачать JSON AurumAscend ↓","Download AurumAscend JSON ↓"],
    ["Сохранить в Google Drive","Save to Google Drive"],
    ["Очистить локальную историю","Clear local history"],
    ["При каждом сохранении Google предлагает выбрать аккаунт. Файл UIGF 4.2 с UID и записями молитв отправляется напрямую в выбранный тобой Google Drive и обновляется только в этом аккаунте. Приложение использует разрешение","Google asks you to choose an account each time you save. A UIGF 4.2 file containing your UID and Wish records is sent directly to the selected Google Drive and updated only in that account. The app uses the permission"],
    ["только для своего файла; OAuth-токен остаётся в памяти вкладки и не отправляется на сервер AurumAscend.","only for its own backup file; the OAuth token stays in the browser tab's memory and is not sent to AurumAscend servers."],
    ["Подробнее — политика конфиденциальности","Learn more — Privacy Policy"],
    ["Инструкция по подключению","Setup instructions"],
    ["Моя история молитв","My Wish History"],
    ["Всего круток","Total pulls"],
    ["в сохранённой истории","in saved history"],
    ["Выпадения 5★","5-star drops"],
    ["Выпадения 4★","4-star drops"],
    ["Среднее пити до 5★","Average pity to a 5-star"],
    ["по всей сохранённой истории","across all saved history"],
    ["Текущее пити и гарантии","Current pity and guarantees"],
    ["301 + 400 имеют общий счётчик","301 + 400 share a pity counter"],
    ["«Текущее пити» — количество круток после последнего выпадения 5★ в этом типе молитвы. Счётчик 4★ сбрасывается при выпадении любого предмета 4★ или выше. Значение с «~» приблизительное: доступная история могла начаться после предыдущего гаранта. Среднее и лучший/худший пити учитывают только интервалы, где начало подтверждено известным выпадением.","Current pity is the number of pulls since the last 5-star drop for that Wish type. The 4-star counter resets whenever a 4-star or higher item appears. A value marked “~” is an estimate because the available history may start after the previous drop. Average, best, and worst pity include only intervals whose start is confirmed by a known drop."],
    ["Выпадения по баннерам","Drops by banner"],
    ["Легендарные выпадения по типам баннеров","5-star drops by Wish type"],
    ["Сводная история 5★: оба ивентовых баннера объединены; оружейный и стандартный считаются отдельно.","Combined 5-star history: both Character Event Wishes are grouped together, while Weapon and Standard Wishes are shown separately."],
    ["Каждый баннер отдельно. Для ивентовых, оружейного и стандартного показаны только 5★; 4★ и 3★ остаются в полном журнале.","Each banner is shown separately. Event, weapon, and standard banners show only 5-star drops here; 4-star and 3-star drops remain in the full log."],
    ["0 выпадений","0 drops"],
    ["Показать ещё выпадения","Show more drops"],
    ["5★ · УДАЧА","5★ · LUCK"],
    ["Твои выпадения","Your drops"],
    ["Самое раннее 5★","Earliest 5-star"],
    ["Самое позднее 5★","Latest 5-star"],
    ["5★ на 100 круток","5-stars per 100 pulls"],
    ["Это фактическая статистика твоих записей, а не глобальный рейтинг игроков.","This is a summary of your own records, not a global player ranking."],
    ["Попадания персонажа в UP","Featured character hits"],
    ["UP 5★ персонажа","Featured 5-star characters"],
    ["Не-UP 5★ персонажа","Off-banner 5-star characters"],
    ["Доля попаданий","Featured hit rate"],
    ["Недостаточно данных для оценки текущего гаранта.","Not enough data to determine the current guarantee."],
    ["Результат определяется по архиву баннеров, если период и баннер удалось сопоставить.","The result is based on the banner archive when the date and banner can be matched."],
    ["Статистика и диаграммы","Statistics and charts"],
    ["Распределение редкости, типы молитв и пити по подтверждённым интервалам.","Rarity distribution, Wish types, and pity across confirmed intervals."],
    ["Редкость выпадений","Drop rarity"],
    ["Все записи","All records"],
    ["Крутки по типам молитв","Pulls by Wish type"],
    ["Доля от истории","Share of history"],
    ["На какой крутке выпадало 5★","Pull number of each 5-star drop"],
    ["0 точных интервалов","0 confirmed intervals"],
    ["Первое 5★ в неполной истории не учитывается: неизвестно, сколько круток было до начала сохранённых записей.","The first 5-star in an incomplete history is excluded because the number of pulls before the saved records is unknown."],
    ["История выпадений","Drop history"],
    ["0 записей","0 records"],
    ["Тип молитвы","Wish type"],
    ["Все баннеры","All banners"],
    ["Персонажи","Characters"],
    ["Оружие","Weapons"],
    ["Стандарт","Standard"],
    ["Новичок","Beginner"],
    ["Хроникальное / специальное","Chronicled / special"],
    ["Редкость","Rarity"],
    ["Любая редкость","Any rarity"],
    ["Только 5★","5-star only"],
    ["Только 4★","4-star only"],
    ["Только 3★","3-star only"],
    ["Поиск предмета","Search item"],
    ["Дата и время","Date and time"],
    ["Баннер","Banner"],
    ["Предмет","Item"],
    ["Страница 1","Page 1"],
    ["Показать ещё","Show more"],
    ["Пока нет сохранённых круток","No saved pulls yet"],
    ["Импортируй историю молитв или загрузи файл UIGF — здесь появятся карточки выпадений, статистика и полный журнал.","Import your Wish History or upload a UIGF file. Drop cards, statistics, and the full log will appear here."],
    ["Перейти к импорту","Go to import"],
    ["Твои данные под твоим контролем","Your data stays under your control"],
    ["История хранится в IndexedDB этого браузера на твоём устройстве. Paimon.moe JSON и оба формата резервной копии формируются и разбираются локально. Для распознавания названий загружаются только общие словари GitHub/UIGF — выбранный файл, UID и записи молитв им не отправляются. При автоимпорте HoYoverse серверная функция получает временную ссылку только для запроса истории и не сохраняет UID, выпадения или ссылку. Очистка данных браузера может удалить локальную базу — регулярно скачивай резервный JSON.","Your history is stored in this browser's IndexedDB on your device. Paimon.moe JSON and both backup formats are created and parsed locally. Only public GitHub/UIGF dictionaries are downloaded to resolve item names; your selected file, UID, and Wish records are not sent to them. During automatic import, the HoYoverse server function receives the temporary URL only to request history and does not store your UID, drops, or URL. Clearing browser data may erase the local database, so download a JSON backup regularly."],
    ["Стандарт UIGF 4.2 ↗","UIGF 4.2 standard ↗"],
    ["Выбрать файл истории молитв","Choose Wish History file"],
    ["Показать или скрыть ссылку","Show or hide URL"],
    ["Вставь полный URL, содержащий authkey…","Paste the full URL containing authkey…"],
    ['Вставь UIGF JSON или объект истории с полем "list" / "pulls"…','Paste a UIGF JSON or a Wish History object with a "list" / "pulls" field…'],
    ["Имя персонажа или оружия…","Character or weapon name…"],

    ["Похоже, Тейват подождёт","Looks like Teyvat can wait"],
    ["Интернет сейчас недоступен. Открой «Мой Тейват», чтобы посмотреть сохранённую коллекцию и продолжить менять локальные данные. Синхронизация возобновится после подключения.","The internet is unavailable. Open My Teyvat to view your saved collection and continue editing local data. Sync will resume when you reconnect."],
    ["Открыть «Мой Тейват»","Open My Teyvat"],
    ["На главную","Home"],

    ["Мой Тейват","My Teyvat"],
    ["Мой","My"],
    ["Тейват","Teyvat"],
    ["Отмечай полученных персонажей, записывай текущие уровни и планируй следующие цели. Изменения сохраняются на устройстве сразу, а после входа синхронизируются с аккаунтом.","Track your owned characters, record their current levels, and plan your next goals. Changes are saved on this device immediately and sync with your account after sign-in."],
    ["Войти / регистрация","Sign in / Register"],
    ["Загружаем локальный профиль…","Loading local profile…"],
    ["Синхронизировать","Sync"],
    ["Персонажей получено","Characters owned"],
    ["Персонажей в планах","Characters planned"],
    ["В процессе прокачки","Being upgraded"],
    ["В общем каталоге","In catalogue"],
    ["Моя коллекция","My collection"],
    ["Отметь персонажей, которые уже есть на аккаунте, и тех, кого планируешь получить.","Mark the characters you already own and those you plan to obtain."],
    ["Автоматический импорт персонажей","Automatic character import"],
    ["Загрузи ZIP из Genshin Characters Extractor или отдельный JSON/CSV. Также поддерживается GOOD v3 JSON. Уровни и созвездия будут перенесены автоматически. Если имена не распознаются, выбери English в HoYoLAB перед экспортом.","Upload a ZIP from Genshin Characters Extractor or a JSON/CSV file. GOOD v3 JSON is also supported. Levels and constellations will be imported automatically. If names are not recognized, select English in HoYoLAB before exporting."],
    ["Файл обрабатывается локально в браузере и не отправляется на сервер. Уже заполненные цели прокачки сохранятся.","The file is processed locally in your browser and is not sent to a server. Existing upgrade goals will be preserved."],
    ["Genshin Characters Extractor в Chrome Web Store ↗","Genshin Characters Extractor on the Chrome Web Store ↗"],
    ["Выбрать файл","Choose file"],
    ["Поддерживаются ZIP, JSON и CSV.","ZIP, JSON, and CSV are supported."],
    ["Добавить найденных персонажей","Add found characters"],
    ["Все персонажи","All characters"],
    ["Полученные","Owned"],
    ["В планах","Planned"],
    ["Загружаем каталог персонажей…","Loading character catalogue…"],
    ["Каталог загружается из AurumAscend. Для офлайн-просмотра каталог будет сохранён на устройстве после первого успешного открытия страницы с интернетом.","The catalogue is loaded from AurumAscend. It will be saved on this device for offline viewing after the page is first opened successfully online."],
    ["Цели и прокачка","Goals and progression"],
    ["Здесь собраны персонажи, которых ты хочешь получить или улучшить.","This section lists characters you want to obtain or upgrade."],
    ["Пока нет целей. Отметь персонажа в планах или задай ему целевой уровень.","No goals yet. Mark a character as planned or set a target level."],
    ["Экспортировать профиль","Export profile"],
    ["Настройки аккаунта","Account settings"],
    ["Офлайн-режим хранит последнюю открытую коллекцию и изменения на этом устройстве. Для синхронизации между браузером и будущим мобильным приложением войди в аккаунт и подключись к интернету. Не используй общий браузер без выхода из личного аккаунта.","Offline mode stores the latest opened collection and changes on this device. To sync between browsers and the future mobile app, sign in and connect to the internet. Do not use a shared browser without signing out of your personal account."],

    ["Основная навигация","Main navigation"],
    ["Разделы персонажа","Character sections"],
    ["← Каталог","← Catalogue"],
    ["← Все персонажи","← All characters"],
    ["Открываем досье персонажа…","Opening character profile…"],
    ["Обзор и навыки","Overview and abilities"],
    ["Сборка и экипировка","Build and equipment"],
    ["Отряды и синергия","Teams and synergy"],
    ["Материалы прокачки","Upgrade materials"],
    ["← К каталогу персонажей","← Character catalogue"],

    ["AurumAscend — независимый фанатский проект.","AurumAscend is an independent fan-made project."],
    ["Не связан с HoYoverse.","Not affiliated with HoYoverse."],
    ["Политика конфиденциальности / Privacy Policy","Privacy Policy"],
    ["Политика конфиденциальности","Privacy Policy"],
    ["ПОЛИТИКА КОНФИДЕНЦИАЛЬНОСТИ","PRIVACY POLICY"],
    ["Как мы обрабатываем данные","How we handle data"],
    ["Данные и локальное хранение","Data and local storage"],
    ["История молитв и временные ссылки","Wish History and temporary URLs"],
    ["Синхронизация и аккаунт","Sync and account"],
    ["Резервные копии Google Drive","Google Drive backups"],
    ["Твои права и удаление данных","Your rights and data deletion"],
    ["Связь","Contact"],
    ["Выбор языка раздела","Choose section language"],
    ["Мы отправили шестизначный код на ","We sent a six-digit code to "],
    [". Введи его здесь, чтобы ",". Enter it here to "],
    ["подтвердить почту и создать аккаунт.","verify your email and create your account."],
    ["войти в аккаунт.","sign in."],
    ["IndexedDB недоступна","IndexedDB is unavailable"],
    ["Не удалось открыть локальную базу.","Could not open the local database."],
    ["Локальная база занята другой вкладкой.","The local database is being used by another tab."],
    ["Ошибка чтения IndexedDB.","IndexedDB read error."],
    ["Ошибка записи IndexedDB.","IndexedDB write error."],
    ["Запись IndexedDB отменена.","The IndexedDB transaction was cancelled."],
    ["Ошибка очистки IndexedDB.","Could not clear IndexedDB."],
    ["Браузер не смог сохранить историю. Скачай резервную копию и освободи место.","The browser could not save your history. Download a backup and free up some storage space."],
    ["Ссылка выглядит некорректно. Вставь полный URL истории, а не только authkey.","The URL looks incomplete. Paste the full Wish History URL, not just the authkey."],
    ["Принимается только полная HTTPS-ссылка истории молитв.","Only a full HTTPS Wish History URL is accepted."],
    ["В ссылке не найден параметр authkey. Скопируй полный URL из истории игры.","The URL does not contain an authkey parameter. Copy the full URL from the in-game Wish History."],
    ["Не найдена публичная конфигурация Supabase. Обнови страницу после публикации.","The public Supabase configuration was not found. Refresh the page after the site is published."],
    ["Прокси импорта отклонил запрос. Проверь авторизацию и адрес сайта.","The import proxy rejected the request. Check the authorization and website address."],
    ["Временная ссылка истекла или больше не действует. Получи новую ссылку из игры.","The temporary URL has expired or is no longer valid. Get a new URL from the game."],
    ["Импорт остановлен.","Import stopped."],
    ["Импортировать историю из HoYoverse","Import history from HoYoverse"],
    ["Стандартная молитва","Standard Wish"],
    ["Молитва события персонажа I","Character Event Wish I"],
    ["Молитва события персонажа II","Character Event Wish II"],
    ["Молитва события оружия","Weapon Event Wish"],
    ["Хроникальное / специальное желание","Chronicled / Special Wish"],
    ["Вставь полную ссылку истории молитв из игры.","Paste the full Wish History URL from the game."],
    ["Импорт выполняется…","Importing…"],
    ["Подключение к HoYoverse…","Connecting to HoYoverse…"],
    ["Временная ссылка используется только для чтения истории и не сохраняется. Можно остановить импорт — уже сохранённые страницы останутся на месте.","The temporary URL is used only to read your history and is not stored. You can stop the import at any time; pages already saved will remain available."],
    ["HoYoverse не вернул ID последней записи для перехода к следующей странице.","HoYoverse did not return the last record ID needed to request the next page."],
    ["Импорт завершён","Import complete"],
    ["Новых записей нет — история уже актуальна.","No new records. Your history is already up to date."],
    ["Импорт завершён, но API не вернул записей для выбранного аккаунта.","Import finished, but the API returned no records for the selected account."],
    ["Не удалось получить историю от HoYoverse.","Could not retrieve Wish History from HoYoverse."],
    ["Не найдено записей с распознаваемыми датой и названием предмета.","No records with a recognizable date and item name were found."],
    ["В файле другой UID аккаунта. Скачай резервную копию текущей истории перед переключением аккаунта.","The file contains a different account UID. Download a backup of your current history before switching accounts."],
    ["После объединения не осталось корректных записей.","No valid records remained after merging."],
    ["Библиотека Excel не загрузилась. Используй JSON / CSV или проверь подключение.","The Excel library could not be loaded. Use JSON/CSV or check your connection."],
    ["Этот формат файла не поддерживается.","This file format is not supported."],
    ["Не удалось прочитать файл.","Could not read the file."],
    ["Сначала выбери файл или вставь JSON.","Choose a file or paste JSON first."],
    ["вставленного JSON","pasted JSON"],
    ["Не удалось разобрать JSON.","Could not parse JSON."],
    ["Ивентовый баннер персонажа ","Character Event Wish "],
    ["Ивентовый баннер оружия","Weapon Event Wish"],
    ["Стандартный баннер","Standard Wish"],
    ["Молитва новичка","Beginner's Wish"],
    ["Хроникальный / специальный баннер","Chronicled / Special Wish"],
    ["Баннер не определён","Banner not identified"],
    ["Не-UP","Off-banner"],
    ["ОРУЖИЕ","WEAPON"],
    ["ПЕРСОНАЖ","CHARACTER"],
    ["ПРЕДМЕТ","ITEM"],
    ["Дата","Date"],
    ["Крутка в пуле","Pull in pool"],
    ["Статус","Status"],
    ["Пока нет 5★ предметов на ивентовых, оружейном или стандартном баннере и нет редких выпадений в остальных пулах.","There are no 5-star drops on event, weapon, or standard banners yet, and no rare drops in the other pools."],
    ["Нет данных для диаграммы.","Not enough data for this chart."],
    ["среднее число круток до 5★","average pulls to a 5-star"],
    ["Среднее пити 5★: ","Average 5-star pity: "],
    ["5★ пити","5★ pity"],
    ["4★ пити","4★ pity"],
    ["Выпало 5★","5-star drops"],
    ["Обновлено: ","Updated: "],
    ["резервное хранилище браузера","browser fallback storage"],
    ["Не удалось загрузить справочники Paimon.moe. Подключись к интернету и повтори импорт.","Could not load the Paimon.moe dictionaries. Connect to the internet and try importing again."],
    ["Выбери аккаунт из файла.","Choose an account from the file."],
    ["В выбранном аккаунте не найдено корректных записей о молитвах.","No valid Wish records were found for the selected account."],
    ["Экспорт Paimon.moe распознан. Выбери UID и подтверди импорт. Содержимое файла остаётся в браузере.","Paimon.moe export detected. Choose a UID and confirm the import. The file contents stay in your browser."],
    ["Найден экспорт Paimon.moe. Загружаем общие справочники названий и ID…","Paimon.moe export detected. Loading public name and ID dictionaries…"],
    ["Импорт Paimon.moe завершён. Добавлено записей: ","Paimon.moe import complete. Records added: "],
    ["Не удалось импортировать аккаунт Paimon.moe.","Could not import the Paimon.moe account."],
    ["Резервная копия JSON (UIGF 4.2) скачана на устройство.","UIGF 4.2 JSON backup downloaded to your device."],
    ["Не удалось сформировать JSON-файл.","Could not create the JSON file."],
    ["Полная копия AurumAscend JSON скачана. В неё включены все сохранённые поля записей.","Full AurumAscend JSON backup downloaded. It includes all saved record fields."],
    ["Открыть файл на Google Drive","Open file in Google Drive"],
    ["Сначала импортируй или загрузи историю круток.","Import or upload your Wish History first."],
    ["Сохранение на Google Drive…","Saving to Google Drive…"],
    ["Подключение к Google и создание резервной копии…","Connecting to Google and creating a backup…"],
    ["Модуль Google Drive не загружен. Обнови страницу и повтори попытку.","The Google Drive module did not load. Refresh the page and try again."],
    ["Резервная копия UIGF 4.2 обновлена на Google Drive.","UIGF 4.2 backup updated in Google Drive."],
    ["Резервная копия UIGF 4.2 сохранена на Google Drive.","UIGF 4.2 backup saved to Google Drive."],
    ["Не удалось сохранить резервную копию на Google Drive.","Could not save the backup to Google Drive."],
    ["Удалить всю сохранённую историю круток из этого браузера? Сначала скачай резервную копию, если хочешь сохранить записи.","Delete all saved Wish History from this browser? Download a backup first if you want to keep your records."],
    ["История удалена из локального хранилища этого браузера.","History has been deleted from this browser's local storage."],
    ["Команда скопирована. Перед запуском ознакомься с исходником скрипта.","Command copied. Review the script source before running it."],
    ["Не удалось скопировать автоматически. Выдели команду вручную.","Automatic copy failed. Select and copy the command manually."],
    ["Импорт Paimon.moe отменён.","Paimon.moe import cancelled."],
    ["Поле ввода очищено.","Input field cleared."],
    ["Сохранённая история восстановлена. Новые записи можно добавить автоимпортом или файлом.","Saved history restored. Add new records using automatic import or a file."],
    ["Открой историю молитв в игре, получи временный URL и вставь его сюда.","Open Wish History in the game, get a temporary URL, and paste it here."],
    ["Не удалось загрузить локальную историю: ","Could not load local history: "]
  ];

  const PARTIAL = [
    ["Проверяю ","Checking "],
    [" · страница "," · page "],
    [" записей сохранено"," records saved"],
    ["Проверено: ","Checked: "],
    ["Добавлено ","Added "],
    [" новых записей."," new records."],
    [" Всего в архиве: "," Total in archive: "],
    [". Запрошено страниц: ",". Pages requested: "],
    ["Сохранено: ","Saved: "],
    [" записей. Можно продолжить новым импортом."," records. You can continue with another import."],
    ["Уже сохранённые записи не потеряны.","Previously saved records have not been lost."],
    ["Не удалось получить страницу истории (HTTP ","Could not retrieve a history page (HTTP "],
    ["HoYoverse вернул код ошибки ","HoYoverse returned error code "],
    [" записей из «"," records from “"],
    ["». Всего сохранено: ","”. Total saved: "],
    [". Пропущено строк: ",". Rows skipped: "],
    ["легендарных / редких выпадений","legendary / rare drops"],
    [" выпадений"," drops"],
    ["5 звёзд: ","5 stars: "],
    ["4 звезды: ","4 stars: "],
    ["3 звезды и другие: ","3 stars and other: "],
    [" точных интервалов"," confirmed intervals"],
    ["% от всех круток","% of all pulls"],
    ["среднее число круток до 5★","average pulls to a 5-star"],
    [" · резервное хранилище браузера"," · browser fallback storage"],
    [" · UID "," · UID "],
    ["Ссылка принадлежит UID ","The URL belongs to UID "],
    [", а в локальной базе сохранён другой аккаунт (",", but the local database contains a different account ("],
    ["). Сначала экспортируй и очисти историю или используй ссылку нужного аккаунта.","). Export and clear the history first, or use a URL for the correct account."],
    ["Достигнут защитный предел страниц для «","The safety page limit was reached for “"],
    ["». Импорт остановлен; уже полученная история сохранена.","”. Import stopped; the history already retrieved has been saved."],
    ["Импорт остановлен. Сохранено: ","Import stopped. Saved: "],
    [" Уже сохранённые записи не потеряны."," Previously saved records have not been lost."],
    [" новых записей из «"," new records from “"],
    ["круток","pulls"],
    ["круток сохранено","pulls saved"],
    ["Показано ","Showing "],
    [" из "," of "],
    [" записей"," records"],
    [" · UID выбран"," · selected UID "]
  ];

  const PAGE_META = {
    account: {
      title: ["Аккаунт — AurumAscend","Account — AurumAscend"],
      description: ["Создай аккаунт AurumAscend, чтобы синхронизировать свой Тейват между устройствами.","Create an AurumAscend account to sync your Teyvat collection across devices."]
    },
    "wish-history": {
      title: ["История круток — AurumAscend","Wish History — AurumAscend"],
      description: ["Импортируй историю молитв Genshin Impact, отслеживай пити и сохраняй резервные копии локально или в Google Drive.","Import your Genshin Impact Wish History, track pity, and keep local or Google Drive backups."]
    },
    "my-teyvat": {
      title: ["Мой Тейват — AurumAscend","My Teyvat — AurumAscend"],
      description: ["Личная коллекция персонажей Genshin Impact, цели и план прокачки.","Your Genshin Impact character collection, goals, and upgrade plans."]
    },
    banners: {
      title: ["AurumAscend — Баннеры","AurumAscend — Banners"],
      description: ["Баннеры Genshin Impact версии 7.3 в AurumAscend.","Genshin Impact Version 7.3 event wishes in AurumAscend."]
    },
    "banner-studio": {
      title: ["AurumAscend — Конструктор баннеров","AurumAscend — Banner Studio"],
      description: ["Создай композицию из четырёх персонажей Genshin Impact, выбери оформление и скачай PNG.","Create a four-character Genshin Impact banner composition, choose a theme, and download a PNG."]
    },
    characters: {
      title: ["AurumAscend — Персонажи","AurumAscend — Character Archive"],
      description: ["Каталог персонажей Genshin Impact в AurumAscend: профили, навыки, сборки и отряды.","Genshin Impact character archive in AurumAscend: profiles, abilities, builds, and teams."]
    },
    "tier-list": {
      title: ["AurumAscend — Тир-лист персонажей","AurumAscend — Character Tier List"],
      description: ["Тир-лист персонажей Genshin Impact версии 7.3 по ролям и общему рейтингу.","Genshin Impact Version 7.3 character tier list by role and overall ranking."]
    },
    "character-detail": {
      title: ["AurumAscend — Персонаж и сборка","AurumAscend — Character profile and build"],
      description: ["Профили персонажей Genshin Impact, навыки, сборки, отряды и материалы прокачки.","Genshin Impact character profiles, abilities, builds, teams, and upgrade materials."]
    },
    "privacy-policy": {
      title: ["Политика конфиденциальности — AurumAscend","Privacy Policy — AurumAscend"],
      description: ["Политика конфиденциальности AurumAscend: хранение истории молитв, профиль и резервные копии Google Drive.","AurumAscend privacy policy: Wish History storage, user profiles, and Google Drive backups."]
    },
    offline: {
      title: ["Нет соединения — AurumAscend","Offline — AurumAscend"],
      description: ["Офлайн-режим AurumAscend: открой сохранённую коллекцию Тейвата и продолжай работу без интернета.","AurumAscend offline mode: open your saved Teyvat collection and continue working without an internet connection."]
    }
  };

  const sourceByNode = new WeakMap();
  const renderedByNode = new WeakMap();
  const attrState = new WeakMap();
  let language = readLanguage();
  let observer = null;
  let ruToEn = new Map();
  let enToRu = new Map();
  let replacementsRuToEn = [];
  let replacementsEnToRu = [];

  function readLanguage() {
    try { return localStorage.getItem('aurumascend-language') === 'en' ? 'en' : 'ru'; }
    catch { return 'ru'; }
  }

  function addPair(ru, en) {
    if (typeof ru !== 'string' || typeof en !== 'string' || !ru || !en || ru === en) return;
    if (!ruToEn.has(ru)) ruToEn.set(ru, en);
    if (!enToRu.has(en)) enToRu.set(en, ru);
  }

  function flatten(value, prefix = '', target = []) {
    if (!value || typeof value !== 'object') return target;
    for (const [key, child] of Object.entries(value)) {
      const path = prefix ? prefix + '.' + key : key;
      if (typeof child === 'string') target.push([path, child]);
      else if (child && typeof child === 'object' && !Array.isArray(child)) flatten(child, path, target);
    }
    return target;
  }

  async function loadPairs() {
    const [ruResponse, enResponse] = await Promise.all([
      fetch('i18n/ru.json', { cache: 'force-cache' }),
      fetch('i18n/en.json', { cache: 'force-cache' })
    ]);
    if (!ruResponse.ok || !enResponse.ok) throw new Error('Could not load site language dictionaries.');
    const [ru, en] = await Promise.all([ruResponse.json(), enResponse.json()]);
    for (const section of ['ui','elements','weapons','nations','categories','characters','materials','weaponStats','weaponCompatibleTypes']) {
      const ruValues = new Map(flatten(ru[section]).map(([key,value]) => [key,value]));
      const enValues = new Map(flatten(en[section]).map(([key,value]) => [key,value]));
      for (const [key,ruText] of ruValues) addPair(ruText, enValues.get(key));
    }
    EXTRA.forEach(([ruText,enText]) => addPair(ruText,enText));
    PARTIAL.forEach(([ruText,enText]) => addPair(ruText,enText));
    const explicitRuToEn = PARTIAL.filter(pair => Array.isArray(pair) && pair.length === 2);
    const explicitEnToRu = explicitRuToEn.map(([ruText,enText]) => [enText,ruText]);
    replacementsRuToEn = [
      ...[...ruToEn.entries()].filter(([from]) => from.length > 10),
      ...explicitRuToEn
    ].sort((a,b)=>b[0].length-a[0].length);
    replacementsEnToRu = [
      ...[...enToRu.entries()].filter(([from]) => from.length > 10),
      ...explicitEnToRu
    ].sort((a,b)=>b[0].length-a[0].length);
  }

  function translateFor(text, targetLanguage) {
    if (!text) return text;
    const direct = targetLanguage === 'en' ? ruToEn.get(text) : enToRu.get(text);
    if (direct) return direct;
    const leading = (text.match(/^\\s*/) || [''])[0];
    const trailing = (text.match(/\\s*$/) || [''])[0];
    const trimmed = text.trim();
    if (trimmed) {
      const exact = targetLanguage === 'en' ? ruToEn.get(trimmed) : enToRu.get(trimmed);
      if (exact) return leading + exact + trailing;
    }
    let result = text;
    const replacements = targetLanguage === 'en' ? replacementsRuToEn : replacementsEnToRu;
    for (const [from,to] of replacements) {
      if (result.includes(from)) result = result.split(from).join(to);
    }
    return result;
  }

  function translateText(text) {
    return translateFor(text, language);
  }

  function isWishHistoryHeadingNode(node) {
    return document.body?.dataset.page === 'wish-history' &&
      Boolean(node?.parentElement?.closest('h1'));
  }

  function wishHistoryHeadingVariant(source,targetLanguage) {
    const leading = (source.match(/^\\s*/) || [''])[0];
    const trailing = (source.match(/\\s*$/) || [''])[0];
    const word = source.trim();
    if (word === 'История') {
      return leading + (targetLanguage === 'en' ? 'Wish' : 'История') + String.fromCharCode(160);
    }
    if (word === 'круток' && targetLanguage === 'en') return leading + 'History' + trailing;
    return null;
  }

  function isKnownTranslationVariant(source,current,node) {
    if (isWishHistoryHeadingNode(node)) {
      return [
        source,
        wishHistoryHeadingVariant(source,'ru'),
        wishHistoryHeadingVariant(source,'en')
      ].includes(current);
    }
    return current === source ||
      current === translateFor(source,'ru') ||
      current === translateFor(source,'en');
  }

  function translateNodeText(source,node) {
    if (isWishHistoryHeadingNode(node)) {
      return wishHistoryHeadingVariant(source,language) ?? source;
    }
    return translateText(source);
  }

  function processTextNode(node) {
    if (!node || node.nodeType !== Node.TEXT_NODE) return;
    const parent = node.parentElement;
    if (!parent || /^(SCRIPT|STYLE|NOSCRIPT|CODE|PRE|TEXTAREA)$/i.test(parent.tagName)) return;
    if (parent.closest('[data-i18n], [data-i18n-placeholder], [data-i18n-title], [data-i18n-aria], [data-i18n-alt]')) return;
    const current = node.nodeValue;
    let source = sourceByNode.get(node);
    if (!source || (renderedByNode.get(node) !== current && !isKnownTranslationVariant(source,current,node))) {
      source = current;
      sourceByNode.set(node,source);
    }
    const translated = translateNodeText(source,node);
    renderedByNode.set(node,translated);
    if (translated !== current) node.nodeValue = translated;
  }

  function processAttribute(node, attribute) {
    if (node.hasAttribute('data-i18n-' + attribute)) return;
    const current = node.getAttribute(attribute);
    if (current === null) return;
    let state = attrState.get(node);
    if (!state) { state = new Map(); attrState.set(node,state); }
    let record = state.get(attribute);
    if (!record || (record.output !== current && !isKnownTranslationVariant(record.source,current))) {
      record = { source:current, output:current };
      state.set(attribute,record);
    }
    const translated = translateText(record.source);
    record.output = translated;
    if (translated !== current) node.setAttribute(attribute,translated);
  }

  function visit(root) {
    if (!root) return;
    if (root.nodeType === Node.TEXT_NODE) { processTextNode(root); return; }
    if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) return;
    const elements = root.nodeType === Node.ELEMENT_NODE
      ? [root, ...Array.from(root.querySelectorAll('*'))]
      : Array.from(document.querySelectorAll('body *'));
    for (const element of elements) {
      for (const attribute of ['placeholder','title','aria-label','alt']) processAttribute(element,attribute);
      if (element.matches?.('input[type="submit"],input[type="button"]')) processAttribute(element,'value');
    }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) processTextNode(node);
  }

  function syncPrivacyArticles() {
    if (document.body?.dataset.page !== 'privacy-policy') return;
    const russian = document.getElementById('russian');
    const english = document.getElementById('english');
    if (russian) russian.hidden = language !== 'ru';
    if (english) english.hidden = language !== 'en';
    document.querySelectorAll('.policy-language-links a').forEach(link => {
      link.setAttribute('aria-current',
        (language === 'ru' && link.hash === '#russian') || (language === 'en' && link.hash === '#english') ? 'true' : 'false');
    });
  }

  function syncDocumentMeta() {
    const page = document.body?.dataset.page || '';
    const meta = PAGE_META[page];
    document.documentElement.lang = language;
    if (meta) {
      document.title = meta.title[language === 'en' ? 1 : 0];
      const description = document.querySelector('meta[name="description"]');
      if (description) description.content = meta.description[language === 'en' ? 1 : 0];
    }
    syncPrivacyArticles();
  }

  function apply() {
    visit(document.body || document.documentElement);
    syncDocumentMeta();
  }

  function setLanguage(next, fromEvent = false) {
    language = next === 'en' ? 'en' : 'ru';
    try { localStorage.setItem('aurumascend-language',language); } catch {}
    apply();
    if (!fromEvent) {
      document.dispatchEvent(new CustomEvent('aurum-language-change',{detail:{language}}));
    }
  }

  document.addEventListener('aurum-language-change',event=>setLanguage(event.detail?.language,true));

  async function init() {
    await loadPairs();
    language = readLanguage();
    apply();
    if (document.body && !observer) {
      observer = new MutationObserver(records => {
        for (const record of records) {
          if (record.type === 'characterData') processTextNode(record.target);
          else if (record.type === 'childList') {
            record.addedNodes.forEach(visit);
          } else if (record.type === 'attributes' && record.target.nodeType === Node.ELEMENT_NODE) {
            processAttribute(record.target,record.attributeName);
          }
        }
        syncDocumentMeta();
      });
      observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['placeholder','title','aria-label','alt','value']});
    }
    document.querySelectorAll('.policy-language-links a').forEach(link=>{
      link.addEventListener('click',event=>{
        const next=link.hash==='#english'?'en':'ru';
        event.preventDefault();
        if (window.AurumI18n?.setLanguage) window.AurumI18n.setLanguage(next);
        else setLanguage(next);
      });
    });
    syncPrivacyArticles();
  }

  window.AurumSiteI18n = { ready: init(), apply, setLanguage, getLanguage:()=>language, translate:translateText };
  window.addEventListener('pageshow',()=>{ language=readLanguage(); apply(); });
})();
