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
