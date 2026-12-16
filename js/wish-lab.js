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
