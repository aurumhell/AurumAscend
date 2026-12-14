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
    selectionToken: 0
  };

  const el = {
    search: $('#character-search'), select: $('#character-select'), name: $('#character-name'), rarity: $('#rarity'),
    levelFrom: $('#level-from'), levelTo: $('#level-to'), fromAscended: $('#from-ascended'), toAscended: $('#to-ascended'),
    talentNormal: $('#talent-normal'), talentSkill: $('#talent-skill'), talentBurst: $('#talent-burst'),
    charImage: $('#character-image'), bgImage: $('#background-image'), accent: $('#accent-color'), language: $('#language-select'),
    generate: $('#generate-button'), status: $('#status-message'), connection: $('#connection-label'), rosterHint: $('#roster-hint'), dataStatus: $('#character-data-status'),
    poster: $('#poster'), posterImage: $('#poster-character-image'), placeholder: $('#art-placeholder'), posterName: $('#poster-character-name'),
    posterSubtitle: $('#poster-character-subtitle'), characterMeta: $('#character-meta'), posterWatermark: $('#poster-watermark'),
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
    if (isSafeHttpUrl(raw)) return true;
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
      const existing = merged.get(local.key);
      if (!existing) {
        merged.set(local.key, { ...local, apiName: local.apiName || local.name, img: local.img || {} });
        return;
      }
      merged.set(local.key, {
        ...local,
        ...existing,
        apiName: existing.apiName || local.apiName || existing.name,
        nameRu: local.nameRu,
        dataStatus: existing.plannerAvailable === true && existing.dataStatus === 'official-incomplete'
          ? existing.dataStatus : (local.dataStatus || existing.dataStatus),
        plannerAvailable: existing.plannerAvailable === true && existing.dataStatus === 'official-incomplete'
          ? true : (local.plannerAvailable !== undefined ? local.plannerAvailable : existing.plannerAvailable),
        baseStats: local.baseStats ?? existing.baseStats ?? null,
        ascensionMaterials: local.ascensionMaterials ?? existing.ascensionMaterials ?? null,
        talentMaterials: local.talentMaterials ?? existing.talentMaterials ?? null,
        dataNote: local.dataNote || existing.dataNote,
        dataNoteRu: existing.dataStatus === 'official-incomplete' ? (existing.dataNoteRu || local.dataNoteRu) : (local.dataNoteRu || existing.dataNoteRu),
        dataNoteEn: existing.dataStatus === 'official-incomplete' ? (existing.dataNoteEn || local.dataNoteEn) : (local.dataNoteEn || existing.dataNoteEn),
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
        const records = mergeCatalog(row.characters);
        if (!records.length) throw new Error(t('supabaseEmpty'));
        state.characters = records;
        state.isApiRoster = false;
        state.isSupabaseRoster = true;
        el.connection.textContent = t('connectedSupabase', { count: records.length });
        el.rosterHint.textContent = t('catalogLoaded', { date: formatSyncDate(row.synced_at) });
        populateSelect();
        localizeRosterNames();
        return;
      } catch (error) { supabaseError = error.message; }
    }
    try {
      const result = await fetchJson(`${API}/characters?details=true&sort=name&order=asc`);
      const records = mergeCatalog(result.characters || []);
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
    if (type === 'unconfirmed-beta') {
      const detail = I.getLanguage() === 'ru' ? character.dataNoteRu : character.dataNoteEn;
      el.dataStatus.textContent = `${t('dataStatusBeta')} ${detail || ''}`.trim();
      el.dataStatus.className = 'character-data-status status-beta';
      el.dataStatus.hidden = false;
      el.generate.disabled = true;
    } else if (type === 'official-upcoming') {
      const detail = I.getLanguage() === 'ru' ? character.dataNoteRu : character.dataNoteEn;
      el.dataStatus.textContent = `${t('dataStatusUpcoming')} ${detail || ''}`.trim();
      el.dataStatus.className = 'character-data-status';
      el.dataStatus.hidden = false;
      el.generate.disabled = true;
    } else if (type === 'official-incomplete') {
      const detail = I.getLanguage() === 'ru' ? character.dataNoteRu : character.dataNoteEn;
      el.dataStatus.textContent = `${t('dataStatusOfficial')} ${detail || ''}`.trim();
      el.dataStatus.className = 'character-data-status';
      el.dataStatus.hidden = false;
      el.generate.disabled = character.plannerAvailable === false;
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
      el.poster.style.backgroundImage = `linear-gradient(180deg, rgba(9,18,40,.18), rgba(9,18,40,.66)), url("${background.replace(/["\\]/g, '')}")`;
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

  async function calculate() {
    if (state.selectedCharacter?.plannerAvailable === false) {
      setStatus(t('characterPlanUnavailable'), 'error');
      return;
    }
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
      const responses = await Promise.all(jobs.map((job) => requestPlan(job.target)));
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
      setStatus(t('calculationError', { error: `${error.message}.${extra}` }), 'error');
      el.print.disabled = true;
      el.png.disabled = true;
    } finally {
      el.generate.disabled = state.selectedCharacter?.plannerAvailable === false;
      el.generate.innerHTML = `<span>✦</span> <span>${escapeHtml(t('calculate'))}</span>`;
    }
  }

  function getMaterialDisplayName(item) {
    return I.getKnownName('materials', item.name, item.key) || (I.getLanguage() === 'ru' ? I.transliterate(item.name) : item.name);
  }

  async function localizePlanMaterials(plan) {
    let index = 0;
    const items = plan.materials;
    const workers = Array.from({ length: Math.min(3, items.length) }, async () => {
      while (index < items.length) {
        const item = items[index++];
        try {
          const info = await I.localizeMaterialInfo(item);
          if (info.name) item.displayName = info.name;
          if (!item.image && info.image && isSafeImageUrl(info.image)) item.image = info.image;
          if (!item.rarity && info.rarity) item.rarity = info.rarity;
          plan.steps.forEach((step) => step.materials.forEach((stepItem) => {
            if ((stepItem.key || toSlug(stepItem.name)) === item.key) {
              if (info.name) stepItem.displayName = info.name;
              if (!stepItem.image && info.image && isSafeImageUrl(info.image)) stepItem.image = info.image;
              if (!stepItem.rarity && info.rarity) stepItem.rarity = info.rarity;
            }
          }));
        } catch { /* Используем локальный перевод и редкостную заглушку. */ }
      }
    });
    await Promise.all(workers);
    if (state.lastPlan === plan) renderPlan(plan);
  }

  function materialRarity(item) {
    const raw = Number(item.rarity);
    if (raw >= 1 && raw <= 5) return raw;
    const key = `${item.key || ''} ${item.name || ''}`.toLowerCase();
    const category = String(item.category || '').toLowerCase();
    if (/mora|slime condensate|damaged mask|wanderer.?s advice|divining scroll|treasure hoarder insignia|recruit.?s insignia/.test(key) || category === 'mora' || category === 'local-specialty') return 1;
    if (/sliver|teachings|stained mask|sealed scroll|silver raven insignia|sergeant.?s insignia|slime secretions|whopperflower nectar/.test(key)) return 2;
    if (/fragment|guide to|adventurer.?s experience|shimmering nectar|ominous mask|golden raven insignia|lieutenant.?s insignia|forbidden curse scroll|energy nectar|slime concentrate/.test(key)) return 3;
    if (/chunk|hero.?s wit|philosophies|boss-material|boss material/.test(key) || category === 'boss-material') return 4;
    if (/gemstone|crown of insight|weekly|trounce|talent-boss/.test(key) || /weekly|trounce|talent-boss/.test(category)) return 5;
    if (/character-experience/.test(category)) return 4;
    return 0; // Не приписываем предмету неподтверждённую редкость.
  }

  function materialImage(item) {
    const direct = item.image || item.icon || item.img || '';
    const override = MATERIAL_IMAGE_OVERRIDES[item.key] || MATERIAL_IMAGE_OVERRIDES[item.name] || '';
    return isSafeImageUrl(override || direct) ? (override || direct) : '';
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

    const groups = materialGroups(plan);
    el.materialGrid.innerHTML = groups.map(([category, items]) => `
      <section class="material-group">
        <h4 class="material-group-title">✧ ${escapeHtml(localizedCategory(category))}</h4>
        <div class="material-items">
          ${items.map((item) => {
            const image = materialImage(item);
            const displayName = item.displayName || (I.getLanguage() === 'ru' ? I.transliterate(item.name) : item.name);
            const initials = escapeHtml(displayName.split(/\s+/).slice(0, 2).map((part) => part[0] || '').join('').toUpperCase());
            const iconMarkup = image
              ? `<img src="${escapeHtml(image)}" alt="" loading="lazy"><span class="material-initials" hidden>${initials}</span>`
              : `<span class="material-initials">${initials}</span>`;
            const rarity = materialRarity(item);
            return `<div class="material-item rarity-${rarity}" title="${escapeHtml(displayName)} · ${numberFormat(item.quantity)} · ${escapeHtml(t(`rarity${rarity}`))}">
              <div class="material-icon">${iconMarkup}</div>
              <div class="material-text"><b>${escapeHtml(displayName)}</b><small>${escapeHtml(materialSource(item))}</small></div>
              <strong class="material-quantity">${numberFormat(item.quantity)}</strong>
            </div>`;
          }).join('')}
        </div>
      </section>`).join('') || `<div class="empty-materials"><span>◇</span><b>${escapeHtml(t('emptyPlanTitle'))}</b><small>${escapeHtml(t('emptyPlanCopy'))}</small></div>`;

    el.materialGrid.querySelectorAll('.material-icon img').forEach((image) => {
      image.addEventListener('error', () => {
        image.hidden = true;
        if (image.nextElementSibling) image.nextElementSibling.hidden = false;
      }, { once: true });
    });

    el.stepList.innerHTML = plan.steps.map((step) => {
      const list = step.materials.map((item) => `${item.displayName || getMaterialDisplayName(item)}: ${numberFormat(item.quantity)}`).join(' · ');
      const m = step.moraBreakdown;
      const hasBreakdown = m.leveling || m.ascension || m.talents;
      const moraText = hasBreakdown
        ? `${t('moraLabel')}: ${numberFormat(step.mora)} (${t('levelLabel')}: ${numberFormat(m.leveling)}, ${t('ascensionLabel')}: ${numberFormat(m.ascension)}, ${t('talentsLabel')}: ${numberFormat(m.talents)})`
        : `${t('moraLabel')}: ${numberFormat(step.mora)}`;
      const stepLabel = step.id === 'level'
        ? `${t('levelLabel')} ${plan.level.from} → ${plan.level.to}`
        : `${localizedTalent(step.id)} · 1 → ${plan.talents[step.id]}`;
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
      if (el.generate.disabled && state.selectedCharacter?.plannerAvailable !== false) el.generate.disabled = false;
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

  /* --- PNG: фиксированная ширина 1200 px, изображения уменьшаются при отрисовке. --- */
  function roundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath(); ctx.moveTo(x + radius, y); ctx.arcTo(x + width, y, x + width, y + height, radius);
    ctx.arcTo(x + width, y + height, x, y + height, radius); ctx.arcTo(x, y + height, x, y, radius);
    ctx.arcTo(x, y, x + width, y, radius); ctx.closePath();
  }
  function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 2) {
    const words = String(text || '').split(/\s+/); let line = ''; let lines = 0;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, y + lines * lineHeight); lines += 1; line = word;
        if (lines >= maxLines - 1) break;
      } else line = test;
    }
    const remaining = lines >= maxLines - 1 && words.length ? `${line.replace(/[.,;:!?]?$/, '…')}` : line;
    if (remaining) ctx.fillText(remaining, x, y + lines * lineHeight);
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
  async function downloadPng() {
    const plan = state.lastPlan;
    if (!plan) return;
    el.png.disabled = true;
    const oldLabel = el.png.innerHTML;
    el.png.innerHTML = '◌';
    try {
      await document.fonts?.ready;
      const groups = materialGroups(plan);
      const width = 1080; // Компактный PNG: меньше пикселей, при этом экспорт остаётся без потерь.
      const pad = 62;
      const cols = 4;
      const tileW = (width - pad * 2 - 3 * 14) / cols;
      const tileH = 88;
      const groupHeight = groups.reduce((sum, [, items]) => sum + 42 + Math.ceil(items.length / cols) * (tileH + 10) + 22, 0);
      const height = Math.max(1500, 1150 + groupHeight + plan.steps.length * 82 + 140);
      const canvas = document.createElement('canvas');
      canvas.width = width; canvas.height = height;
      const ctx = canvas.getContext('2d', { alpha: false });
      const gradient = ctx.createLinearGradient(0, 0, width, height);
      gradient.addColorStop(0, '#14243f'); gradient.addColorStop(.52, '#1b2b48'); gradient.addColorStop(1, '#091427');
      ctx.fillStyle = gradient; ctx.fillRect(0, 0, width, height);
      const glow = ctx.createRadialGradient(width / 2, 360, 20, width / 2, 360, 650);
      glow.addColorStop(0, 'rgba(204,176,112,.16)'); glow.addColorStop(1, 'rgba(204,176,112,0)');
      ctx.fillStyle = glow; ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = '#d7bd82'; ctx.lineWidth = 3; ctx.strokeRect(20, 20, width - 40, height - 40);
      ctx.strokeStyle = 'rgba(229,204,154,.5)'; ctx.lineWidth = 1; ctx.strokeRect(34, 34, width - 68, height - 68);
      [[38,38],[width-38,38],[38,height-38],[width-38,height-38]].forEach(([x,y]) => { ctx.fillStyle = '#e2c47f'; ctx.font = '22px serif'; ctx.textAlign = 'center'; ctx.fillText('✦', x, y + 7); });
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(230,216,185,.75)'; ctx.font = '600 17px Manrope, sans-serif';
      ctx.fillText(t('exportBrandLine'), pad, 83);
      ctx.textAlign = 'center'; ctx.fillStyle = '#ead9ad'; ctx.font = '600 48px Cinzel, serif';
      ctx.fillText(I.getLanguage() === 'ru' ? 'КАРТОЧКА ПРОКАЧКИ' : 'CHARACTER ASCENSION CARD', width / 2, 150);

      const artY = 190; const artH = 440;
      ctx.strokeStyle = 'rgba(220,194,139,.28)'; ctx.lineWidth = 1; roundRect(ctx, pad + 20, artY, width - pad * 2 - 40, artH, 10); ctx.stroke();
      const characterImageUrl = el.charImage.value || chooseCharacterImage(state.selectedCharacter?.img);
      const portrait = await loadCanvasImage(characterImageUrl);
      if (portrait) {
        const maxW = 620; const maxH = 420; const scale = Math.min(maxW / portrait.width, maxH / portrait.height);
        const drawW = portrait.width * scale; const drawH = portrait.height * scale;
        ctx.drawImage(portrait, (width - drawW) / 2, artY + (artH - drawH) / 2, drawW, drawH);
      } else {
        ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(226,210,168,.55)'; ctx.font = '70px serif'; ctx.fillText('✧', width / 2, artY + 205);
        ctx.font = '600 20px Manrope, sans-serif'; ctx.fillText(t('imagePlaceholderTitle'), width / 2, artY + 245);
      }
      ctx.textAlign = 'center'; ctx.fillStyle = '#e9d7a8'; ctx.font = '700 38px Cinzel, serif';
      ctx.fillText(plan.displayName || localizedCharacterName(state.selectedCharacter), width / 2, 690);
      ctx.fillStyle = '#c9d4e4'; ctx.font = '500 16px Manrope, sans-serif';
      const metadata = [state.selectedCharacter?.vision ? localizedElement(state.selectedCharacter.vision) : '', state.selectedCharacter?.weapon ? localizedWeapon(state.selectedCharacter.weapon) : '', state.selectedCharacter?.rarity ? `${state.selectedCharacter.rarity} ★` : t('noRarity')].filter(Boolean).join('  ·  ');
      ctx.fillText(metadata, width / 2, 726);

      const summaryY = 765; const summaryW = (width - pad * 2 - 26) / 3;
      const summary = [[t('summaryLevel'), `${plan.level.from} → ${plan.level.to}`], [t('summaryTalents'), `${plan.talents.normal} / ${plan.talents.skill} / ${plan.talents.burst}`], [t('summaryMora'), numberFormat(plan.mora)]];
      summary.forEach(([label, value], index) => {
        const x = pad + index * (summaryW + 13);
        ctx.fillStyle = 'rgba(5,13,28,.58)'; roundRect(ctx, x, summaryY, summaryW, 74, 8); ctx.fill();
        ctx.strokeStyle = 'rgba(218,190,132,.35)'; ctx.stroke();
        ctx.textAlign = 'center'; ctx.fillStyle = '#b4c0d0'; ctx.font = '700 13px Manrope, sans-serif'; ctx.fillText(label, x + summaryW / 2, summaryY + 26);
        ctx.fillStyle = '#fff0cc'; ctx.font = '600 26px Cinzel, serif'; ctx.fillText(value, x + summaryW / 2, summaryY + 57);
      });

      let y = 890;
      ctx.textAlign = 'center'; ctx.fillStyle = '#e9d29b'; ctx.font = '600 25px Cinzel, serif';
      ctx.fillText(t('materialsTitle'), width / 2, y); y += 34;
      const iconTasks = [];
      groups.forEach(([category, items]) => {
        ctx.textAlign = 'left'; ctx.fillStyle = '#e4cb93'; ctx.font = '700 16px Manrope, sans-serif';
        ctx.fillText(localizedCategory(category), pad, y + 16); y += 30;
        items.forEach((item, index) => {
          const col = index % cols; const row = Math.floor(index / cols);
          const x = pad + col * (tileW + 14); const tileY = y + row * (tileH + 10);
          const rarity = materialRarity(item); const color = rarityColor(rarity);
          ctx.fillStyle = 'rgba(3,10,24,.66)'; roundRect(ctx, x, tileY, tileW, tileH, 7); ctx.fill();
          ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
          const imageUrl = materialImage(item);
          const drawMaterialPlaceholder = () => {
            const initials = (item.displayName || item.name || '?').split(/\s+/).slice(0, 2).map((part) => part[0] || '').join('').toUpperCase();
            ctx.fillStyle = `${color}22`; roundRect(ctx, x + 9, tileY + 9, 54, 54, 6); ctx.fill();
            ctx.strokeStyle = color; ctx.lineWidth = 2; roundRect(ctx, x + 9, tileY + 9, 54, 54, 6); ctx.stroke();
            ctx.textAlign = 'center'; ctx.fillStyle = '#fff2d6'; ctx.font = '700 17px Cinzel, serif'; ctx.fillText(initials, x + 36, tileY + 42);
          };
          if (imageUrl) iconTasks.push(loadCanvasImage(imageUrl).then((image) => {
            if (image) { ctx.save(); ctx.beginPath(); ctx.rect(x + 9, tileY + 9, 54, 54); ctx.clip(); ctx.drawImage(image, x + 9, tileY + 9, 54, 54); ctx.restore(); }
            else drawMaterialPlaceholder();
          }));
          else drawMaterialPlaceholder();
          ctx.fillStyle = '#f2dcae'; ctx.font = '700 21px Cinzel, serif'; ctx.textAlign = 'left';
          ctx.fillText(String(numberFormat(item.quantity)), x + tileW - 14, tileY + 28, 100);
          ctx.fillStyle = '#f1f3f6'; ctx.font = '600 13px Manrope, sans-serif';
          wrapCanvasText(ctx, item.displayName || item.name, x + 74, tileY + 26, tileW - 92, 18, 2);
          ctx.fillStyle = '#9daec4'; ctx.font = '11px Manrope, sans-serif';
          ctx.fillText(t(`rarity${rarity}`), x + 74, tileY + 66);
        });
        y += Math.ceil(items.length / cols) * (tileH + 10) + 20;
      });
      await Promise.all(iconTasks);

      if (plan.steps.length) {
        y += 8; ctx.textAlign = 'center'; ctx.fillStyle = '#e9d29b'; ctx.font = '600 21px Cinzel, serif';
        ctx.fillText(t('stepsTitle'), width / 2, y); y += 25;
        plan.steps.forEach((step) => {
          ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(4,11,26,.55)'; roundRect(ctx, pad, y, width - pad * 2, 58, 6); ctx.fill();
          ctx.strokeStyle = 'rgba(218,190,132,.25)'; ctx.stroke();
          ctx.fillStyle = '#e3cc99'; ctx.font = '700 14px Manrope, sans-serif'; ctx.fillText(step.label, pad + 14, y + 22);
          ctx.fillStyle = '#becadc'; ctx.font = '12px Manrope, sans-serif'; ctx.fillText(`${t('moraLabel')}: ${numberFormat(step.mora)}${step.exp ? ` · ${t('experienceLabel')}: ${numberFormat(step.exp)}` : ''}`, pad + 14, y + 43);
          y += 68;
        });
      }
      y = Math.max(y + 40, height - 92);
      ctx.strokeStyle = 'rgba(218,190,132,.45)'; ctx.beginPath(); ctx.moveTo(pad, y - 25); ctx.lineTo(width - pad, y - 25); ctx.stroke();
      ctx.textAlign = 'left'; ctx.fillStyle = '#b8c5d5'; ctx.font = '600 12px Manrope, sans-serif'; ctx.fillText(t('posterFootline'), pad, y + 3);
      drawTelegram(ctx, width - pad - 174, y - 11);
      ctx.textAlign = 'left'; ctx.fillStyle = '#f1dfb6'; ctx.font = '700 22px Cinzel, serif'; ctx.fillText(APP_CONFIG.defaultWatermark, width - pad - 132, y + 5);

      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('Canvas не смог создать PNG.');
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `aurumascend-${toSlug(state.selectedCharacter?.key || plan.characterKey || plan.name || 'character')}.png`;
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1200);
      setStatus(t('pngReady'), 'success');
    } catch (error) {
      console.error('PNG export error:', error);
      setStatus(t('imageExportError'), 'error');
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
