(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const fileInput = $('file-input');
  const dropZone = $('drop-zone');
  const jsonInput = $('json-input');
  const message = $('import-message');
  const results = $('results-section');
  let importedPulls = [];
  let sourceLabel = 'Импорт';

  const aliases = {
    time: ['time','date','datetime','wish_time','祈愿时间','时间','дата','время','дата и время','祈願时间'],
    name: ['name','item_name','item','title','名称','物品名称','название','предмет','имя'],
    itemType: ['item_type','type','itemtype','类型','物品类型','тип','вид'],
    banner: ['gacha_type','gachaType','banner_type','wish_type','banner','祈愿类型','祈愿类别','тип молитвы','баннер'],
    rarity: ['rank_type','rarity','star','stars','rank','稀有度','редкость','звёзды','звезды'],
    uid: ['uid','player_uid','账号','uid аккаунта']
  };

  function field(row, names) {
    if (!row || typeof row !== 'object') return undefined;
    const entries = Object.entries(row);
    for (const wanted of names) {
      const match = entries.find(([key]) => key.toLowerCase().trim() === wanted.toLowerCase());
      if (match && match[1] !== '' && match[1] != null) return match[1];
    }
    return undefined;
  }

  function bannerName(value) {
    const s = String(value ?? '').toLowerCase();
    if (['301','400'].includes(s) || /character|персонаж|персонаж|角色/.test(s)) return 'Молитва события персонажа';
    if (s === '302' || /weapon|оруж|武器/.test(s)) return 'Молитва события оружия';
    if (s === '200' || /standard|стандарт|обычн|常驻/.test(s)) return 'Стандартная молитва';
    if (s === '100' || /beginner|нович|初心者/.test(s)) return 'Молитва новичка';
    if (s === '500' || /chronicled|летопис|хроник|集录/.test(s)) return 'Хроники';
    return String(value || 'Не определён');
  }

  function rarityValue(value, row) {
    let v = value;
    if (v == null || v === '') v = field(row, ['rank_type','rarity','star','stars','稀有度','редкость']);
    const s = String(v ?? '').toLowerCase().replace(/★|звезд|星/g, '').trim();
    const m = s.match(/[345]/);
    return m ? Number(m[0]) : null;
  }

  function toDate(value) {
    if (value == null || value === '') return null;
    if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
    if (typeof value === 'number' && window.XLSX?.SSF?.parse_date_code) {
      const d = window.XLSX.SSF.parse_date_code(value);
      if (d) return new Date(Date.UTC(d.y, d.m - 1, d.d, d.H, d.M, Math.floor(d.S)));
    }
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  function parseCsv(text) {
    const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(line => line.trim());
    if (!lines.length) return [];
    const delimiter = (lines[0].match(/;/g) || []).length > (lines[0].match(/,/g) || []).length ? ';' : ',';
    return lines.map(line => {
      const cells = [];
      let current = '', quoted = false;
      for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (c === '"') {
          if (quoted && line[i + 1] === '"') { current += '"'; i++; }
          else quoted = !quoted;
        } else if (c === delimiter && !quoted) {
          cells.push(current); current = '';
        } else current += c;
      }
      cells.push(current);
      return cells;
    }).filter(row => row.some(cell => String(cell).trim())).map((row, i, all) => {
      const headers = all[0].map(h => String(h).trim());
      if (i === 0) return null;
      return Object.fromEntries(headers.map((h, n) => [h, row[n] ?? '']));
    }).filter(Boolean);
  }

  function extractRows(data) {
    if (Array.isArray(data)) return data;
    if (!data || typeof data !== 'object') throw new Error('В файле не найден список записей.');
    const candidates = [
      data.list, data.data?.list, data.wishes, data.pulls, data.records,
      data.history, data.items, data.result?.list
    ];
    const found = candidates.find(Array.isArray);
    if (found) return found;
    if (Array.isArray(data.data)) return data.data;
    throw new Error('Не удалось найти массив истории. Нужен JSON-массив или объект с полем list / wishes / pulls.');
  }

  function normalizeRows(rows) {
    const normalized = [];
    let skipped = 0;
    for (const row of rows) {
      const timeRaw = field(row, aliases.time) ?? row.time;
      const nameRaw = field(row, aliases.name) ?? row.name;
      const itemTypeRaw = field(row, aliases.itemType) ?? row.type;
      const bannerRaw = field(row, aliases.banner) ?? row.gacha_type ?? row.banner;
      const date = toDate(timeRaw);
      const name = String(nameRaw ?? '').trim();
      if (!date || !name) { skipped++; continue; }

      const itemTypeText = String(itemTypeRaw ?? '').toLowerCase();
      const itemType = /weapon|оруж|武器/.test(itemTypeText) ? 'Оружие'
        : /character|персонаж|角色/.test(itemTypeText) ? 'Персонаж'
        : (itemTypeText ? String(itemTypeRaw) : 'Не определён');
      const rarity = rarityValue(field(row, aliases.rarity), row);
      const banner = bannerName(bannerRaw);
      normalized.push({
        date: date.toISOString(),
        name,
        itemType,
        banner,
        rarity,
        raw: row
      });
    }
    normalized.sort((a,b) => new Date(a.date) - new Date(b.date));
    const counters = new Map();
    const bannerCounts = new Map();
    for (const pull of normalized) {
      const key = pull.banner;
      const count = counters.get(key) || { total: 0, since5: 0, since4: 0 };
      count.total++;
      count.since5++;
      count.since4++;
      pull.pullNumber = count.total;
      pull.pity5 = count.since5;
      pull.pity4 = count.since4;
      if (pull.rarity === 5) count.since5 = 0;
      if (pull.rarity === 4) count.since4 = 0;
      counters.set(key, count);
      bannerCounts.set(key, (bannerCounts.get(key) || 0) + 1);
    }
    return { pulls: normalized, skipped, bannerCounts };
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  function showMessage(text, kind) {
    message.textContent = text;
    message.className = 'wish-lab-message' + (kind ? ' is-' + kind : '');
  }

  function render(data) {
    importedPulls = data.pulls;
    $('stat-total').textContent = importedPulls.length.toLocaleString('ru-RU');
    $('stat-five').textContent = importedPulls.filter(p => p.rarity === 5).length.toLocaleString('ru-RU');
    $('stat-four').textContent = importedPulls.filter(p => p.rarity === 4).length.toLocaleString('ru-RU');
    $('stat-unknown').textContent = importedPulls.filter(p => p.rarity == null).length.toLocaleString('ru-RU');
    $('rows-count').textContent = importedPulls.length.toLocaleString('ru-RU') + ' записей';
    $('source-name').textContent = sourceLabel;

    $('banner-summary').innerHTML = [...data.bannerCounts.entries()].map(([name,count]) =>
      '<article class="wish-lab-banner-card"><span>' + escapeHtml(name) + '</span><strong>' + count.toLocaleString('ru-RU') + '</strong></article>'
    ).join('') || '<p class="wish-lab-message">Тип баннера не распознан.</p>';

    const rows = importedPulls.slice().reverse().slice(0, 500);
    $('wish-rows').innerHTML = rows.map((p, index) => {
      const rarityClass = p.rarity === 5 ? 'wish-lab-rarity-5' : p.rarity === 4 ? 'wish-lab-rarity-4' : 'wish-lab-unknown';
      const pity = p.rarity === 5 ? p.pity5 : p.rarity === 4 ? p.pity4 : '—';
      return '<tr><td>' + (importedPulls.length - index) + '</td><td>' + escapeHtml(new Date(p.date).toLocaleString('ru-RU')) +
        '</td><td>' + escapeHtml(p.banner) + '</td><td>' + escapeHtml(p.name) + '</td><td>' + escapeHtml(p.itemType) +
        '</td><td class="' + rarityClass + '">' + (p.rarity ? p.rarity + '★' : '—') + '</td><td>' + pity + '</td></tr>';
    }).join('');
    if (importedPulls.length > 500) {
      $('wish-rows').insertAdjacentHTML('beforeend', '<tr><td colspan="7">Показаны последние 500 записей. Экспорт содержит полную историю.</td></tr>');
    }
    results.hidden = false;
    results.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function loadFile(file) {
    if (!file) return;
    sourceLabel = file.name;
    const ext = file.name.split('.').pop().toLowerCase();
    try {
      let raw;
      if (ext === 'json') {
        raw = JSON.parse(await file.text());
        raw = extractRows(raw);
      } else if (ext === 'csv') {
        raw = parseCsv(await file.text());
      } else if (ext === 'xlsx' || ext === 'xls') {
        if (!window.XLSX) throw new Error('Библиотека Excel не загрузилась. Проверь подключение к интернету или используй CSV / JSON.');
        const bytes = await file.arrayBuffer();
        const workbook = window.XLSX.read(bytes, { type: 'array', cellDates: true });
        let sheetRows = [];
        for (const sheetName of workbook.SheetNames) {
          const values = window.XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: '', raw: true });
          if (values.length > sheetRows.length) sheetRows = values;
        }
        raw = sheetRows;
      } else {
        throw new Error('Этот формат файла не поддерживается.');
      }
      const parsed = normalizeRows(raw);
      if (!parsed.pulls.length) throw new Error('Не найдено записей с распознаваемыми датой и названием предмета. Проверь заголовки таблицы.');
      render(parsed);
      showMessage('Готово: обработано ' + parsed.pulls.length.toLocaleString('ru-RU') + ' записей. Пропущено строк: ' + parsed.skipped + '.', 'success');
    } catch (error) {
      showMessage(error.message || 'Не удалось прочитать файл.', 'error');
      results.hidden = true;
    }
  }

  async function analyzeText() {
    const text = jsonInput.value.trim();
    if (!text) { showMessage('Сначала выбери файл или вставь JSON.', 'error'); return; }
    try {
      const raw = extractRows(JSON.parse(text));
      sourceLabel = 'Вставленный JSON';
      const parsed = normalizeRows(raw);
      if (!parsed.pulls.length) throw new Error('В JSON не найдены подходящие записи истории.');
      render(parsed);
      showMessage('Готово: обработано ' + parsed.pulls.length.toLocaleString('ru-RU') + ' записей. Пропущено строк: ' + parsed.skipped + '.', 'success');
    } catch (error) {
      showMessage(error.message || 'Не удалось разобрать JSON.', 'error');
    }
  }


  const wishStorageKey = 'aurumascend.wish-history.v1';
  const pageSize = 20;
  const maxPagesPerBanner = 500;
  const apiBannerTypes = [
    { code: '100', label: 'Молитва новичка' },
    { code: '200', label: 'Стандартная молитва' },
    { code: '301', label: 'Молитва события персонажа' },
    { code: '302', label: 'Молитва события оружия' },
    { code: '500', label: 'Хроники' }
  ];
  let importController = null;

  function readStoredApiHistory() {
    try {
      const value = JSON.parse(localStorage.getItem(wishStorageKey) || 'null');
      if (value && Array.isArray(value.pulls)) return value;
    } catch (error) {
      console.warn('Could not read local wish history cache.');
    }
    return { version: 1, uid: '', pulls: [] };
  }

  function storedType(row) {
    const code = String(row.gacha_type ?? row.gachaType ?? '');
    return code === '400' ? '301' : code;
  }

  function recordKey(row, uid) {
    const id = row.id ?? row.wish_id;
    if (id != null && id !== '') return String(uid || row.uid || '') + ':' + String(id);
    return [uid || row.uid || '', storedType(row), row.time || '', row.name || ''].join(':');
  }

  function parseWishTime(value) {
    if (typeof value === 'string') {
      const match = value.match(/^(\\d{4})-(\\d{2})-(\\d{2})[ T](\\d{2}):(\\d{2}):(\\d{2})$/);
      if (match) return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), Number(match[4]), Number(match[5]), Number(match[6]));
    }
    return toDate(value);
  }

  function setAutoMessage(text, kind) {
    const node = $('auto-import-message');
    node.textContent = text;
    node.className = 'wish-lab-message' + (kind ? ' is-' + kind : '');
  }

  function setProgress(percent, stage) {
    $('auto-import-progress-wrap').hidden = false;
    $('auto-import-progress').style.width = Math.max(0, Math.min(100, percent)) + '%';
    $('auto-import-percent').textContent = Math.round(percent) + '%';
    $('auto-import-stage').textContent = stage;
  }

  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async function requestWishPage(historyUrl, server, gachaType, page, endId, signal) {
    if (!window.SUPABASE_CONFIG?.url || !window.SUPABASE_CONFIG?.publishableKey || !window.SUPABASE_CONFIG?.anonKey) {
      throw new Error('Не найдена публичная конфигурация Supabase. Обнови страницу после публикации.');
    }
    const endpoint = window.SUPABASE_CONFIG.url.replace(/\\/$/, '') + '/functions/v1/wish-history-proxy';
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: window.SUPABASE_CONFIG.publishableKey,
        Authorization: 'Bearer ' + window.SUPABASE_CONFIG.anonKey
      },
      body: JSON.stringify({
        historyUrl,
        server,
        gachaType,
        page,
        endId,
        size: pageSize,
        lang: 'ru-ru'
      }),
      signal
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || data.message || ('Ошибка прокси HoYoverse: HTTP ' + response.status));
    }
    if (Number(data.retcode) !== 0) {
      throw new Error(data.message || ('HoYoverse вернул код ошибки ' + data.retcode));
    }
    return data;
  }

  async function runAutomaticImport() {
    const input = $('wish-history-url');
    const historyUrl = input.value.trim();
    const server = $('wish-server').value;
    if (!historyUrl) {
      setAutoMessage('Вставь полную ссылку истории молитв из игры.', 'error');
      input.focus();
      return;
    }
    let parsedUrl;
    try {
      parsedUrl = new URL(historyUrl);
    } catch {
      setAutoMessage('Ссылка выглядит некорректно. Нужен полный URL, а не только authkey.', 'error');
      return;
    }
    if (parsedUrl.protocol !== 'https:' || !parsedUrl.searchParams.get('authkey')) {
      setAutoMessage('В ссылке не найден параметр authkey. Проверь, что скопирован полный URL истории молитв.', 'error');
      return;
    }

    const importButton = $('auto-import-button');
    const cancelButton = $('cancel-auto-import-button');
    importController = new AbortController();
    importButton.disabled = true;
    cancelButton.hidden = false;
    importButton.textContent = 'Импорт выполняется…';
    setProgress(1, 'Подготовка запроса к HoYoverse…');
    setAutoMessage('Ссылка используется только во время текущего импорта. Она не сохраняется в localStorage или базе данных.');

    try {
      const stored = readStoredApiHistory();
      const oldRows = stored.pulls || [];
      let uid = stored.uid ? String(stored.uid) : '';
      const additions = [];
      let totalPages = 0;
      let completedTypes = 0;
      let detectedRegion = '';

      for (const type of apiBannerTypes) {
        if (importController.signal.aborted) throw new DOMException('Импорт остановлен.', 'AbortError');
        setProgress(3 + completedTypes * 18, 'Проверяю: ' + type.label);
        const previousRows = oldRows.filter(row => storedType(row) === type.code);
        const newestOld = previousRows.reduce((max, row) => {
          const time = parseWishTime(row.time)?.getTime() ?? 0;
          return Math.max(max, time);
        }, 0);

        let page = 1;
        let endId = '0';
        let finishedBanner = false;

        while (page <= maxPagesPerBanner) {
          if (importController.signal.aborted) throw new DOMException('Импорт остановлен.', 'AbortError');

          const payload = await requestWishPage(historyUrl, server, type.code, page, endId, importController.signal);
          detectedRegion = payload.data?.region || detectedRegion;
          const list = Array.isArray(payload.data?.list) ? payload.data.list : [];
          if (list.length === 0) {
            finishedBanner = true;
            break;
          }

          let reachedPreviouslySaved = false;
          for (const row of list) {
            const rowUid = row.uid == null ? '' : String(row.uid);
            if (rowUid) {
              if (uid && uid !== rowUid) {
                throw new Error('Ссылка принадлежит другому UID, чем сохранённая история. Очисти локальную историю или используй правильный аккаунт.');
              }
              uid = rowUid;
            }
            const rowDate = parseWishTime(row.time);
            if (!rowDate) continue;
            if (newestOld && rowDate.getTime() <= newestOld) {
              reachedPreviouslySaved = true;
              break;
            }
            additions.push({ ...row, gacha_type: String(row.gacha_type || type.code) });
          }

          totalPages++;
          const progress = Math.min(94, 4 + completedTypes * 18 + Math.min(14, page * 1.4));
          setProgress(progress, type.label + ' · страница ' + page + ' · новых записей: ' + additions.length.toLocaleString('ru-RU'));

          if (reachedPreviouslySaved || list.length < pageSize) {
            finishedBanner = true;
            break;
          }
          const last = list[list.length - 1];
          if (!last.id) {
            throw new Error('HoYoverse не вернул идентификатор последней записи для перехода к следующей странице.');
          }
          endId = String(last.id);
          page++;
          await sleep(650);
        }

        if (!finishedBanner && page > maxPagesPerBanner) {
          throw new Error('Достигнут защитный предел страниц для ' + type.label + '. Импорт остановлен, чтобы избежать бесконечных запросов.');
        }

        completedTypes++;
        setProgress(4 + completedTypes * 18, 'Завершено: ' + type.label);
        await sleep(350);
      }

      const merged = new Map();
      for (const row of oldRows) merged.set(recordKey(row, uid), row);
      for (const row of additions) merged.set(recordKey(row, uid), row);
      const allRows = Array.from(merged.values()).sort((a, b) => {
        return (parseWishTime(a.time)?.getTime() ?? 0) - (parseWishTime(b.time)?.getTime() ?? 0);
      });

      try {
        localStorage.setItem(wishStorageKey, JSON.stringify({
          version: 1,
          uid,
          region: detectedRegion,
          updatedAt: new Date().toISOString(),
          pulls: allRows
        }));
      } catch {
        throw new Error('Недостаточно места в локальном хранилище браузера. Экспортируй старую историю и освободи место.');
      }

      const parsed = normalizeRows(allRows);
      sourceLabel = 'HoYoverse API · ' + server + (uid ? ' · UID ' + uid : '');
      render(parsed);
      setProgress(100, 'Импорт завершён');
      const addedCount = allRows.length - oldRows.length;
      setAutoMessage(
        addedCount > 0
          ? 'Готово! Добавлено новых записей: ' + addedCount.toLocaleString('ru-RU') + '. Всего сохранено локально: ' + allRows.length.toLocaleString('ru-RU') + '.'
          : 'Новых записей нет — история уже актуальна. Локально сохранено: ' + allRows.length.toLocaleString('ru-RU') + '.',
        'success'
      );
      input.value = '';
    } catch (error) {
      if (error.name === 'AbortError') {
        setAutoMessage('Импорт остановлен. Уже сохранённая история не повреждена.', 'error');
        $('auto-import-progress-wrap').hidden = true;
      } else {
        setAutoMessage(error.message || 'Не удалось получить историю от HoYoverse.', 'error');
      }
    } finally {
      importController = null;
      importButton.disabled = false;
      importButton.innerHTML = 'Получить историю из HoYoverse <span>↗</span>';
      cancelButton.hidden = true;
    }
  }

  $('auto-import-button').addEventListener('click', runAutomaticImport);
  $('cancel-auto-import-button').addEventListener('click', () => {
    if (importController) importController.abort();
  });
  $('toggle-wish-url').addEventListener('click', () => {
    const input = $('wish-history-url');
    input.type = input.type === 'password' ? 'text' : 'password';
  });

  // Restore previously imported records without asking the user to paste the authkey again.
  const cachedHistory = readStoredApiHistory();
  if (cachedHistory.pulls.length) {
    const cached = normalizeRows(cachedHistory.pulls);
    sourceLabel = 'Локальная история' + (cachedHistory.uid ? ' · UID ' + cachedHistory.uid : '');
    render(cached);
    setAutoMessage('Восстановлена история из браузера: ' + cachedHistory.pulls.length.toLocaleString('ru-RU') + ' записей. Секретная ссылка не хранится.');
  }

  function exportJson() {
    const payload = {
      app: 'AurumAscend Wish Lab',
      version: 1,
      exportedAt: new Date().toISOString(),
      pulls: importedPulls.map(({ raw, ...pull }) => pull)
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = 'aurumascend-wish-history.json'; link.click();
    URL.revokeObjectURL(url);
  }

  dropZone.addEventListener('click', () => fileInput.click());
  dropZone.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); fileInput.click(); }});
  fileInput.addEventListener('change', () => loadFile(fileInput.files[0]));
  ['dragenter','dragover'].forEach(type => dropZone.addEventListener(type, event => { event.preventDefault(); dropZone.classList.add('is-dragging'); }));
  ['dragleave','drop'].forEach(type => dropZone.addEventListener(type, event => { event.preventDefault(); dropZone.classList.remove('is-dragging'); }));
  dropZone.addEventListener('drop', event => loadFile(event.dataTransfer.files[0]));
  $('analyze-button').addEventListener('click', analyzeText);
  $('clear-input-button').addEventListener('click', () => { jsonInput.value = ''; fileInput.value = ''; showMessage('Поле ввода очищено.'); });
  $('export-button').addEventListener('click', exportJson);
  $('reset-results-button').addEventListener('click', () => {
    importedPulls = [];
    results.hidden = true;
    showMessage('Загруженная история удалена из памяти вкладки.');
  });
})();
