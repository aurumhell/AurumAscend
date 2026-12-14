# Полный исходный код Genshin Card Generator (GitHub Pages + Supabase)

> Справочник собран из текущих файлов проекта. Для запуска удобнее использовать ZIP-архив.

---

## `index.html`

```html
<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#101a3c">
  <meta name="description" content="Генератор карточек материалов прокачки персонажей Genshin Impact.">
  <title>Genshin — карточка прокачки</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=Oswald:wght@500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="css/style.css">
</head>
<body>
  <div class="ambient ambient-one"></div>
  <div class="ambient ambient-two"></div>

  <header class="topbar">
    <a class="brand" href="#top" aria-label="На главную">
      <span class="brand-mark">✦</span>
      <span>TEYVAT <b>ARCHIVE</b></span>
    </a>
    <div class="topbar-right">
      <span class="live-dot"></span>
      <span id="connection-label">Проверка базы…</span>
      <a class="source-link" href="https://gi.gachabase.net/characters/beta?lang=en" target="_blank" rel="noreferrer">База персонажей ↗</a>
    </div>
  </header>

  <main id="top" class="app-shell">
    <section class="intro">
      <p class="eyebrow">ПЛАНИРОВЩИК РЕСУРСОВ · GENSHIN IMPACT</p>
      <h1>КАРТОЧКА <span>ПРОКАЧКИ</span></h1>
      <p class="intro-copy">Собери красивую памятку для фарма: от первого уровня до полного возвышения и короны талантов.</p>
    </section>

    <div class="workspace">
      <aside class="settings-panel panel">
        <div class="panel-heading">
          <div>
            <p class="eyebrow">НАСТРОЙКА КАРТОЧКИ</p>
            <h2>Параметры персонажа</h2>
          </div>
          <span class="step-badge">01</span>
        </div>

        <label class="field-label" for="character-search">Поиск персонажа</label>
        <input id="character-search" class="text-input" type="search" placeholder="Например, Furina / Фурина" autocomplete="off">
        <label class="field-label" for="character-select">Персонаж</label>
        <select id="character-select" class="select-input">
          <option value="nahida">Nahida</option>
          <option value="furina">Furina</option>
          <option value="raiden">Raiden Shogun</option>
          <option value="xiao">Xiao</option>
        </select>
        <p class="field-hint" id="roster-hint">Список загружается из Supabase. Если база недоступна, используется резервный открытый API.</p>

        <div class="field-row">
          <div>
            <label class="field-label" for="character-name">Имя для расчёта</label>
            <input id="character-name" class="text-input" type="text" value="Nahida" placeholder="Имя персонажа">
          </div>
          <div>
            <label class="field-label" for="rarity">Редкость</label>
            <select id="rarity" class="select-input">
              <option value="5">5 ★</option>
              <option value="4">4 ★</option>
            </select>
          </div>
        </div>

        <div class="section-divider"><span>Уровень и прорыв</span></div>
        <div class="field-row">
          <div>
            <label class="field-label" for="level-from">С уровня</label>
            <select id="level-from" class="select-input">
              <option>1</option><option>20</option><option>40</option><option>50</option><option>60</option><option>70</option><option>80</option>
            </select>
          </div>
          <div>
            <label class="field-label" for="level-to">До уровня</label>
            <select id="level-to" class="select-input">
              <option>20</option><option>40</option><option>50</option><option>60</option><option>70</option><option>80</option><option selected>90</option>
            </select>
          </div>
        </div>
        <label class="check-line">
          <input id="from-ascended" type="checkbox">
          <span class="custom-check"></span>
          Текущий уровень уже прошёл прорыв (если стоит на границе 20/40/…)
        </label>
        <label class="check-line">
          <input id="to-ascended" type="checkbox" checked>
          <span class="custom-check"></span>
          Включить прорыв на целевом уровне, если он кратен 10
        </label>

        <div class="section-divider"><span>Уровни талантов</span></div>
        <div class="talent-grid">
          <div class="talent-field">
            <label class="field-label" for="talent-normal">Обычная атака</label>
            <div class="talent-pair"><span>1</span><select id="talent-normal" class="select-input talent-target"></select></div>
          </div>
          <div class="talent-field">
            <label class="field-label" for="talent-skill">Элементальный навык</label>
            <div class="talent-pair"><span>1</span><select id="talent-skill" class="select-input talent-target"></select></div>
          </div>
          <div class="talent-field">
            <label class="field-label" for="talent-burst">Взрыв стихии</label>
            <div class="talent-pair"><span>1</span><select id="talent-burst" class="select-input talent-target"></select></div>
          </div>
        </div>
        <div class="talent-quick-actions">
          <button type="button" class="text-button" data-talent-preset="6">Все до 6</button>
          <button type="button" class="text-button" data-talent-preset="8">Все до 8</button>
          <button type="button" class="text-button" data-talent-preset="10">Тройная корона</button>
        </div>

        <div class="section-divider"><span>Оформление</span></div>
        <label class="field-label" for="watermark">Водяной знак / ник</label>
        <input id="watermark" class="text-input" type="text" value="@YOUR_HANDLE" maxlength="32" placeholder="@your_handle">
        <div class="field-row">
          <div class="grow-field">
            <label class="field-label" for="character-image">Ссылка на изображение персонажа</label>
            <input id="character-image" class="text-input" type="url" placeholder="https://…/character.png">
          </div>
        </div>
        <div class="field-row">
          <div class="grow-field">
            <label class="field-label" for="background-image">Ссылка на фон карточки (необязательно)</label>
            <input id="background-image" class="text-input" type="url" placeholder="https://…/background.jpg">
          </div>
        </div>
        <div class="field-row">
          <div class="grow-field">
            <label class="field-label" for="accent-color">Цвет акцента</label>
            <select id="accent-color" class="select-input">
              <option value="auto">Авто по стихии</option>
              <option value="#7dd8ed">Лёд / бирюза</option>
              <option value="#b8a0f4">Аметист</option>
              <option value="#e8c783">Золото</option>
              <option value="#8bd2af">Изумруд</option>
              <option value="#f19a9a">Розовый</option>
            </select>
          </div>
        </div>

        <button id="generate-button" class="primary-button" type="button">
          <span>✦</span> Рассчитать материалы
        </button>
        <p id="status-message" class="status-message" role="status">Выбери персонажа и нажми «Рассчитать материалы».</p>
        <p class="tiny-note">Каталог хранится в Supabase, расчёты выполняются через открытый Genshin API. Сервер и регистрация пользователей не нужны.</p>
      </aside>

      <section class="preview-column">
        <div class="preview-toolbar">
          <div>
            <p class="eyebrow">ПРЕДПРОСМОТР</p>
            <h2>Твоя карточка</h2>
          </div>
          <div class="toolbar-actions">
            <button type="button" id="print-button" class="secondary-button" title="Печать или сохранение в PDF" disabled>↗ <span>Печать / PDF</span></button>
          </div>
        </div>

        <article id="poster" class="poster element-anemo" aria-live="polite">
          <div class="poster-frame"></div>
          <div class="poster-topline"><span>TEYVAT · CHARACTER GUIDE</span><span class="poster-stars">✦ ✧ ✦</span></div>
          <header class="poster-heading">
            <p>МАТЕРИАЛЫ</p>
            <p>ПРОКАЧИВАНИЯ</p>
          </header>
          <div class="poster-art" id="poster-art">
            <div class="art-glow"></div>
            <div class="art-placeholder" id="art-placeholder"><span>✧</span><b>GENSHIN IMPACT</b><small>Изображение персонажа появится здесь</small></div>
            <img id="poster-character-image" alt="Иллюстрация выбранного персонажа" hidden>
            <div class="art-vignette"></div>
            <div class="character-meta" id="character-meta">
              <span class="element-chip">✧ <b>НЕИЗВЕСТНО</b></span>
              <span class="weapon-chip">ОРУЖИЕ</span>
            </div>
          </div>
          <div class="poster-name-block">
            <p class="poster-kicker">ВОСХОЖДЕНИЕ · ТАЛАНТЫ · РЕСУРСЫ</p>
            <h2 id="poster-character-name">ВЫБЕРИ ПЕРСОНАЖА</h2>
            <p id="poster-character-subtitle">План прокачки до выбранных уровней</p>
          </div>

          <div class="poster-summary" id="poster-summary">
            <div class="summary-cell"><span>УРОВЕНЬ</span><b id="summary-level">1 → 90</b></div>
            <div class="summary-cell"><span>ТАЛАНТЫ</span><b id="summary-talents">1 / 1 / 1</b></div>
            <div class="summary-cell"><span>МОРА</span><b id="summary-mora">—</b></div>
          </div>

          <section class="materials-section">
            <div class="materials-heading"><span>✦</span><h3>ОБЩИЙ СПИСОК МАТЕРИАЛОВ</h3><span>✦</span></div>
            <div id="material-grid" class="material-grid">
              <div class="empty-materials">
                <span>◇</span>
                <b>Материалы появятся после расчёта</b>
                <small>Здесь будут сгруппированы самоцветы, книги, материалы боссов, ресурсы врагов и мора.</small>
              </div>
            </div>
          </section>

          <section class="steps-section" id="steps-section" hidden>
            <div class="materials-heading"><span>✦</span><h3>РАСЧЁТ ПО ЭТАПАМ</h3><span>✦</span></div>
            <div id="step-list" class="step-list"></div>
          </section>

          <footer class="poster-footer">
            <span>GENSHIN IMPACT · FARMING PLAN</span>
            <b id="poster-watermark">@YOUR_HANDLE</b>
          </footer>
        </article>

        <div class="preview-footnote"><span class="footnote-star">✧</span> Карточка адаптируется под выбранного персонажа. Для публикации используй кнопку печати и выбери «Сохранить как PDF» в настройках печати браузера.</div>
      </section>
    </div>

    <section class="info-strip">
      <div class="info-icon">✦</div>
      <div><b>Данные и изображения</b><p>Каталог персонажей синхронизируется с Supabase автоматически через GitHub Actions. Ссылки на собственные арты можно сохранить в <code>js/data.js</code> или вставить в настройках слева.</p></div>
      <a href="https://skowt.cc/games/genshin-impact" target="_blank" rel="noreferrer">Каталог изображений Skowt ↗</a>
    </section>

    <footer class="site-footer">
      <span>Фанатский инструмент. Не связан с HoYoverse.</span>
      <span>Каталог: Supabase · Расчёты: genshin-api.deve.sh · Визуальные ассеты: источники правообладателей</span>
    </footer>
  </main>

  <script src="js/supabase-config.js"></script>
  <script src="js/supabase-client.js"></script>
  <script src="js/data.js"></script>
  <script src="js/app.js"></script>
</body>
</html>
```

---

## `css/style.css`

```css
:root {
  --ink: #edf4ff;
  --muted: #9daecc;
  --deep: #080d24;
  --panel: rgba(15, 25, 59, .82);
  --panel-line: rgba(170, 197, 255, .16);
  --accent: #82d8ed;
  --accent-soft: rgba(130, 216, 237, .17);
  --gold: #d7c18e;
  --shadow: 0 24px 70px rgba(0, 0, 0, .35);
}

* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body {
  margin: 0;
  min-height: 100vh;
  color: var(--ink);
  background:
    radial-gradient(ellipse at 14% 10%, rgba(52, 94, 172, .25), transparent 34%),
    radial-gradient(ellipse at 90% 30%, rgba(66, 104, 170, .16), transparent 32%),
    linear-gradient(135deg, #080c22 0%, #111b40 48%, #080d25 100%);
  font-family: 'Manrope', sans-serif;
  overflow-x: hidden;
}
button, input, select { font: inherit; }
button { cursor: pointer; }
a { color: inherit; }
.ambient { position: fixed; pointer-events: none; z-index: -1; border-radius: 50%; filter: blur(2px); }
.ambient-one { width: 420px; height: 420px; top: 20%; left: -250px; border: 1px solid rgba(133, 204, 239, .13); box-shadow: 0 0 90px rgba(75, 135, 206, .08) inset; }
.ambient-two { width: 560px; height: 560px; right: -340px; bottom: -240px; border: 1px solid rgba(198, 180, 236, .12); }

.topbar {
  width: min(1480px, calc(100% - 48px)); margin: 0 auto; padding: 22px 0;
  display: flex; align-items: center; justify-content: space-between; gap: 20px;
  border-bottom: 1px solid rgba(190, 211, 255, .1);
}
.brand { display: inline-flex; gap: 11px; align-items: center; text-decoration: none; letter-spacing: .13em; font-size: 12px; font-weight: 800; }
.brand b { color: #9bddef; }
.brand-mark { display: grid; place-items: center; width: 34px; height: 34px; border: 1px solid rgba(215, 193, 142, .6); color: var(--gold); border-radius: 50%; font-size: 19px; }
.topbar-right { display: flex; align-items: center; gap: 10px; color: var(--muted); font-size: 11px; }
.live-dot { width: 7px; height: 7px; background: #d5bd85; box-shadow: 0 0 12px currentColor; border-radius: 50%; }
.source-link { margin-left: 12px; padding: 8px 12px; border: 1px solid var(--panel-line); border-radius: 20px; text-decoration: none; transition: .2s ease; }
.source-link:hover { border-color: var(--accent); color: var(--accent); }

.app-shell { width: min(1480px, calc(100% - 48px)); margin: 0 auto; padding: 42px 0 28px; }
.intro { margin: 0 0 28px; }
.eyebrow { margin: 0 0 9px; color: var(--accent); font-size: 9px; line-height: 1.3; font-weight: 800; letter-spacing: .22em; }
.intro h1 { margin: 0; font-family: 'Oswald', sans-serif; font-size: clamp(36px, 5vw, 66px); font-weight: 700; line-height: .98; letter-spacing: .015em; }
.intro h1 span { color: #9edcf0; }
.intro-copy { max-width: 650px; margin: 13px 0 0; color: #aebbd7; font-size: 13px; line-height: 1.7; }

.workspace { display: grid; grid-template-columns: minmax(310px, 390px) minmax(0, 1fr); align-items: start; gap: 28px; }
.panel { background: linear-gradient(145deg, rgba(20, 33, 75, .91), rgba(11, 19, 47, .92)); border: 1px solid var(--panel-line); border-radius: 18px; box-shadow: var(--shadow); backdrop-filter: blur(18px); }
.settings-panel { padding: 25px 24px 22px; }
.panel-heading, .preview-toolbar { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
.panel-heading { margin-bottom: 22px; }
.panel-heading h2, .preview-toolbar h2 { margin: 0; font-family: 'Oswald', sans-serif; font-weight: 600; font-size: 25px; }
.step-badge { display: grid; place-items: center; width: 33px; height: 33px; border: 1px solid rgba(214, 193, 144, .4); border-radius: 50%; color: var(--gold); font-size: 10px; font-weight: 800; }
.field-label { display: block; margin: 14px 0 7px; color: #aebbd7; font-size: 10px; font-weight: 700; letter-spacing: .04em; }
.text-input, .select-input {
  width: 100%; min-width: 0; height: 42px; padding: 0 12px; color: #edf4ff;
  border: 1px solid rgba(164, 190, 239, .19); border-radius: 9px; outline: none;
  background: rgba(5, 11, 31, .56); font-size: 12px; transition: border-color .2s, box-shadow .2s, background .2s;
}
.text-input::placeholder { color: #657393; }
.text-input:focus, .select-input:focus { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); background: rgba(5, 11, 31, .84); }
.select-input { cursor: pointer; }
.select-input option { background: #101a3c; color: white; }
.field-hint, .tiny-note { margin: 7px 0 0; color: #7787a9; font-size: 9px; line-height: 1.55; }
.field-row { display: flex; gap: 12px; align-items: end; }
.field-row > div { flex: 1; min-width: 0; }
.grow-field { width: 100%; }
.section-divider { display: flex; align-items: center; gap: 12px; margin: 22px 0 5px; color: #c1cde3; font-size: 9px; font-weight: 800; letter-spacing: .15em; text-transform: uppercase; }
.section-divider::after { content: ''; height: 1px; flex: 1; background: linear-gradient(90deg, rgba(145, 174, 231, .28), transparent); }
.check-line { display: flex; gap: 9px; align-items: flex-start; margin: 11px 0; color: #9eaccb; font-size: 10px; line-height: 1.5; cursor: pointer; }
.check-line input { position: absolute; opacity: 0; }
.custom-check { flex: 0 0 15px; width: 15px; height: 15px; margin-top: 1px; border: 1px solid rgba(159, 190, 235, .4); border-radius: 4px; background: rgba(6, 12, 31, .8); }
.check-line input:checked + .custom-check { border-color: var(--accent); background: var(--accent); box-shadow: 0 0 10px var(--accent-soft); }
.check-line input:checked + .custom-check::after { content: '✓'; display: block; color: #08132b; font-size: 11px; font-weight: 900; line-height: 13px; text-align: center; }
.talent-grid { display: grid; grid-template-columns: 1fr; gap: 3px; }
.talent-field { display: flex; align-items: center; justify-content: space-between; gap: 15px; }
.talent-field .field-label { flex: 1; }
.talent-pair { display: flex; align-items: center; gap: 8px; color: #7585a9; font-size: 10px; }
.talent-pair .select-input { width: 82px; height: 36px; }
.talent-quick-actions { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px; }
.text-button { padding: 5px 9px; color: var(--accent); border: 1px solid rgba(130, 216, 237, .22); border-radius: 16px; background: rgba(130, 216, 237, .07); font-size: 9px; transition: .2s; }
.text-button:hover { background: var(--accent-soft); transform: translateY(-1px); }
.primary-button { display: flex; align-items: center; justify-content: center; gap: 10px; width: 100%; margin-top: 24px; padding: 14px 16px; color: #07132b; border: 0; border-radius: 10px; background: linear-gradient(100deg, #7ed9ed, #d8c590); box-shadow: 0 9px 28px rgba(109, 188, 219, .18); font-size: 12px; font-weight: 800; letter-spacing: .04em; transition: transform .2s, box-shadow .2s, filter .2s; }
.primary-button:hover { transform: translateY(-2px); box-shadow: 0 13px 34px rgba(109, 188, 219, .28); filter: brightness(1.05); }
.primary-button:disabled { opacity: .6; cursor: wait; transform: none; }
.primary-button span { font-size: 17px; }
.status-message { min-height: 18px; margin: 11px 0 0; color: #9cacc9; font-size: 9px; line-height: 1.55; }
.status-message.error { color: #ff9a9a; }
.status-message.success { color: #8fe1bf; }

.preview-column { min-width: 0; }
.preview-toolbar { align-items: center; margin: 0 0 16px; }
.preview-toolbar h2 { font-size: 24px; }
.toolbar-actions { display: flex; gap: 8px; }
.secondary-button { padding: 10px 13px; color: #d7e8f7; border: 1px solid rgba(168, 195, 243, .25); border-radius: 9px; background: rgba(18, 30, 66, .72); font-size: 10px; font-weight: 700; transition: .2s; }
.secondary-button:hover:not(:disabled) { color: var(--accent); border-color: var(--accent); background: rgba(130, 216, 237, .1); }
.secondary-button:disabled { opacity: .4; cursor: not-allowed; }

/* Макет постера: пропорции и орнамент вдохновлены приложенным референсом. */
.poster {
  --poster-accent: #8dddf0;
  --poster-accent-rgb: 141, 221, 240;
  position: relative; isolation: isolate; overflow: hidden;
  width: min(100%, 760px); margin: 0 auto; padding: 25px 30px 18px;
  color: #f7f8ff; border: 1px solid rgba(214, 197, 157, .45); border-radius: 5px;
  background:
    radial-gradient(ellipse at 50% 22%, rgba(var(--poster-accent-rgb), .26), transparent 42%),
    radial-gradient(ellipse at 10% 70%, rgba(75, 125, 196, .25), transparent 32%),
    linear-gradient(150deg, #101c4b 0%, #1a2a60 43%, #0a1435 100%);
  box-shadow: 0 25px 75px rgba(0, 0, 0, .38), inset 0 0 90px rgba(2, 8, 29, .45);
}
.poster::before, .poster::after { content: ''; position: absolute; z-index: -1; pointer-events: none; }
.poster::before { inset: 12px; border: 1px solid rgba(220, 199, 157, .23); }
.poster::after { width: 75%; aspect-ratio: 1; top: 15%; left: 12%; border: 1px solid rgba(200, 220, 255, .06); border-radius: 50%; box-shadow: 0 0 0 35px rgba(170, 203, 255, .025), 0 0 0 75px rgba(170, 203, 255, .02); }
.poster-frame { position: absolute; z-index: -1; inset: 18px; border: 1px dotted rgba(221, 202, 160, .26); pointer-events: none; }
.poster-topline { display: flex; justify-content: space-between; align-items: center; color: rgba(225, 228, 245, .58); font-size: 8px; font-weight: 800; letter-spacing: .2em; }
.poster-stars { color: var(--gold); font-size: 13px; letter-spacing: .45em; }
.poster-heading { position: relative; z-index: 3; margin: 15px 0 -12px; text-align: center; font-family: 'Oswald', sans-serif; font-size: clamp(33px, 5vw, 50px); font-weight: 700; line-height: .96; letter-spacing: .015em; text-shadow: 0 5px 18px rgba(1, 5, 20, .5); }
.poster-heading p { margin: 0; }
.poster-heading p + p { color: #f2f4ff; }
.poster-art { position: relative; display: flex; align-items: center; justify-content: center; height: clamp(270px, 36vw, 450px); margin: 0 -10px; overflow: hidden; }
.art-glow { position: absolute; width: 62%; height: 85%; border-radius: 50%; background: radial-gradient(ellipse, rgba(var(--poster-accent-rgb), .33), transparent 66%); filter: blur(10px); }
#poster-character-image { position: relative; z-index: 1; max-width: 93%; max-height: 112%; object-fit: contain; object-position: center bottom; filter: drop-shadow(0 15px 26px rgba(0, 0, 0, .48)); animation: character-appear .6s ease both; }
#poster-character-image[src*="/banner"] { max-width: 100%; }
.art-placeholder { position: relative; z-index: 1; display: flex; align-items: center; justify-content: center; flex-direction: column; width: 60%; height: 80%; color: rgba(230, 242, 255, .35); border: 1px dashed rgba(200, 226, 255, .23); border-radius: 45% 45% 18px 18px; background: linear-gradient(180deg, rgba(134, 194, 237, .08), rgba(7, 19, 52, .12)); text-align: center; }
.art-placeholder span { color: var(--poster-accent); font-size: 50px; }
.art-placeholder b { margin-top: 6px; font-family: 'Oswald', sans-serif; font-size: 19px; letter-spacing: .15em; }
.art-placeholder small { max-width: 210px; margin-top: 7px; font-size: 9px; }
.art-vignette { position: absolute; inset: 20% 0 0; z-index: 2; background: linear-gradient(180deg, transparent 65%, rgba(9, 18, 50, .78)); pointer-events: none; }
.character-meta { position: absolute; z-index: 3; bottom: 10px; left: 2px; right: 2px; display: flex; justify-content: space-between; gap: 10px; }
.element-chip, .weapon-chip { display: inline-flex; align-items: center; gap: 7px; max-width: 65%; padding: 7px 10px; color: #f2f6ff; border: 1px solid rgba(211, 225, 255, .18); border-radius: 20px; background: rgba(6, 15, 43, .52); backdrop-filter: blur(10px); font-size: 8px; font-weight: 800; letter-spacing: .12em; }
.element-chip { border-color: rgba(var(--poster-accent-rgb), .4); }
.element-chip b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.poster-name-block { position: relative; z-index: 3; margin: -3px 0 14px; text-align: center; }
.poster-kicker { margin: 0 0 4px; color: var(--poster-accent); font-size: 8px; font-weight: 800; letter-spacing: .25em; }
.poster-name-block h2 { margin: 0; font-family: 'Oswald', sans-serif; font-size: clamp(28px, 4vw, 42px); line-height: 1; text-transform: uppercase; text-shadow: 0 4px 14px rgba(0,0,0,.4); }
.poster-name-block > p:last-child { margin: 6px 0 0; color: #c2cde5; font-size: 9px; }
.poster-summary { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; padding: 10px 0; border-top: 1px solid rgba(218, 211, 193, .25); border-bottom: 1px solid rgba(218, 211, 193, .25); }
.summary-cell { display: flex; flex-direction: column; align-items: center; gap: 4px; min-width: 0; }
.summary-cell + .summary-cell { border-left: 1px solid rgba(218, 211, 193, .18); }
.summary-cell span { color: #9eabc9; font-size: 7px; font-weight: 800; letter-spacing: .15em; }
.summary-cell b { overflow: hidden; max-width: 100%; color: #fff; font-family: 'Oswald', sans-serif; font-size: 17px; white-space: nowrap; text-overflow: ellipsis; }
.materials-section, .steps-section { position: relative; z-index: 2; padding-top: 14px; }
.materials-heading { display: flex; align-items: center; justify-content: center; gap: 10px; margin: 0 0 11px; color: var(--poster-accent); }
.materials-heading span { font-size: 12px; }
.materials-heading h3 { margin: 0; color: #e5e9f8; font-family: 'Oswald', sans-serif; font-size: 13px; font-weight: 600; letter-spacing: .13em; text-align: center; }
.material-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.material-group { padding: 10px; border: 1px solid rgba(194, 213, 250, .14); border-radius: 8px; background: linear-gradient(145deg, rgba(211, 230, 255, .09), rgba(3, 12, 39, .36)); backdrop-filter: blur(7px); }
.material-group-title { display: flex; align-items: center; gap: 7px; margin: 0 0 7px; color: var(--poster-accent); font-size: 8px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; }
.material-items { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
.material-item { display: flex; align-items: center; min-width: 0; gap: 7px; padding: 5px; border-radius: 5px; background: rgba(2, 8, 28, .3); }
.material-icon { flex: 0 0 34px; display: grid; place-items: center; width: 34px; height: 34px; overflow: hidden; border: 1px solid rgba(213, 225, 255, .15); border-radius: 5px; background: linear-gradient(135deg, rgba(var(--poster-accent-rgb), .3), rgba(49, 60, 110, .8)); color: #eff8ff; font-family: 'Oswald', sans-serif; font-size: 14px; font-weight: 700; }
.material-icon img { width: 100%; height: 100%; object-fit: contain; }
.material-text { flex: 1; min-width: 0; }
.material-text b { display: block; overflow: hidden; color: #eff3ff; font-size: 8px; line-height: 1.3; text-overflow: ellipsis; }
.material-text small { display: block; margin-top: 2px; color: #8e9fbe; font-size: 7px; line-height: 1.2; }
.material-quantity { flex: 0 0 auto; align-self: flex-end; color: #fff; font-family: 'Oswald', sans-serif; font-size: 17px; font-weight: 700; }
.empty-materials { grid-column: 1 / -1; display: grid; justify-items: center; padding: 25px 20px; border: 1px dashed rgba(198, 220, 255, .19); border-radius: 8px; color: #99a9c8; text-align: center; }
.empty-materials span { color: var(--poster-accent); font-size: 27px; }
.empty-materials b { margin-top: 4px; color: #e1e9fa; font-family: 'Oswald', sans-serif; font-size: 16px; font-weight: 500; }
.empty-materials small { max-width: 340px; margin-top: 6px; font-size: 9px; line-height: 1.55; }
.step-list { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
.step-card { padding: 9px 10px; border-left: 2px solid var(--poster-accent); border-radius: 4px; background: rgba(6, 13, 37, .42); }
.step-card h4 { margin: 0 0 4px; color: #e9edfc; font-size: 9px; }
.step-card p { margin: 0; color: #9eaccb; font-size: 8px; line-height: 1.45; }
.poster-footer { position: relative; z-index: 2; display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-top: 17px; padding-top: 11px; border-top: 1px solid rgba(218, 211, 193, .24); color: rgba(201, 213, 236, .55); font-size: 7px; font-weight: 800; letter-spacing: .13em; }
.poster-footer b { max-width: 55%; overflow: hidden; color: #fff; font-size: 10px; letter-spacing: .12em; text-align: right; text-overflow: ellipsis; white-space: nowrap; text-shadow: 0 0 10px rgba(var(--poster-accent-rgb), .5); }
.preview-footnote { display: flex; align-items: flex-start; gap: 8px; max-width: 750px; margin: 13px auto 0; color: #8190b0; font-size: 9px; line-height: 1.6; }
.footnote-star { color: var(--gold); }

.info-strip { display: flex; align-items: center; gap: 16px; margin-top: 36px; padding: 17px 19px; border: 1px solid rgba(171, 196, 243, .14); border-radius: 13px; background: rgba(11, 20, 48, .62); }
.info-icon { flex: 0 0 36px; display: grid; place-items: center; width: 36px; height: 36px; border: 1px solid rgba(215, 193, 142, .4); border-radius: 50%; color: var(--gold); }
.info-strip b { font-size: 11px; }
.info-strip p { margin: 3px 0 0; color: #8999b9; font-size: 9px; line-height: 1.55; }
.info-strip a { margin-left: auto; flex: 0 0 auto; color: #9cdaeb; font-size: 9px; text-decoration: none; }
.info-strip a:hover { text-decoration: underline; }
.site-footer { display: flex; justify-content: space-between; gap: 15px; margin: 19px 0 0; color: #68799e; font-size: 8px; }
code { color: #b6dce9; }

@keyframes character-appear { from { opacity: 0; transform: translateY(12px) scale(.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
@keyframes glow-pulse { 50% { opacity: .7; transform: scale(1.04); } }
.poster:not(.has-image) .art-glow { animation: glow-pulse 6s ease-in-out infinite; }

@media (max-width: 1000px) {
  .workspace { grid-template-columns: minmax(280px, 340px) minmax(0, 1fr); gap: 18px; }
  .settings-panel { padding: 20px 17px; }
  .poster { padding-left: 22px; padding-right: 22px; }
  .material-grid { gap: 7px; }
  .material-group { padding: 8px; }
}
@media (max-width: 760px) {
  .topbar, .app-shell { width: min(100% - 28px, 600px); }
  .topbar { padding: 15px 0; }
  .topbar-right { gap: 7px; }
  .topbar-right #connection-label { display: none; }
  .source-link { margin-left: 2px; }
  .app-shell { padding-top: 28px; }
  .intro { margin-bottom: 21px; }
  .workspace { grid-template-columns: 1fr; }
  .settings-panel { order: 1; }
  .preview-column { order: 2; }
  .poster { width: 100%; }
  .preview-toolbar { margin-top: 6px; }
  .info-strip { align-items: flex-start; flex-wrap: wrap; }
  .info-strip a { margin-left: 52px; }
}
@media (max-width: 480px) {
  .topbar, .app-shell { width: calc(100% - 22px); }
  .topbar-right .source-link { padding: 7px 9px; font-size: 9px; }
  .brand { font-size: 10px; }
  .brand-mark { width: 29px; height: 29px; }
  .intro h1 { font-size: 38px; }
  .intro-copy { font-size: 11px; }
  .settings-panel { padding: 19px 15px; }
  .poster { padding: 20px 17px 14px; }
  .poster::before { inset: 9px; }
  .poster-frame { inset: 14px; }
  .poster-heading { font-size: 35px; margin-top: 14px; }
  .poster-art { height: 300px; margin-left: -5px; margin-right: -5px; }
  .poster-name-block h2 { font-size: 29px; }
  .material-grid { grid-template-columns: 1fr; }
  .material-items { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .step-list { grid-template-columns: 1fr; }
  .toolbar-actions .secondary-button span { display: none; }
  .site-footer { flex-direction: column; }
  .info-strip { gap: 10px; padding: 14px; }
  .info-strip a { margin-left: 46px; }
}

@media print {
  @page { size: A4 portrait; margin: 8mm; }
  body { min-height: 0; background: #fff !important; color: #111 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .topbar, .intro, .settings-panel, .preview-toolbar, .preview-footnote, .info-strip, .site-footer, .ambient { display: none !important; }
  .app-shell, .workspace, .preview-column { display: block; width: 100%; margin: 0; padding: 0; }
  .poster { width: 100%; max-width: none; margin: 0 auto; box-shadow: none; page-break-inside: avoid; }
  .poster-art { height: 280px; }
  .poster-heading { font-size: 39px; }
  .material-group { break-inside: avoid; }
}
```

---

## `js/supabase-config.js`

```javascript
/*
 * Публичные настройки Supabase для браузера.
 * Здесь разрешён ТОЛЬКО publishable key (или legacy anon key).
 * Никогда не вставляйте сюда service_role / sb_secret ключ.
 */
const SUPABASE_CONFIG = {
  // Например: https://abcdefghijklmnop.supabase.co
  url: '',
  // Публичный ключ из Supabase → Project Settings → API Keys.
  publishableKey: ''
};
```

---

## `js/supabase-client.js`

```javascript
/* Клиентский read-only доступ к публичному каталогу Supabase через REST API. */
(() => {
  'use strict';

  window.GenshinSupabase = {
    isConfigured() {
      return Boolean(
        typeof SUPABASE_CONFIG !== 'undefined' &&
        SUPABASE_CONFIG.url &&
        SUPABASE_CONFIG.publishableKey
      );
    },

    async getCharacterCatalog() {
      if (!this.isConfigured()) {
        throw new Error('Supabase ещё не настроен: добавьте URL проекта и публичный ключ в js/supabase-config.js.');
      }

      const base = SUPABASE_CONFIG.url.replace(/\/$/, '');
      const endpoint = `${base}/rest/v1/character_catalog?select=characters,synced_at,source_updated_at,character_count&id=eq.1`;
      const headers = {
        // Для новых sb_publishable_* ключей достаточно apikey.
        apikey: SUPABASE_CONFIG.publishableKey,
        Accept: 'application/json'
      };
      // Старый anon key — JWT. Для совместимости добавляем Authorization только ему.
      if (SUPABASE_CONFIG.publishableKey.startsWith('eyJ')) {
        headers.Authorization = `Bearer ${SUPABASE_CONFIG.publishableKey}`;
      }

      const response = await fetch(endpoint, {
        headers,
        signal: AbortSignal.timeout(15000)
      });

      const payload = await response.json().catch(() => []);
      if (!response.ok) {
        const reason = payload.message || payload.error || `HTTP ${response.status}`;
        throw new Error(`Supabase: ${reason}`);
      }

      const row = Array.isArray(payload) ? payload[0] : null;
      if (!row || !Array.isArray(row.characters) || !row.characters.length) {
        throw new Error('В Supabase пока нет каталога. Запустите GitHub Actions → Sync Genshin character catalog.');
      }
      return row;
    }
  };
})();
```

---

## `js/data.js`

```javascript
/*
 * Пользовательские данные и ссылки.
 * Вставляйте сюда ПРЯМЫЕ URL изображений (png / webp / jpg), а не страницы галерей.
 * Если поле пустое, приложение попробует взять изображение из API или покажет заглушку.
 */

const APP_CONFIG = {
  apiBase: 'https://genshin-api.deve.sh',
  // Измените эту строку, чтобы по умолчанию указывать свой ник на карточках.
  defaultWatermark: '@YOUR_HANDLE',
  // Данные могут отличаться между источниками и обновляться после патчей.
  requestTimeoutMs: 18000,
  fallbackCharacters: [
    { key: 'nahida', name: 'Nahida', vision: 'Dendro', weapon: 'Catalyst', rarity: 5, nation: 'Sumeru' },
    { key: 'furina', name: 'Furina', vision: 'Hydro', weapon: 'Sword', rarity: 5, nation: 'Fontaine' },
    { key: 'raiden', name: 'Raiden Shogun', vision: 'Electro', weapon: 'Polearm', rarity: 5, nation: 'Inazuma' },
    { key: 'xiao', name: 'Xiao', vision: 'Anemo', weapon: 'Polearm', rarity: 5, nation: 'Liyue' },
    { key: 'tartaglia', name: 'Tartaglia', vision: 'Hydro', weapon: 'Bow', rarity: 5, nation: 'Snezhnaya' },
    { key: 'ganyu', name: 'Ganyu', vision: 'Cryo', weapon: 'Bow', rarity: 5, nation: 'Liyue' },
    { key: 'bennett', name: 'Bennett', vision: 'Pyro', weapon: 'Sword', rarity: 4, nation: 'Mondstadt' },
    { key: 'xiangling', name: 'Xiangling', vision: 'Pyro', weapon: 'Polearm', rarity: 4, nation: 'Liyue' }
  ]
};

/*
 * Поле `portrait` — прозрачный рендер персонажа, `background` — фон постера.
 * Используйте ключ персонажа из API: например, nahida, furina, raiden.
 */
const CHARACTER_OVERRIDES = {
  // nahida: { portrait: 'https://example.com/nahida.webp', background: 'https://example.com/sumeru-bg.jpg' },
  // furina: { portrait: 'https://example.com/furina.webp' }
};

/*
 * Иконки материалов задаются по `key` или `name` из ответа планировщика.
 * Значение — прямой URL изображения. Если ссылки нет, используется буквенная заглушка.
 */
const MATERIAL_IMAGE_OVERRIDES = {
  // 'kalpalata-lotus': 'https://example.com/kalpalata-lotus.png',
  // 'teachings-of-ingenuity': 'https://example.com/teachings-of-ingenuity.png'
};

/*
 * Названия категорий можно менять здесь, не затрагивая алгоритм расчёта.
 * Новые персонажи обычно не требуют изменений этого файла: API подставляет их в список.
 */
const CATEGORY_LABELS = {
  'character-ascension': 'Самоцветы стихии',
  'local-specialty': 'Диковинки региона',
  'boss-material': 'Материалы обычных боссов',
  'common-ascension': 'Материалы обычных врагов',
  'talent-book': 'Книги талантов',
  'talent-boss': 'Материалы еженедельных боссов',
  'character-experience': 'Опыт персонажа',
  'other': 'Прочие ресурсы',
  'mora': 'Мора'
};

const ELEMENT_THEME = {
  Anemo: { accent: '#a7e4c4', rgb: '167, 228, 196', icon: '❋', label: 'АНЕМО' },
  Cryo: { accent: '#a9e3f3', rgb: '169, 227, 243', icon: '❄', label: 'КРИО' },
  Dendro: { accent: '#b7df8b', rgb: '183, 223, 139', icon: '❀', label: 'ДЕНДРО' },
  Electro: { accent: '#c4a8f4', rgb: '196, 168, 244', icon: '✧', label: 'ЭЛЕКТРО' },
  Geo: { accent: '#ebc77f', rgb: '235, 199, 127', icon: '◇', label: 'ГЕО' },
  Hydro: { accent: '#85c9f3', rgb: '133, 201, 243', icon: '✦', label: 'ГИДРО' },
  Pyro: { accent: '#f1a08a', rgb: '241, 160, 138', icon: '✹', label: 'ПИРО' }
};

const WEAPON_LABELS = {
  Sword: 'ОДНОРУЧНОЕ',
  Claymore: 'ДВУРУЧНОЕ',
  Polearm: 'ДРЕВКОВОЕ',
  Bow: 'ЛУК',
  Catalyst: 'КАТАЛИЗАТОР'
};
```

---

## `js/app.js`

```javascript
/* Генератор карточки прокачки. Внешний планировщик считает материалы отдельно для каждого этапа. */
(() => {
  'use strict';

  const API = APP_CONFIG.apiBase.replace(/\/$/, '');
  const $ = (selector) => document.querySelector(selector);
  const state = {
    characters: [...APP_CONFIG.fallbackCharacters],
    selectedCharacter: APP_CONFIG.fallbackCharacters[0],
    characterDetails: null,
    lastPlan: null,
    isApiRoster: false,
    isSupabaseRoster: false
  };

  const el = {
    search: $('#character-search'), select: $('#character-select'), name: $('#character-name'), rarity: $('#rarity'),
    levelFrom: $('#level-from'), levelTo: $('#level-to'), fromAscended: $('#from-ascended'), toAscended: $('#to-ascended'),
    talentNormal: $('#talent-normal'), talentSkill: $('#talent-skill'), talentBurst: $('#talent-burst'),
    watermark: $('#watermark'), charImage: $('#character-image'), bgImage: $('#background-image'), accent: $('#accent-color'),
    generate: $('#generate-button'), status: $('#status-message'), connection: $('#connection-label'), rosterHint: $('#roster-hint'),
    poster: $('#poster'), posterImage: $('#poster-character-image'), placeholder: $('#art-placeholder'), posterName: $('#poster-character-name'),
    posterSubtitle: $('#poster-character-subtitle'), characterMeta: $('#character-meta'), posterWatermark: $('#poster-watermark'),
    summaryLevel: $('#summary-level'), summaryTalents: $('#summary-talents'), summaryMora: $('#summary-mora'),
    materialGrid: $('#material-grid'), stepSection: $('#steps-section'), stepList: $('#step-list'), print: $('#print-button')
  };

  const TALENT_NAMES = {
    normal: 'Обычная атака',
    skill: 'Элементальный навык',
    burst: 'Взрыв стихии'
  };
  const TALENT_KEYS = {
    normal: 'normal_attack',
    skill: 'elemental_skill',
    burst: 'elemental_burst'
  };

  function setStatus(message, type = '') {
    el.status.textContent = message;
    el.status.className = `status-message ${type}`.trim();
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (char) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
  }

  function numberFormat(value) {
    return new Intl.NumberFormat('ru-RU').format(Math.round(Number(value) || 0));
  }

  function shortNumber(value) {
    const n = Math.round(Number(value) || 0);
    if (n >= 1000000) return `${(n / 1000000).toFixed(2).replace('.', ',')} млн`;
    if (n >= 10000) return `${(n / 1000).toFixed(1).replace('.', ',')} тыс.`;
    return numberFormat(n);
  }

  function toSlug(value) {
    return String(value || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  function isSafeHttpUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' || url.protocol === 'http:';
    } catch { return false; }
  }

  function isSafeImageUrl(value) {
    const raw = String(value || '').trim();
    if (isSafeHttpUrl(raw)) return true;
    // Разрешаем только локальные пути в папке assets с известными расширениями.
    return /^\.?\/?assets\/[a-z0-9_./-]+\.(?:png|jpe?g|webp|gif)$/i.test(raw) && !raw.includes('..');
  }

  async function fetchJson(url, options = {}) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), APP_CONFIG.requestTimeoutMs || 18000);
    try {
      const response = await fetch(url, { ...options, signal: controller.signal, headers: { Accept: 'application/json', ...(options.headers || {}) } });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const reason = payload.error || payload.message || `HTTP ${response.status}`;
        throw new Error(reason);
      }
      return payload;
    } finally {
      clearTimeout(timeout);
    }
  }

  function populateSelect() {
    const previousKey = el.select.value;
    const sorted = [...state.characters].sort((a, b) => a.name.localeCompare(b.name, 'en'));
    el.select.innerHTML = sorted.map((character) => {
      const label = `${character.name}${character.vision ? ` · ${character.vision}` : ''}${character.weapon ? ` · ${character.weapon}` : ''}`;
      return `<option value="${escapeHtml(character.key)}">${escapeHtml(label)}</option>`;
    }).join('');
    const preferred = sorted.find((c) => c.key === previousKey) || sorted.find((c) => c.key === 'nahida') || sorted[0];
    if (preferred) {
      el.select.value = preferred.key;
      selectCharacter(preferred.key, false);
    }
  }

  function normalizeRoster(records) {
    return records.map((record) => ({
      key: record.key || String(record.name || '').toLowerCase().replace(/\s+/g, '-'),
      name: record.name,
      vision: record.vision || record.element || '',
      weapon: record.weapon || record.weapon_type || '',
      rarity: Number(record.rarity) || 5,
      nation: record.nation || '',
      img: record.img || {}
    })).filter((record) => record.key && record.name);
  }

  function formatSyncDate(value) {
    if (!value) return 'время синхронизации неизвестно';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'время синхронизации неизвестно';
    return new Intl.DateTimeFormat('ru-RU', {
      dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Helsinki'
    }).format(date);
  }

  async function loadRoster() {
    let supabaseError = '';

    // Сначала берём каталог из Supabase: он обновляется автоматически через GitHub Actions.
    if (window.GenshinSupabase && GenshinSupabase.isConfigured()) {
      try {
        const row = await GenshinSupabase.getCharacterCatalog();
        const records = normalizeRoster(row.characters);
        if (!records.length) throw new Error('В таблице Supabase нет корректных записей персонажей.');
        state.characters = records;
        state.isApiRoster = false;
        state.isSupabaseRoster = true;
        el.connection.textContent = `Supabase · ${records.length} персонажей`;
        el.rosterHint.textContent = `Каталог загружен из Supabase. Последняя синхронизация: ${formatSyncDate(row.synced_at)}. Обновление выполняется GitHub Actions ежедневно.`;
        populateSelect();
        return;
      } catch (error) {
        supabaseError = error.message;
      }
    }

    // Резервный режим: если Supabase ещё не настроен или временно недоступен,
    // список можно загрузить напрямую из открытого API.
    try {
      const result = await fetchJson(`${API}/characters?details=true&sort=name&order=asc`);
      const records = Array.isArray(result.characters) ? result.characters : [];
      if (!records.length) throw new Error('В API не найден список персонажей.');
      state.characters = normalizeRoster(records);
      state.isApiRoster = true;
      state.isSupabaseRoster = false;
      el.connection.textContent = `Резервный API · ${records.length} персонажей`;
      el.rosterHint.textContent = supabaseError
        ? `Supabase пока недоступен (${supabaseError}). Используется резервный каталог API. Проверьте конфигурацию и SQL-схему.`
        : `Загружено ${records.length} персонажей напрямую из API. Чтобы включить ежедневную синхронизацию, настройте Supabase в js/supabase-config.js.`;
      populateSelect();
    } catch (error) {
      state.isApiRoster = false;
      state.isSupabaseRoster = false;
      el.connection.textContent = 'Локальный список · API недоступен';
      el.rosterHint.textContent = 'Не удалось загрузить каталог из Supabase или API. Оставлены несколько запасных примеров.';
      const details = [supabaseError, error.message].filter(Boolean).join(' · ');
      setStatus(`Онлайн-каталог пока недоступен: ${details}. Для расчёта также требуется доступ к Genshin API.`, 'error');
      populateSelect();
    }
  }

  async function selectCharacter(key, fetchDetails = true) {
    const character = state.characters.find((item) => item.key === key) || state.characters[0];
    if (!character) return;
    state.selectedCharacter = character;
    state.characterDetails = null;
    el.name.value = character.name;
    el.rarity.value = String(character.rarity || 5);
    const override = CHARACTER_OVERRIDES[character.key] || {};
    let savedImages = {};
    try { savedImages = JSON.parse(localStorage.getItem('teyvat-card-preferences') || '{}').characterImages?.[character.key] || {}; } catch { /* Игнорируем недоступное хранилище. */ }
    el.charImage.value = override.portrait || savedImages.portrait || '';
    el.bgImage.value = override.background || savedImages.background || ''; 
    updatePosterIdentity(character);
    updateCharacterArtwork(character);
    if (fetchDetails) {
      try {
        const details = await fetchJson(`${API}/characters/${encodeURIComponent(character.key)}`);
        state.characterDetails = details;
        const image = (CHARACTER_OVERRIDES[character.key] || {}).portrait || chooseCharacterImage(details.img || character.img);
        if (image && !el.charImage.value) updateImage(image);
        updatePosterIdentity({ ...character, vision: details.vision || character.vision, weapon: details.weapon || character.weapon });
      } catch {
        // Подробности и картинка необязательны: для расчёта достаточно имени персонажа.
      }
    }
  }

  function chooseCharacterImage(images) {
    if (!images || typeof images !== 'object') return '';
    return images.portrait || images.card || images.banner || images['icon-big'] || images.icon || '';
  }

  function updateImage(url) {
    if (!isSafeImageUrl(url)) return;
    el.posterImage.hidden = false;
    el.placeholder.hidden = true;
    el.poster.classList.add('has-image');
    el.posterImage.onload = () => { el.posterImage.hidden = false; el.placeholder.hidden = true; };
    el.posterImage.onerror = () => {
      el.posterImage.hidden = true;
      el.placeholder.hidden = false;
      el.poster.classList.remove('has-image');
    };
    el.posterImage.src = url;
  }

  function updateCharacterArtwork(character) {
    const override = CHARACTER_OVERRIDES[character.key] || {};
    const image = el.charImage.value || override.portrait || chooseCharacterImage(character.img);
    if (image && isSafeImageUrl(image)) updateImage(image);
    else {
      el.posterImage.hidden = true;
      el.placeholder.hidden = false;
      el.poster.classList.remove('has-image');
    }
    const background = el.bgImage.value || override.background;
    if (background && isSafeImageUrl(background)) {
      el.poster.style.backgroundImage = `linear-gradient(180deg, rgba(9, 18, 50, .16), rgba(9, 18, 50, .64)), url("${background.replace(/["\\]/g, '')}")`;
      el.poster.style.backgroundSize = 'cover';
      el.poster.style.backgroundPosition = 'center';
    } else {
      el.poster.style.backgroundImage = '';
    }
  }

  function applyTheme(character) {
    const theme = ELEMENT_THEME[character.vision] || ELEMENT_THEME.Anemo;
    const chosen = el.accent.value === 'auto' ? theme.accent : el.accent.value;
    const rgb = hexToRgb(chosen);
    el.poster.style.setProperty('--poster-accent', chosen);
    el.poster.style.setProperty('--poster-accent-rgb', rgb);
    el.poster.className = `poster element-${String(character.vision || 'anemo').toLowerCase()}${el.posterImage.hidden ? '' : ' has-image'}`;
  }

  function hexToRgb(hex) {
    const clean = String(hex).replace('#', '');
    if (!/^[0-9a-f]{6}$/i.test(clean)) return '141, 221, 240';
    return [0, 2, 4].map((index) => parseInt(clean.slice(index, index + 2), 16)).join(', ');
  }

  function updatePosterIdentity(character) {
    const theme = ELEMENT_THEME[character.vision] || ELEMENT_THEME.Anemo;
    const name = (character.name || el.name.value || 'Character').toUpperCase();
    el.posterName.textContent = name;
    el.posterSubtitle.textContent = `${character.nation || 'ТЕЙВАТ'} · ${character.rarity || 5} ★ · ПЛАН ПРОКАЧКИ`;
    el.characterMeta.innerHTML = `<span class="element-chip">${theme.icon} <b>${escapeHtml(theme.label)}</b></span><span class="weapon-chip">${escapeHtml(WEAPON_LABELS[character.weapon] || character.weapon || 'ОРУЖИЕ')}</span>`;
    el.posterWatermark.textContent = el.watermark.value.trim() || APP_CONFIG.defaultWatermark;
    applyTheme(character);
    updateCharacterArtwork(character);
  }

  function populateTalentSelects() {
    [el.talentNormal, el.talentSkill, el.talentBurst].forEach((select) => {
      select.innerHTML = Array.from({ length: 10 }, (_, index) => `<option value="${index + 1}" ${index + 1 === 10 ? 'selected' : ''}>${index + 1}</option>`).join('');
    });
  }

  function readForm() {
    const from = Number(el.levelFrom.value);
    const to = Number(el.levelTo.value);
    if (to < from) throw new Error('Целевой уровень не может быть ниже текущего.');
    const talents = {
      normal: Number(el.talentNormal.value),
      skill: Number(el.talentSkill.value),
      burst: Number(el.talentBurst.value)
    };
    const characterName = el.name.value.trim();
    if (!characterName) throw new Error('Введи имя персонажа.');
    return {
      characterName,
      level: { from, to, from_ascended: Boolean(el.fromAscended.checked), to_ascended: Boolean(el.toAscended.checked) },
      talents
    };
  }

  async function requestPlan(target) {
    return fetchJson(`${API}/planner/plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targets: [target] })
    });
  }

  function addMaterial(map, material, stepId, stepLabel) {
    const key = material.key || toSlug(material.name);
    if (!key || !material.name) return;
    if (!map.has(key)) {
      map.set(key, {
        key,
        name: material.name,
        category: material.category || 'other',
        quantity: 0,
        steps: {},
        source: material.source || null,
        droppedBy: material.dropped_by || ''
      });
    }
    const item = map.get(key);
    const quantity = Number(material.quantity) || 0;
    item.quantity += quantity;
    item.steps[stepId] = (item.steps[stepId] || 0) + quantity;
    if (!item.source && material.source) item.source = material.source;
    if (!item.droppedBy && material.dropped_by) item.droppedBy = material.dropped_by;
    if (material.category && item.category === 'other') item.category = material.category;
    item.stepLabel = stepLabel;
  }

  function getMora(plan) {
    const source = plan && plan.mora ? plan.mora : {};
    if (typeof source === 'number') return { total: source };
    return {
      leveling: Number(source.leveling) || 0,
      ascension: Number(source.ascension) || 0,
      talents: Number(source.talents) || 0,
      crafting: Number(source.crafting) || 0,
      total: Number(source.total) || 0
    };
  }

  async function calculate() {
    let form;
    try { form = readForm(); }
    catch (error) { setStatus(error.message, 'error'); return; }

    el.generate.disabled = true;
    el.generate.innerHTML = '<span>◌</span> Считаю материалы…';
    setStatus('Запрашиваю отдельные расчёты уровня и талантов…');

    const levelTarget = {
      type: 'character', name: form.characterName,
      level: form.level
    };
    const jobs = [{ id: 'level', label: `Уровень ${form.level.from} → ${form.level.to}`, target: levelTarget }];
    Object.entries(form.talents).forEach(([key, targetLevel]) => {
      if (targetLevel > 1) {
        jobs.push({
          id: key,
          label: `${TALENT_NAMES[key]} · 1 → ${targetLevel}`,
          target: { type: 'character', name: form.characterName, talents: { [TALENT_KEYS[key]]: { from: 1, to: targetLevel } } }
        });
      }
    });

    try {
      const responses = await Promise.all(jobs.map((job) => requestPlan(job.target)));
      const steps = [];
      const materials = new Map();
      let moraTotal = 0;
      let characterExp = 0;
      let craftingMora = 0;
      const crafting = [];

      responses.forEach((response, index) => {
        const job = jobs[index];
        const plan = response.targets?.[0] || {};
        const mora = getMora(response);
        const stepMora = mora.total || (mora.leveling + mora.ascension + mora.talents + mora.crafting);
        moraTotal += stepMora;
        craftingMora += mora.crafting;
        if (job.id === 'level') characterExp = Number(response.exp?.character) || 0;
        (response.materials || []).forEach((item) => addMaterial(materials, item, job.id, job.label));
        if (Array.isArray(response.crafting)) crafting.push(...response.crafting);
        steps.push({
          id: job.id,
          label: job.label,
          mora: stepMora,
          moraBreakdown: mora,
          exp: job.id === 'level' ? Number(response.exp?.character) || 0 : 0,
          materials: (response.materials || []).filter((item) => Number(item.quantity) > 0),
          crafting: response.crafting || [],
          target: plan
        });
      });

      const result = {
        name: form.characterName,
        level: form.level,
        talents: form.talents,
        steps,
        materials: [...materials.values()].filter((item) => item.quantity > 0).sort((a, b) => {
          const order = ['character-ascension', 'boss-material', 'local-specialty', 'common-ascension', 'talent-book', 'talent-boss', 'character-experience', 'other'];
          return order.indexOf(a.category) - order.indexOf(b.category) || a.name.localeCompare(b.name);
        }),
        mora: moraTotal,
        characterExp,
        crafting,
        craftingMora
      };
      state.lastPlan = result;
      renderPlan(result);
      el.print.disabled = false;
      setStatus(`Готово: учтено ${result.materials.length} типов материалов в ${steps.length} этапах.`, 'success');
    } catch (error) {
      const isLikelyCors = error instanceof TypeError || /failed to fetch|network|load failed/i.test(error.message);
      const extra = isLikelyCors ? ' Проверь интернет, доступность API и разрешения CORS.' : '';
      setStatus(`Не удалось рассчитать: ${error.message}.${extra}`, 'error');
      el.print.disabled = true;
    } finally {
      el.generate.disabled = false;
      el.generate.innerHTML = '<span>✦</span> Рассчитать материалы';
    }
  }

  function categoryLabel(category) {
    return CATEGORY_LABELS[category] || category.replace(/-/g, ' ');
  }

  function materialImage(item) {
    return MATERIAL_IMAGE_OVERRIDES[item.key] || MATERIAL_IMAGE_OVERRIDES[item.name] || '';
  }

  function materialSource(item) {
    if (item.source) {
      const source = typeof item.source === 'string' ? item.source : [item.source.region, item.source.type, item.source.name].filter(Boolean).join(' · ');
      if (source) return source;
    }
    return item.droppedBy || categoryLabel(item.category);
  }

  function renderPlan(plan) {
    el.posterName.textContent = plan.name.toUpperCase();
    el.posterSubtitle.textContent = `ПЛАН ПРОКАЧКИ · ${plan.materials.length} ТИПОВ РЕСУРСОВ`;
    el.summaryLevel.textContent = `${plan.level.from} → ${plan.level.to}`;
    el.summaryTalents.textContent = `${plan.talents.normal} / ${plan.talents.skill} / ${plan.talents.burst}`;
    el.summaryMora.textContent = shortNumber(plan.mora);

    const displayMaterials = [...plan.materials];
    if (plan.characterExp > 0) {
      displayMaterials.push({ key: 'character-exp-total', name: 'Опыт персонажа', category: 'character-experience', quantity: plan.characterExp });
    }
    if (plan.mora > 0) {
      displayMaterials.push({ key: 'mora-total', name: 'Мора', category: 'mora', quantity: plan.mora });
    }
    const groups = new Map();
    displayMaterials.forEach((item) => {
      const cat = item.category || 'other';
      if (!groups.has(cat)) groups.set(cat, []);
      groups.get(cat).push(item);
    });

    const categoryOrder = Object.keys(CATEGORY_LABELS);
    const sortedGroups = [...groups.entries()].sort((a, b) => categoryOrder.indexOf(a[0]) - categoryOrder.indexOf(b[0]));
    el.materialGrid.innerHTML = sortedGroups.map(([category, items]) => `
      <section class="material-group">
        <h4 class="material-group-title">✧ ${escapeHtml(categoryLabel(category))}</h4>
        <div class="material-items">
          ${items.map((item) => {
            const image = materialImage(item);
            const initials = escapeHtml(item.name.split(/\s+/).slice(0, 2).map((part) => part[0] || '').join('').toUpperCase());
            const imageMarkup = isSafeImageUrl(image) ? `<img src="${escapeHtml(image)}" alt="" loading="lazy">` : initials;
            const source = materialSource(item);
            return `<div class="material-item" title="${escapeHtml(item.name)}${source ? ` · ${escapeHtml(source)}` : ''}">
              <div class="material-icon">${imageMarkup}</div>
              <div class="material-text"><b>${escapeHtml(item.name)}</b><small>${escapeHtml(source || 'Материал')}</small></div>
              <strong class="material-quantity">${numberFormat(item.quantity)}</strong>
            </div>`;
          }).join('')}
        </div>
      </section>`).join('') || '<div class="empty-materials"><span>◇</span><b>Нет материалов для указанного диапазона</b><small>Измени конечные уровни и повтори расчёт.</small></div>';

    el.stepList.innerHTML = plan.steps.map((step) => {
      const list = step.materials.map((item) => `${item.name}: ${numberFormat(item.quantity)}`).join(' · ');
      const moraLines = step.moraBreakdown;
      const moraText = moraLines.leveling || moraLines.ascension || moraLines.talents
        ? `Мора: ${numberFormat(step.mora)} (уровень ${numberFormat(moraLines.leveling)}, прорыв ${numberFormat(moraLines.ascension)}, таланты ${numberFormat(moraLines.talents)})`
        : `Мора: ${numberFormat(step.mora)}`;
      return `<div class="step-card"><h4>${escapeHtml(step.label)}</h4><p>${escapeHtml(moraText)}${step.exp ? ` · Опыт персонажа: ${numberFormat(step.exp)} EXP` : ''}</p><p>${escapeHtml(list || 'В этом этапе нет отдельных материалов.')}</p></div>`;
    }).join('');
    el.stepSection.hidden = plan.steps.length === 0;
    el.posterWatermark.textContent = el.watermark.value.trim() || APP_CONFIG.defaultWatermark;
    updateCharacterArtwork(state.selectedCharacter);
    applyTheme(state.selectedCharacter);
  }

  function bindEvents() {
    el.select.addEventListener('change', () => selectCharacter(el.select.value));
    el.search.addEventListener('input', () => {
      const needle = el.search.value.trim().toLowerCase();
      [...el.select.options].forEach((option) => {
        option.hidden = Boolean(needle) && !option.textContent.toLowerCase().includes(needle);
      });
      const firstMatch = [...el.select.options].find((option) => !option.hidden);
      if (firstMatch && ![...el.select.selectedOptions].some((option) => !option.hidden)) {
        el.select.value = firstMatch.value;
        selectCharacter(firstMatch.value);
      }
    });
    el.name.addEventListener('change', () => { el.posterName.textContent = el.name.value.toUpperCase(); });
    el.watermark.addEventListener('input', () => { el.posterWatermark.textContent = el.watermark.value.trim() || APP_CONFIG.defaultWatermark; });
    el.charImage.addEventListener('change', () => updateCharacterArtwork(state.selectedCharacter));
    el.bgImage.addEventListener('change', () => updateCharacterArtwork(state.selectedCharacter));
    el.accent.addEventListener('change', () => applyTheme(state.selectedCharacter));
    el.generate.addEventListener('click', calculate);
    el.print.addEventListener('click', () => window.print());
    document.querySelectorAll('[data-talent-preset]').forEach((button) => {
      button.addEventListener('click', () => {
        const value = button.dataset.talentPreset;
        [el.talentNormal, el.talentSkill, el.talentBurst].forEach((select) => { select.value = value; });
      });
    });
  }

  function loadSavedPreferences() {
    try {
      const saved = JSON.parse(localStorage.getItem('teyvat-card-preferences') || '{}');
      if (saved.watermark) el.watermark.value = saved.watermark;
      if (saved.characterImages && state.selectedCharacter) {
        const savedItem = saved.characterImages[state.selectedCharacter.key];
        if (savedItem?.portrait) el.charImage.value = savedItem.portrait;
        if (savedItem?.background) el.bgImage.value = savedItem.background;
      }
    } catch { /* Повреждённые или недоступные настройки не мешают запуску. */ }
  }

  function savePreferences() {
    try {
      const saved = JSON.parse(localStorage.getItem('teyvat-card-preferences') || '{}');
      saved.watermark = el.watermark.value;
      saved.characterImages = saved.characterImages || {};
      saved.characterImages[state.selectedCharacter.key] = { portrait: el.charImage.value, background: el.bgImage.value };
      localStorage.setItem('teyvat-card-preferences', JSON.stringify(saved));
    } catch { /* localStorage может быть недоступен в приватном режиме. */ }
  }

  function start() {
    populateTalentSelects();
    el.watermark.value = APP_CONFIG.defaultWatermark;
    bindEvents();
    populateSelect();
    loadSavedPreferences();
    el.posterWatermark.textContent = el.watermark.value.trim() || APP_CONFIG.defaultWatermark;
    updatePosterIdentity(state.selectedCharacter);
    el.watermark.addEventListener('change', savePreferences);
    el.charImage.addEventListener('change', savePreferences);
    el.bgImage.addEventListener('change', savePreferences);
    loadRoster();
  }

  document.addEventListener('DOMContentLoaded', start);
})();
```

---

## `scripts/sync-catalog.mjs`

```javascript
/**
 * Ежедневная синхронизация каталога из неофициального Genshin API в Supabase.
 * Запускается GitHub Actions; секретный ключ никогда не попадает в браузер.
 */

const API_BASE = (process.env.GENSHIN_API_BASE || 'https://genshin-api.deve.sh').replace(/\/$/, '');
const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
// Предпочтителен новый sb_secret_*; legacy service_role поддерживается для старых проектов.
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';

function requireEnv(name, value) {
  if (!value) throw new Error(`Не задана переменная окружения ${name}.`);
}

async function getJson(url) {
  const response = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'GenshinCardGenerator-CatalogSync/1.0' },
    signal: AbortSignal.timeout(45_000)
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(`Источник вернул HTTP ${response.status}: ${JSON.stringify(body).slice(0, 500)}`);
  }
  return body;
}

function normalizeCharacter(record) {
  const key = String(record.key || '').trim();
  const name = String(record.name || '').trim();
  if (!key || !name) return null;

  // Сохраняем только необходимые клиенту поля. Это уменьшает размер JSON-снимка.
  return {
    key,
    name,
    title: record.title || '',
    vision: record.vision || record.element || '',
    weapon: record.weapon || record.weapon_type || '',
    rarity: Number(record.rarity) || 5,
    nation: record.nation || '',
    description: record.description || '',
    img: record.img && typeof record.img === 'object' ? {
      portrait: record.img.portrait || '',
      card: record.img.card || '',
      banner: record.img.banner || '',
      icon: record.img.icon || '',
      'icon-big': record.img['icon-big'] || ''
    } : {}
  };
}

async function main() {
  requireEnv('SUPABASE_URL', SUPABASE_URL);
  requireEnv('SUPABASE_SECRET_KEY (или legacy SUPABASE_SERVICE_ROLE_KEY)', SUPABASE_SECRET_KEY);

  console.log(`Получаю каталог из ${API_BASE}…`);
  const upstream = await getJson(`${API_BASE}/characters?details=true&sort=name&order=asc`);
  if (!Array.isArray(upstream.characters)) {
    throw new Error('В ответе API отсутствует массив characters. Таблица не изменена.');
  }

  const characters = upstream.characters.map(normalizeCharacter).filter(Boolean);
  if (characters.length < 20) {
    throw new Error(`Получено подозрительно мало персонажей (${characters.length}). Обновление отменено, чтобы не затереть рабочий каталог.`);
  }

  const now = new Date().toISOString();
  const row = {
    id: 1,
    characters,
    source: API_BASE,
    source_updated_at: upstream.updated_at || upstream.last_updated || null,
    synced_at: now,
    character_count: characters.length
  };

  console.log(`Отправляю ${characters.length} персонажей в Supabase…`);
  const endpoint = `${SUPABASE_URL}/rest/v1/character_catalog?on_conflict=id`;
  const headers = {
    // Новые sb_secret_* ключи передаём только в apikey.
    apikey: SUPABASE_SECRET_KEY,
    'Content-Type': 'application/json',
    Prefer: 'resolution=merge-duplicates,return=minimal'
  };
  // Для legacy service_role JWT требуется ещё Authorization: Bearer.
  if (SUPABASE_SECRET_KEY.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${SUPABASE_SECRET_KEY}`;
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(row),
    signal: AbortSignal.timeout(45_000)
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => 'не удалось прочитать ответ');
    throw new Error(`Supabase вернул HTTP ${response.status}: ${detail.slice(0, 1000)}`);
  }

  console.log(`Готово: ${characters.length} персонажей синхронизировано в ${now}.`);
}

main().catch((error) => {
  console.error(`Ошибка синхронизации: ${error.message}`);
  process.exitCode = 1;
});
```

---

## `supabase/schema.sql`

```sql
-- Genshin Card Generator: публичный каталог персонажей.
-- Выполнить один раз в Supabase → SQL Editor → New query.

create table if not exists public.character_catalog (
  id smallint primary key check (id = 1),
  characters jsonb not null default '[]'::jsonb,
  source text not null default 'genshin-api.deve.sh',
  source_updated_at timestamptz,
  synced_at timestamptz not null default now(),
  character_count integer not null default 0
);

comment on table public.character_catalog is
  'Единый снимок каталога персонажей Genshin Impact, автоматически синхронизируемый GitHub Actions.';

alter table public.character_catalog enable row level security;
grant usage on schema public to anon, authenticated;

-- Браузеру разрешено только читать публичный каталог.
revoke all on table public.character_catalog from anon, authenticated;
grant select on table public.character_catalog to anon, authenticated;

drop policy if exists "Public can read character catalog" on public.character_catalog;
create policy "Public can read character catalog"
  on public.character_catalog
  for select
  to anon, authenticated
  using (true);

-- Запись выполняется только GitHub Actions с серверным service_role ключом.
-- Не добавляйте политики INSERT/UPDATE для anon или authenticated.
```

---

## `.github/workflows/sync-genshin-catalog.yml`

```yaml
name: Sync Genshin character catalog

on:
  # Каждый день в 06:23 UTC. Запускать не на границе часа, чтобы снизить задержки очереди.
  schedule:
    - cron: '23 6 * * *'
  # Позволяет выполнить обновление вручную из вкладки Actions.
  workflow_dispatch:

permissions:
  contents: read

concurrency:
  group: genshin-catalog-sync
  cancel-in-progress: false

jobs:
  sync:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '22'

      - name: Sync catalog to Supabase
        env:
          SUPABASE_URL: ${{ secrets.SUPABASE_URL }}
          SUPABASE_SECRET_KEY: ${{ secrets.SUPABASE_SECRET_KEY }}
          GENSHIN_API_BASE: https://genshin-api.deve.sh
        run: node scripts/sync-catalog.mjs
```

---

## `.github/workflows/deploy-pages.yml`

```yaml
name: Deploy static site to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: github-pages
  cancel-in-progress: true

jobs:
  deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Prepare static site folder
        run: |
          mkdir -p _site
          cp index.html _site/
          cp -R css js assets _site/
          touch _site/.nojekyll

      - name: Upload Pages artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: _site

      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
```

---

## `README.md`

````markdown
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
````

---

## `.gitignore`

```text
# Local secrets / environment files
.env
.env.*
!.env.example

# Generated deployment directory
_site/

# OS/editor files
.DS_Store
Thumbs.db
.vscode/
.idea/
```
