(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const I = window.AurumI18n;
  const SLOT_COUNT = 4;
  const STORAGE_KEY = 'aurumascend-banner-studio-v1';
  const fallbackSlots = () => Array.from({ length:SLOT_COUNT }, () => ({ characterKey:'', zoom:1, position:50, positionY:52, decorationIds:null }));
  const state = {
    characters:[],
    assets:{ characters:{}, elements:{} },
    materials:[],
    slots:fallbackSlots(),
    activeSlot:0,
    activeDecorationSlot:0,
    frameStyle:'elemental',
    backgroundStyle:'midnight',
    decorationStyle:'gems',
    exportFormat:'wide',
    source:'supabase',
    loaded:false,
    exporting:false,
    customBackgroundImage:null,
    customBackgroundUrl:''
  };

  const el = {
    preview:$('#banner-studio-preview'),
    catalogStatus:$('#banner-studio-catalog-status'),
    statusOrbit:$('.banner-studio-status-orbit'),
    result:$('#banner-studio-result'),
    exportButton:$('#banner-studio-export'),
    title:$('#banner-composition-title'),
    exportFormat:$('#banner-composition-format'),
    exportSize:$('#banner-studio-export-size'),
    frameStyle:$('#banner-frame-style'),
    backgroundStyle:$('#banner-background-style'),
    decorationStyle:$('#banner-decoration-style'),
    backgroundUpload:$('#banner-background-upload'),
    backgroundReset:$('#banner-background-reset'),
    picker:$('#banner-character-picker'),
    pickerClose:$('#banner-picker-close'),
    pickerSearch:$('#banner-picker-search'),
    pickerElement:$('#banner-picker-element'),
    pickerGrid:$('#banner-picker-grid'),
    pickerCount:$('#banner-picker-count'),
    materialPicker:$('#banner-material-picker'),
    materialPickerClose:$('#banner-material-picker-close'),
    materialSearch:$('#banner-material-search'),
    materialCategory:$('#banner-material-category'),
    materialGrid:$('#banner-material-grid'),
    materialCount:$('#banner-material-count'),
    materialSelectedCount:$('#banner-material-selected-count'),
    materialClear:$('#banner-material-clear'),
    materialAuto:$('#banner-material-auto')
  };

  const BACKGROUNDS = {
    midnight:{ top:'#0b1830', middle:'#173d59', bottom:'#071329', glow:'#7edce8', text:'#f1e4c5' },
    dawn:{ top:'#382a4d', middle:'#936047', bottom:'#211b38', glow:'#f3c28d', text:'#fff0df' },
    aurora:{ top:'#0c2343', middle:'#22616b', bottom:'#101e3b', glow:'#9cf2df', text:'#e8fff3' }
  };
  const FRAME_STYLES = {
    ornate:{ border:'#e7d09a', inner:'#f4dfb2', accent:'#e5c987' },
    minimal:{ border:'#d7e4eb', inner:'#a8c9d5', accent:'#d3e2e8' },
    crystal:{ border:'#9be2e8', inner:'#caf9f1', accent:'#9be2e8' },
    elemental:{ border:'#f0d99e', inner:'#fff0c8', accent:'#e5c987' }
  };
  const ELEMENT_COLORS = {
    Pyro:'#ef8b72',Hydro:'#76c9ee',Electro:'#bc98f0',Cryo:'#a6e2ec',
    Anemo:'#8bd7b6',Geo:'#e4bd70',Dendro:'#9aca78'
  };
  const DECORATION_CATEGORIES = {
    gems:['character-ascension'],
    books:['talent-book'],
    flowers:['local-specialty'],
    relics:['boss-material','talent-boss'],
    mixed:['character-ascension','talent-book','local-specialty','boss-material','talent-boss','common-ascension','character-experience']
  };


  function t(key, vars) {
    const value = I?.t ? I.t('ui.' + key, vars) : '';
    return value && !String(value).startsWith('ui.') ? String(value) : key;
  }
  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
      '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
    })[char]);
  }
  function slug(value) {
    return String(value || '').toLowerCase().trim().replace(/[’']/g,'').replace(/[^a-z0-9а-яё]+/gi,'-').replace(/^-|-$/g,'');
  }
  function isSafeCanvasImageUrl(value) {
    const raw = String(value || '').trim();
    if (!raw) return false;
    try {
      const url = new URL(raw, window.location.href);
      if (!['https:','http:'].includes(url.protocol)) return false;
      if (url.origin === window.location.origin) return true;
      if (typeof SUPABASE_CONFIG !== 'undefined' && SUPABASE_CONFIG.url) {
        const supabaseOrigin = new URL(SUPABASE_CONFIG.url).origin;
        return url.origin === supabaseOrigin &&
          url.pathname.startsWith('/storage/v1/object/public/aurum-assets/');
      }
    } catch { /* Invalid image URL. */ }
    return false;
  }
  function assetUrl(asset) {
    if (typeof asset === 'string') return asset;
    if (!asset || typeof asset !== 'object') return '';
    return asset.public_url || asset.publicUrl || asset.image || asset.portrait ||
      asset.splash || asset.icon || asset.url || asset.src || '';
  }
  function imageCandidates(value) {
    if (!value) return [];
    if (typeof value === 'string') return [value];
    if (Array.isArray(value)) return value.flatMap(imageCandidates);
    if (typeof value !== 'object') return [];
    return [
      value.splashArt,value['splash-art'],value.splash,value.full,value.portrait,
      value.banner,value.gacha,value.card,value['icon-big'],value.icon,
      value.image,value.url,value.src,value.public_url,value.publicUrl
    ].flatMap(imageCandidates);
  }
  function getCharacterAssets(character) {
    const candidates = [
      character?.key,
      slug(character?.key),
      character?.gachabaseId,
      String(character?.gachabaseId || '')
    ].filter(Boolean);
    for (const key of candidates) {
      const record = state.assets.characters[key] || state.assets.characters[String(key).toLowerCase()];
      if (record) return record;
    }
    return {};
  }
  function resolveArtwork(character) {
    const registered = getCharacterAssets(character);
    const images = character?.img || character?.images || {};
    const candidates = [
      registered.splashArt,registered['splash-art'],registered.splash,
      registered.image,registered.portrait,registered.banner,registered.card,
      images.splashArt,images['splash-art'],images.splash,images.full,
      images.banner,images.card,images.portrait,images['icon-big'],images.icon,
      character?.image,character?.portrait
    ].flatMap(imageCandidates);
    return candidates.find(isSafeCanvasImageUrl) || '';
  }
  function resolveThumbnail(character) {
    const registered = getCharacterAssets(character);
    const images = character?.img || character?.images || {};
    const candidates = [
      registered.icon,registered.card,registered.portrait,registered.image,
      images.icon,images['icon-big'],images.card,images.portrait,images.banner,
      resolveArtwork(character)
    ].flatMap(imageCandidates);
    return candidates.find(isSafeCanvasImageUrl) || '';
  }
  function elementLabel(value) {
    if (!value) return t('bannerStudioUnknownElement');
    const key = 'elements.' + value;
    const label = I?.t ? I.t(key) : '';
    return label && !String(label).startsWith('elements.') ? label : value;
  }
  function elementIconUrl(value) {
    const key = slug(value);
    const candidate = state.assets.elements?.[key];
    const url = typeof candidate === 'string' ? candidate : assetUrl(candidate);
    return isSafeCanvasImageUrl(url) ? url : '';
  }
  function elementColor(value) {
    return ELEMENT_COLORS[value] || '#d9c18a';
  }
  function elementGlyph(value) {
    return ({Pyro:'♨',Hydro:'◇',Electro:'ϟ',Cryo:'❄',Anemo:'〰',Geo:'⬟',Dendro:'❧'})[value] || '✦';
  }
  function characterName(character) {
    if (I?.characterName) return I.characterName(character);
    if (I?.getLanguage?.() === 'en') return character?.name || character?.nameRu || '';
    return character?.nameRu || character?.name || '';
  }
  function normalizeCharacter(record) {
    const character = { ...record };
    character.key = character.key || slug(character.name);
    character.name = character.name || character.key;
    character.apiName = character.apiName || character.name;
    character.vision = character.vision || character.element || null;
    character.rarity = Number(character.rarity) || null;
    character.img = character.img || character.images || {};
    return character.key && character.name ? character : null;
  }
  function mergeCharacterRows(rows) {
    const map = new Map();
    (Array.isArray(rows) ? rows : []).forEach(record => {
      const normalized = normalizeCharacter(record);
      if (normalized) map.set(normalized.key, normalized);
    });
    const supplemental = [
      ...(typeof APP_CONFIG !== 'undefined' ? (APP_CONFIG.fallbackCharacters || []) : []),
      ...(typeof APP_CONFIG !== 'undefined' ? (APP_CONFIG.additionalCharacters || []) : [])
    ];
    supplemental.forEach(local => {
      const current = map.get(local.key) || {};
      map.set(local.key, {
        ...current,
        ...local,
        img:{ ...(current.img || {}), ...(local.img || {}) }
      });
    });
    return Array.from(map.values()).map(character => ({
      ...character,
      artwork:resolveArtwork(character),
      thumbnail:resolveThumbnail(character)
    })).sort((a,b) => characterName(a).localeCompare(characterName(b), I?.getLanguage?.() === 'en' ? 'en' : 'ru'));
  }
  function setCatalogStatus(message, kind = '') {
    el.catalogStatus.className = 'banner-studio-catalog-status' + (kind ? ' is-' + kind : '');
    el.catalogStatus.innerHTML = '';
    const dot = document.createElement('span');
    dot.className = 'banner-studio-status-orbit';
    dot.setAttribute('aria-hidden','true');
    const text = document.createElement('span');
    text.textContent = message;
    el.catalogStatus.append(dot,text);
  }
  function mergeRegisteredAssets(rows) {
    (Array.isArray(rows) ? rows : []).forEach(row => {
      if (row?.owner_type !== 'character' || !row.owner_id || !row.asset_type) return;
      const url = assetUrl(row);
      if (!url) return;
      const owner = String(row.owner_id);
      const ownerSlug = slug(owner);
      const type = String(row.asset_type).toLowerCase();
      const record = state.assets.characters[ownerSlug] || state.assets.characters[owner] || {};
      record[type] = url;
      if (type === 'splash-art') record.splashArt = url;
      state.assets.characters[ownerSlug] = record;
      state.assets.characters[owner] = record;
    });
  }
  async function fetchApiRoster() {
    const base = typeof APP_CONFIG !== 'undefined' ? String(APP_CONFIG.apiBase || '').replace(/\/$/,'') : '';
    if (!base) return [];
    const response = await fetch(base + '/characters?details=true&sort=name&order=asc', {
      headers:{ Accept:'application/json' },
      signal:AbortSignal.timeout(18000)
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.message || 'HTTP ' + response.status);
    return Array.isArray(payload.characters) ? payload.characters : [];
  }
  async function loadCharacters() {
    let source = 'supabase';
    let supabaseError = null;
    const client = window.GenshinSupabase;
    if (client?.isConfigured?.()) {
      try {
        const row = await client.getCharacterCatalog();
        state.assets = { ...(row.asset_catalog || {}), characters:{ ...((row.asset_catalog || {}).characters || {}) } };
        try {
          const registered = await client.getRegisteredAssets('character');
          mergeRegisteredAssets(registered);
        } catch (error) {
          console.warn('Registered character assets could not be loaded:', error);
        }
        state.assets.elements = { ...(state.assets.elements || {}), ...((row.asset_catalog || {}).elements || {}) };
      const records = Array.isArray(row.characters) ? row.characters : [];
        if (records.length) {
          state.characters = mergeCharacterRows(records);
          state.source = 'supabase';
          state.loaded = true;
          return;
        }
        throw new Error('Supabase character catalog is empty.');
      } catch (error) {
        supabaseError = error;
      }
    } else {
      supabaseError = new Error('Supabase is not configured.');
    }

    try {
      const records = await fetchApiRoster();
      if (records.length) {
        source = 'api';
        state.characters = mergeCharacterRows(records);
        state.source = source;
        state.loaded = true;
        setCatalogStatus(t('bannerStudioFallbackApi'), 'fallback');
        return;
      }
    } catch (error) {
      console.warn('The public character API could not be loaded:', error);
    }

    const localRecords = typeof APP_CONFIG !== 'undefined'
      ? [ ...(APP_CONFIG.fallbackCharacters || []), ...(APP_CONFIG.additionalCharacters || []) ]
      : [];
    state.characters = mergeCharacterRows(localRecords);
    state.source = 'local';
    state.loaded = true;
    if (state.characters.length) {
      setCatalogStatus(t('bannerStudioFallbackLocal'), 'fallback');
    } else {
      setCatalogStatus(t('bannerStudioLoadFailed'), 'error');
    }
  }
  async function loadElementAssets() {
    const client = window.GenshinSupabase;
    if (!client?.isConfigured?.()) return;
    try {
      const assets = await client.getRegisteredAssets('element');
      const elements = {};
      assets.forEach(asset => {
        if (asset?.owner_type !== 'element' || asset.asset_type !== 'icon' || !asset.owner_id) return;
        const url = assetUrl(asset);
        if (url && isSafeCanvasImageUrl(url)) elements[slug(asset.owner_id)] = url;
      });
      state.assets.elements = elements;
    } catch (error) {
      console.warn('Element icons could not be loaded from Supabase:',error);
      state.assets.elements = {};
    }
    renderAllSlots();
  }

  async function loadMaterialAssets() {
    const client = window.GenshinSupabase;
    if (!client?.isConfigured?.()) return;
    try {
      const [materials, assets] = await Promise.all([
        client.getMaterialCatalog(),
        client.getRegisteredAssets('material')
      ]);
      const imageById = new Map();
      assets.forEach(asset => {
        if (asset?.owner_type !== 'material' || asset.asset_type !== 'icon' || !asset.owner_id) return;
        const url = assetUrl(asset);
        if (url && isSafeCanvasImageUrl(url)) imageById.set(String(asset.owner_id),url);
      });
      state.materials = materials.map(material => ({
        id:String(material.id || ''),
        nameEn:String(material.name_en || material.id || ''),
        nameRu:String(material.name_ru || material.name_en || material.id || ''),
        category:String(material.category || ''),
        imageUrl:imageById.get(String(material.id || '')) || ''
      })).filter(material => material.id && material.imageUrl &&
        material.category !== 'weapon-ascension');
    } catch (error) {
      console.warn('Material decorations could not be loaded from Supabase:',error);
      state.materials = [];
    }
    renderAllSlots();
  }
  function getDecorationsForSlot(index) {
    const slot = state.slots[index];
    if (Array.isArray(slot?.decorationIds)) {
      const byId = new Map(state.materials.map(material => [material.id,material]));
      return slot.decorationIds.slice(0,2).map(id => byId.get(id)).filter(Boolean);
    }
    const categories = DECORATION_CATEGORIES[state.decorationStyle] || DECORATION_CATEGORIES.gems;
    const available = state.materials.filter(material => categories.includes(material.category));
    if (!available.length) return [];
    const firstIndex = (index * 2) % available.length;
    const secondIndex = (firstIndex + 1) % available.length;
    return secondIndex === firstIndex ? [available[firstIndex]] : [available[firstIndex],available[secondIndex]];
  }
  function materialName(material) {
    return I?.getLanguage?.() === 'en' ? material.nameEn : material.nameRu;
  }
  function renderMaterialPicker() {
    if (!el.materialGrid) return;
    const query = el.materialSearch.value.trim().toLocaleLowerCase();
    const category = el.materialCategory.value;
    const selected = new Set(getDecorationsForSlot(state.activeDecorationSlot).map(material => material.id));
    const list = state.materials.filter(material => {
      const name = materialName(material);
      const matchesName = !query || [name,material.nameEn,material.nameRu,material.id]
        .filter(Boolean).some(value => String(value).toLocaleLowerCase().includes(query));
      return matchesName && (category === 'all' || material.category === category);
    });
    const label = t('bannerStudioMaterialsFound',{count:list.length});
    el.materialCount.textContent = label;
    el.materialSelectedCount.textContent = t('bannerStudioMaterialsSelected',{count:selected.size});
    if (!list.length) {
      el.materialGrid.innerHTML = '<div class="banner-picker-empty banner-material-picker-empty">' +
        escapeHtml(t('bannerStudioNoMaterials')) + '</div>';
      return;
    }
    el.materialGrid.innerHTML = list.map(material => {
      const isSelected = selected.has(material.id);
      return '<button type="button" class="banner-material-picker-card' + (isSelected ? ' is-selected' : '') +
        '" data-material-id="' + escapeHtml(material.id) + '" aria-pressed="' + String(isSelected) + '">' +
        '<img src="' + escapeHtml(material.imageUrl) + '" alt="" loading="lazy" decoding="async">' +
        '<b>' + escapeHtml(materialName(material)) + '</b>' +
        '<small>' + escapeHtml(material.category) + '</small></button>';
    }).join('');
  }
  function openMaterialPicker(index) {
    state.activeDecorationSlot = index;
    if (!Array.isArray(state.slots[index].decorationIds)) {
      state.slots[index].decorationIds = getDecorationsForSlot(index).map(material => material.id);
      saveSettings();
    }
    el.materialSearch.value = '';
    el.materialCategory.value = 'all';
    renderMaterialPicker();
    if (!el.materialPicker.open) el.materialPicker.showModal();
    el.materialSearch.focus();
  }
  function closeMaterialPicker() {
    if (el.materialPicker.open) el.materialPicker.close();
  }
  function onMaterialPickerClick(event) {
    const card = event.target.closest('[data-material-id]');
    if (!card) return;
    const slot = state.slots[state.activeDecorationSlot];
    const current = Array.isArray(slot.decorationIds) ? slot.decorationIds : [];
    const id = card.dataset.materialId;
    if (current.includes(id)) {
      slot.decorationIds = current.filter(value => value !== id);
    } else {
      if (current.length >= 2) {
        setStatus(t('bannerStudioMaxMaterials'),'error');
        return;
      }
      slot.decorationIds = [...current,id];
    }
    renderSlot(state.activeDecorationSlot);
    saveSettings();
    renderMaterialPicker();
    el.result.textContent = '';
  }
  function clearMaterialSelection() {
    state.slots[state.activeDecorationSlot].decorationIds = [];
    renderSlot(state.activeDecorationSlot);
    saveSettings();
    renderMaterialPicker();
  }
  function restoreAutomaticMaterials() {
    state.slots[state.activeDecorationSlot].decorationIds = null;
    renderSlot(state.activeDecorationSlot);
    saveSettings();
    renderMaterialPicker();
  }

  function renderFrameDecorations(index) {
    const card = slotNode(index);
    const container = $('[data-frame-materials]',card || document);
    if (!container) return;
    container.innerHTML = getDecorationsForSlot(index).map((material,itemIndex) =>
      '<img class="banner-studio-material-art" data-side="' + (itemIndex ? 'right' : 'left') +
      '" data-material-id="' + escapeHtml(material.id) + '" src="' + escapeHtml(material.imageUrl) +
      '" alt="" title="' + escapeHtml(materialName(material)) + '" loading="lazy" decoding="async">'
    ).join('');
  }

  function selectedCharacter(index) {
    const key = state.slots[index]?.characterKey;
    return state.characters.find(character => character.key === key) || null;
  }
  function saveSettings() {
    try {
      const payload = {
        decorationsVersion:2,
        frameStyleVersion:2,
        frameStyle:state.frameStyle,
        backgroundStyle:state.backgroundStyle,
        title:el.title.value,
        decorationStyle:state.decorationStyle,
        exportFormat:state.exportFormat,
        positionMode:'center',
        slots:state.slots.map(slot => ({
          characterKey:slot.characterKey,
          zoom:slot.zoom,
          position:slot.position,
          positionY:slot.positionY,
          decorationIds:Array.isArray(slot.decorationIds) ? slot.decorationIds : null
        }))
      };
      localStorage.setItem(STORAGE_KEY,JSON.stringify(payload));
    } catch { /* Settings are optional. */ }
  }
  function loadSettings() {
    try {
      const payload = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      if (Number(payload.frameStyleVersion || 0) >= 2 && ['ornate','minimal','crystal','elemental'].includes(payload.frameStyle)) {
        state.frameStyle = payload.frameStyle;
      } else if (['minimal','crystal'].includes(payload.frameStyle)) {
        state.frameStyle = payload.frameStyle;
      }
      if (['midnight','dawn','aurora'].includes(payload.backgroundStyle)) state.backgroundStyle = payload.backgroundStyle;
      if (['gems','books','flowers','relics','mixed'].includes(payload.decorationStyle)) state.decorationStyle = payload.decorationStyle;
      if (['wide','telegram'].includes(payload.exportFormat)) state.exportFormat = payload.exportFormat;
      if (typeof payload.title === 'string') el.title.value = payload.title.slice(0,64);
      if (Array.isArray(payload.slots) && payload.slots.length === SLOT_COUNT) {
        state.slots = payload.slots.map(slot => ({
          characterKey:String(slot?.characterKey || ''),
          zoom:Math.min(2.4,Math.max(.8,Number(slot?.zoom) || 1)),
          position:Math.min(90,Math.max(10,Number(slot?.position) || 50)),
          positionY:payload.positionMode === 'center'
            ? Math.min(100,Math.max(0,Number.isFinite(Number(slot?.positionY)) ? Number(slot.positionY) : 52))
            : 52,
          decorationIds:Array.isArray(slot?.decorationIds) ? slot.decorationIds.filter(id => typeof id === 'string').slice(0,2) : null
        }));
      }
      if (Number(payload.decorationsVersion || 0) < 2) {
        state.slots.forEach(slot => {
          if (Array.isArray(slot.decorationIds) && slot.decorationIds.length === 0) {
            slot.decorationIds = null;
          }
        });
      }
    } catch { /* Saved settings may be unavailable or malformed. */ }
    el.frameStyle.value = state.frameStyle;
    el.backgroundStyle.value = state.backgroundStyle;
    el.decorationStyle.value = state.decorationStyle;
    el.exportFormat.value = state.exportFormat;
    updateExportFormatNote();
    saveSettings();
  }
  function slotNode(index) {
    return $('.banner-studio-slot[data-slot="' + index + '"]');
  }
  function renderSlot(index) {
    const slot = state.slots[index];
    const character = selectedCharacter(index);
    const card = slotNode(index);
    if (!card || !slot) return;
    const frame = $('.banner-studio-frame',card);
    const image = $('[data-slot-image]',card);
    const empty = $('[data-slot-empty]',card);
    const name = $('[data-slot-name]',card);
    const element = $('[data-slot-element]',card);
    const elementIconWrap = $('[data-slot-element-icon-wrap]',card);
    const elementIcon = $('[data-slot-element-icon]',card);
    const elementalStars = $('[data-slot-elemental-stars]',card);
    const elementalIcon = $('[data-slot-elemental-icon]',card);
    const elementalGlyph = $('[data-slot-elemental-glyph]',card);
    const stars = $('[data-slot-stars]',card);
    const choose = $('[data-choose-slot]',card);
    const clear = $('[data-clear-slot]',card);
    const kind = $('[data-slot-kind]',card);
    const scale = $('[data-scale-slot]',card);
    const position = $('[data-position-slot]',card);
    const positionY = $('[data-position-y-slot]',card);
    if (kind) kind.textContent = t('bannerStudioFrameKind') + ' · ' + String(index + 1).padStart(2,'0');
    frame.style.setProperty('--element-color',elementColor(character?.vision));
    frame.dataset.element = slug(character?.vision || 'none');
    if (character) {
      card.classList.add('has-character');
      empty.hidden = true;
      name.textContent = characterName(character);
      element.textContent = elementLabel(character.vision);
      if (elementIconWrap && elementIcon) {
        const iconUrl = elementIconUrl(character.vision);
        elementIconWrap.style.setProperty('--element-color',elementColor(character.vision));
        if (iconUrl) {
          elementIcon.alt = elementLabel(character.vision);
          elementIcon.onerror = () => { elementIconWrap.hidden = true; };
          if (elementIcon.getAttribute('src') !== iconUrl) elementIcon.src = iconUrl;
          elementIconWrap.hidden = false;
        } else {
          elementIcon.removeAttribute('src');
          elementIconWrap.hidden = true;
        }
      }
      stars.textContent = '★'.repeat(Math.max(1,Math.min(5,Number(character.rarity) || 4)));
      if (elementalStars) elementalStars.textContent = '★★★★★';
      if (elementalGlyph) elementalGlyph.textContent = elementGlyph(character.vision);
      if (elementalIcon) {
        const iconUrl = elementIconUrl(character.vision);
        if (iconUrl) {
          elementalIcon.onerror = () => { elementalIcon.hidden = true; if (elementalGlyph) elementalGlyph.hidden = false; };
          if (elementalIcon.getAttribute('src') !== iconUrl) elementalIcon.src = iconUrl;
          elementalIcon.hidden = false;
          if (elementalGlyph) elementalGlyph.hidden = true;
        } else {
          elementalIcon.removeAttribute('src');
          elementalIcon.hidden = true;
          if (elementalGlyph) elementalGlyph.hidden = false;
        }
      }
      const elementalMark = $('[data-slot-elemental-mark]',card);
      if (elementalMark) elementalMark.hidden = false;
      image.alt = characterName(character);
      if (character.artwork) {
        image.onerror = () => {
          image.hidden = true;
          empty.hidden = false;
          empty.querySelector('b').textContent = t('bannerStudioImageLoadError');
        };
        image.src = character.artwork;
        image.hidden = false;
      } else {
        image.removeAttribute('src');
        image.hidden = true;
        empty.hidden = false;
        empty.querySelector('b').textContent = t('bannerStudioImageMissing');
      }
      choose.querySelector('span:last-child').textContent = t('bannerStudioChangeCharacter');
      clear.hidden = false;
    } else {
      card.classList.remove('has-character');
      image.removeAttribute('src');
      image.hidden = true;
      empty.hidden = false;
      empty.querySelector('b').textContent = t('bannerStudioEmptySlot');
      name.textContent = t('bannerStudioCharacterPlaceholder');
      element.textContent = '';
      if (elementIcon) { elementIcon.removeAttribute('src'); elementIcon.alt = ''; }
      if (elementIconWrap) elementIconWrap.hidden = true;
      stars.textContent = '';
      if (elementalStars) elementalStars.textContent = '';
      if (elementalIcon) { elementalIcon.removeAttribute('src'); elementalIcon.hidden = true; }
      if (elementalGlyph) { elementalGlyph.textContent = '✦'; elementalGlyph.hidden = false; }
      const elementalMark = $('[data-slot-elemental-mark]',card);
      if (elementalMark) elementalMark.hidden = true;
      choose.querySelector('span:last-child').textContent = t('bannerStudioChooseCharacter');
      clear.hidden = true;
    }
    frame.style.setProperty('--slot-scale',String(slot.zoom));
    frame.style.setProperty('--slot-position-x',(7 + slot.position * .86) + '%');
    frame.style.setProperty('--slot-position-y',(4 + slot.positionY * .94) + '%');
    if (scale) scale.value = String(Math.round(slot.zoom * 100));
    if (position) position.value = String(slot.position);
    if (positionY) positionY.value = String(slot.positionY);
    const scaleValue = $('[data-scale-value]',card);
    const positionValue = $('[data-position-value]',card);
    const positionYValue = $('[data-position-y-value]',card);
    if (scaleValue) scaleValue.textContent = Math.round(slot.zoom * 100) + '%';
    if (positionValue) positionValue.textContent = slot.position + '%';
    if (positionYValue) positionYValue.textContent = slot.positionY + '%';
    const decorationCount = $('[data-decoration-count]',card);
    if (decorationCount) decorationCount.textContent = getDecorationsForSlot(index).length + '/2';
    renderFrameDecorations(index);
  }
  function renderAllSlots() {
    for (let index = 0; index < SLOT_COUNT; index += 1) renderSlot(index);
    el.preview.dataset.frameStyle = state.frameStyle;
    el.preview.dataset.backgroundStyle = state.backgroundStyle;
    el.preview.dataset.decorationStyle = state.decorationStyle;
    updateExportButton();
  }
  function updateExportButton() {
    el.exportButton.disabled = !state.loaded || state.exporting;
  }
  function updateExportFormatNote() {
    if (!el.exportSize) return;
    el.exportSize.textContent = state.exportFormat === 'telegram'
      ? t('bannerStudioExportSizeTelegram')
      : t('bannerStudioExportSizeWide');
  }
  function renderPicker() {
    const query = el.pickerSearch.value.trim().toLocaleLowerCase();
    const vision = el.pickerElement.value;
    const list = state.characters.filter(character => {
      const name = characterName(character);
      const matchesName = !query || [name,character.name,character.nameRu,character.key]
        .filter(Boolean).some(value => String(value).toLocaleLowerCase().includes(query));
      return matchesName && (vision === 'all' || character.vision === vision);
    });
    el.pickerCount.textContent = t('bannerStudioPickerCount',{ count:list.length });
    if (!list.length) {
      el.pickerGrid.innerHTML = '<div class="banner-picker-empty">' + escapeHtml(t('bannerStudioNoResults')) + '</div>';
      return;
    }
    el.pickerGrid.innerHTML = list.map(character => {
      const visual = character.thumbnail
        ? '<img src="' + escapeHtml(character.thumbnail) + '" alt="" loading="lazy" decoding="async"><span class="banner-picker-art-placeholder" hidden></span>'
        : '<span class="banner-picker-art-placeholder">' + escapeHtml(elementGlyph(character.vision)) + '</span>';
      const selected = state.slots[state.activeSlot]?.characterKey === character.key;
      const rarity = Math.max(1,Math.min(5,Number(character.rarity) || 4));
      return '<button type="button" class="banner-picker-card' + (selected ? ' is-selected' : '') +
        '" data-character-key="' + escapeHtml(character.key) + '" data-element="' + escapeHtml(character.vision || '') + '" aria-pressed="' + String(selected) + '">' +
        '<span class="banner-picker-art">' + visual + '</span>' +
        '<span class="banner-picker-card-copy"><b>' + escapeHtml(characterName(character)) + '</b>' +
        '<small>' + escapeHtml(elementLabel(character.vision)) + '</small>' +
        '<span class="banner-picker-card-stars">' + '★'.repeat(rarity) + '</span></span></button>';
    }).join('');
  }
  function setCharacter(index, key) {
    if (!state.characters.some(character => character.key === key)) return;
    state.slots[index].characterKey = key;
    renderSlot(index);
    saveSettings();
    if (el.picker.open) renderPicker();
    el.result.textContent = '';
  }
  function setStatus(message, kind = '') {
    el.result.textContent = message;
    el.result.className = 'banner-studio-result' + (kind ? ' is-' + kind : '');
  }

  function roundedRect(ctx, x, y, width, height, radius) {
    const r = Math.min(radius,width / 2,height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r,y);
    ctx.arcTo(x + width,y,x + width,y + height,r);
    ctx.arcTo(x + width,y + height,x,y + height,r);
    ctx.arcTo(x,y + height,x,y,r);
    ctx.arcTo(x,y,x + width,y,r);
    ctx.closePath();
  }
  function drawTextFit(ctx, text, x, y, maxWidth, font, minFont = 15) {
    let size = Number(font.match(/([0-9]+)px/i)?.[1]) || 32;
    while (size > minFont) {
      ctx.font = font.replace(/\d+px/,size + 'px');
      if (ctx.measureText(text).width <= maxWidth) break;
      size -= 1;
    }
    ctx.fillText(text,x,y,maxWidth);
  }
  function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 2) {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    const lines = [];
    let line = '';
    words.forEach(word => {
      const next = line ? line + ' ' + word : word;
      if (ctx.measureText(next).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else line = next;
    });
    if (line) lines.push(line);
    if (lines.length > maxLines) {
      lines.length = maxLines;
      const last = lines[maxLines - 1];
      while (last && ctx.measureText(last + '…').width > maxWidth) lines[maxLines - 1] = lines[maxLines - 1].slice(0,-1);
      lines[maxLines - 1] += '…';
    }
    lines.forEach((value,index) => ctx.fillText(value,x,y + index * lineHeight,maxWidth));
  }
  function drawImageCover(ctx,image,x,y,width,height) {
    const scale = Math.max(width/image.width,height/image.height);
    const drawWidth = image.width * scale;
    const drawHeight = image.height * scale;
    ctx.drawImage(image,x+(width-drawWidth)/2,y+(height-drawHeight)/2,drawWidth,drawHeight);
  }
  async function applyCustomBackground(file) {
    if (!file) return;
    if (!['image/png','image/jpeg','image/webp'].includes(file.type)) {
      setStatus(t('bannerStudioBackgroundInvalid'),'error');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setStatus(t('bannerStudioBackgroundTooLarge'),'error');
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    try {
      const image = new Image();
      await new Promise((resolve,reject) => {
        image.onload = resolve;
        image.onerror = () => reject(new Error(t('bannerStudioBackgroundInvalid')));
        image.src = objectUrl;
      });
      const previousUrl = state.customBackgroundUrl;
      state.customBackgroundImage = image;
      state.customBackgroundUrl = objectUrl;
      el.preview.style.setProperty('--custom-banner-background','url("' + objectUrl + '")');
      el.preview.classList.add('has-custom-background');
      el.backgroundReset.hidden = false;
      if (previousUrl) URL.revokeObjectURL(previousUrl);
      renderAllSlots();
      setStatus(t('bannerStudioBackgroundLoaded'),'success');
    } catch (error) {
      URL.revokeObjectURL(objectUrl);
      setStatus(error?.message || t('bannerStudioBackgroundInvalid'),'error');
    }
  }
  function clearCustomBackground() {
    if (state.customBackgroundUrl) URL.revokeObjectURL(state.customBackgroundUrl);
    state.customBackgroundImage = null;
    state.customBackgroundUrl = '';
    el.preview.classList.remove('has-custom-background');
    el.preview.style.removeProperty('--custom-banner-background');
    el.backgroundReset.hidden = true;
    renderAllSlots();
    setStatus(t('bannerStudioBackgroundReset'),'success');
  }

  function drawBackground(ctx,width,height,palette) {
    if (state.customBackgroundImage) {
      drawImageCover(ctx,state.customBackgroundImage,0,0,width,height);
      ctx.fillStyle = 'rgba(4,13,31,.38)';
      ctx.fillRect(0,0,width,height);
    } else {
      const gradient = ctx.createLinearGradient(0,0,width,height);
      gradient.addColorStop(0,palette.top);
      gradient.addColorStop(.52,palette.middle);
      gradient.addColorStop(1,palette.bottom);
      ctx.fillStyle = gradient;
      ctx.fillRect(0,0,width,height);
    }
    const glow = ctx.createRadialGradient(width*.78,height*.05,20,width*.78,height*.05,width*.68);
    glow.addColorStop(0,palette.glow + '28');
    glow.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0,0,width,height);
    ctx.save();
    ctx.globalAlpha = .12;
    ctx.strokeStyle = palette.glow;
    ctx.lineWidth = 2;
    for (let index=0;index<10;index+=1) {
      const x = (index * 271 + 130) % width;
      const y = (index * 193 + 70) % height;
      ctx.beginPath();
      ctx.arc(x,y,18 + (index%4)*8,0,Math.PI*2);
      ctx.stroke();
    }
    ctx.restore();
  }
  function drawHalfHeading(ctx,label,x,y,width,palette,range) {
    ctx.save();
    const height = 56;
    roundedRect(ctx,x,y,width,height,15);
    const plaque = ctx.createLinearGradient(x,y,x+width,y);
    plaque.addColorStop(0,'rgba(7,20,39,.94)');
    plaque.addColorStop(.5,'rgba(12,31,49,.78)');
    plaque.addColorStop(1,'rgba(7,20,39,.94)');
    ctx.fillStyle = plaque;
    ctx.fill();
    ctx.strokeStyle = palette.glow + '88';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = palette.glow;
    ctx.shadowColor = palette.glow;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(x+29,y+height/2,6,0,Math.PI*2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.textAlign = 'left';
    ctx.fillStyle = palette.text;
    ctx.font = '600 28px Cinzel, Georgia, serif';
    ctx.fillText(String(label).toLocaleUpperCase(),x+54,y+37);
    ctx.textAlign = 'right';
    ctx.fillStyle = palette.glow;
    ctx.font = '800 16px Manrope, sans-serif';
    ctx.fillText(range,x+width-25,y+35);
    ctx.restore();
  }

  function drawElementMedallion(ctx,image,glyph,centerX,centerY,size,palette,color) {
    ctx.save();
    const radius = size/2;
    const glow = color || palette.glow;
    ctx.shadowColor = glow;
    ctx.shadowBlur = 18;
    ctx.fillStyle = 'rgba(7,20,39,.94)';
    ctx.strokeStyle = glow;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(centerX,centerY,radius,0,Math.PI*2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#f6e8c7aa';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(centerX,centerY,radius-6,0,Math.PI*2);
    ctx.stroke();
    if (image) {
      ctx.shadowColor = glow;
      ctx.shadowBlur = 10;
      ctx.drawImage(image,centerX-size*.31,centerY-size*.31,size*.62,size*.62);
    } else {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = glow;
      ctx.font = '600 ' + Math.round(size*.48) + 'px Cinzel, Georgia, serif';
      ctx.fillText(glyph || '✦',centerX,centerY+1);
    }
    ctx.restore();
  }

  function drawCornerFiligree(ctx,centerX,centerY,directionX,directionY,color) {
    ctx.save();
    ctx.translate(centerX,centerY);
    ctx.scale(directionX,directionY);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.globalAlpha = .9;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0,76);
    ctx.bezierCurveTo(0,34,34,0,76,0);
    ctx.lineTo(116,0);
    ctx.moveTo(17,68);
    ctx.bezierCurveTo(17,39,39,17,68,17);
    ctx.lineTo(88,17);
    ctx.moveTo(0,35);
    ctx.bezierCurveTo(12,35,18,29,18,17);
    ctx.bezierCurveTo(18,7,9,3,3,9);
    ctx.moveTo(35,0);
    ctx.bezierCurveTo(35,12,29,18,17,18);
    ctx.bezierCurveTo(7,18,3,9,9,3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(7,8);ctx.lineTo(14,1);ctx.lineTo(21,8);ctx.lineTo(14,15);ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawHeaderOrnament(ctx,x,y,width,color) {
    ctx.save();
    ctx.strokeStyle = color + '88';
    ctx.fillStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x,y);ctx.lineTo(x+width*.42,y);
    ctx.moveTo(x+width*.58,y);ctx.lineTo(x+width,y);
    ctx.stroke();
    ctx.save();
    ctx.translate(x+width/2,y);
    ctx.rotate(Math.PI/4);
    ctx.strokeRect(-8,-8,16,16);
    ctx.restore();
    [-width*.42,width*.42].forEach(offset => {
      ctx.beginPath();ctx.arc(x+width/2+offset,y,3,0,Math.PI*2);ctx.fill();
    });
    ctx.restore();
  }

  function drawMaterialArt(ctx,image,centerX,centerY,size,palette) {
    if (!image) return;
    ctx.save();
    ctx.shadowColor = palette.glow;
    ctx.shadowBlur = 17;
    ctx.drawImage(image,centerX-size/2,centerY-size/2,size,size);
    ctx.restore();
  }

  function canvasColorAlpha(color, alpha) {
    const match = /^#([0-9a-f]{6})$/i.exec(String(color || ''));
    if (!match) return 'rgba(217,193,138,' + alpha + ')';
    const value = match[1];
    const red = parseInt(value.slice(0,2),16);
    const green = parseInt(value.slice(2,4),16);
    const blue = parseInt(value.slice(4,6),16);
    return 'rgba(' + red + ',' + green + ',' + blue + ',' + alpha + ')';
  }

  function traceElementalFrame(ctx, x, y, width, height, inset = 0) {
    const left = x + inset;
    const right = x + width - inset;
    const top = y + inset;
    const bottom = y + height - inset;
    const frameWidth = right - left;
    const frameHeight = bottom - top;
    const center = (left + right) / 2;
    ctx.beginPath();
    ctx.moveTo(center,top);
    ctx.lineTo(center + frameWidth*.055,top + frameHeight*.045);
    ctx.bezierCurveTo(center + frameWidth*.22,top + frameHeight*.035,right,top + frameHeight*.055,right,top + frameHeight*.19);
    ctx.lineTo(right,bottom - frameHeight*.25);
    ctx.bezierCurveTo(right,bottom - frameHeight*.13,right - frameWidth*.13,bottom - frameHeight*.055,center,bottom);
    ctx.bezierCurveTo(left + frameWidth*.13,bottom - frameHeight*.055,left,bottom - frameHeight*.13,left,bottom - frameHeight*.25);
    ctx.lineTo(left,top + frameHeight*.19);
    ctx.bezierCurveTo(left,top + frameHeight*.055,center - frameWidth*.22,top + frameHeight*.035,center - frameWidth*.055,top + frameHeight*.045);
    ctx.closePath();
  }

  function drawElementalFrame(ctx, slot, character, image, decorations, elementImage, x, y, width, height, index, palette, frameStyle) {
    const color = elementColor(character?.vision);
    const centerX = x + width/2;
    ctx.save();
    traceElementalFrame(ctx,x,y,width,height);
    ctx.clip();

    if (state.customBackgroundImage) {
      drawImageCover(ctx,state.customBackgroundImage,x,y,width,height);
      ctx.fillStyle = 'rgba(4,13,31,.42)';
      ctx.fillRect(x,y,width,height);
    } else {
      const base = ctx.createLinearGradient(0,y,0,y+height);
      base.addColorStop(0,palette.top);
      base.addColorStop(.56,palette.middle);
      base.addColorStop(1,palette.bottom);
      ctx.fillStyle = base;
      ctx.fillRect(x,y,width,height);
    }

    const elementalWash = ctx.createLinearGradient(0,y,0,y+height);
    elementalWash.addColorStop(0,canvasColorAlpha(color,.035));
    elementalWash.addColorStop(.48,canvasColorAlpha(color,.13));
    elementalWash.addColorStop(.82,canvasColorAlpha(color,.29));
    elementalWash.addColorStop(1,canvasColorAlpha(color,.46));
    ctx.fillStyle = elementalWash;
    ctx.fillRect(x,y,width,height);

    const glow = ctx.createRadialGradient(centerX,y+height*.39,18,centerX,y+height*.39,height*.64);
    glow.addColorStop(0,canvasColorAlpha(color,.28));
    glow.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x,y,width,height);

    if (image) {
      const artBox = {x:x+width*.105,y:y+height*.105,width:width*.79,height:height*.64};
      const fit = Math.min(artBox.width/image.width,artBox.height/image.height);
      const scale = fit*slot.zoom;
      const drawWidth = image.width*scale;
      const drawHeight = image.height*scale;
      const position = Math.min(.9,Math.max(.1,slot.position/100));
      const positionY = Math.min(1,Math.max(0,slot.positionY/100));
      const drawX = artBox.x+artBox.width*position-drawWidth/2;
      const drawY = artBox.y+artBox.height*positionY-drawHeight/2;
      ctx.drawImage(image,drawX,drawY,drawWidth,drawHeight);
    } else {
      const placeholder = ctx.createRadialGradient(centerX,y+height*.39,10,centerX,y+height*.39,height*.34);
      placeholder.addColorStop(0,canvasColorAlpha(color,.35));
      placeholder.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle = placeholder;
      ctx.fillRect(x,y,width,height);
      ctx.textAlign = 'center';
      ctx.fillStyle = palette.text;
      ctx.font = '600 104px Cinzel, Georgia, serif';
      ctx.fillText('✧',centerX,y+height*.48);
    }

    (decorations || []).forEach((decoration,itemIndex) => {
      if (!decoration?.image) return;
      const materialX = itemIndex === 0 ? x+width*.14 : x+width*.86;
      drawMaterialArt(ctx,decoration.image,materialX,y+height*.16,58,palette);
    });

    const shade = ctx.createLinearGradient(0,y+height*.68,0,y+height*.82);
    shade.addColorStop(0,'rgba(4,13,31,0)');
    shade.addColorStop(1,'rgba(4,13,31,.82)');
    ctx.fillStyle = shade;
    ctx.fillRect(x,y+height*.68,width,height*.14);

    ctx.textAlign = 'center';
    ctx.fillStyle = palette.glow;
    ctx.font = '800 18px Manrope, sans-serif';
    ctx.fillText(t('bannerStudioFrameKind')+' · '+String(index+1).padStart(2,'0'),centerX,y+height*.72);
    const name = character ? characterName(character) : t('bannerStudioEmptySlot');
    ctx.fillStyle = palette.text;
    drawTextFit(ctx,name,centerX,y+height*.80,width*.76,'600 54px Cinzel, Georgia, serif',31);

    if (character) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f6d991';
      ctx.shadowColor = '#f0d18a';
      ctx.shadowBlur = 12;
      ctx.font = '800 30px Manrope, sans-serif';
      ctx.fillText('★★★★★',centerX,y+height*.888);
      ctx.shadowBlur = 0;

      if (elementImage) {
        const iconSize = Math.min(68,width*.105);
        ctx.save();
        ctx.shadowColor = color;
        ctx.shadowBlur = 18;
        ctx.drawImage(elementImage,centerX-iconSize/2,y+height*.925-iconSize/2,iconSize,iconSize);
        ctx.restore();
      } else {
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 12;
        ctx.font = '600 58px Cinzel, Georgia, serif';
        ctx.fillText(elementGlyph(character.vision),centerX,y+height*.963);
        ctx.shadowBlur = 0;
      }
    }

    ctx.restore();

    ctx.save();
    traceElementalFrame(ctx,x,y,width,height);
    ctx.strokeStyle = '#eddaaa';
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.shadowColor = color;
    ctx.shadowBlur = 16;
    ctx.stroke();
    ctx.shadowBlur = 0;
    traceElementalFrame(ctx,x,y,width,height,13);
    ctx.strokeStyle = '#fff0c7';
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = .78;
    ctx.stroke();
    ctx.globalAlpha = 1;

    drawCornerFiligree(ctx,x+width*.045,y+height*.105,1,1,'#e8d39f');
    drawCornerFiligree(ctx,x+width*.955,y+height*.105,-1,1,'#e8d39f');

    ctx.save();
    ctx.translate(centerX,y+height*.035);
    ctx.rotate(Math.PI/4);
    ctx.strokeStyle = frameStyle.accent;
    ctx.fillStyle = canvasColorAlpha(color,.34);
    ctx.lineWidth = 2.2;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(0,-15);
    ctx.lineTo(13,0);
    ctx.lineTo(0,15);
    ctx.lineTo(-13,0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = canvasColorAlpha(color,.82);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x+width*.045,y+height*.2);
    ctx.bezierCurveTo(x+width*.075,y+height*.35,x+width*.075,y+height*.58,x+width*.14,y+height*.72);
    ctx.moveTo(x+width*.955,y+height*.2);
    ctx.bezierCurveTo(x+width*.925,y+height*.35,x+width*.925,y+height*.58,x+width*.86,y+height*.72);
    ctx.stroke();
    ctx.restore();
  }

  function drawFrame(ctx, slot, character, image, decorations, elementImage, x, y, width, height, index, palette, frameStyle) {
    if (state.frameStyle === 'elemental') {
      drawElementalFrame(ctx,slot,character,image,decorations,elementImage,x,y,width,height,index,palette,frameStyle);
      return;
    }
    ctx.save();
    roundedRect(ctx,x,y,width,height,25);
    ctx.clip();
    if (state.customBackgroundImage) {
      drawImageCover(ctx,state.customBackgroundImage,x,y,width,height);
      ctx.fillStyle = 'rgba(4,13,31,.28)';
      ctx.fillRect(x,y,width,height);
    } else {
      const gradient = ctx.createLinearGradient(x,y,x+width,y+height);
      gradient.addColorStop(0,palette.top);
      gradient.addColorStop(.55,palette.middle);
      gradient.addColorStop(1,palette.bottom);
      ctx.fillStyle = gradient;
      ctx.fillRect(x,y,width,height);
    }

    const orb = ctx.createRadialGradient(x+width*.73,y+height*.30,20,x+width*.73,y+height*.30,height*.72);
    orb.addColorStop(0,palette.glow + '66');
    orb.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle = orb;
    ctx.fillRect(x,y,width,height);

    ctx.save();
    ctx.globalAlpha = .12;
    ctx.strokeStyle = palette.glow;
    ctx.lineWidth = 2;
    for (let circle=0;circle<6;circle+=1) {
      ctx.beginPath();
      ctx.arc(x+width*.74,y+height*.43,90+circle*46,0,Math.PI*2);
      ctx.stroke();
    }
    ctx.restore();

    if (image) {
      const artBox = { x:x+width*.04, y:y+height*.035, width:width*.92, height:height*.82 };
      const fit = Math.min(artBox.width/image.width,artBox.height/image.height);
      const scale = fit*slot.zoom;
      const drawWidth = image.width*scale;
      const drawHeight = image.height*scale;
      const position = Math.min(.9,Math.max(.1,slot.position/100));
      const positionY = Math.min(1,Math.max(0,slot.positionY/100));
      const drawX = artBox.x+artBox.width*position-drawWidth/2;
      const drawY = artBox.y+artBox.height*positionY-drawHeight/2;
      ctx.drawImage(image,drawX,drawY,drawWidth,drawHeight);
    } else {
      const placeholder = ctx.createRadialGradient(x+width*.54,y+height*.38,10,x+width*.54,y+height*.38,height*.35);
      placeholder.addColorStop(0,palette.glow+'55');
      placeholder.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle = placeholder;
      ctx.fillRect(x,y,width,height);
      ctx.textAlign = 'center';
      ctx.fillStyle = palette.text;
      ctx.font = '600 104px Cinzel, Georgia, serif';
      ctx.fillText('✧',x+width*.55,y+height*.52);
    }

    (decorations || []).forEach((decoration,itemIndex) => {
      if (!decoration?.image) return;
      const centerX = itemIndex === 0 ? x+64 : x+width-64;
      const centerY = y+height*(itemIndex === 0 ? .105 : .18);
      drawMaterialArt(ctx,decoration.image,centerX,centerY,82,palette);
    });

    const shade = ctx.createLinearGradient(0,y+height*.70,0,y+height);
    shade.addColorStop(0,'rgba(4,13,31,0)');
    shade.addColorStop(.26,'rgba(4,13,31,.78)');
    shade.addColorStop(1,'rgba(4,13,31,.98)');
    ctx.fillStyle = shade;
    ctx.fillRect(x,y+height*.70,width,height*.30);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = palette.glow;
    ctx.font = '800 18px Manrope, sans-serif';
    ctx.fillText(t('bannerStudioFrameKind')+' · '+String(index+1).padStart(2,'0'),x+40,y+height-174);

    const name = character ? characterName(character) : t('bannerStudioEmptySlot');
    ctx.fillStyle = palette.text;
    drawTextFit(ctx,name,x+40,y+height-100,width-150,'600 54px Cinzel, Georgia, serif',31);
    if (character?.vision) {
      drawElementMedallion(ctx,elementImage,elementGlyph(character.vision),x+width-72,y+height-119,62,palette,elementColor(character.vision));
    }
    if (character?.vision) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#c1e6e9';
      ctx.font = '700 18px Manrope, sans-serif';
      ctx.fillText(elementLabel(character.vision),x+40,y+height-31);
    }
    if (character) {
      ctx.textAlign = 'right';
      ctx.fillStyle = '#f5d894';
      ctx.shadowColor = '#e9c987';
      ctx.shadowBlur = 9;
      ctx.font = '800 30px Manrope, sans-serif';
      ctx.fillText('★'.repeat(Math.max(1,Math.min(5,Number(character.rarity)||4))),x+width-38,y+height-27);
      ctx.shadowBlur = 0;
    }

    ctx.restore();

    ctx.save();
    roundedRect(ctx,x,y,width,height,25);
    ctx.strokeStyle = frameStyle.border;
    ctx.lineWidth = 6;
    ctx.stroke();
    roundedRect(ctx,x+13,y+13,width-26,height-26,18);
    ctx.strokeStyle = frameStyle.inner;
    ctx.lineWidth = 1.8;
    ctx.globalAlpha = .78;
    ctx.stroke();
    ctx.globalAlpha = 1;

    if (state.frameStyle === 'ornate') {
      drawCornerFiligree(ctx,x+30,y+30,1,1,frameStyle.accent);
      drawCornerFiligree(ctx,x+width-30,y+30,-1,1,frameStyle.accent);
      drawCornerFiligree(ctx,x+30,y+height-30,1,-1,frameStyle.accent);
      drawCornerFiligree(ctx,x+width-30,y+height-30,-1,-1,frameStyle.accent);
      ctx.save();
      ctx.translate(x+width/2,y+27);
      ctx.rotate(Math.PI/4);
      ctx.strokeStyle=frameStyle.accent;
      ctx.lineWidth=2;
      ctx.strokeRect(-8,-8,16,16);
      ctx.restore();
    } else if (state.frameStyle === 'crystal') {
      ctx.strokeStyle=frameStyle.accent;
      ctx.lineWidth=3;
      [[x+36,y+36],[x+width-36,y+36],[x+36,y+height-36],[x+width-36,y+height-36]].forEach(([cx,cy]) => {
        ctx.save();ctx.translate(cx,cy);ctx.rotate(Math.PI/4);ctx.strokeRect(-13,-13,26,26);ctx.restore();
      });
      ctx.strokeStyle=frameStyle.inner;
      ctx.globalAlpha=.55;
      ctx.beginPath();
      ctx.moveTo(x+width*.22,y+17);ctx.lineTo(x+width*.42,y+17);
      ctx.moveTo(x+width*.58,y+17);ctx.lineTo(x+width*.78,y+17);
      ctx.stroke();
    } else {
      ctx.strokeStyle=frameStyle.accent;
      ctx.lineWidth=3;
      ctx.beginPath();
      ctx.moveTo(x+32,y+32);ctx.lineTo(x+124,y+32);
      ctx.moveTo(x+width-124,y+height-32);ctx.lineTo(x+width-32,y+height-32);
      ctx.stroke();
    }
    ctx.restore();
  }
  async function loadCanvasImage(url) {
    if (!url || !isSafeCanvasImageUrl(url)) {
      throw new Error(t('bannerStudioImageLoadError'));
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(),15000);
    try {
      // Fetch as a readable CORS response first. This bypasses opaque no-cors
      // image entries in the Service Worker cache and gives Canvas a clean blob.
      const response = await fetch(url,{
        method:'GET',
        mode:'cors',
        credentials:'omit',
        cache:'no-store',
        signal:controller.signal
      });
      if (!response.ok || response.type === 'opaque') {
        throw new Error('HTTP ' + response.status);
      }
      const blob = await response.blob();
      if (!blob.size || (blob.type && !blob.type.startsWith('image/'))) {
        throw new Error('The image response is empty or is not an image.');
      }
      if (typeof createImageBitmap === 'function') {
        try {
          return await createImageBitmap(blob);
        } catch { /* Fall back to an object URL for browsers without bitmap decoding support. */ }
      }
      const objectUrl = URL.createObjectURL(blob);
      return await new Promise((resolve,reject) => {
        const image = new Image();
        image.decoding = 'async';
        image.onload = () => {
          if (!image.naturalWidth || !image.naturalHeight) {
            URL.revokeObjectURL(objectUrl);
            reject(new Error(t('bannerStudioImageLoadError')));
            return;
          }
          image.__aurumObjectUrl = objectUrl;
          resolve(image);
        };
        image.onerror = () => {
          URL.revokeObjectURL(objectUrl);
          reject(new Error(t('bannerStudioImageLoadError')));
        };
        image.src = objectUrl;
      });
    } catch (error) {
      console.error('Canvas image fetch failed:',url,error);
      throw new Error(t('bannerStudioImageLoadError'),{cause:error});
    } finally {
      window.clearTimeout(timer);
    }
  }
  function releaseCanvasImage(image) {
    if (!image) return;
    if (typeof image.close === 'function') image.close();
    if (image.__aurumObjectUrl) {
      URL.revokeObjectURL(image.__aurumObjectUrl);
      delete image.__aurumObjectUrl;
    }
  }
  async function drawComposition() {
    await document.fonts?.ready;
    const telegram = el.exportFormat.value === 'telegram';
    const width = telegram ? 2400 : 3200;
    const height = telegram ? 3000 : 1600;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d',{alpha:false});
    if (!ctx) throw new Error(t('bannerStudioCanvasError'));
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const palette = BACKGROUNDS[state.backgroundStyle] || BACKGROUNDS.midnight;
    const frameStyle = FRAME_STYLES[state.frameStyle] || FRAME_STYLES.ornate;
    drawBackground(ctx,width,height,palette);

    const margin = telegram ? 100 : 84;
    ctx.textAlign = 'center';
    ctx.fillStyle = frameStyle.accent;
    ctx.font = '800 18px Manrope, sans-serif';
    ctx.fillText('@aurumhell',width/2,telegram ? 76 : 54);
    ctx.fillStyle = palette.text;
    drawTextFit(ctx,el.title.value.trim() || t('bannerStudioDefaultTitle'),width/2,
      telegram ? 172 : 116,width-margin*2,'600 58px Cinzel, Georgia, serif',34);
    drawHeaderOrnament(ctx,margin,telegram ? 225 : 151,width-margin*2,frameStyle.accent);

    let placements;
    if (telegram) {
      const gap = 36;
      const cardWidth = (width-margin*2-gap)/2;
      const cardHeight = 1110;
      const firstX = margin;
      const secondX = margin+cardWidth+gap;
      const firstY = 340;
      const secondY = 1575;
      drawHalfHeading(ctx,t('bannerStudioFirstHalf'),margin,265,width-margin*2,palette,'01 — 02');
      drawHalfHeading(ctx,t('bannerStudioSecondHalf'),margin,1500,width-margin*2,palette,'03 — 04');
      placements = [
        {x:firstX,y:firstY,width:cardWidth,height:cardHeight},
        {x:secondX,y:firstY,width:cardWidth,height:cardHeight},
        {x:firstX,y:secondY,width:cardWidth,height:cardHeight},
        {x:secondX,y:secondY,width:cardWidth,height:cardHeight}
      ];
    } else {
      const cardWidth = 730;
      const cardHeight = 1270;
      const gap = 24;
      const leftX = 84;
      const rowY = 238;
      const halfWidth = cardWidth*2+gap;
      drawHalfHeading(ctx,t('bannerStudioFirstHalf'),leftX,166,halfWidth,palette,'01 — 02');
      drawHalfHeading(ctx,t('bannerStudioSecondHalf'),leftX+(cardWidth+gap)*2,166,halfWidth,palette,'03 — 04');
      const dividerX = leftX+(cardWidth+gap)*2-gap/2;
      const divider = ctx.createLinearGradient(0,166,0,rowY+cardHeight);
      divider.addColorStop(0,palette.glow+'00');
      divider.addColorStop(.18,palette.glow+'66');
      divider.addColorStop(.82,palette.glow+'66');
      divider.addColorStop(1,palette.glow+'00');
      ctx.strokeStyle=divider;
      ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(dividerX,166);ctx.lineTo(dividerX,rowY+cardHeight);ctx.stroke();
      placements = Array.from({length:SLOT_COUNT},(_,index)=>({
        x:leftX+index*(cardWidth+gap),y:rowY,width:cardWidth,height:cardHeight
      }));
    }

    const frames = [];
    try {
      for (let index=0;index<SLOT_COUNT;index+=1) {
        const character = selectedCharacter(index);
        let image = null;
        let elementImage = null;
        const decorations = [];
        try {
          if (character) {
            if (!character.artwork) throw new Error(t('bannerStudioImageLoadError'));
            image = await loadCanvasImage(character.artwork);
            const iconUrl = elementIconUrl(character.vision);
            if (iconUrl) {
              try { elementImage = await loadCanvasImage(iconUrl); }
              catch (error) { console.warn('Element icon could not be exported:',error); }
            }
          }
          for (const material of getDecorationsForSlot(index)) {
            if (!material.imageUrl) throw new Error(t('bannerStudioImageLoadError'));
            decorations.push({...material,image:await loadCanvasImage(material.imageUrl)});
          }
          frames.push({character,image,elementImage,decorations,slot:state.slots[index]});
        } catch (error) {
          releaseCanvasImage(image);
          releaseCanvasImage(elementImage);
          decorations.forEach(material=>releaseCanvasImage(material.image));
          throw error;
        }
      }
      frames.forEach((frame,index) => {
        const placement = placements[index];
        drawFrame(ctx,frame.slot,frame.character,frame.image,frame.decorations,frame.elementImage,
          placement.x,placement.y,placement.width,placement.height,index,palette,frameStyle);
      });
    } finally {
      frames.forEach(frame=>{
        releaseCanvasImage(frame.image);
        releaseCanvasImage(frame.elementImage);
        frame.decorations.forEach(material=>releaseCanvasImage(material.image));
      });
    }

    ctx.textAlign='right';
    ctx.fillStyle='#a4b8cb';
    ctx.font='700 15px Manrope, sans-serif';
    ctx.fillText('GENSHIN IMPACT',width-margin,telegram ? 2920 : 1557);
    return canvas;
  }
  async function downloadComposition() {
    if (state.exporting || !state.loaded) return;
    state.exporting = true;
    updateExportButton();
    el.exportButton.querySelector('span:last-child').textContent = t('bannerStudioExporting');
    setStatus(t('bannerStudioExporting'));
    try {
      const canvas = await drawComposition();
      const blob = await new Promise((resolve,reject) => {
        canvas.toBlob(value => value ? resolve(value) : reject(new Error(t('bannerStudioCanvasError'))),'image/png');
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = state.exportFormat === 'telegram'
        ? 'aurumascend-banner-telegram-4x5.png'
        : 'aurumascend-banner-composition.png';
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url),2000);
      setStatus(t('bannerStudioExportSuccess'),'success');
    } catch (error) {
      console.error('Banner composition export failed:',error);
      setStatus((error?.message || t('bannerStudioExportFailed')),'error');
    } finally {
      state.exporting = false;
      el.exportButton.querySelector('span:last-child').textContent = t('bannerStudioExport');
      updateExportButton();
    }
  }
  function openPicker(index) {
    state.activeSlot = index;
    el.pickerSearch.value = '';
    el.pickerElement.value = 'all';
    renderPicker();
    if (!el.picker.open) el.picker.showModal();
    el.pickerSearch.focus();
  }
  function closePicker() {
    if (el.picker.open) el.picker.close();
  }
  function onPickerClick(event) {
    const card = event.target.closest('[data-character-key]');
    if (!card) return;
    setCharacter(state.activeSlot,card.dataset.characterKey);
    closePicker();
  }
  function onSlotClick(event) {
    const choose = event.target.closest('[data-choose-slot]');
    const clear = event.target.closest('[data-clear-slot]');
    const chooseMaterials = event.target.closest('[data-choose-materials]');
    if (choose) openPicker(Number(choose.dataset.chooseSlot));
    if (chooseMaterials) openMaterialPicker(Number(chooseMaterials.dataset.chooseMaterials));
    if (clear) {
      const index = Number(clear.dataset.clearSlot);
      state.slots[index].characterKey = '';
      renderSlot(index);
      saveSettings();
    }
  }
  function onAdjustment(event) {
    const scale = event.target.closest('[data-scale-slot]');
    const position = event.target.closest('[data-position-slot]');
    const positionY = event.target.closest('[data-position-y-slot]');
    const control = scale || position || positionY;
    if (!control) return;
    const index = Number(control.dataset.scaleSlot ?? control.dataset.positionSlot ?? control.dataset.positionYSlot);
    if (!Number.isInteger(index) || index < 0 || index >= SLOT_COUNT) return;
    if (scale) state.slots[index].zoom = Math.min(2.4,Math.max(.8,Number(scale.value)/100));
    if (position) state.slots[index].position = Math.min(90,Math.max(10,Number(position.value)));
    if (positionY) state.slots[index].positionY = Math.min(100,Math.max(0,Number(positionY.value)));
    renderSlot(index);
    saveSettings();
  }
  function bindEvents() {
    el.exportButton.addEventListener('click',downloadComposition);
    el.frameStyle.addEventListener('change',() => {
      state.frameStyle = el.frameStyle.value;
      renderAllSlots();
      saveSettings();
    });
    el.backgroundStyle.addEventListener('change',() => {
      state.backgroundStyle = el.backgroundStyle.value;
      renderAllSlots();
      saveSettings();
    });
    el.decorationStyle.addEventListener('change',() => {
      state.decorationStyle = el.decorationStyle.value;
      renderAllSlots();
      saveSettings();
    });
    el.exportFormat.addEventListener('change',() => {
      state.exportFormat = ['wide','telegram'].includes(el.exportFormat.value) ? el.exportFormat.value : 'wide';
      updateExportFormatNote();
      saveSettings();
    });
    el.title.addEventListener('input',saveSettings);
    el.backgroundUpload.addEventListener('change',() => {
      const file = el.backgroundUpload.files?.[0];
      if (file) void applyCustomBackground(file);
      el.backgroundUpload.value = '';
    });
    el.backgroundReset.addEventListener('click',clearCustomBackground);
    $$('.banner-studio-slot').forEach(card => {
      card.addEventListener('click',onSlotClick);
      card.addEventListener('input',onAdjustment);
      card.addEventListener('change',onAdjustment);
    });
    el.pickerGrid.addEventListener('click',onPickerClick);
    el.pickerGrid.addEventListener('error',event => {
      const image = event.target;
      if (!(image instanceof HTMLImageElement)) return;
      const placeholder = image.parentElement?.querySelector('.banner-picker-art-placeholder');
      image.hidden = true;
      if (placeholder) { placeholder.hidden = false; placeholder.textContent = elementGlyph(image.closest('.banner-picker-card')?.dataset.element); }
    },true);
    el.pickerSearch.addEventListener('input',renderPicker);
    el.pickerElement.addEventListener('change',renderPicker);
    el.pickerClose.addEventListener('click',closePicker);
    el.picker.addEventListener('click',event => {
      if (event.target === el.picker) closePicker();
    });
    el.materialGrid.addEventListener('click',onMaterialPickerClick);
    el.materialSearch.addEventListener('input',renderMaterialPicker);
    el.materialCategory.addEventListener('change',renderMaterialPicker);
    el.materialPickerClose.addEventListener('click',closeMaterialPicker);
    el.materialClear.addEventListener('click',clearMaterialSelection);
    el.materialAuto.addEventListener('click',restoreAutomaticMaterials);
    el.materialGrid.addEventListener('error',event => {
      const image = event.target;
      if (image instanceof HTMLImageElement) image.hidden = true;
    },true);
    el.materialPicker.addEventListener('click',event => {
      if (event.target === el.materialPicker) closeMaterialPicker();
    });
    document.addEventListener('aurum-language-change',() => {
      updateExportFormatNote();
      renderAllSlots();
      renderPicker();
      if (el.materialPicker.open) renderMaterialPicker();
      if (state.source === 'supabase') setCatalogStatus(t('bannerStudioSourceSupabase',{count:state.characters.length}));
      else if (state.source === 'api') setCatalogStatus(t('bannerStudioFallbackApi'), 'fallback');
      else if (state.source === 'local') setCatalogStatus(t('bannerStudioFallbackLocal'), 'fallback');
    });
  }

  async function init() {
    if (I?.ready) await I.ready;
    loadSettings();
    bindEvents();
    renderAllSlots();
    try {
      await loadCharacters();
    } catch (error) {
      console.error('Character catalog loading failed:',error);
      setCatalogStatus(t('bannerStudioLoadFailed'),'error');
    }
    await loadMaterialAssets();
    await loadElementAssets();
    renderAllSlots();
    renderPicker();
    if (state.source === 'supabase') {
      setCatalogStatus(t('bannerStudioSourceSupabase',{count:state.characters.length}));
    } else if (state.source === 'api') {
      setCatalogStatus(t('bannerStudioFallbackApi'),'fallback');
    }
    updateExportButton();
  }

  void init();
})();
