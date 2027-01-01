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
    assetCatalog: { characters: {}, materials: {}, materialLookup: {}, elements: {} },
    artworkObserver: null,
    selectionToken: 0,
    travelerDraft: null,
    posterZoom: 1,
    elementFilter: 'all',
    localImages: { portrait: '', background: '' }
  };

  const el = {
    search: $('#character-search'), select: $('#character-select'), elementFilter: $('#character-element-filter'),
    levelFrom: $('#level-from'), levelTo: $('#level-to'), fromAscended: $('#from-ascended'), toAscended: $('#to-ascended'),
    talentNormal: $('#talent-normal'), talentSkill: $('#talent-skill'), talentBurst: $('#talent-burst'),
    charImage: $('#character-image'), bgImage: $('#background-image'),
    charImageFile: $('#character-image-file'), bgImageFile: $('#background-image-file'),
    charImageFileName: $('#character-image-file-name'), bgImageFileName: $('#background-image-file-name'),
    charImageRemove: $('#character-image-remove'), bgImageRemove: $('#background-image-remove'),
    language: $('#language-select'),
    generate: $('#generate-button'), status: $('#status-message'), connection: $('#connection-label'), rosterHint: $('#roster-hint'), dataStatus: $('#character-data-status'),
    travelerDialog: $('#traveler-dialog'), travelerElementGrid: $('#traveler-element-grid'),
    travelerConfirm: $('#traveler-confirm'), travelerChange: $('#traveler-change'),
    travelerAvailability: $('#traveler-availability'),
    poster: $('#poster'), posterArt: $('#poster-art'), namecardBackdrop: $('#poster-namecard-backdrop'),
    posterImage: $('#poster-character-image'), placeholder: $('#art-placeholder'), posterName: $('#poster-character-name'),
    elementImage: $('#poster-element-image'), elementSymbol: $('#poster-element-symbol'),
    posterSubtitle: $('#poster-character-subtitle'), characterMeta: $('#character-meta'), posterWatermark: $('#poster-watermark'),
    summaryLevel: $('#summary-level'), summaryTalents: $('#summary-talents'), summaryMora: $('#summary-mora'),
    posterZoomOut: $('#poster-zoom-out'), posterZoomReset: $('#poster-zoom-reset'), posterZoomIn: $('#poster-zoom-in'),
    ascensionGrid: $('#ascension-grid'), talentGrid: $('#talent-grid'), sharedGrid: $('#shared-grid'), sharedSection: $('#shared-materials-section'), levelMora: $('#level-mora'), talentMora: $('#talent-mora'), expBooksCount: $('#exp-books-count'), png: $('#download-png-button')
  };

  const TALENT_KEYS = { normal: 'normal_attack', skill: 'elemental_skill', burst: 'elemental_burst' };
  const CATEGORY_ORDER = Object.keys(CATEGORY_LABELS);
  const TRAVELER_ELEMENTS = ['Anemo', 'Cryo', 'Dendro', 'Electro', 'Geo', 'Hydro', 'Pyro'];
  const CHARACTER_EXP_TOTAL_1_TO_90 = 8362650;
  const EXPERIENCE_BOOKS = [
    { key: 'heros-wit', name: "Hero's Wit", nameRu: 'Опыт героя', exp: 20000, rarity: 4 },
    { key: 'adventurers-experience', name: "Adventurer's Experience", nameRu: 'Опыт искателя приключений', exp: 5000, rarity: 3 },
    { key: 'wanderers-advice', name: "Wanderer's Advice", nameRu: 'Опыт странника', exp: 1000, rarity: 2 }
  ];

  function experienceBookMaterials(requiredExp) {
    const exp = Math.max(0, Math.ceil(Number(requiredExp) || 0));
    if (!exp) return [];
    let quantities;
    if (exp === CHARACTER_EXP_TOTAL_1_TO_90) {
      quantities = [415, 11, 12];
    } else {
      let remaining = Math.ceil(exp / 1000) * 1000;
      const hero = Math.floor(remaining / 20000);
      remaining -= hero * 20000;
      const adventurer = Math.floor(remaining / 5000);
      remaining -= adventurer * 5000;
      const wanderer = Math.ceil(remaining / 1000);
      quantities = [hero, adventurer, wanderer];
    }
    return EXPERIENCE_BOOKS
      .map((book, index) => ({ ...book, quantity: quantities[index], category: 'character-experience' }))
      .filter((book) => book.quantity > 0);
  }

  const TRAVELER_SIDES = {
    aether: { name: 'Aether', nameRu: 'Итер' },
    lumine: { name: 'Lumine', nameRu: 'Люмин' }
  };

  function t(key, vars) { return I.t(`ui.${key}`, vars); }
  function renderGenerateButton(isCalculating = false) {
    const key = isCalculating ? 'calculating' : 'calculate';
    const symbol = isCalculating ? '◌' : '✦';
    el.generate.innerHTML = `<span aria-hidden="true">${symbol}</span> <span data-i18n="ui.${key}">${escapeHtml(t(key))}</span>`;
  }
  function setPosterZoom(value) {
    state.posterZoom = Math.min(1.4, Math.max(0.7, Math.round(Number(value) * 10) / 10));
    el.poster.style.zoom = String(state.posterZoom);
    if (el.posterZoomReset) el.posterZoomReset.textContent = `${Math.round(state.posterZoom * 100)}%`;
    if (el.posterZoomOut) el.posterZoomOut.disabled = state.posterZoom <= 0.7;
    if (el.posterZoomIn) el.posterZoomIn.disabled = state.posterZoom >= 1.4;
  }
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
  function isSafeLocalImageDataUrl(value) {
    return /^data:image\/(?:png|jpeg|webp|avif);base64,[a-z0-9+/]+={0,2}$/i.test(String(value || '').trim());
  }
  function isSafeImageUrl(value) {
    const raw = String(value || '').trim();
    if (isSafeHttpUrl(raw) || isSafeLocalImageDataUrl(raw) || /^data:image\/svg\+xml;charset=utf-8,/i.test(raw)) return true;
    return /^\.?\/?assets\/[a-z0-9_./-]+\.(?:svg|png|jpe?g|webp|gif)$/i.test(raw) && !raw.includes('..');
  }

  // Для PNG используем только same-origin файлы и собственный Supabase Storage.
  // Чужие CDN (например, gi.deve.sh) могут отдавать HTTP 200 без CORS-заголовков:
  // браузер показывает их в <img>, но запрещает рисовать на Canvas.
  function isCanvasSafeImageUrl(value) {
    const raw = String(value || '').trim();
    if (isSafeLocalImageDataUrl(raw) || /^data:image\/svg\+xml;charset=utf-8,/i.test(raw)) return true;
    if (/^\.?\/?assets\/[a-z0-9_./-]+\.(?:svg|png|jpe?g|webp|gif)$/i.test(raw) && !raw.includes('..')) return true;
    try {
      const imageUrl = new URL(raw, window.location.href);
      if (imageUrl.origin === window.location.origin) return true;
      if (typeof SUPABASE_CONFIG !== 'undefined' && SUPABASE_CONFIG.url) {
        const supabaseOrigin = new URL(SUPABASE_CONFIG.url).origin;
        return imageUrl.origin === supabaseOrigin && imageUrl.pathname.startsWith('/storage/v1/object/public/aurum-assets/');
      }
    } catch { /* Небезопасный URL не допускаем в Canvas. */ }
    return false;
  }


  const LOCAL_CARD_IMAGE_DB = 'aurumascend-card-assets-v1';
  const LOCAL_CARD_IMAGE_STORE = 'images';
  function openLocalCardImageDb() {
    if (!('indexedDB' in window)) return Promise.reject(new Error('IndexedDB недоступен в этом браузере.'));
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(LOCAL_CARD_IMAGE_DB, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(LOCAL_CARD_IMAGE_STORE)) db.createObjectStore(LOCAL_CARD_IMAGE_STORE);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Не удалось открыть локальное хранилище изображений.'));
      request.onblocked = () => reject(new Error('Локальное хранилище изображений заблокировано другой вкладкой.'));
    });
  }
  async function readLocalCardImage(characterKey, slot) {
    const db = await openLocalCardImageDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(LOCAL_CARD_IMAGE_STORE, 'readonly');
      const request = tx.objectStore(LOCAL_CARD_IMAGE_STORE).get(`${characterKey}:${slot}`);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error || new Error('Не удалось прочитать изображение.'));
      tx.oncomplete = () => db.close();
      tx.onerror = () => { db.close(); reject(tx.error || new Error('Ошибка чтения изображения.')); };
    });
  }
  async function writeLocalCardImage(characterKey, slot, record) {
    const db = await openLocalCardImageDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(LOCAL_CARD_IMAGE_STORE, 'readwrite');
      tx.objectStore(LOCAL_CARD_IMAGE_STORE).put(record, `${characterKey}:${slot}`);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error || new Error('Не удалось сохранить изображение.')); };
      tx.onabort = () => { db.close(); reject(tx.error || new Error('Сохранение изображения отменено.')); };
    });
  }
  async function deleteLocalCardImage(characterKey, slot) {
    const db = await openLocalCardImageDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(LOCAL_CARD_IMAGE_STORE, 'readwrite');
      tx.objectStore(LOCAL_CARD_IMAGE_STORE).delete(`${characterKey}:${slot}`);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error || new Error('Не удалось удалить изображение.')); };
    });
  }
  async function prepareLocalImage(file, slot) {
    if (!file || !/^image\/(?:png|jpe?g|webp|avif)$/i.test(file.type)) {
      throw new Error(t('uploadTypeError'));
    }
    if (file.size > 20 * 1024 * 1024) throw new Error(t('uploadSizeError'));
    let bitmap;
    let sourceUrl = '';
    try {
      if (typeof createImageBitmap === 'function') bitmap = await createImageBitmap(file);
      else {
        sourceUrl = URL.createObjectURL(file);
        bitmap = await new Promise((resolve, reject) => {
          const image = new Image();
          image.onload = () => resolve(image);
          image.onerror = () => reject(new Error(t('uploadTypeError')));
          image.src = sourceUrl;
        });
      }
      if (!bitmap.width || !bitmap.height) throw new Error(t('uploadTypeError'));
      const maxDimension = slot === 'background' ? 2560 : 1800;
      const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error(t('uploadFailed'));
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', .88));
      if (!blob) throw new Error(t('uploadFailed'));
      return await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(reader.error || new Error(t('uploadFailed')));
        reader.readAsDataURL(blob);
      });
    } finally {
      bitmap?.close?.();
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    }
  }
  function renderLocalImageStatus(slot, record) {
    const isPortrait = slot === 'portrait';
    const nameNode = isPortrait ? el.charImageFileName : el.bgImageFileName;
    const removeButton = isPortrait ? el.charImageRemove : el.bgImageRemove;
    if (nameNode) nameNode.textContent = record?.fileName
      ? `${t('uploadedImagePrefix')} ${record.fileName}`
      : '';
    if (removeButton) removeButton.hidden = !record?.dataUrl;
  }
  async function hydrateLocalCardImages(characterKey, token) {
    try {
      const [portrait, background] = await Promise.all([
        readLocalCardImage(characterKey, 'portrait').catch(() => null),
        readLocalCardImage(characterKey, 'background').catch(() => null)
      ]);
      if (token !== state.selectionToken || state.selectedCharacter?.key !== characterKey) return;
      state.localImages = {
        portrait: isSafeLocalImageDataUrl(portrait?.dataUrl) ? portrait.dataUrl : '',
        background: isSafeLocalImageDataUrl(background?.dataUrl) ? background.dataUrl : ''
      };
      renderLocalImageStatus('portrait', state.localImages.portrait ? portrait : null);
      renderLocalImageStatus('background', state.localImages.background ? background : null);
      updateCharacterArtwork(state.selectedCharacter);
    } catch (error) {
      console.warn('Local card images could not be restored:', error);
    }
  }
  async function handleLocalImageUpload(input, slot) {
    const file = input?.files?.[0];
    const characterKey = state.selectedCharacter?.key;
    const selectionToken = state.selectionToken;
    if (!file || !characterKey) return;
    try {
      const dataUrl = await prepareLocalImage(file, slot);
      const record = { dataUrl, fileName: file.name || 'image.webp', updatedAt: new Date().toISOString() };
      await writeLocalCardImage(characterKey, slot, record);
      if (selectionToken !== state.selectionToken || state.selectedCharacter?.key !== characterKey) return;
      state.localImages[slot] = dataUrl;
      const urlInput = slot === 'portrait' ? el.charImage : el.bgImage;
      if (urlInput) urlInput.value = '';
      renderLocalImageStatus(slot, record);
      updateCharacterArtwork(state.selectedCharacter);
      savePreferences();
      setStatus(t('uploadSuccess'), 'success');
    } catch (error) {
      console.error('Local card image upload failed:', error);
      setStatus(`${t('uploadFailed')} ${error.message || ''}`.trim(), 'error');
    } finally {
      if (input) input.value = '';
    }
  }
  async function clearLocalImage(slot) {
    const characterKey = state.selectedCharacter?.key;
    const selectionToken = state.selectionToken;
    if (!characterKey) return;
    state.localImages[slot] = '';
    try { await deleteLocalCardImage(characterKey, slot); } catch (error) {
      console.warn('Local card image removal failed:', error);
    }
    if (selectionToken !== state.selectionToken || state.selectedCharacter?.key !== characterKey) return;
    const urlInput = slot === 'portrait' ? el.charImage : el.bgImage;
    if (urlInput) urlInput.value = '';
    renderLocalImageStatus(slot, null);
    updateCharacterArtwork(state.selectedCharacter);
    savePreferences();
  }
  async function switchToImageUrl(slot) {
    const characterKey = state.selectedCharacter?.key;
    const selectionToken = state.selectionToken;
    if (!characterKey) return;
    state.localImages[slot] = '';
    try { await deleteLocalCardImage(characterKey, slot); } catch { /* Локальная очистка необязательна. */ }
    if (selectionToken !== state.selectionToken || state.selectedCharacter?.key !== characterKey) return;
    renderLocalImageStatus(slot, null);
    updateCharacterArtwork(state.selectedCharacter);
    savePreferences();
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

  function travelerIdentity(key) {
    const match = /^(aether|lumine)-(anemo|cryo|dendro|electro|geo|hydro|pyro)$/i.exec(String(key || ''));
    return match ? { side: match[1].toLowerCase(), element: match[2].toLowerCase() } : null;
  }

  function isTravelerVariant(character) {
    return Boolean(travelerIdentity(character?.key));
  }

  function ensureTravelerVariants(records) {
    const byKey = new Map((records || []).filter((item) => item?.key).map((item) => [item.key, item]));
    Object.entries(TRAVELER_SIDES).forEach(([side, identity]) => {
      TRAVELER_ELEMENTS.forEach((element) => {
        const key = `${side}-${element.toLowerCase()}`;
        const current = byKey.get(key) || {};
        byKey.set(key, {
          ...current,
          key,
          name: identity.name,
          nameRu: identity.nameRu,
          apiName: key,
          plannerKey: key,
          isTraveler: true,
          travelerSide: side,
          vision: element,
          weapon: current.weapon || 'Sword',
          rarity: Number(current.rarity) || 5
        });
      });
    });
    return [...byKey.values()];
  }

  function getPickerCharacters() {
    const variants = state.characters.filter(isTravelerVariant);
    const regular = state.characters.filter((character) => !isTravelerVariant(character));
    if (variants.length) {
      regular.push({
        key: 'traveler',
        name: 'Traveler',
        nameRu: I.getLanguage() === 'ru' ? 'Путешественник' : 'Traveler',
        searchAliases: 'Traveler Aether Lumine Итер Люмин Путешественник',
        isTravelerOption: true
      });
    }
    return regular;
  }

  const MATERIAL_CATEGORY_ALIASES = {
    ascension: 'character-ascension',
    'elemental-gemstone': 'character-ascension',
    'local-specialties': 'local-specialty',
    'boss': 'boss-material',
    'weekly-boss': 'talent-boss',
    'weekly-boss-material': 'talent-boss',
    'talent-books': 'talent-book',
    'character-exp': 'character-experience',
    'experience': 'character-experience',
    'common-material': 'common-ascension'
  };

  function normalizeMaterialCategory(value) {
    const raw = String(value || 'other').trim().toLowerCase().replace(/[ _]+/g, '-');
    const normalized = MATERIAL_CATEGORY_ALIASES[raw] || raw;
    return CATEGORY_ORDER.includes(normalized) ? normalized : 'other';
  }

  const MATERIAL_SORT_ORDERS = {
    all: ['character-ascension', 'local-specialty', 'boss-material', 'common-ascension', 'talent-book', 'talent-boss', 'character-experience', 'other', 'mora'],
    level: ['character-experience', 'character-ascension', 'local-specialty', 'boss-material', 'common-ascension', 'other', 'mora', 'talent-book', 'talent-boss'],
    talents: ['talent-book', 'talent-boss', 'common-ascension', 'other', 'mora', 'character-ascension', 'local-specialty', 'boss-material', 'character-experience'],
    shared: ['common-ascension', 'other', 'character-ascension', 'local-specialty', 'boss-material', 'character-experience', 'talent-book', 'talent-boss', 'mora']
  };

  function sortMaterials(materials, group = 'all') {
    const order = MATERIAL_SORT_ORDERS[group] || MATERIAL_SORT_ORDERS.all;
    const collator = new Intl.Collator(I.getLanguage() === 'ru' ? 'ru' : 'en', { sensitivity: 'base', numeric: true });
    return [...(materials || [])].sort((a, b) => {
      const categoryA = order.indexOf(normalizeMaterialCategory(a.category));
      const categoryB = order.indexOf(normalizeMaterialCategory(b.category));
      if (categoryA !== categoryB) return categoryA - categoryB;
      const rarityA = Number(a.rarity) || materialRarity(a) || 6;
      const rarityB = Number(b.rarity) || materialRarity(b) || 6;
      if (rarityA !== rarityB) return rarityA - rarityB;
      return collator.compare(a.displayName || a.name || a.key || '', b.displayName || b.name || b.key || '');
    });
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
        // Данные GachaBase имеют приоритет для дополнительных персонажей и их характеристик.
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
    return ensureTravelerVariants([...merged.values()]);
  }

  function formatSyncDate(value) {
    if (!value) return t('syncUnknown');
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return t('syncUnknown');
    return new Intl.DateTimeFormat(I.getLanguage() === 'ru' ? 'ru-RU' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  }

  function populateSelect() {
    const currentIsTraveler = isTravelerVariant(state.selectedCharacter);
    const previousKey = currentIsTraveler ? 'traveler' : (el.select.value || state.selectedCharacter?.key);
    const needle = (el.search?.value || '').trim().toLowerCase();
    const element = state.elementFilter || 'all';
    const sorted = getPickerCharacters()
      .filter((character) => {
        const isTravelerOption = character.key === 'traveler';
        const hasElement = element === 'all' || character.vision === element ||
          (isTravelerOption && state.characters.some((variant) => isTravelerVariant(variant) && variant.vision === element));
        if (!hasElement) return false;
        const aliases = isTravelerOption ? character.searchAliases : [character.name, character.nameRu, character.aliasRu, character.apiName].filter(Boolean).join(' ');
        const searchText = `${localizedCharacterName(character)} ${aliases || ''} ${character.weapon || ''} ${character.vision || ''}`.toLowerCase();
        return !needle || searchText.includes(needle);
      })
      .sort((a, b) => localizedCharacterName(a).localeCompare(localizedCharacterName(b), I.getLanguage()));
    el.select.innerHTML = sorted.map((character) => {
      const isTravelerOption = character.key === 'traveler';
      const meta = [character.vision ? localizedElement(character.vision) : '', character.weapon ? localizedWeapon(character.weapon) : '', character.rarity ? `${character.rarity} ★` : ''].filter(Boolean).join(' · ');
      const label = `${localizedCharacterName(character)}${meta ? ` · ${meta}` : ''}`;
      const aliases = isTravelerOption ? character.searchAliases : [character.name, character.nameRu, character.aliasRu, character.apiName].filter(Boolean).join(' ');
      const searchText = `${label} ${aliases || ''}`.toLowerCase();
      return `<option value="${escapeHtml(character.key)}" data-search="${escapeHtml(searchText)}">${escapeHtml(label)}</option>`;
    }).join('');

    const preferred = sorted.find((character) => character.key === previousKey) || sorted[0];
    if (preferred) {
      el.select.disabled = false;
      el.select.value = preferred.key;
      if (preferred.key === 'traveler') {
        if (el.travelerChange) el.travelerChange.hidden = false;
      } else {
        selectCharacter(preferred.key, false);
      }
    } else {
      el.select.disabled = true;
    }
  }

  function openTravelerDialog() {
    if (!el.travelerDialog || typeof el.travelerDialog.showModal !== 'function') {
      setStatus(t('travelerDialogUnavailable'), 'error');
      return;
    }
    const current = isTravelerVariant(state.selectedCharacter) ? travelerIdentity(state.selectedCharacter.key) : null;
    state.travelerDraft = {
      side: current?.side || 'aether',
      element: current ? current.element.charAt(0).toUpperCase() + current.element.slice(1) : 'Anemo'
    };
    el.select.value = 'traveler';
    renderTravelerDialog();
    if (!el.travelerDialog.open) el.travelerDialog.showModal();
  }

  function renderTravelerDialog() {
    if (!state.travelerDraft || !el.travelerDialog) return;
    el.travelerDialog.querySelectorAll('[data-traveler-side]').forEach((button) => {
      const side = button.dataset.travelerSide;
      const active = side === state.travelerDraft.side;
      button.setAttribute('aria-pressed', String(active));
      const name = I.getKnownName('characters', TRAVELER_SIDES[side]?.name, side) || TRAVELER_SIDES[side]?.name;
      const nameNode = button.querySelector('[data-traveler-side-name]');
      if (nameNode) nameNode.textContent = name;
    });
    if (el.travelerElementGrid) {
      el.travelerElementGrid.innerHTML = TRAVELER_ELEMENTS.map((element) => {
        const key = `${state.travelerDraft.side}-${element.toLowerCase()}`;
        const available = state.characters.some((character) => character.key === key);
        const active = element === state.travelerDraft.element;
        const icon = getElementImageUrl({ vision: element });
        const symbol = ELEMENT_THEME[element]?.icon || '◇';
        const visual = icon
          ? `<img src="${escapeHtml(icon)}" alt="" aria-hidden="true">`
          : `<span class="traveler-element-symbol" aria-hidden="true">${symbol}</span>`;
        return `<button type="button" class="traveler-element-button${active ? ' is-active' : ''}" data-traveler-element="${element}" aria-pressed="${active}" ${available ? '' : 'disabled'}>
          ${visual}<span>${escapeHtml(localizedElement(element))}</span>
        </button>`;
      }).join('');
    }
    const selectedKey = `${state.travelerDraft.side}-${state.travelerDraft.element.toLowerCase()}`;
    const available = state.characters.some((character) => character.key === selectedKey);
    if (el.travelerConfirm) el.travelerConfirm.disabled = !available;
    if (el.travelerAvailability) {
      el.travelerAvailability.textContent = available ? t('travelerChoiceReady') : t('travelerChoiceUnavailable');
      el.travelerAvailability.className = `traveler-availability${available ? ' is-ready' : ' is-unavailable'}`;
    }
  }

  function confirmTravelerSelection() {
    const draft = state.travelerDraft;
    if (!draft) return;
    const key = `${draft.side}-${draft.element.toLowerCase()}`;
    if (!state.characters.some((character) => character.key === key)) {
      renderTravelerDialog();
      return;
    }
    if (el.travelerDialog?.open) el.travelerDialog.close('selected');
    el.select.value = 'traveler';
    selectCharacter(key);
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
    if (state.selectedCharacter && !isTravelerVariant(state.selectedCharacter)) {
      selectCharacter(state.selectedCharacter.key, false);
    }
  }

  function mergeRegisteredAssets(baseCatalog, rows) {
    const catalog = {
      ...(baseCatalog || {}),
      characters: { ...(baseCatalog?.characters || {}) },
      materials: { ...(baseCatalog?.materials || {}) },
      materialLookup: { ...(baseCatalog?.materialLookup || {}) },
      elements: { ...(baseCatalog?.elements || {}) }
    };
    (Array.isArray(rows) ? rows : []).forEach((row) => {
      const url = imageUrlFromAsset(row);
      if (!url || !row?.owner_id || !row?.asset_type) return;
      const type = String(row.asset_type).toLowerCase();
      const ownerId = String(row.owner_id);
      const ownerSlug = toSlug(ownerId);
      if (row.owner_type === 'character') {
        const record = {
          ...(catalog.characters[ownerId] || catalog.characters[ownerSlug] || {}),
          [type]: url
        };
        catalog.characters[ownerId] = record;
        catalog.characters[ownerSlug] = record;
      } else if (row.owner_type === 'material' && type === 'icon') {
        const record = {
          ...(catalog.materials[ownerId] || catalog.materials[ownerSlug] || {}),
          image: url
        };
        catalog.materials[ownerId] = record;
        catalog.materials[ownerSlug] = record;
      } else if (row.owner_type === 'element' && type === 'icon') {
        const record = { image: url };
        catalog.elements[ownerId.toLowerCase()] = record;
        catalog.elements[ownerSlug] = record;
      }
    });
    return catalog;
  }

  function materialAliasKeys(values) {
    const keys = new Set();
    (Array.isArray(values) ? values : [values]).forEach((value) => {
      if (value === null || value === undefined) return;
      const raw = String(value).normalize('NFKC').trim();
      if (!raw) return;
      keys.add(raw);
      keys.add(raw.toLowerCase());
      const slug = toSlug(raw);
      if (slug) keys.add(slug);
      const normalized = raw.toLowerCase()
        .replace(/[’'‘]/g, '')
        .replace(/[^a-z0-9а-яё]+/giu, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (normalized) keys.add(normalized);
    });
    return [...keys];
  }

  function mergeMaterialCatalog(baseCatalog, rows) {
    const catalog = {
      ...(baseCatalog || {}),
      materials: { ...(baseCatalog?.materials || {}) },
      materialLookup: { ...(baseCatalog?.materialLookup || {}) }
    };
    (Array.isArray(rows) ? rows : []).forEach((row) => {
      const id = String(row?.id || '').trim();
      if (!id) return;
      const base = catalog.materials[id] || catalog.materials[toSlug(id)] || {};
      const record = {
        ...base,
        id,
        key: id,
        name: row.name_en || base.name || id,
        nameEn: row.name_en || base.nameEn || '',
        nameRu: row.name_ru || base.nameRu || '',
        category: row.category || base.category || 'other',
        rarity: Number(row.rarity) || Number(base.rarity) || null
      };
      materialAliasKeys([id, row.name_en, row.name_ru, row.slug]).forEach((alias) => {
        catalog.materialLookup[alias] = record;
      });
    });
    return catalog;
  }

  async function loadRoster() {
    let supabaseError = '';
    el.connection.textContent = t('connectionChecking');
    if (window.GenshinSupabase && GenshinSupabase.isConfigured()) {
      try {
        const row = await GenshinSupabase.getCharacterCatalog();
        const [registeredAssets, materialRows] = await Promise.all([
          GenshinSupabase.getRegisteredAssets().catch(() => []),
          GenshinSupabase.getMaterialCatalog().catch(() => [])
        ]);
        state.assetCatalog = mergeMaterialCatalog(
          mergeRegisteredAssets(
            row.asset_catalog || { characters: {}, materials: {}, characterPlans: {} },
            registeredAssets
          ),
          materialRows
        );
        const characterAssetCount = new Set(Object.keys(state.assetCatalog.characters || {}).map(toSlug)).size;
        const materialAssetCount = new Set(Object.keys(state.assetCatalog.materials || {}).map(toSlug)).size;
        const characterDetails = state.assetCatalog.characterDetails || {};
        const records = mergeCatalog(row.characters).map((character) => {
          const detail = characterDetails[character.key];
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
        if (!characterAssetCount) {
          setStatus(I.getLanguage() === 'ru'
            ? 'Каталог загружен, но арты персонажей ещё не найдены в реестре. Проверьте загрузку Skowt в Storage → aurum-assets и записи в aa_assets.'
            : 'Roster loaded, but character artwork was not found in the asset registry. Check the Skowt upload in Storage → aurum-assets and the aa_assets records.', 'error');
        }
        populateSelect();
        localizeRosterNames();
        return;
      } catch (error) { supabaseError = error.message; }
    }
    try {
      const result = await fetchJson(`${API}/characters?details=true&sort=name&order=asc`);
      const records = mergeCatalog(result.characters || []);
      state.assetCatalog = { characters: {}, materials: {}, elements: {} };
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
    if (type === 'official-upcoming' || type === 'official-incomplete') {
      const detail = I.getLanguage() === 'ru' ? character.dataNoteRu : character.dataNoteEn;
      el.dataStatus.textContent = `${t('dataStatusOfficial')} ${detail || ''}`.trim();
      el.dataStatus.className = 'character-data-status status-beta';
      el.dataStatus.hidden = false;
      el.generate.disabled = false;
    } else {
      el.dataStatus.hidden = true;
      el.dataStatus.textContent = '';
      el.dataStatus.className = 'character-data-status';
      el.generate.disabled = false;
    }
  }

  async function selectCharacter(key, fetchDetails = true) {
    if (key === 'traveler') {
      openTravelerDialog();
      return;
    }
    const character = state.characters.find((item) => item.key === key) || state.characters[0];
    if (!character) return;
    const token = ++state.selectionToken;
    const traveler = isTravelerVariant(character);
    el.select.value = traveler ? 'traveler' : character.key;
    if (el.travelerChange) el.travelerChange.hidden = !traveler;
    state.selectedCharacter = character;
    state.characterDetails = null;
    setCharacterDataNotice(character);
    let savedImages = {};
    try { savedImages = JSON.parse(localStorage.getItem('aurumascend-preferences') || localStorage.getItem('teyvat-card-preferences') || '{}').characterImages?.[character.key] || {}; } catch { /* localStorage необязателен. */ }
    const override = CHARACTER_OVERRIDES[character.key] || {};
    el.charImage.value = override.portrait || savedImages.portrait || '';
    el.bgImage.value = override.background || savedImages.background || '';
    state.localImages = { portrait: '', background: '' };
    renderLocalImageStatus('portrait', null);
    renderLocalImageStatus('background', null);
    void hydrateLocalCardImages(character.key, token);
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
        // Не подставляем внешние gi.deve.sh URL: их CDN не отдаёт CORS-заголовки,
        // поэтому такие картинки ломают Canvas PNG. Используем кеш GachaBase из Supabase Storage.
        // Treat the registered catalog as the source of truth for character identity.
        // The secondary API is useful for filling missing fields, but a stale or
        // incorrectly keyed response must not turn Ayato into an Electro character.
        const enriched = {
          ...character,
          apiName: isTravelerVariant(character) ? character.key : (character.apiName || details.apiName || character.name || character.key),
          plannerKey: isTravelerVariant(character) ? character.key : character.plannerKey,
          vision: character.vision || details.vision || null,
          weapon: character.weapon || details.weapon || null,
          rarity: Number(character.rarity) || Number(details.rarity) || null,
          nation: character.nation || details.nation || null
        };
        state.selectedCharacter = enriched;
        updatePosterIdentity(enriched);
        updateCharacterArtwork(enriched);
      } catch { /* Подробности и арт необязательны. */ }
    }

    if (I.getLanguage() === 'ru' && !isTravelerVariant(character) && !I.getKnownName('characters', character.name, character.key)) {
      I.localizeCharacter(character).then((localized) => {
        if (token !== state.selectionToken || !localized) return;
        character.nameRu = localized;
        if (state.selectedCharacter?.key === character.key) {
          state.selectedCharacter.nameRu = localized;
          el.posterName.textContent = localized.toUpperCase();
        }
        const currentOption = [...el.select.options].find((option) => option.value === character.key);
        if (currentOption) currentOption.textContent = currentOption.textContent.replace(localizedCharacterName(character), localized);
      });
    }
  }

  function imageUrlFromAsset(asset) {
    if (typeof asset === 'string') return asset;
    if (!asset || typeof asset !== 'object') return '';
    return asset.public_url || asset.publicUrl || asset.image_url || asset.imageUrl ||
      asset.icon_url || asset.iconUrl || asset.asset_url || asset.assetUrl ||
      asset.image || asset.portrait || asset.splash || asset.icon || asset.url || asset.src || '';
  }

  function chooseCharacterImage(images) {
    if (typeof images === 'string') return images;
    if (!images || typeof images !== 'object') return '';
    // Splash Art is the preferred full-body artwork. Cards/icons are last-resort fallbacks.
    return images.splashArt || images['splash-art'] || images.splash || images.full || images.portrait ||
      images.banner || images.gacha || images.card || images['icon-big'] || images.icon || images.character || images.image || images.url || images.src || '';
  }

  function getCharacterImageCandidates(character) {
    const override = CHARACTER_OVERRIDES[character?.key] || {};
    const catalog = state.assetCatalog?.characters?.[character?.key] || {};
    const characterImages = character?.img || character?.images || {};
    const sources = [
      state.localImages?.portrait, el.charImage.value, override.portrait,
      catalog.splashArt, catalog['splash-art'], catalog.splash, catalog.portrait,
      chooseCharacterImage(characterImages), chooseCharacterImage(catalog)
    ];
    const preferred = new Set([state.localImages?.portrait, el.charImage.value, override.portrait].filter(Boolean));
    return [...new Set(sources.map(imageUrlFromAsset).filter((url) => url && (isCanvasSafeImageUrl(url) || (preferred.has(url) && isSafeHttpUrl(url)))))];
  }

  function getElementImageUrl(character) {
    const elementKey = String(character?.vision || character?.element || '').toLowerCase();
    const asset = state.assetCatalog?.elements?.[elementKey];
    const candidate = imageUrlFromAsset(asset);
    return candidate && isSafeImageUrl(candidate) ? candidate : '';
  }

  function getCharacterNamecardUrl(character) {
    const assets = state.assetCatalog?.characters?.[character?.key] || {};
    // Some characters (notably Traveler variants and newer additions) do not
    // have a registered namecard background yet. Their verified splash art is
    // a safe visual fallback so the poster never leaves this layer empty.
    const candidate = imageUrlFromAsset(
      assets['namecard-background'] || assets['splash-art'] || assets.splashArt
    );
    return candidate && isSafeImageUrl(candidate) ? candidate : '';
  }

  function updateElementEmblem(character) {
    if (!el.elementImage || !el.elementSymbol) return;
    const imageUrl = getElementImageUrl(character);
    el.elementImage.onerror = () => {
      el.elementImage.hidden = true;
      el.elementImage.removeAttribute('src');
      el.elementSymbol.hidden = false;
    };
    if (imageUrl) {
      el.elementImage.onload = () => {
        el.elementImage.hidden = false;
        el.elementSymbol.hidden = true;
      };
      el.elementImage.hidden = false;
      el.elementImage.src = imageUrl;
    } else {
      el.elementImage.hidden = true;
      el.elementImage.removeAttribute('src');
      el.elementSymbol.textContent = '◇';
      el.elementSymbol.hidden = false;
    }
  }

  const ARTWORK_BOUNDS_CACHE = new Map();

  // Detect transparent padding so characters from different Skowt canvases
  // occupy a more consistent visible area without distorting their proportions.
  function getCharacterArtworkBounds(image) {
    if (!image || !image.naturalWidth || !image.naturalHeight) return null;
    const cacheKey = image.currentSrc || image.src;
    if (ARTWORK_BOUNDS_CACHE.has(cacheKey)) return ARTWORK_BOUNDS_CACHE.get(cacheKey);

    let result = null;
    try {
      const sampleScale = Math.min(1, 192 / image.naturalWidth, 320 / image.naturalHeight);
      const sampleWidth = Math.max(1, Math.round(image.naturalWidth * sampleScale));
      const sampleHeight = Math.max(1, Math.round(image.naturalHeight * sampleScale));
      const canvas = document.createElement('canvas');
      canvas.width = sampleWidth;
      canvas.height = sampleHeight;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) return null;
      context.drawImage(image, 0, 0, sampleWidth, sampleHeight);
      const pixels = context.getImageData(0, 0, sampleWidth, sampleHeight).data;
      const pixelCount = sampleWidth * sampleHeight;
      const mask = new Uint8Array(pixelCount);
      let visiblePixels = 0;
      for (let i = 0; i < pixelCount; i += 1) {
        if (pixels[i * 4 + 3] >= 56) {
          mask[i] = 1;
          visiblePixels += 1;
        }
      }

      if (visiblePixels > pixelCount * 0.002) {
        // Find connected opaque regions, so isolated transparent-edge flecks or
        // detached weapon glints do not decide the scale of the character's body.
        const stack = new Int32Array(pixelCount);
        const components = [];
        for (let start = 0; start < pixelCount; start += 1) {
          if (!mask[start]) continue;
          let stackSize = 1;
          stack[0] = start;
          mask[start] = 0;
          let area = 0, minX = sampleWidth, minY = sampleHeight, maxX = -1, maxY = -1;
          let sumX = 0, sumY = 0;
          while (stackSize) {
            const index = stack[--stackSize];
            const x = index % sampleWidth;
            const y = Math.floor(index / sampleWidth);
            area += 1; sumX += x; sumY += y;
            minX = Math.min(minX, x); maxX = Math.max(maxX, x);
            minY = Math.min(minY, y); maxY = Math.max(maxY, y);
            for (let dy = -1; dy <= 1; dy += 1) {
              const ny = y + dy;
              if (ny < 0 || ny >= sampleHeight) continue;
              for (let dx = -1; dx <= 1; dx += 1) {
                if (!dx && !dy) continue;
                const nx = x + dx;
                if (nx < 0 || nx >= sampleWidth) continue;
                const neighbor = ny * sampleWidth + nx;
                if (mask[neighbor]) {
                  mask[neighbor] = 0;
                  stack[stackSize++] = neighbor;
                }
              }
            }
          }
          components.push({ area, minX, minY, maxX, maxY, centerX: sumX / area, centerY: sumY / area });
        }

        components.sort((a, b) => b.area - a.area);
        const main = components[0];
        if (main) {
          const relevant = components.filter(component =>
            component === main ||
            (component.area >= main.area * 0.025 &&
             component.centerX >= main.minX - sampleWidth * 0.16 &&
             component.centerX <= main.maxX + sampleWidth * 0.16 &&
             component.centerY >= main.minY - sampleHeight * 0.18 &&
             component.centerY <= main.maxY + sampleHeight * 0.18)
          );
          const minX = Math.min(...relevant.map(component => component.minX));
          const minY = Math.min(...relevant.map(component => component.minY));
          const maxX = Math.max(...relevant.map(component => component.maxX));
          const maxY = Math.max(...relevant.map(component => component.maxY));
          const padX = Math.max(1, sampleWidth * 0.012);
          const padY = Math.max(1, sampleHeight * 0.012);
          result = {
            left: Math.max(0, minX - padX) / sampleWidth,
            top: Math.max(0, minY - padY) / sampleHeight,
            right: Math.min(sampleWidth, maxX + 1 + padX) / sampleWidth,
            bottom: Math.min(sampleHeight, maxY + 1 + padY) / sampleHeight
          };
        }
      }
    } catch {
      // Opaque or cross-origin images keep the standard contain behaviour.
      result = null;
    }
    ARTWORK_BOUNDS_CACHE.set(cacheKey, result);
    return result;
  }


  // Keep the entire visible character inside the frame. The old upper-body
  // multiplier cropped lower parts and made characters with different source
  // canvases jump to inconsistent scales.
  const ARTWORK_FRAME_FILL = 0.93;
  const ARTWORK_SIDE_FILL = 0.90;
  const ARTWORK_BOTTOM_INSET = 0.965;

  function getCharacterArtworkPlacement(image, frameWidth, frameHeight, character = state.selectedCharacter) {
    const sourceWidth = image?.naturalWidth || image?.width || 0;
    const sourceHeight = image?.naturalHeight || image?.height || 0;
    if (!sourceWidth || !sourceHeight || !frameWidth || !frameHeight) return null;
    const bounds = getCharacterArtworkBounds(image) || { left: 0, top: 0, right: 1, bottom: 1 };
    const visibleHeight = Math.max(0.01, bounds.bottom - bounds.top) * sourceHeight;
    const visibleWidth = Math.max(0.01, bounds.right - bounds.left) * sourceWidth;
    const visibleCenterX = ((bounds.left + bounds.right) / 2) * sourceWidth;
    const fitScale = Math.min(
      (frameHeight * ARTWORK_FRAME_FILL) / visibleHeight,
      (frameWidth * ARTWORK_SIDE_FILL) / visibleWidth
    );
    // Only the Tsaritsa (Anastasya) splash art gets a closer crop.
    // Other three beta characters keep the same fitted scale as before.
    const characterZoom = character?.key === 'anastasya' ? 1.16 : 1;
    const scale = fitScale * characterZoom;
    if (!Number.isFinite(scale) || scale <= 0) return null;
    return {
      left: frameWidth / 2 - visibleCenterX * scale,
      top: frameHeight * ARTWORK_BOTTOM_INSET - bounds.bottom * sourceHeight * scale,
      width: sourceWidth * scale,
      height: sourceHeight * scale,
      scale,
      bounds
    };
  }

  function resetCharacterArtworkLayout(image) {
    if (!image) return;
    ['position', 'width', 'height', 'max-width', 'max-height', 'left', 'top', 'margin', 'object-fit'].forEach((property) => image.style.removeProperty(property));
  }

  function applyCharacterArtworkLayout(image = el.posterImage) {
    const frame = el.posterArt;
    if (!image || image.hidden || !image.naturalWidth || !frame) return;
    const placement = getCharacterArtworkPlacement(image, frame.clientWidth, frame.clientHeight);
    if (!placement) return;
    image.style.position = 'absolute';
    image.style.width = `${placement.width}px`;
    image.style.height = `${placement.height}px`;
    image.style.maxWidth = 'none';
    image.style.maxHeight = 'none';
    image.style.left = `${placement.left}px`;
    image.style.top = `${placement.top}px`;
    image.style.margin = '0';
    image.style.objectFit = 'fill';
  }

  function updateImage(url, candidates = [], token = state.artworkImageToken, allowExternalPreferred = false) {
    const queue = [...new Set([url, ...candidates].filter((item) => isCanvasSafeImageUrl(item) || (allowExternalPreferred && isSafeHttpUrl(item))) )];
    if (!queue.length) return false;
    let index = 0;
    const requestToken = token;
    // The next image is shown only when it has loaded successfully. This avoids
    // carrying the previous character's geometry into the next selection.
    resetCharacterArtworkLayout(el.posterImage);
    el.posterImage.hidden = true;
    el.placeholder.hidden = false;
    el.placeholder.querySelector('b').textContent = localizedCharacterName(state.selectedCharacter).toUpperCase();
    el.poster.classList.remove('has-image');
    el.posterImage.referrerPolicy = 'strict-origin-when-cross-origin';
    el.posterImage.crossOrigin = 'anonymous';
    el.posterImage.onload = () => {
      if (requestToken !== state.artworkImageToken) return;
      el.posterImage.hidden = false;
      el.placeholder.hidden = true;
      el.poster.classList.add('has-image');
      applyCharacterArtworkLayout(el.posterImage);
    };
    el.posterImage.onerror = () => {
      if (requestToken !== state.artworkImageToken) return;
      index += 1;
      if (index < queue.length) {
        resetCharacterArtworkLayout(el.posterImage);
        el.posterImage.src = queue[index];
        return;
      }
      el.posterImage.hidden = true;
      resetCharacterArtworkLayout(el.posterImage);
      el.placeholder.hidden = false;
      el.poster.classList.remove('has-image');
    };
    el.posterImage.removeAttribute('src');
    el.posterImage.src = queue[index];
    if (el.posterImage.complete && el.posterImage.naturalWidth > 0) applyCharacterArtworkLayout(el.posterImage);
    return true;
  }

  function updateCharacterArtwork(character) {
    state.artworkImageToken = (state.artworkImageToken || 0) + 1;
    const imageToken = state.artworkImageToken;
    const namecardUrl = getCharacterNamecardUrl(character);
    if (el.namecardBackdrop && el.posterArt) {
      el.namecardBackdrop.style.backgroundImage = namecardUrl
        ? `linear-gradient(180deg, rgba(7, 15, 42, .34), rgba(7, 15, 42, .62)), url("${namecardUrl.replace(/["\\]/g, '')}")`
        : '';
      el.posterArt.classList.toggle('has-namecard', Boolean(namecardUrl));
    }

    const candidates = getCharacterImageCandidates(character);
    const preferredPortraits = new Set([state.localImages?.portrait, el.charImage.value, CHARACTER_OVERRIDES[character?.key]?.portrait].filter(Boolean));
    const allowExternalPreferred = Boolean(candidates[0] && preferredPortraits.has(candidates[0]) && isSafeHttpUrl(candidates[0]));
    if (candidates.length) updateImage(candidates[0], candidates.slice(1), imageToken, allowExternalPreferred);
    else {
      el.posterImage.hidden = true;
      resetCharacterArtworkLayout(el.posterImage);
      el.placeholder.hidden = false;
      el.placeholder.querySelector('b').textContent = localizedCharacterName(character).toUpperCase();
      el.placeholder.querySelector('small').textContent = character.gachabaseUrl
        ? (I.getLanguage() === 'ru' ? 'Иллюстрация будет добавлена из GachaBase при синхронизации' : 'Artwork will be added from GachaBase during sync')
        : t('imagePlaceholderCopy');
      el.poster.classList.remove('has-image');
    }
    const override = CHARACTER_OVERRIDES[character.key] || {};
    const background = state.localImages?.background || el.bgImage.value || override.background;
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
    el.poster.style.setProperty('--poster-accent', theme.accent);
    el.poster.style.setProperty('--poster-accent-rgb', hexToRgb(theme.accent));
    [...el.poster.classList].filter((name) => name.startsWith('element-')).forEach((name) => el.poster.classList.remove(name));
    el.poster.classList.add(`element-${String(character.vision || 'anemo').toLowerCase()}`);
    el.poster.classList.toggle('has-image', !el.posterImage.hidden);
    updateElementEmblem(character);
    updateTalentAssetIcons(character);
  }

  function updateTalentAssetIcons(character) {
    const assets = state.assetCatalog?.characters?.[character?.key] || {};
    const keys = {
      normal: ['skill-normal', 'normal-attack', 'normal'],
      skill: ['skill-elemental', 'elemental-skill', 'skill'],
      burst: ['skill-burst', 'elemental-burst', 'burst']
    };
    document.querySelectorAll('[data-talent-asset]').forEach((image) => {
      const kind = image.dataset.talentAsset;
      const asset = (keys[kind] || []).map((key) => assets[key]).find(Boolean);
      const url = imageUrlFromAsset(asset);
      image.onerror = () => { image.hidden = true; image.removeAttribute('src'); };
      if (url && isSafeImageUrl(url)) {
        image.src = url;
        image.hidden = false;
      } else {
        image.hidden = true;
        image.removeAttribute('src');
      }
    });
  }

  function hexToRgb(hex) {
    const clean = String(hex).replace('#', '');
    if (!/^[0-9a-f]{6}$/i.test(clean)) return '141, 221, 240';
    return [0, 2, 4].map((index) => parseInt(clean.slice(index, index + 2), 16)).join(', ');
  }

  function updatePosterIdentity(character) {
    const displayName = localizedCharacterName(character);
    el.posterName.textContent = displayName.toUpperCase();
    const nation = localizedNation(character.nation);
    const rarity = character.rarity ? `${character.rarity} ★` : t('noRarity');
    el.posterSubtitle.textContent = [nation, rarity, t('posterSubtitle')].filter(Boolean).join(' · ');
    const element = character.vision ? localizedElement(character.vision).toUpperCase() : t('unknownElement');
    const weapon = character.weapon ? localizedWeapon(character.weapon).toUpperCase() : t('weaponUnknown');
    const elementIconUrl = getElementImageUrl(character);
    const elementIconMarkup = elementIconUrl
      ? `<img class="element-chip-icon" src="${escapeHtml(elementIconUrl)}" alt="" aria-hidden="true">`
      : '';
    el.characterMeta.innerHTML = `<span class="element-chip">${elementIconMarkup}<b>${escapeHtml(element)}</b></span><span class="weapon-chip">${escapeHtml(weapon)}</span>`;
    const elementIcon = el.characterMeta.querySelector('.element-chip-icon');
    if (elementIcon) elementIcon.addEventListener('error', () => elementIcon.remove(), { once: true });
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
    const characterName = isTravelerVariant(state.selectedCharacter)
      ? state.selectedCharacter.key
      : (state.selectedCharacter?.plannerKey || state.selectedCharacter?.apiName || state.selectedCharacter?.name);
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
    const key = toSlug(material.key || material.name);
    if (!key || !material.name) return;
    if (!map.has(key)) {
      map.set(key, {
        key, name: material.name, displayName: '', category: normalizeMaterialCategory(material.category), quantity: 0, steps: {},
        source: material.source || null, droppedBy: material.dropped_by || '', rarity: Number(material.rarity) || null,
        nameRu: material.nameRu || null,
        image: imageUrlFromAsset(material)
      });
    }
    const item = map.get(key);
    const quantity = Number(material.quantity) || 0;
    item.quantity += quantity;
    item.steps[stepId] = (item.steps[stepId] || 0) + quantity;
    if (!item.source && material.source) item.source = material.source;
    if (!item.droppedBy && material.dropped_by) item.droppedBy = material.dropped_by;
    if (!item.nameRu && material.nameRu) item.nameRu = material.nameRu;
    if (!item.image) item.image = imageUrlFromAsset(material);
    if (!item.rarity && Number(material.rarity)) item.rarity = Number(material.rarity);
    if (material.category && item.category === 'other') item.category = normalizeMaterialCategory(material.category);
    item.stepLabel = stepLabel;
  }

  function getMora(plan) {
    const source = plan && plan.mora ? plan.mora : {};
    if (typeof source === 'number') return { leveling: 0, ascension: 0, talents: 0, crafting: 0, total: source };
    return { leveling: Number(source.leveling) || 0, ascension: Number(source.ascension) || 0, talents: Number(source.talents) || 0, crafting: Number(source.crafting) || 0, total: Number(source.total) || 0 };
  }

  function buildGachaBaseSnapshotPlan(form) {
    const character = state.selectedCharacter;
    const snapshot = state.assetCatalog?.characterPlans?.[character?.key];
    const isFullTarget = form.level.from === 1 && form.level.to === 90 &&
      form.talents.normal === 10 && form.talents.skill === 10 && form.talents.burst === 10;
    // GachaBase snapshots contain only the full 1→90 + triple-crown plan.
    if (!snapshot || !isFullTarget || !Array.isArray(snapshot.materials) || ![15, 18].includes(snapshot.materials.length)) return null;
    const materials = snapshot.materials
      .filter((item) => Number(item.quantity) > 0 && item.name)
      .map((item) => ({
        key: item.key || toSlug(item.name),
        name: item.name,
        displayName: item.nameRu || getMaterialDisplayName(item),
        category: normalizeMaterialCategory(item.category),
        quantity: Number(item.quantity) || 0,
        rarity: Number(item.rarity) || null,
        image: imageUrlFromAsset(item) || '',
        steps: { 'gachabase-full': Number(item.quantity) || 0 }
      }));
    if (![15, 18].includes(materials.length) || materials.some((item) => !item.key || !item.name || !(item.quantity > 0))) return null;
    const characterExp = Number(snapshot.characterExp) || CHARACTER_EXP_TOTAL_1_TO_90;
    if (!materials.some(isExperienceBook)) {
      experienceBookMaterials(characterExp).forEach((item) => materials.push({
        ...item,
        displayName: item.nameRu || getMaterialDisplayName(item),
        image: materialImage(item),
        steps: { 'gachabase-full': item.quantity }
      }));
    }
    const mora = Number(snapshot.mora) || 0;
    const sourceMoraBreakdown = snapshot.moraBreakdown && typeof snapshot.moraBreakdown === 'object'
      ? snapshot.moraBreakdown
      : null;
    const moraBreakdown = sourceMoraBreakdown ? {
      leveling: Number(sourceMoraBreakdown.leveling) || 0,
      ascension: Number(sourceMoraBreakdown.ascension) || 0,
      talents: Number(sourceMoraBreakdown.talents) || 0,
      crafting: Number(sourceMoraBreakdown.crafting) || 0,
      total: Number(sourceMoraBreakdown.total) || mora
    } : null;
    return {
      name: form.characterName,
      displayName: form.displayName,
      characterKey: character.key,
      level: form.level,
      talents: form.talents,
      steps: [{
        id: 'gachabase-full',
        label: t('characterPlanStep'),
        mora,
        moraBreakdown: moraBreakdown || { leveling: 0, ascension: 0, talents: 0, crafting: 0, total: mora },
        exp: characterExp,
        materials,
        crafting: []
      }],
      materials,
      mora,
      moraBreakdown,
      characterExp,
      crafting: [],
      craftingMora: 0,
      source: 'GachaBase',
      isFullPlanSnapshot: true
    };
  }

  async function calculate() {
    let form;
    try { form = readForm(); } catch (error) { setStatus(error.message, 'error'); return; }

    // GachaBase-only characters are not present in the public planner API.
    // Use their named GachaBase snapshot first; never send "Anastasya"/"Danica" as an API character.
    if (state.selectedCharacter?.gachabaseId) {
      const snapshotPlan = buildGachaBaseSnapshotPlan(form);
      if (!snapshotPlan) {
        setStatus(t('characterFullPlanOnly'), 'error');
        el.png.disabled = true;
        return;
      }
      el.generate.disabled = true;
      renderGenerateButton(true);
      try {
        state.lastPlan = snapshotPlan;
        snapshotPlan.materials.forEach((item) => { item.displayName = getMaterialDisplayName(item); });
        renderPlan(snapshotPlan);
        el.png.disabled = false;
        setStatus(t('characterPlanReady', { count: snapshotPlan.materials.length }), 'success');
        localizePlanMaterials(snapshotPlan);
      } catch (error) {
        setStatus(t('calculationError', { error: error.message }), 'error');
        el.png.disabled = true;
      } finally {
        el.generate.disabled = false;
        renderGenerateButton(false);
      }
      return;
    }

    el.generate.disabled = true;
    renderGenerateButton(true);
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
        if (!snapshotPlan) {
          if (state.assetCatalog?.characterPlans?.[state.selectedCharacter?.key]) {
            throw new Error(t('characterFullPlanOnly'));
          }
          throw plannerError;
        }
        state.lastPlan = snapshotPlan;
        snapshotPlan.materials.forEach((item) => { item.displayName = getMaterialDisplayName(item); });
        renderPlan(snapshotPlan);
        el.png.disabled = false;
        setStatus(t('characterPlanReady', { count: snapshotPlan.materials.length }), 'success');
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

      if (characterExp > 0 && ![...materials.values()].some(isExperienceBook)) {
        experienceBookMaterials(characterExp).forEach((item) => addMaterial(materials, item, 'level', jobs[0].label));
      }

      const result = {
        name: form.characterName, displayName: form.displayName,
        characterKey: state.selectedCharacter.key,
        level: form.level, talents: form.talents, steps,
        materials: sortMaterials([...materials.values()].filter((item) => item.quantity > 0)),
        mora: moraTotal, characterExp, crafting, craftingMora
      };
      state.lastPlan = result;
      result.materials.forEach((item) => { item.displayName = getMaterialDisplayName(item); });
      renderPlan(result);
      el.png.disabled = false;
      setStatus(t('done', { materials: result.materials.length, steps: steps.length }), 'success');
      localizePlanMaterials(result);
    } catch (error) {
      const isLikelyCors = error instanceof TypeError || /failed to fetch|network|load failed/i.test(error.message);
      const extra = isLikelyCors ? t('corsHint') : '';
      const sourceLink = state.selectedCharacter?.gachabaseUrl ? ` ${I.getLanguage() === 'ru' ? 'Проверь данные и материалы в GachaBase.' : 'Check the character data and materials in GachaBase.'}` : '';
      setStatus(t('calculationError', { error: `${error.message}.${extra}${sourceLink}` }), 'error');
      el.png.disabled = true;
    } finally {
      el.generate.disabled = false;
      renderGenerateButton(false);
    }
  }

  function getMaterialDisplayName(item) {
    const asset = materialAsset(item);
    const known = I.getKnownName('materials', item.name, item.key);
    const russianName = item?.nameRu || asset?.nameRu;
    if (I.getLanguage() === 'ru' && russianName) return russianName;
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
          const russianName = item?.nameRu || asset.nameRu;
          const info = russianName && I.getLanguage() === 'ru' && asset.image ? null : await I.localizeMaterialInfo(item);
          if (russianName && I.getLanguage() === 'ru') item.displayName = russianName;
          else if (info?.name) item.displayName = info.name;
          if (!item.image && (asset.image || info?.image) && isSafeImageUrl(asset.image || info?.image)) item.image = asset.image || info.image;
          if (!item.rarity && (asset.rarity || info?.rarity)) item.rarity = asset.rarity || info.rarity;
          plan.steps.forEach((step) => step.materials.forEach((stepItem) => {
            if ((stepItem.key || toSlug(stepItem.name)) === item.key) {
              if (russianName && I.getLanguage() === 'ru') stepItem.displayName = russianName;
              else if (info?.name) stepItem.displayName = info.name;
              if (!stepItem.image && (asset.image || info?.image) && isSafeImageUrl(asset.image || info?.image)) stepItem.image = asset.image || info.image;
              if (!stepItem.rarity && (asset.rarity || info?.rarity)) stepItem.rarity = asset.rarity || info.rarity;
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
    const lookup = state.assetCatalog?.materialLookup || {};
    const aliases = materialAliasKeys([
      item?.key,item?.id,item?.name,item?.nameEn,item?.name_en,
      item?.nameRu,item?.name_ru,item?.displayName
    ]);
    for (const alias of aliases) {
      const value = lookup[alias] || catalog[alias] || catalog[toSlug(alias)];
      if (value) return typeof value === 'string' ? { image: value } : value;
    }
    const wanted = new Set(aliases);
    return Object.values(catalog).find((value) => value && typeof value === 'object' &&
      materialAliasKeys([value.id,value.key,value.name,value.nameEn,value.name_en,value.nameRu,value.name_ru,value.slug])
        .some((alias) => wanted.has(alias))) || null;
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

  function materialImageCandidates(item, forCanvas = false) {
    const asset = materialAsset(item);
    const override = MATERIAL_IMAGE_OVERRIDES[item?.key] || MATERIAL_IMAGE_OVERRIDES[item?.name] || '';
    const candidates = [
      imageUrlFromAsset(asset),
      imageUrlFromAsset(item),
      override
    ].filter(Boolean);
    return [...new Set(candidates)].filter((url) =>
      forCanvas ? isCanvasSafeImageUrl(url) : isSafeImageUrl(url)
    );
  }

  function materialImage(item, forCanvas = false) {
    return materialImageCandidates(item, forCanvas)[0] || '';
  }

  function materialSource(item) { return localizedCategory(item.category || 'other'); }
  function isExperienceBook(item) {
    const value = `${item.key || ''} ${item.name || ''} ${item.displayName || ''}`.toLowerCase();
    const category = String(item.category || '').toLowerCase();
    return category.includes('character-experience') || /hero.?s wit|adventurer.?s experience|wanderer.?s advice|опыт героя|опыт искателя приключений|опыт странника/.test(value);
  }

  function sumStepQuantity(item, ids) {
    const steps = item.steps && typeof item.steps === 'object' ? item.steps : {};
    return ids.reduce((sum, id) => sum + (Number(steps[id]) || 0), 0);
  }

  function isMoraMaterial(item) {
    const category = String(item?.category || '').trim().toLowerCase();
    const identity = `${item?.key || ''} ${item?.name || ''}`.toLowerCase();
    return category === 'mora' || identity.trim() === 'mora';
  }

  function splitPlanMaterials(plan) {
    const level = [];
    const talents = [];
    const shared = [];
    const talentIds = ['normal', 'skill', 'burst'];
    const hasStepBreakdown = (plan.materials || []).some((item) => item.steps && Object.keys(item.steps).some((key) => key === 'level' || talentIds.includes(key)));

    for (const item of (plan.materials || [])) {
      if (isMoraMaterial(item)) continue;
      const levelQty = hasStepBreakdown ? sumStepQuantity(item, ['level']) : 0;
      const talentQty = hasStepBreakdown ? sumStepQuantity(item, talentIds) : 0;
      if (hasStepBreakdown) {
        if (levelQty > 0) level.push({ ...item, quantity: levelQty });
        if (talentQty > 0) talents.push({ ...item, quantity: talentQty });
        continue;
      }

      // В резервном полном снимке GachaBase нет разделения по шагам.
      // Книги и трофеи талантов отделяем по их категории, общие дропы не дублируем.
      const category = String(item.category || '').toLowerCase();
      const name = `${item.key || ''} ${item.name || ''}`.toLowerCase();
      if (category.includes('talent') || /teachings|guide to|philosophies|crown of insight|weekly boss|trounce|talent-boss/.test(name)) {
        talents.push({ ...item });
      } else if (category === 'common-ascension' || category === 'other') {
        shared.push({ ...item });
      } else {
        level.push({ ...item });
      }
    }

    const levelStep = (plan.steps || []).find((step) => step.id === 'level');
    const talentSteps = (plan.steps || []).filter((step) => talentIds.includes(step.id));
    const snapshotMoraBreakdown = plan.isFullPlanSnapshot && plan.moraBreakdown
      ? plan.moraBreakdown
      : null;
    const levelMora = levelStep
      ? Number(levelStep.mora) || 0
      : snapshotMoraBreakdown
        ? (Number(snapshotMoraBreakdown.leveling) || 0) + (Number(snapshotMoraBreakdown.ascension) || 0)
        : 0;
    const talentMora = snapshotMoraBreakdown
      ? Number(snapshotMoraBreakdown.talents) || 0
      : talentSteps.reduce((sum, step) => sum + (Number(step.mora) || 0), 0);
    const unknownMora = plan.isFullPlanSnapshot && !levelStep && !snapshotMoraBreakdown
      ? Number(plan.mora) || 0
      : 0;
    const expBooks = level.filter(isExperienceBook);
    const expBooksTotal = expBooks.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);

    return {
      level: sortMaterials(level, 'level'),
      talents: sortMaterials(talents, 'talents'),
      shared: sortMaterials(shared, 'shared'),
      levelMora,
      talentMora: unknownMora ? 0 : talentMora,
      totalMora: Number(plan.mora) || 0,
      expBooksTotal,
      expBooks
    };
  }

  function renderMaterialGrid(container, materials) {
    if (!container) return;
    container.classList.toggle('dense-material-grid', materials.length > 12);
    container.classList.toggle('ultra-dense-material-grid', materials.length > 28);
    const prepared = materials.map((item) => {
      const rarity = materialRarity(item);
      const candidates = materialImageCandidates(item, false);
      const asset = materialAsset(item) || {};
      const displayName = item.displayName || (I.getLanguage() === 'ru' && asset.nameRu ? asset.nameRu : getMaterialDisplayName(item));
      return { item, rarity, candidates, displayName };
    });
    container.innerHTML = prepared.map(({ item, rarity, candidates, displayName }) => {
      const image = candidates[0] || materialFallbackSvg(item, rarity);
      return `<article class="material-item rarity-${rarity}" title="${escapeHtml(displayName)} · ${numberFormat(item.quantity)}">
        <div class="material-icon"><img src="${escapeHtml(image)}" alt="" loading="eager" decoding="async"></div>
        <div class="material-text"><b>${escapeHtml(displayName)}</b><small>${escapeHtml(materialSource(item))}</small></div>
        <strong class="material-quantity">×${numberFormat(item.quantity)}</strong>
      </article>`;
    }).join('') || `<div class="empty-materials"><span>◇</span><b>${escapeHtml(t('emptyPlanTitle'))}</b><small>${escapeHtml(t('emptyPlanCopy'))}</small></div>`;

    container.querySelectorAll('.material-item').forEach((itemElement, index) => {
      const image = itemElement.querySelector('.material-icon img');
      const entry = prepared[index];
      if (!image || !entry) return;
      let candidateIndex = 0;
      if (!entry.candidates.length) image.dataset.materialFallbackApplied = 'true';
      image.addEventListener('error', () => {
        if (candidateIndex + 1 < entry.candidates.length) {
          candidateIndex += 1;
          image.src = entry.candidates[candidateIndex];
          return;
        }
        if (image.dataset.materialFallbackApplied === 'true') return;
        image.dataset.materialFallbackApplied = 'true';
        image.src = materialFallbackSvg(entry.item, entry.rarity);
      });
    });
  }

  function renderPlan(plan) {
    el.posterName.textContent = (plan.displayName || localizedCharacterName(state.selectedCharacter)).toUpperCase();
    const displayedMaterialCount = (plan.materials || []).filter((item) => !isMoraMaterial(item)).length;
    el.posterSubtitle.textContent = `${t('posterKicker')} · ${displayedMaterialCount}`;
    el.summaryLevel.textContent = `${plan.level.from} → ${plan.level.to}`;
    el.summaryTalents.textContent = `${plan.talents.normal} / ${plan.talents.skill} / ${plan.talents.burst}`;
    el.summaryMora.textContent = shortNumber(plan.mora);

    const sections = splitPlanMaterials(plan);
    renderMaterialGrid(el.ascensionGrid, sections.level);
    renderMaterialGrid(el.talentGrid, sections.talents);
    renderMaterialGrid(el.sharedGrid, sections.shared);
    el.sharedSection.hidden = sections.shared.length === 0;
    const gridRows = (count) => Math.max(1, Math.ceil(count / (count > 28 ? 5 : count > 12 ? 4 : 3)));
    el.ascensionGrid.closest('.materials-section').style.flexGrow = String(gridRows(sections.level.length) + 1);
    el.talentGrid.closest('.materials-section').style.flexGrow = String(gridRows(sections.talents.length) + 1);
    if (!el.sharedSection.hidden) el.sharedSection.style.flexGrow = String(gridRows(sections.shared.length) + 1);
    el.levelMora.textContent = sections.levelMora ? numberFormat(sections.levelMora) : (plan.isFullPlanSnapshot ? '—' : numberFormat(0));
    el.talentMora.textContent = sections.talentMora ? numberFormat(sections.talentMora) : (plan.isFullPlanSnapshot ? '—' : numberFormat(0));
    const expBookBreakdown = sections.expBooks
      .map((item) => `${item.displayName || getMaterialDisplayName(item)} ×${numberFormat(item.quantity)}`)
      .join(' · ');
    // В карточке отдельно показываем общее число книг опыта; конкретные виды
    // и их количества остаются в сетке материалов блока прокачки персонажа.
    el.expBooksCount.textContent = sections.expBooksTotal
      ? `${numberFormat(sections.expBooksTotal)} ${I.getLanguage() === 'ru' ? 'шт.' : 'books'}`
      : '—';
    el.expBooksCount.title = expBookBreakdown || (I.getLanguage() === 'ru' ? 'Книги опыта не требуются' : 'No character EXP books required');

    el.posterWatermark.textContent = APP_CONFIG.defaultWatermark;
    updateCharacterArtwork(state.selectedCharacter);
    applyTheme(state.selectedCharacter);
  }

  function bindEvents() {
    el.select.addEventListener('change', () => selectCharacter(el.select.value));
    el.elementFilter?.addEventListener('change', () => {
      state.elementFilter = el.elementFilter.value || 'all';
      populateSelect();
    });
    el.search.addEventListener('input', populateSelect);
    if (el.travelerChange) el.travelerChange.addEventListener('click', openTravelerDialog);
    el.travelerDialog?.querySelectorAll('[data-traveler-side]').forEach((button) => {
      button.addEventListener('click', () => {
        state.travelerDraft = state.travelerDraft || { side: 'aether', element: 'Anemo' };
        state.travelerDraft.side = button.dataset.travelerSide;
        renderTravelerDialog();
      });
    });
    el.travelerElementGrid?.addEventListener('click', (event) => {
      const button = event.target.closest('[data-traveler-element]');
      if (!button || button.disabled) return;
      state.travelerDraft = state.travelerDraft || { side: 'aether', element: 'Anemo' };
      state.travelerDraft.element = button.dataset.travelerElement;
      renderTravelerDialog();
    });
    el.travelerConfirm?.addEventListener('click', confirmTravelerSelection);
    el.travelerDialog?.querySelectorAll('[data-traveler-close]').forEach((button) => {
      button.addEventListener('click', () => el.travelerDialog.close());
    });
    el.travelerDialog?.addEventListener('close', () => {
      if (isTravelerVariant(state.selectedCharacter)) {
        el.select.value = 'traveler';
        if (el.travelerChange) el.travelerChange.hidden = false;
      } else {
        el.select.value = state.selectedCharacter?.key || '';
        if (el.travelerChange) el.travelerChange.hidden = true;
      }
    });
    el.travelerDialog?.addEventListener('click', (event) => {
      if (event.target === el.travelerDialog) el.travelerDialog.close();
    });
    el.charImage.addEventListener('change', () => { void switchToImageUrl('portrait'); });
    el.bgImage.addEventListener('change', () => { void switchToImageUrl('background'); });
    el.charImageFile?.addEventListener('change', () => { void handleLocalImageUpload(el.charImageFile, 'portrait'); });
    el.bgImageFile?.addEventListener('change', () => { void handleLocalImageUpload(el.bgImageFile, 'background'); });
    el.charImageRemove?.addEventListener('click', () => { void clearLocalImage('portrait'); });
    el.bgImageRemove?.addEventListener('click', () => { void clearLocalImage('background'); });
    el.generate.addEventListener('click', calculate);
    el.posterZoomOut?.addEventListener('click', () => setPosterZoom(state.posterZoom - 0.1));
    el.posterZoomReset?.addEventListener('click', () => setPosterZoom(1));
    el.posterZoomIn?.addEventListener('click', () => setPosterZoom(state.posterZoom + 0.1));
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
      I.apply(el.generate);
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
      const timer = setTimeout(() => resolve(null), 3500);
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
      const sections = splitPlanMaterials(plan);
      const materials = [...sections.level, ...sections.talents, ...sections.shared];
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
      const backgroundUrl = (state.localImages?.background || el.bgImage?.value || CHARACTER_OVERRIDES[state.selectedCharacter?.key]?.background || '').trim();
      if (backgroundUrl && isSafeImageUrl(backgroundUrl)) {
        const backgroundImage = await loadCanvasImage(backgroundUrl);
        if (!backgroundImage) throw new Error(t('exportBackgroundUnavailable'));
        const backgroundScale = Math.max(width / backgroundImage.width, height / backgroundImage.height);
        const backgroundWidth = backgroundImage.width * backgroundScale;
        const backgroundHeight = backgroundImage.height * backgroundScale;
        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.drawImage(backgroundImage, (width - backgroundWidth) / 2, (height - backgroundHeight) / 2, backgroundWidth, backgroundHeight);
        ctx.restore();
        const backgroundOverlay = ctx.createLinearGradient(0, 0, 0, height);
        backgroundOverlay.addColorStop(0, 'rgba(9,18,40,.12)');
        backgroundOverlay.addColorStop(1, 'rgba(9,18,40,.64)');
        ctx.fillStyle = backgroundOverlay;
        ctx.fillRect(0, 0, width, height);
      }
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
      const character = state.selectedCharacter || {};
      const theme = character.vision ? (ELEMENT_THEME[character.vision] || NEUTRAL_THEME) : NEUTRAL_THEME;
      // Friendship namecard artwork provides a character-specific backdrop behind the portrait.
      const namecardImage = await loadCanvasImage(getCharacterNamecardUrl(character));
      if (namecardImage) {
        const coverScale = Math.max(artW / namecardImage.width, artH / namecardImage.height);
        const coverWidth = namecardImage.width * coverScale;
        const coverHeight = namecardImage.height * coverScale;
        ctx.save();
        ctx.globalAlpha = 0.46;
        ctx.drawImage(namecardImage, artX + (artW - coverWidth) / 2, artY + (artH - coverHeight) / 2, coverWidth, coverHeight);
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(5, 13, 35, .46)';
        ctx.fillRect(artX, artY, artW, artH);
        ctx.restore();
      }
      // Elemental crest sits above the namecard and behind the full-body character art.
      const emblemImage = await loadCanvasImage(getElementImageUrl(character));
      if (emblemImage) {
        const emblemSize = 360;
        const emblemScale = Math.min(emblemSize / emblemImage.width, emblemSize / emblemImage.height);
        ctx.save();
        ctx.globalAlpha = 0.18;
        ctx.drawImage(emblemImage, width / 2 - emblemImage.width * emblemScale / 2, artY + artH / 2 - emblemImage.height * emblemScale / 2, emblemImage.width * emblemScale, emblemImage.height * emblemScale);
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = 0.14;
        ctx.fillStyle = theme.accent || '#d8bd83';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '300 330px Georgia, serif';
        ctx.fillText('◇', width / 2, artY + artH / 2);
        ctx.restore();
      }
      const characterImageCandidates = getCharacterImageCandidates(character);
      let portrait = null;
      for (const candidate of characterImageCandidates) { portrait = await loadCanvasImage(candidate); if (portrait) break; }
      if (portrait) {
        const placement = getCharacterArtworkPlacement(portrait, artW, artH);
        if (placement) {
          ctx.drawImage(
            portrait,
            artX + placement.left,
            artY + placement.top,
            placement.width,
            placement.height
          );
        }
      } else {
        const theme = state.selectedCharacter?.vision ? ELEMENT_THEME[state.selectedCharacter.vision] : NEUTRAL_THEME;
        const orb = ctx.createRadialGradient(width/2, artY+250, 12, width/2, artY+250, 260);
        orb.addColorStop(0, `${theme?.accent || '#d8bd83'}66`); orb.addColorStop(1, 'rgba(12,24,46,0)');
        ctx.fillStyle = orb; ctx.fillRect(artX, artY, artW, artH);
        ctx.textAlign = 'center'; ctx.fillStyle = theme?.accent || '#d8bd83'; ctx.font = '180px serif'; ctx.fillText('◇', width/2, artY+310);
        ctx.fillStyle = 'rgba(244,235,215,.78)'; ctx.font = '600 23px Manrope, sans-serif'; ctx.fillText(t('imagePlaceholderCopy'), width/2, artY+350, artW-60);
      }
      const vignette = ctx.createLinearGradient(0, artY + artH - 160, 0, artY + artH);
      vignette.addColorStop(0, 'rgba(5,12,28,0)'); vignette.addColorStop(1, 'rgba(5,12,28,.76)');
      ctx.fillStyle = vignette; ctx.fillRect(artX, artY, artW, artH);
      ctx.restore();
      ctx.strokeStyle = 'rgba(222,198,144,.72)'; ctx.lineWidth = 2; roundRect(ctx, artX, artY, artW, artH, 22); ctx.stroke();

      const displayName = plan.displayName || localizedCharacterName(character);
      fitCanvasText(ctx, displayName.toUpperCase(), width/2, 668, 900, 'Cinzel, serif', 52, 26, '#f8e9c5');
      const elementLabel = character.vision ? localizedElement(character.vision) : '';
      const meta = [elementLabel, character.weapon ? localizedWeapon(character.weapon) : '', character.rarity ? `${character.rarity} ★` : ''].filter(Boolean).join('   ·   ');
      ctx.textAlign = 'center'; ctx.fillStyle = '#d0d9e8'; ctx.font = '500 20px Manrope, sans-serif'; ctx.fillText(meta, width/2, 704, 900);
      if (character.vision) {
        const elementIconImage = await loadCanvasImage(getElementImageUrl(character));
        if (elementIconImage) {
          const metaWidth = Math.min(900, ctx.measureText(meta).width);
          const iconSize = 23;
          ctx.drawImage(elementIconImage, Math.max(55, width/2 - metaWidth/2 - iconSize - 9), 684, iconSize, iconSize);
        }
      }
      // Три кратких сводных показателя.
      const summaryY = 748, summaryH = 86, pad = 64, gap = 16;
      const summaryW = (width - pad*2 - gap*2) / 3;
      const summary = [[t('summaryLevel'), `${plan.level.from} → ${plan.level.to}`], [t('summaryTalents'), `${plan.talents.normal} / ${plan.talents.skill} / ${plan.talents.burst}`], [t('summaryMora'), numberFormat(plan.mora)]];
      summary.forEach(([label,value],i) => {
        const x = pad + i*(summaryW+gap);
        ctx.fillStyle = 'rgba(5,12,29,.72)'; roundRect(ctx,x,summaryY,summaryW,summaryH,12); ctx.fill();
        ctx.strokeStyle = 'rgba(218,190,132,.48)'; ctx.lineWidth = 2; ctx.stroke();
        ctx.textAlign = 'center'; ctx.fillStyle = '#b7c3d5'; ctx.font = '700 16px Manrope, sans-serif'; ctx.fillText(label.toUpperCase(),x+summaryW/2,summaryY+29);
        fitCanvasText(ctx,value,x+summaryW/2,summaryY+66,summaryW-24,'Cinzel, serif',27,17,'#fff0cc');
      });

      // Два самостоятельных блока: уровень/возвышение и таланты.
      // Резервный снимок GachaBase может содержать общие материалы без разбивки по шагам;
      // такие позиции показываются отдельным третьим блоком и не приписываются неверно этапу.
      const bookLine = sections.expBooksTotal
        ? `${numberFormat(sections.expBooksTotal)} ${I.getLanguage() === 'ru' ? 'шт.' : 'books'}`
        : '—';
      const groups = [
        {
          title: t('characterMaterialsTitle'),
          meta: `${t('levelMoraLabel')}: ${sections.levelMora ? numberFormat(sections.levelMora) : (plan.isFullPlanSnapshot ? '—' : numberFormat(0))}  ·  ${t('expBooksLabel')}: ${bookLine}`,
          materials: sections.level
        },
        {
          title: t('talentMaterialsTitle'),
          meta: `${t('talentMoraLabel')}: ${sections.talentMora ? numberFormat(sections.talentMora) : (plan.isFullPlanSnapshot ? '—' : numberFormat(0))}`,
          materials: sections.talents
        }
      ];
      if (sections.shared.length) groups.push({ title: t('sharedMaterialsTitle'), meta: t('sharedMaterialsNote'), materials: sections.shared });

      const contentTop = 875;
      const footerTop = 1808;
      const sectionHeaderH = 36;
      const sectionMetaH = 25;
      const sectionGap = 11;
      const gridRowGap = 7;
      const gridColGap = 9;
      const gridX = 64;
      const getColumns = (count) => count <= 6 ? 2 : count <= 15 ? 3 : count <= 28 ? 4 : 5;
      const groupLayouts = groups.map((group) => {
        const cols = getColumns(group.materials.length || 1);
        const rows = Math.max(1, Math.ceil(Math.max(1, group.materials.length) / cols));
        return { ...group, cols, rows };
      });
      const totalRows = groupLayouts.reduce((sum, group) => sum + group.rows, 0);
      const totalFixed = groupLayouts.length * (sectionHeaderH + sectionMetaH) + Math.max(0, groupLayouts.length - 1) * sectionGap;
      const availableForTiles = footerTop - contentTop - totalFixed - Math.max(0, totalRows - groupLayouts.length) * gridRowGap;
      const tileH = Math.max(43, Math.min(88, Math.floor(availableForTiles / Math.max(1, totalRows))));
      const iconTasks = [];

      function drawCardMaterial(item, x, y, tileW, height, cols) {
        const rarity = materialRarity(item);
        const color = rarityColor(rarity);
        ctx.fillStyle = 'rgba(3,10,25,.82)'; roundRect(ctx, x, y, tileW, height, 9); ctx.fill();
        ctx.strokeStyle = color; ctx.lineWidth = 2.4; ctx.stroke();
        ctx.fillStyle = `${color}18`; ctx.fillRect(x + 2, y + 2, tileW - 4, 5);
        const iconSize = Math.max(28, Math.min(cols >= 5 ? 42 : cols === 4 ? 50 : cols === 3 ? 60 : 72, height - 10));
        const iconX = x + 7, iconY = y + (height - iconSize) / 2;
        const imageUrl = materialImage(item, true);
        const drawFallback = () => drawMaterialFallback(ctx, iconX, iconY, iconSize, rarity, item);
        if (imageUrl) {
          iconTasks.push(loadCanvasImage(imageUrl).then((image) => {
            if (image) {
              ctx.save(); roundRect(ctx, iconX, iconY, iconSize, iconSize, 6); ctx.clip();
              ctx.drawImage(image, iconX, iconY, iconSize, iconSize); ctx.restore();
              ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 2; roundRect(ctx, iconX, iconY, iconSize, iconSize, 6); ctx.stroke(); ctx.restore();
            } else drawFallback();
          }));
        } else drawFallback();

        const quantityWidth = cols >= 5 ? 52 : cols === 4 ? 62 : cols === 3 ? 76 : 90;
        const textX = iconX + iconSize + 8;
        const textW = Math.max(38, tileW - iconSize - quantityWidth - 24);
        ctx.save(); ctx.beginPath(); ctx.rect(textX, y + 4, textW, height - 8); ctx.clip();
        ctx.textAlign = 'left'; ctx.fillStyle = '#f3ead6';
        const fontSize = cols >= 5 ? 12 : cols === 4 ? 14 : cols === 3 ? 16 : 18;
        ctx.font = `600 ${fontSize}px Manrope, sans-serif`;
        wrapCanvasText(ctx, item.displayName || getMaterialDisplayName(item), textX, y + Math.max(fontSize + 6, height * .42), textW, fontSize + 3, 2);
        ctx.restore();
        ctx.textAlign = 'right'; ctx.fillStyle = '#f3d9a1';
        ctx.font = `700 ${cols >= 5 ? 14 : cols === 4 ? 17 : cols === 3 ? 19 : 21}px Cinzel, serif`;
        ctx.fillText(`×${numberFormat(item.quantity)}`, x + tileW - 7, y + height / 2 + 5, quantityWidth);
      }

      let cursorY = contentTop;
      for (const group of groupLayouts) {
        ctx.textAlign = 'center'; ctx.fillStyle = '#e8d29b'; ctx.font = '700 22px Cinzel, serif';
        fitCanvasText(ctx, group.title.toUpperCase(), width / 2, cursorY + 24, 930, 'Cinzel, serif', 23, 16, '#e8d29b');
        cursorY += sectionHeaderH;
        ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(225,232,245,.88)'; ctx.font = '500 15px Manrope, sans-serif';
        ctx.fillText(group.meta, width / 2, cursorY + 3, 930);
        cursorY += sectionMetaH;
        ctx.strokeStyle = 'rgba(221,194,137,.35)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(76, cursorY); ctx.lineTo(width - 76, cursorY); ctx.stroke();
        cursorY += 7;
        const cols = group.cols;
        const tileW = (width - gridX * 2 - (cols - 1) * gridColGap) / cols;
        const visibleItems = group.materials.length ? group.materials : [];
        if (!visibleItems.length) {
          ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(215,225,242,.5)'; ctx.font = '500 14px Manrope, sans-serif';
          ctx.fillText(t('noStepMaterials'), width / 2, cursorY + 27);
          cursorY += tileH + 4;
        } else {
          visibleItems.forEach((item, index) => {
            const col = index % cols, row = Math.floor(index / cols);
            const x = gridX + col * (tileW + gridColGap);
            const y = cursorY + row * (tileH + gridRowGap);
            drawCardMaterial(item, x, y, tileW, tileH, cols);
          });
          cursorY += group.rows * tileH + Math.max(0, group.rows - 1) * gridRowGap;
        }
        cursorY += sectionGap;
      }
      await Promise.all(iconTasks);

      // Нижняя линия и обязательный водяной знак.
      ctx.strokeStyle = 'rgba(218,190,132,.48)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(64,1824); ctx.lineTo(width-64,1824); ctx.stroke();
      ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(222,207,172,.78)'; ctx.font = '600 13px Manrope, sans-serif';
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
    setPosterZoom(1);
    populateTalentSelects();
    bindEvents();
    if ('ResizeObserver' in window && el.posterArt) {
      state.artworkObserver = new ResizeObserver(() => applyCharacterArtworkLayout());
      state.artworkObserver.observe(el.posterArt);
    } else {
      window.addEventListener('resize', () => applyCharacterArtworkLayout());
    }
    state.characters = mergeCatalog([]);
    populateSelect();
    loadSavedPreferences();
    updatePosterIdentity(state.selectedCharacter);
    loadRoster();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
