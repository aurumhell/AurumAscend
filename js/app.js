/* Основная логика AurumAscend: каталог, расчёт, локализация и PNG-экспорт. */
(() => {
  'use strict';

  const API = APP_CONFIG.apiBase.replace(/\/$/, '');
  const $ = (selector) => document.querySelector(selector);
  const I = window.AurumI18n;
  const state = {
    characters: [...APP_CONFIG.fallbackCharacters],
    selectedCharacter: APP_CONFIG.fallbackCharacters[0],
    characterDetails: null,
    lastPlan: null,
    isApiRoster: false,
    isSupabaseRoster: false,
    assetCatalog: { characters: {}, materials: {} },
    selectionToken: 0
  };

  const el = {
    search: $('#character-search'), select: $('#character-select'), name: $('#character-name'), rarity: $('#rarity'),
    levelFrom: $('#level-from'), levelTo: $('#level-to'), fromAscended: $('#from-ascended'), toAscended: $('#to-ascended'),
    talentNormal: $('#talent-normal'), talentSkill: $('#talent-skill'), talentBurst: $('#talent-burst'),
    charImage: $('#character-image'), bgImage: $('#background-image'), accent: $('#accent-color'), language: $('#language-select'),
    generate: $('#generate-button'), status: $('#status-message'), connection: $('#connection-label'), rosterHint: $('#roster-hint'), dataStatus: $('#character-data-status'),
    poster: $('#poster'), posterImage: $('#poster-character-image'), placeholder: $('#art-placeholder'), posterName: $('#poster-character-name'),
    posterSubtitle: $('#poster-character-subtitle'), baseStats: $('#poster-base-stats'), characterMeta: $('#character-meta'), posterWatermark: $('#poster-watermark'),
    summaryLevel: $('#summary-level'), summaryTalents: $('#summary-talents'), summaryMora: $('#summary-mora'),
    materialGrid: $('#material-grid'), stepSection: $('#steps-section'), stepList: $('#step-list'), print: $('#print-button'), png: $('#download-png-button')
  };

  const TALENT_KEYS = { normal: 'normal_attack', skill: 'elemental_skill', burst: 'elemental_burst' };
  const CATEGORY_ORDER = Object.keys(CATEGORY_LABELS);

  function t(key, vars) { return I.t(`ui.${key}`, vars); }
  function setStatus(message, type = '') {
    el.status.textContent = message;
    el.status.className = `status-message ${type}`.trim();
  }
  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  }
  function numberFormat(value) {
    return new Intl.NumberFormat(I.getLanguage() === 'ru' ? 'ru-RU' : 'en-US').format(Math.round(Number(value) || 0));
  }
  function shortNumber(value) {
    const n = Math.round(Number(value) || 0);
    if (I.getLanguage() === 'ru') {
      if (n >= 1000000) return `${(n / 1000000).toFixed(2).replace('.', ',')} млн`;
      if (n >= 10000) return `${(n / 1000).toFixed(1).replace('.', ',')} тыс.`;
    } else {
      if (n >= 1000000) return `${(n / 1000000).toFixed(2)}M`;
      if (n >= 10000) return `${(n / 1000).toFixed(1)}K`;
    }
    return numberFormat(n);
  }
  function toSlug(value) { return String(value || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function isSafeHttpUrl(value) {
    try { const url = new URL(value); return url.protocol === 'https:' || url.protocol === 'http:'; } catch { return false; }
  }
  function isSafeImageUrl(value) {
    const raw = String(value || '').trim();
    if (isSafeHttpUrl(raw) || /^data:image\/svg\+xml;charset=utf-8,/i.test(raw)) return true;
    return /^\.?\/?assets\/[a-z0-9_./-]+\.(?:png|jpe?g|webp|gif)$/i.test(raw) && !raw.includes('..');
  }

  async function fetchJson(url, options = {}) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), APP_CONFIG.requestTimeoutMs || 18000);
    try {
      const response = await fetch(url, { ...options, signal: controller.signal, headers: { Accept: 'application/json', ...(options.headers || {}) } });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || payload.message || `HTTP ${response.status}`);
      return payload;
    } finally { clearTimeout(timeout); }
  }

  function localizedCharacterName(character) { return I.characterName(character); }
  function localizedElement(value) {
    if (!value) return t('unknownElement');
    const result = I.t(`elements.${value}`);
    return result.startsWith('elements.') ? (I.getLanguage() === 'ru' ? I.transliterate(value) : value) : result;
  }
  function localizedWeapon(value) {
    if (!value) return t('weaponUnknown');
    const result = I.t(`weapons.${value}`);
    return result.startsWith('weapons.') ? (I.getLanguage() === 'ru' ? I.transliterate(value) : value) : result;
  }
  function localizedNation(value) {
    if (!value) return '';
    const translated = I.t(`nations.${value}`);
    if (!translated.startsWith('nations.')) return translated;
    return I.getLanguage() === 'ru' ? I.transliterate(value) : value;
  }
  function localizedStatName(value) {
    const key = String(value || '').toLowerCase().replace(/[^a-z]/g, '');
    const ru = { hp: 'Здоровье', hppercent: 'Здоровье', atk: 'Сила атаки', atkpercent: 'Сила атаки', def: 'Защита', defpercent: 'Защита', critrate: 'Шанс крит. попадания', critdmg: 'Крит. урон', energyrecharge: 'Восст. энергии', elementalmastery: 'Мастерство стихий' };
    const en = { hp: 'HP', hppercent: 'HP', atk: 'ATK', atkpercent: 'ATK', def: 'DEF', defpercent: 'DEF', critrate: 'CRIT Rate', critdmg: 'CRIT DMG', energyrecharge: 'Energy Recharge', elementalmastery: 'Elemental Mastery' };
    const normalized = key.replace(/ /g, '');
    return (I.getLanguage() === 'ru' ? ru[normalized] : en[normalized]) || value;
  }

  function localizedCategory(value) {
    if (!value) return t('unknownCategory');
    const result = I.t(`categories.${value}`);
    return result.startsWith('categories.') ? t('unknownCategory') : result;
  }
  function localizedTalent(key) { return t(({ normal: 'normalAttack', skill: 'elementalSkill', burst: 'elementalBurst' })[key]); }

  function normalizeRoster(records) {
    return (Array.isArray(records) ? records : []).map((record) => ({
      ...record,
      key: record.key || toSlug(record.name),
      name: record.name || record.key,
      apiName: record.apiName || record.name || record.key,
      vision: record.vision || record.element || null,
      weapon: record.weapon || record.weapon_type || null,
      rarity: Number(record.rarity) || null,
      nation: record.nation || record.region || null,
      img: record.img || record.images || {}
    })).filter((record) => record.key && record.name);
  }

  function mergeCatalog(records) {
    const merged = new Map(normalizeRoster(records).map((character) => [character.key, character]));
    const supplemental = [...APP_CONFIG.fallbackCharacters, ...APP_CONFIG.additionalCharacters];
    supplemental.forEach((local) => {
      const existing = merged.get(local.key) || {};
      merged.set(local.key, {
        ...existing,
        ...local,
        img: { ...(existing.img || {}), ...(local.img || {}) },
        apiName: local.apiName || existing.apiName || local.name,
        nameRu: local.nameRu || existing.nameRu,
        // Ветка GachaBase BETA приоритетна для новых персонажей и её статистики.
        vision: local.vision || existing.vision || null,
        weapon: local.weapon || existing.weapon || null,
        rarity: local.rarity || existing.rarity || null,
        nation: local.nation || existing.nation || null,
        baseStats: local.baseStats || existing.baseStats || null,
        talents: local.talents || existing.talents || null,
        materialTotals: local.materialTotals || existing.materialTotals || null,
        gachabaseUrl: local.gachabaseUrl || existing.gachabaseUrl || null,
        plannerAvailable: local.plannerAvailable ?? existing.plannerAvailable ?? true
      });
    });
    return [...merged.values()];
  }

  function formatSyncDate(value) {
    if (!value) return t('syncUnknown');
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return t('syncUnknown');
    return new Intl.DateTimeFormat(I.getLanguage() === 'ru' ? 'ru-RU' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  }

  function populateSelect() {
    const previousKey = el.select.value;
    const sorted = [...state.characters].sort((a, b) => localizedCharacterName(a).localeCompare(localizedCharacterName(b), I.getLanguage()));
    el.select.innerHTML = sorted.map((character) => {
      const meta = [character.vision ? localizedElement(character.vision) : '', character.weapon ? localizedWeapon(character.weapon) : '', character.rarity ? `${character.rarity} ★` : ''].filter(Boolean).join(' · ');
      const label = `${localizedCharacterName(character)}${meta ? ` · ${meta}` : ''}`;
      return `<option value="${escapeHtml(character.key)}">${escapeHtml(label)}</option>`;
    }).join('');
    const preferred = sorted.find((c) => c.key === previousKey) || sorted.find((c) => c.key === 'nahida') || sorted[0];
    if (preferred) {
      el.select.value = preferred.key;
      selectCharacter(preferred.key, false);
    }
  }

  async function localizeRosterNames() {
    if (I.getLanguage() !== 'ru') return;
    let cursor = 0;
    const missing = state.characters.filter((character) =>
      !character.nameRu && !I.getKnownName('characters', character.name, character.key)
    );
    const workers = Array.from({ length: Math.min(3, missing.length) }, async () => {
      while (cursor < missing.length) {
        const character = missing[cursor++];
        try {
          const localized = await I.localizeCharacter(character);
          if (localized && localized !== character.name) character.nameRu = localized;
        } catch { /* Для отсутствующих переводов оставляем понятную кириллическую запись. */ }
      }
    });
    await Promise.all(workers);
    populateSelect();
    if (state.selectedCharacter) selectCharacter(state.selectedCharacter.key, false);
  }

  async function loadRoster() {
    let supabaseError = '';
    el.connection.textContent = t('connectionChecking');
    if (window.GenshinSupabase && GenshinSupabase.isConfigured()) {
      try {
        const row = await GenshinSupabase.getCharacterCatalog();
        state.assetCatalog = row.asset_catalog || { characters: {}, materials: {}, betaPlans: {} };
        const characterAssetCount = Object.keys(state.assetCatalog.characters || {}).length;
        const materialAssetCount = Object.entries(state.assetCatalog.materials || {})
          .filter(([key, asset]) => asset && typeof asset === 'object' && key === asset.key).length;
        const betaDetails = state.assetCatalog.betaCharacterDetails || {};
        const records = mergeCatalog(row.characters).map((character) => {
          const detail = betaDetails[character.key];
          return detail ? {
            ...character,
            ...detail,
            baseStats: detail.baseStats || character.baseStats || null,
            img: { ...(character.img || {}) }
          } : character;
        });
        if (!records.length) throw new Error(t('supabaseEmpty'));
        state.characters = records;
        state.isApiRoster = false;
        state.isSupabaseRoster = true;
        el.connection.textContent = t('connectedSupabase', { count: records.length });
        const mediaStatus = I.getLanguage() === 'ru'
          ? `Изображения: ${characterAssetCount} · иконки материалов: ${materialAssetCount}.`
          : `Character images: ${characterAssetCount} · material icons: ${materialAssetCount}.`;
        el.rosterHint.textContent = `${t('catalogLoaded', { date: formatSyncDate(row.synced_at) })} ${mediaStatus}`;
        if (!characterAssetCount || !materialAssetCount) {
          setStatus(I.getLanguage() === 'ru'
            ? 'Каталог загружен, но медиакаталог пуст или неполный. Выполните SQL-миграцию GachaBase Assets и повторите синхронизацию.'
            : 'Roster loaded, but the media catalog is empty or incomplete. Apply the GachaBase Assets SQL migration and run sync again.', 'error');
        }
        populateSelect();
        localizeRosterNames();
        return;
      } catch (error) { supabaseError = error.message; }
    }
    try {
      const result = await fetchJson(`${API}/characters?details=true&sort=name&order=asc`);
      const records = mergeCatalog(result.characters || []);
      state.assetCatalog = { characters: {}, materials: {} };
      if (!records.length) throw new Error(t('apiNoCharacters'));
      state.characters = records;
      state.isApiRoster = true;
      state.isSupabaseRoster = false;
      el.connection.textContent = t('connectedApi', { count: records.length });
      el.rosterHint.textContent = supabaseError ? `${t('supabaseFallback')} (${supabaseError})` : t('apiLoaded', { count: records.length });
      populateSelect();
      localizeRosterNames();
    } catch (error) {
      state.isApiRoster = false;
      state.isSupabaseRoster = false;
      state.characters = mergeCatalog([]);
      el.connection.textContent = t('connectedLocal');
      el.rosterHint.textContent = t('rosterUnavailable');
      setStatus(`${supabaseError ? `${supabaseError}. ` : ''}${error.message}`, 'error');
      populateSelect();
    }
  }

  function setCharacterDataNotice(character) {
    const type = character.dataStatus || '';
    if (type === 'gachabase-beta') {
      el.dataStatus.textContent = I.getLanguage() === 'ru'
        ? `Данные GachaBase ${character.gachabaseRevision || 'BETA'}. Для расчёта используется внешний планировщик; если персонаж ещё не поддерживается, откройте источник.`
        : `GachaBase ${character.gachabaseRevision || 'BETA'} data. The external planner is used; open the source if this character is not yet supported.`;
      el.dataStatus.className = 'character-data-status status-beta';
      el.dataStatus.hidden = false;
      el.generate.disabled = false;
      return;
    }
    if (type === 'unconfirmed-beta' || type === 'official-upcoming' || type === 'official-incomplete') {
      const detail = I.getLanguage() === 'ru' ? character.dataNoteRu : character.dataNoteEn;
      el.dataStatus.textContent = `${t(type === 'unconfirmed-beta' ? 'dataStatusBeta' : 'dataStatusOfficial')} ${detail || ''}`.trim();
      el.dataStatus.className = 'character-data-status status-beta';
      el.dataStatus.hidden = false;
      // Не блокируем выбор и пробный расчёт: внешний API может уже содержать персонажа.
      el.generate.disabled = false;
    } else {
      el.dataStatus.hidden = true;
      el.dataStatus.textContent = '';
      el.dataStatus.className = 'character-data-status';
      el.generate.disabled = false;
    }
  }

  async function selectCharacter(key, fetchDetails = true) {
    const character = state.characters.find((item) => item.key === key) || state.characters[0];
    if (!character) return;
    const token = ++state.selectionToken;
    state.selectedCharacter = character;
    state.characterDetails = null;
    el.name.value = localizedCharacterName(character);
    el.rarity.value = character.rarity ? String(character.rarity) : 'unknown';
    setCharacterDataNotice(character);
    let savedImages = {};
    try { savedImages = JSON.parse(localStorage.getItem('aurumascend-preferences') || localStorage.getItem('teyvat-card-preferences') || '{}').characterImages?.[character.key] || {}; } catch { /* localStorage необязателен. */ }
    const override = CHARACTER_OVERRIDES[character.key] || {};
    el.charImage.value = override.portrait || savedImages.portrait || '';
    el.bgImage.value = override.background || savedImages.background || '';
    updatePosterIdentity(character);
    updateCharacterArtwork(character);
    el.poster.classList.remove('character-switch');
    void el.poster.offsetWidth;
    el.poster.classList.add('character-switch');

    if (fetchDetails) {
      try {
        const details = await fetchJson(`${API}/characters/${encodeURIComponent(character.key)}`);
        if (token !== state.selectionToken) return;
        state.characterDetails = details;
        const images = details.img || details.images || character.img;
        const image = override.portrait || chooseCharacterImage(images);
        if (image && !el.charImage.value) updateImage(image);
        const enriched = { ...character, vision: details.vision || character.vision, weapon: details.weapon || character.weapon, rarity: Number(details.rarity) || character.rarity, nation: details.nation || character.nation };
        state.selectedCharacter = enriched;
        updatePosterIdentity(enriched);
      } catch { /* Подробности и арт необязательны. */ }
    }

    if (I.getLanguage() === 'ru' && !I.getKnownName('characters', character.name, character.key)) {
      I.localizeCharacter(character).then((localized) => {
        if (token !== state.selectionToken || !localized) return;
        character.nameRu = localized;
        if (state.selectedCharacter?.key === character.key) {
          state.selectedCharacter.nameRu = localized;
          el.name.value = localized;
          el.posterName.textContent = localized.toUpperCase();
        }
        const currentOption = [...el.select.options].find((option) => option.value === character.key);
        if (currentOption) currentOption.textContent = currentOption.textContent.replace(localizedCharacterName(character), localized);
      });
    }
  }

  function chooseCharacterImage(images) {
    if (typeof images === 'string') return images;
    if (!images || typeof images !== 'object') return '';
    return images.portrait || images.splash || images.card || images.banner || images.gacha || images['icon-big'] || images.icon || images.character || images.image || images.url || images.src || '';
  }

  function getCharacterImageCandidates(character) {
    const override = CHARACTER_OVERRIDES[character?.key] || {};
    const catalog = state.assetCatalog?.characters?.[character?.key];
    const sources = [
      el.charImage.value,
      override.portrait,
      chooseCharacterImage(catalog),
      character?.img?.portrait,
      character?.img?.card,
      character?.img?.banner,
      character?.img?.['icon-big'],
      character?.img?.icon
    ];
    return [...new Set(sources.filter((url) => isSafeImageUrl(url)))];
  }

  function updateImage(url, candidates = []) {
    const queue = [...new Set([url, ...candidates].filter((item) => isSafeImageUrl(item)))];
    if (!queue.length) return false;
    let index = 0;
    el.posterImage.hidden = false;
    el.placeholder.hidden = true;
    el.poster.classList.add('has-image');
    el.posterImage.referrerPolicy = 'no-referrer';
    el.posterImage.onload = () => {
      el.posterImage.hidden = false;
      el.placeholder.hidden = true;
      el.poster.classList.add('has-image');
    };
    el.posterImage.onerror = () => {
      index += 1;
      if (index < queue.length) {
        el.posterImage.src = queue[index];
        return;
      }
      el.posterImage.hidden = true;
      el.placeholder.hidden = false;
      el.poster.classList.remove('has-image');
    };
    el.posterImage.src = queue[index];
    return true;
  }

  function updateCharacterArtwork(character) {
    const candidates = getCharacterImageCandidates(character);
    if (candidates.length) updateImage(candidates[0], candidates.slice(1));
    else {
      el.posterImage.hidden = true;
      el.placeholder.hidden = false;
      el.placeholder.querySelector('b').textContent = localizedCharacterName(character).toUpperCase();
      el.placeholder.querySelector('small').textContent = character.gachabaseUrl
        ? (I.getLanguage() === 'ru' ? 'Иллюстрация будет добавлена из GachaBase при синхронизации' : 'Artwork will be added from GachaBase during sync')
        : t('imagePlaceholderCopy');
      el.poster.classList.remove('has-image');
    }
    const override = CHARACTER_OVERRIDES[character.key] || {};
    const background = el.bgImage.value || override.background;
    if (background && isSafeImageUrl(background)) {
      el.poster.style.backgroundImage = `linear-gradient(180deg, rgba(9,18,40,.12), rgba(9,18,40,.64)), url("${background.replace(/["\\]/g, '')}")`;
      el.poster.style.backgroundSize = 'cover';
      el.poster.style.backgroundPosition = 'center';
    } else {
      el.poster.style.backgroundImage = '';
    }
  }

  const NEUTRAL_THEME = { accent: '#c9b47a', rgb: '201, 180, 122', icon: '✦' };

  function applyTheme(character) {
    const theme = character.vision ? (ELEMENT_THEME[character.vision] || NEUTRAL_THEME) : NEUTRAL_THEME;
    const chosen = el.accent.value === 'auto' ? theme.accent : el.accent.value;
    el.poster.style.setProperty('--poster-accent', chosen);
    el.poster.style.setProperty('--poster-accent-rgb', hexToRgb(chosen));
    [...el.poster.classList].filter((name) => name.startsWith('element-')).forEach((name) => el.poster.classList.remove(name));
    el.poster.classList.add(`element-${String(character.vision || 'anemo').toLowerCase()}`);
    el.poster.classList.toggle('has-image', !el.posterImage.hidden);
  }
  function hexToRgb(hex) {
    const clean = String(hex).replace('#', '');
    if (!/^[0-9a-f]{6}$/i.test(clean)) return '141, 221, 240';
    return [0, 2, 4].map((index) => parseInt(clean.slice(index, index + 2), 16)).join(', ');
  }

  function updatePosterIdentity(character) {
    const theme = character.vision ? (ELEMENT_THEME[character.vision] || NEUTRAL_THEME) : NEUTRAL_THEME;
    const displayName = localizedCharacterName(character);
    el.posterName.textContent = displayName.toUpperCase();
    const nation = localizedNation(character.nation);
    const rarity = character.rarity ? `${character.rarity} ★` : t('noRarity');
    el.posterSubtitle.textContent = [nation, rarity, t('posterSubtitle')].filter(Boolean).join(' · ');
    if (el.baseStats) {
      const stats = character.baseStats || null;
      if (stats) {
        const labels = I.getLanguage() === 'ru'
          ? [['HP', 'ЗДР'], ['atk', 'АТК'], ['def', 'ЗЩТ']]
          : [['hp', 'HP'], ['atk', 'ATK'], ['def', 'DEF']];
        const valueFor = (key) => key === 'HP' ? stats.hp : stats[key];
        const rows = labels.map(([key, label]) => Number(valueFor(key)) > 0 ? `<span>${label} <b>${numberFormat(valueFor(key))}</b></span>` : '').filter(Boolean);
        if (stats.ascensionValue && stats.ascensionStat) rows.push(`<span>${escapeHtml(localizedStatName(stats.ascensionStat))} <b>${escapeHtml(stats.ascensionValue)}</b></span>`);
        el.baseStats.innerHTML = rows.join('');
        el.baseStats.hidden = rows.length === 0;
      } else {
        el.baseStats.innerHTML = '';
        el.baseStats.hidden = true;
      }
    }
    const element = character.vision ? localizedElement(character.vision).toUpperCase() : t('unknownElement');
    const weapon = character.weapon ? localizedWeapon(character.weapon).toUpperCase() : t('weaponUnknown');
    el.characterMeta.innerHTML = `<span class="element-chip">${theme.icon} <b>${escapeHtml(element)}</b></span><span class="weapon-chip">${escapeHtml(weapon)}</span>`;
    el.posterWatermark.textContent = APP_CONFIG.defaultWatermark;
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
    if (to < from) throw new Error(t('invalidRange'));
    const talents = { normal: Number(el.talentNormal.value), skill: Number(el.talentSkill.value), burst: Number(el.talentBurst.value) };
    const characterName = state.selectedCharacter?.apiName || state.selectedCharacter?.name;
    if (!characterName) throw new Error(t('missingName'));
    return {
      characterName,
      displayName: localizedCharacterName(state.selectedCharacter),
      level: { from, to, from_ascended: Boolean(el.fromAscended.checked), to_ascended: Boolean(el.toAscended.checked) },
      talents
    };
  }

  async function requestPlan(target) {
    return fetchJson(`${API}/planner/plan`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ targets: [target] }) });
  }

  function addMaterial(map, material, stepId, stepLabel) {
    const key = material.key || toSlug(material.name);
    if (!key || !material.name) return;
    if (!map.has(key)) {
      map.set(key, {
        key, name: material.name, displayName: '', category: material.category || 'other', quantity: 0, steps: {},
        source: material.source || null, droppedBy: material.dropped_by || '', rarity: Number(material.rarity) || null,
        image: material.image || material.icon || material.img || ''
      });
    }
    const item = map.get(key);
    const quantity = Number(material.quantity) || 0;
    item.quantity += quantity;
    item.steps[stepId] = (item.steps[stepId] || 0) + quantity;
    if (!item.source && material.source) item.source = material.source;
    if (!item.droppedBy && material.dropped_by) item.droppedBy = material.dropped_by;
    if (!item.image) item.image = material.image || material.icon || material.img || '';
    if (!item.rarity && Number(material.rarity)) item.rarity = Number(material.rarity);
    if (material.category && item.category === 'other') item.category = material.category;
    item.stepLabel = stepLabel;
  }

  function getMora(plan) {
    const source = plan && plan.mora ? plan.mora : {};
    if (typeof source === 'number') return { leveling: 0, ascension: 0, talents: 0, crafting: 0, total: source };
    return { leveling: Number(source.leveling) || 0, ascension: Number(source.ascension) || 0, talents: Number(source.talents) || 0, crafting: Number(source.crafting) || 0, total: Number(source.total) || 0 };
  }

  function buildGachaBaseSnapshotPlan(form) {
    const character = state.selectedCharacter;
    const snapshot = state.assetCatalog?.betaPlans?.[character?.key];
    const isFullTarget = form.level.from === 1 && form.level.to === 90 &&
      form.talents.normal === 10 && form.talents.skill === 10 && form.talents.burst === 10;
    // GachaBase beta snapshots represent only a full 1→90 + triple-crown plan.
    if (!snapshot || !isFullTarget || !Array.isArray(snapshot.materials) || snapshot.materials.length < 8) return null;
    const materials = snapshot.materials
      .filter((item) => Number(item.quantity) > 0 && item.name)
      .map((item) => ({
        key: item.key || toSlug(item.name),
        name: item.name,
        displayName: item.nameRu || getMaterialDisplayName(item),
        category: item.category || 'other',
        quantity: Number(item.quantity) || 0,
        rarity: Number(item.rarity) || null,
        image: item.image || '',
        steps: { 'gachabase-full': Number(item.quantity) || 0 }
      }));
    if (materials.length < 8) return null;
    const mora = Number(snapshot.mora) || 0;
    return {
      name: form.characterName,
      displayName: form.displayName,
      characterKey: character.key,
      level: form.level,
      talents: form.talents,
      steps: [{
        id: 'gachabase-full',
        label: t('betaSnapshotStep'),
        mora,
        moraBreakdown: { leveling: 0, ascension: 0, talents: 0, crafting: 0, total: mora },
        exp: 0,
        materials,
        crafting: []
      }],
      materials,
      mora,
      characterExp: 0,
      crafting: [],
      craftingMora: 0,
      source: 'GachaBase BETA',
      isBetaSnapshot: true
    };
  }

  async function calculate() {
    let form;
    try { form = readForm(); } catch (error) { setStatus(error.message, 'error'); return; }
    el.generate.disabled = true;
    el.generate.innerHTML = `<span>◌</span> <span>${escapeHtml(t('calculating'))}</span>`;
    setStatus(t('fetchingPlans'));

    const levelTarget = { type: 'character', name: form.characterName, level: form.level };
    const jobs = [{ id: 'level', label: `${t('levelLabel')} ${form.level.from} → ${form.level.to}`, target: levelTarget }];
    Object.entries(form.talents).forEach(([key, targetLevel]) => {
      if (targetLevel > 1) jobs.push({
        id: key,
        label: `${localizedTalent(key)} · 1 → ${targetLevel}`,
        target: { type: 'character', name: form.characterName, talents: { [TALENT_KEYS[key]]: { from: 1, to: targetLevel } } }
      });
    });

    try {
      let responses;
      try {
        responses = await Promise.all(jobs.map((job) => requestPlan(job.target)));
      } catch (plannerError) {
        const snapshotPlan = buildGachaBaseSnapshotPlan(form);
        if (!snapshotPlan) throw plannerError;
        state.lastPlan = snapshotPlan;
        snapshotPlan.materials.forEach((item) => { item.displayName = getMaterialDisplayName(item); });
        renderPlan(snapshotPlan);
        el.print.disabled = false;
        el.png.disabled = false;
        setStatus(t('betaSnapshotReady', { count: snapshotPlan.materials.length }), 'success');
        localizePlanMaterials(snapshotPlan);
        return;
      }
      const steps = [];
      const materials = new Map();
      let moraTotal = 0;
      let characterExp = 0;
      let craftingMora = 0;
      const crafting = [];
      responses.forEach((response, index) => {
        const job = jobs[index];
        const mora = getMora(response);
        const stepMora = mora.total || (mora.leveling + mora.ascension + mora.talents + mora.crafting);
        moraTotal += stepMora;
        craftingMora += mora.crafting;
        if (job.id === 'level') characterExp = Number(response.exp?.character) || 0;
        (response.materials || []).forEach((item) => addMaterial(materials, item, job.id, job.label));
        if (Array.isArray(response.crafting)) crafting.push(...response.crafting);
        steps.push({
          id: job.id, label: job.label, mora: stepMora, moraBreakdown: mora,
          exp: job.id === 'level' ? Number(response.exp?.character) || 0 : 0,
          materials: (response.materials || []).filter((item) => Number(item.quantity) > 0),
          crafting: response.crafting || [], target: response.targets?.[0] || {}
        });
      });

      const result = {
        name: form.characterName, displayName: form.displayName,
        characterKey: state.selectedCharacter.key,
        level: form.level, talents: form.talents, steps,
        materials: [...materials.values()].filter((item) => item.quantity > 0).sort((a, b) => {
          return CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category) || a.name.localeCompare(b.name);
        }),
        mora: moraTotal, characterExp, crafting, craftingMora
      };
      state.lastPlan = result;
      result.materials.forEach((item) => { item.displayName = getMaterialDisplayName(item); });
      renderPlan(result);
      el.print.disabled = false;
      el.png.disabled = false;
      setStatus(t('done', { materials: result.materials.length, steps: steps.length }), 'success');
      localizePlanMaterials(result);
    } catch (error) {
      const isLikelyCors = error instanceof TypeError || /failed to fetch|network|load failed/i.test(error.message);
      const extra = isLikelyCors ? t('corsHint') : '';
      const sourceLink = state.selectedCharacter?.gachabaseUrl ? ` ${I.getLanguage() === 'ru' ? 'Проверь данные и материалы в GachaBase.' : 'Check the character data and materials in GachaBase.'}` : '';
      setStatus(t('calculationError', { error: `${error.message}.${extra}${sourceLink}` }), 'error');
      el.print.disabled = true;
      el.png.disabled = true;
    } finally {
      el.generate.disabled = false;
      el.generate.innerHTML = `<span>✦</span> <span>${escapeHtml(t('calculate'))}</span>`;
    }
  }

  function getMaterialDisplayName(item) {
    const asset = materialAsset(item);
    const known = I.getKnownName('materials', item.name, item.key);
    if (I.getLanguage() === 'ru' && asset?.nameRu) return asset.nameRu;
    return known || (I.getLanguage() === 'ru' ? I.transliterate(item.name) : item.name);
  }

  async function localizePlanMaterials(plan) {
    let index = 0;
    const items = plan.materials;
    const workers = Array.from({ length: Math.min(3, items.length) }, async () => {
      while (index < items.length) {
        const item = items[index++];
        try {
          const asset = materialAsset(item) || {};
          const info = asset.nameRu && I.getLanguage() === 'ru' && asset.image ? null : await I.localizeMaterialInfo(item);
          if (asset.nameRu && I.getLanguage() === 'ru') item.displayName = asset.nameRu;
          else if (info?.name) item.displayName = info.name;
          if (!item.image && (asset.image || info?.image) && isSafeImageUrl(asset.image || info.image)) item.image = asset.image || info.image;
          if (!item.rarity && (asset.rarity || info?.rarity)) item.rarity = asset.rarity || info.rarity;
          plan.steps.forEach((step) => step.materials.forEach((stepItem) => {
            if ((stepItem.key || toSlug(stepItem.name)) === item.key) {
              if (asset.nameRu && I.getLanguage() === 'ru') stepItem.displayName = asset.nameRu;
              else if (info?.name) stepItem.displayName = info.name;
              if (!stepItem.image && (asset.image || info.image) && isSafeImageUrl(asset.image || info.image)) stepItem.image = asset.image || info.image;
              if (!stepItem.rarity && (asset.rarity || info.rarity)) stepItem.rarity = asset.rarity || info.rarity;
            }
          }));
        } catch { /* Используем локальный перевод и редкостную заглушку. */ }
      }
    });
    await Promise.all(workers);
    if (state.lastPlan === plan) renderPlan(plan);
  }

  function materialAsset(item) {
    const catalog = state.assetCatalog?.materials || {};
    const candidates = [item.key, toSlug(item.key), item.name, toSlug(item.name), item.displayName].filter(Boolean);
    for (const candidate of candidates) {
      const value = catalog[candidate] || catalog[toSlug(candidate)];
      if (value) return typeof value === 'string' ? { image: value } : value;
    }
    const wanted = new Set(candidates.map((value) => String(value).toLowerCase().trim()).filter(Boolean));
    return Object.values(catalog).find((value) => value && typeof value === 'object' && [value.name, value.nameEn, value.nameRu, value.slug].some((name) => wanted.has(String(name || '').toLowerCase().trim()))) || null;
  }

  function materialRarity(item) {
    const asset = materialAsset(item);
    const raw = Number(item.rarity || asset?.rarity);
    if (raw >= 1 && raw <= 5) return raw;
    const key = `${item.key || ''} ${item.name || ''}`.toLowerCase();
    const category = String(item.category || '').toLowerCase();
    if (/mora|slime condensate|damaged mask|wanderer.?s advice|divining scroll|treasure hoarder insignia|recruit.?s insignia/.test(key) || category === 'mora' || category === 'local-specialty') return 1;
    if (/sliver|teachings|stained mask|sealed scroll|silver raven insignia|sergeant.?s insignia|slime secretions|whopperflower nectar/.test(key)) return 2;
    if (/fragment|guide to|adventurer.?s experience|shimmering nectar|ominous mask|golden raven insignia|lieutenant.?s insignia|forbidden curse scroll|energy nectar|slime concentrate/.test(key)) return 3;
    if (/chunk|hero.?s wit|philosophies|boss-material|boss material/.test(key) || category === 'boss-material') return 4;
    if (/gemstone|crown of insight|weekly|trounce|talent-boss/.test(key) || /weekly|trounce|talent-boss/.test(category)) return 5;
    if (/character-experience/.test(category)) return 4;
    return 0;
  }

  function materialImage(item) {
    const asset = materialAsset(item);
    const direct = item.image || item.icon || item.img || '';
    const override = MATERIAL_IMAGE_OVERRIDES[item.key] || MATERIAL_IMAGE_OVERRIDES[item.name] || '';
    const candidate = override || asset?.image || asset?.icon || asset?.url || direct;
    return isSafeImageUrl(candidate) ? candidate : '';
  }

  function materialFallbackSvg(item, rarity) {
    const color = ({0:'#a7b2c2',1:'#a7b2c2',2:'#76c889',3:'#78b9ed',4:'#b38be9',5:'#e9bd64'})[rarity] || '#a7b2c2';
    const category = String(item.category || '').toLowerCase();
    const symbol = category.includes('talent') ? '✧' : category.includes('boss') ? '◇' : category.includes('ascension') ? '❖' : category.includes('experience') ? '✦' : category === 'mora' ? '◉' : '✣';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${color}" stop-opacity=".72"/><stop offset="1" stop-color="#101a34"/></linearGradient><radialGradient id="r"><stop stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><path d="M48 4 88 27 88 69 48 92 8 69 8 27Z" fill="url(#g)" stroke="${color}" stroke-width="3"/><path d="M48 13 79 31 79 65 48 83 17 65 17 31Z" fill="url(#r)" stroke="#fff" stroke-opacity=".45"/><text x="48" y="61" text-anchor="middle" font-size="42" fill="#fff" font-family="serif">${symbol}</text><circle cx="48" cy="48" r="44" fill="none" stroke="#fff" stroke-opacity=".25"/></svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  function materialSource(item) { return localizedCategory(item.category || 'other'); }
  function materialGroups(plan) {
    const displayMaterials = [...plan.materials];
    if (plan.characterExp > 0) displayMaterials.push({ key: 'character-exp-total', name: 'Character EXP', displayName: t('experienceLabel'), category: 'character-experience', quantity: plan.characterExp, rarity: 4 });
    if (plan.mora > 0) displayMaterials.push({ key: 'mora-total', name: 'Mora', displayName: t('moraLabel'), category: 'mora', quantity: plan.mora, rarity: 1 });
    const groups = new Map();
    displayMaterials.forEach((item) => {
      const category = item.category || 'other';
      if (!groups.has(category)) groups.set(category, []);
      groups.get(category).push(item);
    });
    return [...groups.entries()].sort((a, b) => {
      const ia = CATEGORY_ORDER.indexOf(a[0]); const ib = CATEGORY_ORDER.indexOf(b[0]);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
  }

  function renderPlan(plan) {
    el.posterName.textContent = (plan.displayName || localizedCharacterName(state.selectedCharacter)).toUpperCase();
    el.posterSubtitle.textContent = `${t('posterKicker')} · ${plan.materials.length}`;
    el.summaryLevel.textContent = `${plan.level.from} → ${plan.level.to}`;
    el.summaryTalents.textContent = `${plan.talents.normal} / ${plan.talents.skill} / ${plan.talents.burst}`;
    el.summaryMora.textContent = shortNumber(plan.mora);

    const displayMaterials = materialGroups(plan).flatMap(([, items]) => items);
    // Карточка использует единую плотную сетку, а не разнесённые по большим панелям группы.
    el.materialGrid.classList.toggle('dense-material-grid', displayMaterials.length > 15);
    el.materialGrid.classList.toggle('ultra-dense-material-grid', displayMaterials.length > 32);
    el.materialGrid.innerHTML = displayMaterials.map((item) => {
      const rarity = materialRarity(item);
      const image = materialImage(item) || materialFallbackSvg(item, rarity);
      const asset = materialAsset(item) || {};
      const displayName = item.displayName || (I.getLanguage() === 'ru' && asset.nameRu ? asset.nameRu : getMaterialDisplayName(item));
      return `<article class="material-item rarity-${rarity}" title="${escapeHtml(displayName)} · ${numberFormat(item.quantity)}">
        <div class="material-icon"><img src="${escapeHtml(image)}" alt="" loading="lazy" decoding="async"></div>
        <div class="material-text"><b>${escapeHtml(displayName)}</b><small>${escapeHtml(materialSource(item))}</small></div>
        <strong class="material-quantity">×${numberFormat(item.quantity)}</strong>
      </article>`;
    }).join('') || `<div class="empty-materials"><span>◇</span><b>${escapeHtml(t('emptyPlanTitle'))}</b><small>${escapeHtml(t('emptyPlanCopy'))}</small></div>`;

    el.materialGrid.querySelectorAll('.material-icon img').forEach((image) => {
      image.addEventListener('error', () => {
        const itemEl = image.closest('.material-item');
        if (itemEl) {
          const name = itemEl.querySelector('.material-text b')?.textContent || 'Материал';
          const planItem = displayMaterials.find((item) => (item.displayName || getMaterialDisplayName(item)) === name);
          image.src = materialFallbackSvg(planItem || { name, category: 'other' }, Number(itemEl.className.match(/rarity-(\d)/)?.[1]) || 0);
        }
      }, { once: true });
    });

    el.stepList.innerHTML = plan.steps.map((step) => {
      const list = step.materials.map((item) => `${item.displayName || getMaterialDisplayName(item)}: ${numberFormat(item.quantity)}`).join(' · ');
      const m = step.moraBreakdown || {};
      const hasBreakdown = m.leveling || m.ascension || m.talents;
      const moraText = hasBreakdown
        ? `${t('moraLabel')}: ${numberFormat(step.mora)} (${t('levelLabel')}: ${numberFormat(m.leveling)}, ${t('ascensionLabel')}: ${numberFormat(m.ascension)}, ${t('talentsLabel')}: ${numberFormat(m.talents)})`
        : `${t('moraLabel')}: ${numberFormat(step.mora)}`;
      const stepLabel = step.label || (step.id === 'level'
        ? `${t('levelLabel')} ${plan.level.from} → ${plan.level.to}`
        : `${localizedTalent(step.id)} · 1 → ${plan.talents[step.id]}`);
      return `<div class="step-card"><h4>${escapeHtml(stepLabel)}</h4><p>${escapeHtml(moraText)}${step.exp ? ` · ${escapeHtml(t('experienceLabel'))}: ${numberFormat(step.exp)}` : ''}</p><p>${escapeHtml(list || t('noStepMaterials'))}</p></div>`;
    }).join('');
    el.stepSection.hidden = plan.steps.length === 0;
    el.posterWatermark.textContent = APP_CONFIG.defaultWatermark;
    updateCharacterArtwork(state.selectedCharacter);
    applyTheme(state.selectedCharacter);
  }

  function bindEvents() {
    el.select.addEventListener('change', () => selectCharacter(el.select.value));
    el.search.addEventListener('input', () => {
      const needle = el.search.value.trim().toLowerCase();
      [...el.select.options].forEach((option) => { option.hidden = Boolean(needle) && !option.textContent.toLowerCase().includes(needle); });
      const firstMatch = [...el.select.options].find((option) => !option.hidden);
      if (firstMatch && ![...el.select.selectedOptions].some((option) => !option.hidden)) {
        el.select.value = firstMatch.value;
        selectCharacter(firstMatch.value);
      }
    });
    el.charImage.addEventListener('change', () => { updateCharacterArtwork(state.selectedCharacter); savePreferences(); });
    el.bgImage.addEventListener('change', () => { updateCharacterArtwork(state.selectedCharacter); savePreferences(); });
    el.accent.addEventListener('change', () => applyTheme(state.selectedCharacter));
    el.generate.addEventListener('click', calculate);
    el.print.addEventListener('click', () => window.print());
    el.png.addEventListener('click', downloadPng);
    el.language.addEventListener('change', () => I.setLanguage(el.language.value));
    document.querySelectorAll('[data-talent-preset]').forEach((button) => {
      button.addEventListener('click', () => {
        const value = button.dataset.talentPreset;
        [el.talentNormal, el.talentSkill, el.talentBurst].forEach((select) => { select.value = value; });
      });
    });
    document.addEventListener('aurum-language-change', () => {
      el.language.value = I.getLanguage();
      populateSelect();
      updatePosterIdentity(state.selectedCharacter);
      if (state.lastPlan) {
        state.lastPlan.displayName = localizedCharacterName(state.selectedCharacter);
        state.lastPlan.materials.forEach((item) => { item.displayName = getMaterialDisplayName(item); });
        renderPlan(state.lastPlan);
        localizePlanMaterials(state.lastPlan);
      }
      el.generate.disabled = false;
    });
  }

  function loadSavedPreferences() {
    try {
      const saved = JSON.parse(localStorage.getItem('aurumascend-preferences') || localStorage.getItem('teyvat-card-preferences') || '{}');
      if (saved.characterImages && state.selectedCharacter) {
        const item = saved.characterImages[state.selectedCharacter.key];
        if (item?.portrait) el.charImage.value = item.portrait;
        if (item?.background) el.bgImage.value = item.background;
      }
    } catch { /* Настройки необязательны. */ }
  }
  function savePreferences() {
    try {
      const saved = JSON.parse(localStorage.getItem('aurumascend-preferences') || '{}');
      saved.characterImages = saved.characterImages || {};
      saved.characterImages[state.selectedCharacter.key] = { portrait: el.charImage.value, background: el.bgImage.value };
      localStorage.setItem('aurumascend-preferences', JSON.stringify(saved));
    } catch { /* localStorage может быть недоступен. */ }
  }

  /* --- PNG: строгое разрешение 1080×1920 px. --- */
  function roundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath(); ctx.moveTo(x + radius, y); ctx.arcTo(x + width, y, x + width, y + height, radius);
    ctx.arcTo(x + width, y + height, x, y + height, radius); ctx.arcTo(x, y + height, x, y, radius);
    ctx.arcTo(x, y, x + width, y, radius); ctx.closePath();
  }
  function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 2) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
    const lines = [];
    let line = '';
    const splitLongWord = (word) => {
      const parts = [];
      let part = '';
      for (const char of word) {
        if (part && ctx.measureText(part + char).width > maxWidth) {
          parts.push(part);
          part = char;
        } else part += char;
      }
      if (part) parts.push(part);
      return parts;
    };
    for (const word of words) {
      const chunks = ctx.measureText(word).width > maxWidth ? splitLongWord(word) : [word];
      for (const chunk of chunks) {
        const candidate = line ? `${line} ${chunk}` : chunk;
        if (ctx.measureText(candidate).width > maxWidth && line) {
          lines.push(line);
          line = chunk;
        } else line = candidate;
        if (lines.length >= maxLines) break;
      }
      if (lines.length >= maxLines) break;
    }
    if (line && lines.length < maxLines) lines.push(line);
    if (!lines.length) return;
    const truncated = words.join(' ').length > lines.join(' ').length;
    if (truncated) {
      let last = lines[lines.length - 1];
      while (last && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
      lines[lines.length - 1] = `${last}…`;
    }
    lines.slice(0, maxLines).forEach((value, index) => ctx.fillText(value, x, y + index * lineHeight, maxWidth));
  }
  function loadCanvasImage(url) {
    return new Promise((resolve) => {
      if (!isSafeImageUrl(url)) return resolve(null);
      const image = new Image(); image.crossOrigin = 'anonymous';
      const timer = setTimeout(() => resolve(null), 4500);
      image.onload = () => { clearTimeout(timer); resolve(image); };
      image.onerror = () => { clearTimeout(timer); resolve(null); };
      image.src = url;
    });
  }
  function rarityColor(rarity) {
    return ({ 0: '#a7b2c2', 1: '#a7b2c2', 2: '#76c889', 3: '#78b9ed', 4: '#b38be9', 5: '#e9bd64' })[rarity] || '#a7b2c2';
  }
  function drawTelegram(ctx, x, y) {
    ctx.save();
    ctx.fillStyle = '#e9d29b'; ctx.beginPath(); ctx.arc(x + 15, y + 15, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#18243c'; ctx.beginPath();
    ctx.moveTo(x + 6, y + 14); ctx.lineTo(x + 24, y + 7); ctx.lineTo(x + 20, y + 23); ctx.lineTo(x + 15, y + 18); ctx.lineTo(x + 12, y + 21); ctx.lineTo(x + 12, y + 16); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function fitCanvasText(ctx, text, x, y, maxWidth, fontFamily, baseSize, minSize = 14, color = '#fff') {
    let size = baseSize;
    ctx.textAlign = 'center';
    while (size > minSize) {
      ctx.font = `700 ${size}px ${fontFamily}`;
      if (ctx.measureText(String(text)).width <= maxWidth) break;
      size -= 2;
    }
    ctx.fillStyle = color;
    ctx.fillText(String(text), x, y, maxWidth);
  }

  function drawMaterialFallback(ctx, x, y, size, rarity, item) {
    const color = rarityColor(rarity);
    const category = String(item.category || '').toLowerCase();
    const symbol = category.includes('talent') ? '✧' : category.includes('boss') ? '◇' : category.includes('ascension') ? '❖' : category.includes('experience') ? '✦' : category === 'mora' ? '◉' : '✣';
    ctx.save();
    const gradient = ctx.createLinearGradient(x, y, x + size, y + size);
    gradient.addColorStop(0, color); gradient.addColorStop(1, '#101a34');
    ctx.fillStyle = gradient;
    roundRect(ctx, x, y, size, size, 10); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.36)'; ctx.lineWidth = 1;
    roundRect(ctx, x + 7, y + 7, size - 14, size - 14, 7); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = `600 ${Math.round(size * .48)}px serif`; ctx.textAlign = 'center';
    ctx.fillText(symbol, x + size / 2, y + size * .65);
    ctx.restore();
  }

  async function downloadPng() {
    const plan = state.lastPlan;
    if (!plan) return;
    el.png.disabled = true;
    el.png.innerHTML = '◌';
    try {
      await document.fonts?.ready;
      const materials = materialGroups(plan).flatMap(([, items]) => items);
      const width = 1080;
      const height = 1920;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) throw new Error('Браузер не смог создать графический холст.');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      // Фон и орнаментальная рамка в стиле игровых карточек Тейвата.
      const bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, '#101c37'); bg.addColorStop(.48, '#17294b'); bg.addColorStop(1, '#071126');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, width, height);
      const glow = ctx.createRadialGradient(width * .5, 550, 20, width * .5, 550, 720);
      glow.addColorStop(0, 'rgba(190,218,237,.20)'); glow.addColorStop(.58, 'rgba(202,177,116,.08)'); glow.addColorStop(1, 'rgba(202,177,116,0)');
      ctx.fillStyle = glow; ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = '#d6bd82'; ctx.lineWidth = 4; ctx.strokeRect(22, 22, width - 44, height - 44);
      ctx.strokeStyle = 'rgba(235,218,179,.56)'; ctx.lineWidth = 1.5; ctx.strokeRect(40, 40, width - 80, height - 80);
      ctx.strokeStyle = 'rgba(235,218,179,.18)'; ctx.lineWidth = 1; ctx.strokeRect(55, 55, width - 110, height - 110);
      [[54,54],[width-54,54],[54,height-54],[width-54,height-54]].forEach(([x,y],i) => {
        ctx.save(); ctx.translate(x,y); ctx.rotate((i % 2 ? 1 : -1) * Math.PI / 4);
        ctx.fillStyle = '#e2c98e'; ctx.fillRect(-10,-10,20,20); ctx.restore();
      });

      ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(239,225,192,.82)'; ctx.font = '700 18px Manrope, sans-serif';
      ctx.fillText(t('exportBrandLine'), 72, 86, 930);
      ctx.textAlign = 'center'; ctx.fillStyle = '#fff0cc'; ctx.font = '700 40px Cinzel, serif';
      ctx.fillText(t('posterTitleA') + ' ' + t('posterTitleB'), width / 2, 143, 940);
      ctx.strokeStyle = 'rgba(221,194,137,.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(90, 165); ctx.lineTo(width - 90, 165); ctx.stroke();

      // Портретная зона занимает верхнюю треть карточки; контент плотнее собран ниже.
      const artX = 64, artY = 184, artW = 952, artH = 430;
      const artFill = ctx.createLinearGradient(artX, artY, artX + artW, artY + artH);
      artFill.addColorStop(0, 'rgba(141,183,213,.19)'); artFill.addColorStop(1, 'rgba(5,13,31,.68)');
      ctx.fillStyle = artFill; roundRect(ctx, artX, artY, artW, artH, 22); ctx.fill();
      ctx.save(); roundRect(ctx, artX, artY, artW, artH, 22); ctx.clip();
      const characterImageCandidates = getCharacterImageCandidates(state.selectedCharacter);
      let portrait = null;
      for (const candidate of characterImageCandidates) { portrait = await loadCanvasImage(candidate); if (portrait) break; }
      if (portrait) {
        const marginX = 70, marginY = 12;
        const scale = Math.min((artW - marginX * 2) / portrait.width, (artH - marginY * 2) / portrait.height);
        const drawW = portrait.width * scale, drawH = portrait.height * scale;
        ctx.drawImage(portrait, (width - drawW) / 2, artY + (artH - drawH) / 2, drawW, drawH);
      } else {
        const theme = state.selectedCharacter?.vision ? ELEMENT_THEME[state.selectedCharacter.vision] : NEUTRAL_THEME;
        const orb = ctx.createRadialGradient(width/2, artY+250, 12, width/2, artY+250, 260);
        orb.addColorStop(0, `${theme?.accent || '#d8bd83'}66`); orb.addColorStop(1, 'rgba(12,24,46,0)');
        ctx.fillStyle = orb; ctx.fillRect(artX, artY, artW, artH);
        ctx.textAlign = 'center'; ctx.fillStyle = theme?.accent || '#d8bd83'; ctx.font = '180px serif'; ctx.fillText(theme?.icon || '✦', width/2, artY+310);
        ctx.fillStyle = 'rgba(244,235,215,.78)'; ctx.font = '600 23px Manrope, sans-serif'; ctx.fillText(t('imagePlaceholderCopy'), width/2, artY+350, artW-60);
      }
      const vignette = ctx.createLinearGradient(0, artY + artH - 160, 0, artY + artH);
      vignette.addColorStop(0, 'rgba(5,12,28,0)'); vignette.addColorStop(1, 'rgba(5,12,28,.76)');
      ctx.fillStyle = vignette; ctx.fillRect(artX, artY, artW, artH);
      ctx.restore();
      ctx.strokeStyle = 'rgba(222,198,144,.72)'; ctx.lineWidth = 2; roundRect(ctx, artX, artY, artW, artH, 22); ctx.stroke();

      const character = state.selectedCharacter || {};
      const displayName = plan.displayName || localizedCharacterName(character);
      fitCanvasText(ctx, displayName.toUpperCase(), width/2, 668, 900, 'Cinzel, serif', 52, 26, '#f8e9c5');
      const meta = [character.vision ? localizedElement(character.vision) : '', character.weapon ? localizedWeapon(character.weapon) : '', character.rarity ? `${character.rarity} ★` : ''].filter(Boolean).join('   ·   ');
      ctx.textAlign = 'center'; ctx.fillStyle = '#d0d9e8'; ctx.font = '500 20px Manrope, sans-serif'; ctx.fillText(meta, width/2, 704, 900);
      if (character.gachabaseUrl) {
        ctx.fillStyle = 'rgba(222,201,153,.78)'; ctx.font = '500 13px Manrope, sans-serif';
        ctx.fillText(`${t('betaBadge')} · ${character.gachabaseRevision || 'BETA'}`, width/2, 725);
      }
      if (character.baseStats) {
        const stats = character.baseStats;
        const statLine = `${I.getLanguage() === 'ru' ? 'ЗДР' : 'HP'} ${numberFormat(stats.hp)}   ·   ${I.getLanguage() === 'ru' ? 'АТК' : 'ATK'} ${numberFormat(stats.atk)}   ·   ${I.getLanguage() === 'ru' ? 'ЗЩТ' : 'DEF'} ${numberFormat(stats.def)}${stats.ascensionStat ? `   ·   ${localizedStatName(stats.ascensionStat)} ${stats.ascensionValue || ''}` : ''}`;
        ctx.fillStyle = '#e6d9bb'; ctx.font = '500 15px Manrope, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(statLine, width/2, 747, 940);
      }

      // Три кратких сводных показателя.
      const summaryY = character.baseStats ? 765 : 748, summaryH = 86, pad = 64, gap = 16;
      const summaryW = (width - pad*2 - gap*2) / 3;
      const summary = [[t('summaryLevel'), `${plan.level.from} → ${plan.level.to}`], [t('summaryTalents'), `${plan.talents.normal} / ${plan.talents.skill} / ${plan.talents.burst}`], [t('summaryMora'), numberFormat(plan.mora)]];
      summary.forEach(([label,value],i) => {
        const x = pad + i*(summaryW+gap);
        ctx.fillStyle = 'rgba(5,12,29,.72)'; roundRect(ctx,x,summaryY,summaryW,summaryH,12); ctx.fill();
        ctx.strokeStyle = 'rgba(218,190,132,.48)'; ctx.lineWidth = 2; ctx.stroke();
        ctx.textAlign = 'center'; ctx.fillStyle = '#b7c3d5'; ctx.font = '700 16px Manrope, sans-serif'; ctx.fillText(label.toUpperCase(),x+summaryW/2,summaryY+29);
        fitCanvasText(ctx,value,x+summaryW/2,summaryY+66,summaryW-24,'Cinzel, serif',27,17,'#fff0cc');
      });

      // Плотная сетка всех материалов — без длинных пустых промежутков и обрезки.
      ctx.textAlign = 'center'; ctx.fillStyle = '#e8d29b'; ctx.font = '700 28px Cinzel, serif';
      const materialHeadingY = 888;
      ctx.fillText(t('materialsTitle').toUpperCase(), width/2, materialHeadingY);
      ctx.strokeStyle = 'rgba(221,194,137,.38)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(80,materialHeadingY+24); ctx.lineTo(width-80,materialHeadingY+24); ctx.stroke();

      // Мало предметов — больше колонок не нужно: используем 2–3 столбца,
      // чтобы подписи оставались крупными. Большие списки автоматически уплотняются.
      const cols = materials.length > 40 ? 5 : materials.length > 24 ? 4 : materials.length > 15 ? 3 : 2;
      const rows = Math.max(1, Math.ceil(materials.length / cols));
      const gridX = 64, gridTop = materialHeadingY + 36, gridBottom = 1785, gridGapX = 9, gridGapY = 8;
      const tileW = (width - gridX*2 - (cols-1)*gridGapX)/cols;
      const availableHeight = gridBottom-gridTop-(rows-1)*gridGapY;
      const maxTileHeight = ({2: 190, 3: 184, 4: 126, 5: 94})[cols];
      const tileH = Math.max(54, Math.min(maxTileHeight, availableHeight/rows));
      const maxIcon = ({2: 76, 3: 68, 4: 52, 5: 42})[cols];
      const iconSize = Math.max(32, Math.min(maxIcon, tileH-14));
      const iconTasks = [];
      materials.forEach((item,index) => {
        const col = index % cols, row = Math.floor(index/cols);
        const x = gridX + col*(tileW+gridGapX), y = gridTop + row*(tileH+gridGapY);
        const rarity = materialRarity(item), color = rarityColor(rarity);
        ctx.fillStyle = 'rgba(3,10,25,.75)'; roundRect(ctx,x,y,tileW,tileH,9); ctx.fill();
        ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.fillStyle = `${color}16`; ctx.fillRect(x+2,y+2,tileW-4,5);
        const imageUrl = materialImage(item) || materialFallbackSvg(item,rarity);
        const iconX = x+7, iconY = y+(tileH-iconSize)/2;
        const drawFallback = () => drawMaterialFallback(ctx,iconX,iconY,iconSize,rarity,item);
        iconTasks.push(loadCanvasImage(imageUrl).then((image) => {
          if (image) {
            ctx.save(); roundRect(ctx,iconX,iconY,iconSize,iconSize,7); ctx.clip(); ctx.drawImage(image,iconX,iconY,iconSize,iconSize); ctx.restore();
            ctx.save(); ctx.strokeStyle=color; ctx.lineWidth=2; roundRect(ctx,iconX,iconY,iconSize,iconSize,7); ctx.stroke(); ctx.restore();
          } else drawFallback();
        }));
        const name = item.displayName || getMaterialDisplayName(item);
        const quantityWidth = ({2: 92, 3: 82, 4: 70, 5: 58})[cols];
        const textX = iconX + iconSize + 9;
        const textW = Math.max(42, tileW - iconSize - quantityWidth - 25);
        ctx.save();
        ctx.beginPath(); ctx.rect(textX, y + 4, textW, tileH - 8); ctx.clip();
        ctx.textAlign = 'left'; ctx.fillStyle = '#f3ead6';
        const nameFont = ({2: 19, 3: 16, 4: 13, 5: 10})[cols];
        ctx.font = `600 ${nameFont}px Manrope, sans-serif`;
        wrapCanvasText(ctx, name, textX, y + Math.max(nameFont + 8, tileH * .43), textW, nameFont + 4, 2);
        ctx.restore();
        ctx.textAlign = 'right'; ctx.fillStyle = '#f3d9a1';
        ctx.font = `700 ${{2:22,3:20,4:17,5:14}[cols]}px Cinzel, serif`;
        ctx.fillText(`×${numberFormat(item.quantity)}`, x + tileW - 7, y + tileH / 2 + 5, quantityWidth);
      });
      await Promise.all(iconTasks);

      // Нижняя линия и обязательный водяной знак.
      ctx.strokeStyle = 'rgba(218,190,132,.48)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(64,1824); ctx.lineTo(width-64,1824); ctx.stroke();
      ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(222,207,172,.78)'; ctx.font = '600 13px Manrope, sans-serif';
      ctx.fillText(t('posterFootline'),64,1871,590);
      drawTelegram(ctx,width-310,1842);
      ctx.textAlign = 'left'; ctx.fillStyle = '#fff0cc'; ctx.font = '700 25px Cinzel, serif'; ctx.fillText('@aurumhell',width-270,1876,220);

      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('Не удалось создать PNG-файл.');
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `aurumascend-${toSlug(character.key || plan.characterKey || plan.name || 'character')}-1080x1920.png`;
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      const fileSize = blob.size >= 1024 * 1024
        ? `${(blob.size / (1024 * 1024)).toFixed(2)} МБ`
        : `${Math.max(1, Math.round(blob.size / 1024))} КБ`;
      setStatus(`${t('pngReady')} · 1080 × 1920 px · ${fileSize}`, 'success');
    } catch (error) {
      console.error('PNG export error:', error);
      setStatus(`${t('imageExportError')} ${error.message || ''}`, 'error');
    } finally {
      el.png.disabled = false;
      el.png.innerHTML = `↓ <span>${escapeHtml(t('exportPng'))}</span>`;
    }
  }

  async function start() {
    try { await I.ready; } catch (error) { setStatus(t('localeLoadError'), 'error'); }
    el.language.value = I.getLanguage();
    I.apply();
    populateTalentSelects();
    bindEvents();
    state.characters = mergeCatalog([]);
    populateSelect();
    loadSavedPreferences();
    updatePosterIdentity(state.selectedCharacter);
    loadRoster();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
