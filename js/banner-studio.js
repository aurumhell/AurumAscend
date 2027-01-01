(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const I = window.AurumI18n;
  const SLOT_COUNT = 4;
  const STORAGE_KEY = 'aurumascend-banner-studio-v1';
  const SLOT_ACCENTS = ['#347fe9','#a33bc5','#04bd62','#ed5125'];
  const fallbackSlots = () => Array.from({ length:SLOT_COUNT }, (_,index) => ({ characterKey:'', zoom:1, position:50, positionY:52, decorationIds:null, caption:'', color:SLOT_ACCENTS[index] }));
  const state = {
    characters:[],
    assets:{ characters:{}, elements:{} },
    materials:[],
    slots:fallbackSlots(),
    activeSlot:0,
    activeDecorationSlot:0,
    frameStyle:'reference',
    halfLabels:['1 половина','2 половина'],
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
    previewTitle:$('#banner-preview-title'),
    halfOne:$('#banner-half-one-label'),
    halfTwo:$('#banner-half-two-label'),
    liveHalfOne:$('#banner-live-half-one'),
    liveHalfTwo:$('#banner-live-half-two'),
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
    elemental:{ border:'#f0d99e', inner:'#fff0c8', accent:'#e5c987' },
    reference:{ border:'#e7edf9', inner:'#ffffff', accent:'#dbe7ff' }
  };
  const ELEMENT_COLORS = {
    Pyro:'#ef765f',Hydro:'#54bfe9',Electro:'#b58af4',Cryo:'#b5edf6',
    Anemo:'#64d7c6',Geo:'#e8bb67',Dendro:'#91d05e'
  };
  const ELEMENTAL_FRAME_SVG_CACHE = new Map();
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
  function resolveArtworkCandidates(character) {
    const registered = getCharacterAssets(character);
    const images = character?.img || character?.images || {};
    const candidates = [
      registered.portrait,registered.image,
      registered.splashArt,registered['splash-art'],registered.splash,
      registered.banner,registered.card,
      images.portrait,images.image,images.full,
      images.splashArt,images['splash-art'],images.splash,
      images.banner,images.card,images['icon-big'],images.icon,
      character?.portrait,character?.image
    ].flatMap(imageCandidates);
    return [...new Set(candidates.filter(isSafeCanvasImageUrl))];
  }
  function resolveArtwork(character) {
    return resolveArtworkCandidates(character)[0] || '';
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
    return Array.from(map.values()).map(character => {
      const artworkCandidates = resolveArtworkCandidates(character);
      return {
        ...character,
        artworkCandidates,
        artwork:artworkCandidates[0] || '',
        thumbnail:resolveThumbnail(character)
      };
    }).sort((a,b) => characterName(a).localeCompare(characterName(b), I?.getLanguage?.() === 'en' ? 'en' : 'ru'));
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
        frameStyleVersion:3,
        artworkFitVersion:2,
        frameStyle:state.frameStyle,
        backgroundStyle:state.backgroundStyle,
        title:el.title.value,
        halfLabels:[el.halfOne?.value || state.halfLabels[0],el.halfTwo?.value || state.halfLabels[1]],
        decorationStyle:state.decorationStyle,
        exportFormat:state.exportFormat,
        positionMode:'center',
        slots:state.slots.map(slot => ({
          characterKey:slot.characterKey,
          zoom:slot.zoom,
          position:slot.position,
          positionY:slot.positionY,
          caption:String(slot.caption || '').slice(0,32),
          color:/^#[0-9a-f]{6}$/i.test(slot.color || '') ? slot.color : SLOT_ACCENTS[state.slots.indexOf(slot)],
          decorationIds:Array.isArray(slot.decorationIds) ? slot.decorationIds : null
        }))
      };
      localStorage.setItem(STORAGE_KEY,JSON.stringify(payload));
    } catch { /* Settings are optional. */ }
  }
  function loadSettings() {
    try {
      const payload = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      if (Number(payload.frameStyleVersion || 0) >= 3 && ['ornate','minimal','crystal','elemental','reference'].includes(payload.frameStyle)) {
        state.frameStyle = payload.frameStyle;
      } else {
        state.frameStyle = 'reference';
      }
      if (['midnight','dawn','aurora'].includes(payload.backgroundStyle)) state.backgroundStyle = payload.backgroundStyle;
      if (['gems','books','flowers','relics','mixed'].includes(payload.decorationStyle)) state.decorationStyle = payload.decorationStyle;
      if (['wide','telegram'].includes(payload.exportFormat)) state.exportFormat = payload.exportFormat;
      if (typeof payload.title === 'string') el.title.value = payload.title.slice(0,64);
      if (Array.isArray(payload.halfLabels)) {
        state.halfLabels = [String(payload.halfLabels[0] || '1 половина').slice(0,32),String(payload.halfLabels[1] || '2 половина').slice(0,32)];
      }
      if (Array.isArray(payload.slots) && payload.slots.length === SLOT_COUNT) {
        const artworkFitVersion = Number(payload.artworkFitVersion || 0);
        const keepArtworkFit = artworkFitVersion >= 2;
        state.slots = payload.slots.map((slot,index) => ({
          characterKey:String(slot?.characterKey || ''),
          zoom:keepArtworkFit ? Math.min(2.4,Math.max(.8,Number(slot?.zoom) || 1)) : 1,
          position:keepArtworkFit ? Math.min(90,Math.max(10,Number(slot?.position) || 50)) : 50,
          positionY:keepArtworkFit && payload.positionMode === 'center'
            ? Math.min(100,Math.max(0,Number.isFinite(Number(slot?.positionY)) ? Number(slot.positionY) : 52))
            : 52,
          caption:String(slot?.caption || '').slice(0,32),
          color:/^#[0-9a-f]{6}$/i.test(slot?.color || '') ? slot.color : SLOT_ACCENTS[index],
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
    if (el.halfOne) el.halfOne.value = state.halfLabels[0];
    if (el.halfTwo) el.halfTwo.value = state.halfLabels[1];
    updateExportFormatNote();
    renderCompositionLabels();
    saveSettings();
  }
  function slotNode(index) {
    return $('.banner-studio-slot[data-slot="' + index + '"]');
  }
  const ARTWORK_BOUNDS_CACHE = new WeakMap();

  function artworkBounds(image) {
    if (!image || typeof image !== 'object') return {left:0,top:0,right:1,bottom:1};
    const cached = ARTWORK_BOUNDS_CACHE.get(image);
    if (cached) return cached;
    const sourceWidth = Math.round(image.naturalWidth || image.width || 0);
    const sourceHeight = Math.round(image.naturalHeight || image.height || 0);
    const full = {left:0,top:0,right:1,bottom:1};
    if (!sourceWidth || !sourceHeight) return full;
    try {
      const sampleScale = Math.min(1,192/sourceWidth,320/sourceHeight);
      const width = Math.max(1,Math.round(sourceWidth*sampleScale));
      const height = Math.max(1,Math.round(sourceHeight*sampleScale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d',{willReadFrequently:true});
      if (!context) return full;
      context.drawImage(image,0,0,width,height);
      const pixels = context.getImageData(0,0,width,height).data;
      const pixelCount = width*height;
      const mask = new Uint8Array(pixelCount);
      let visiblePixels = 0;
      for (let index=0;index<pixelCount;index+=1) {
        if (pixels[index*4+3] >= 56) {
          mask[index] = 1;
          visiblePixels += 1;
        }
      }
      if (visiblePixels < pixelCount*.002 || visiblePixels >= pixelCount*.985) {
        ARTWORK_BOUNDS_CACHE.set(image,full);
        return full;
      }
      const stack = new Int32Array(pixelCount);
      const components = [];
      for (let start=0;start<pixelCount;start+=1) {
        if (!mask[start]) continue;
        let stackSize = 1;
        stack[0] = start;
        mask[start] = 0;
        let area = 0,minX=width,minY=height,maxX=-1,maxY=-1,sumX=0,sumY=0;
        while (stackSize) {
          const index = stack[--stackSize];
          const x = index%width;
          const y = Math.floor(index/width);
          area += 1; sumX += x; sumY += y;
          minX = Math.min(minX,x); maxX = Math.max(maxX,x);
          minY = Math.min(minY,y); maxY = Math.max(maxY,y);
          for (let dy=-1;dy<=1;dy+=1) {
            const ny = y+dy;
            if (ny<0 || ny>=height) continue;
            for (let dx=-1;dx<=1;dx+=1) {
              if (!dx && !dy) continue;
              const nx = x+dx;
              if (nx<0 || nx>=width) continue;
              const neighbor = ny*width+nx;
              if (mask[neighbor]) {
                mask[neighbor] = 0;
                stack[stackSize++] = neighbor;
              }
            }
          }
        }
        components.push({area,minX,minY,maxX,maxY,centerX:sumX/area,centerY:sumY/area});
      }
      components.sort((a,b)=>b.area-a.area);
      const main = components[0];
      if (!main) return full;
      const relevant = components.filter(component =>
        component===main ||
        (component.area>=main.area*.025 &&
         component.centerX>=main.minX-width*.16 &&
         component.centerX<=main.maxX+width*.16 &&
         component.centerY>=main.minY-height*.18 &&
         component.centerY<=main.maxY+height*.18)
      );
      const minX = Math.min(...relevant.map(component=>component.minX));
      const minY = Math.min(...relevant.map(component=>component.minY));
      const maxX = Math.max(...relevant.map(component=>component.maxX));
      const maxY = Math.max(...relevant.map(component=>component.maxY));
      const padX = Math.max(1,width*.012);
      const padY = Math.max(1,height*.012);
      const bounds = {
        left:Math.max(0,minX-padX)/width,
        top:Math.max(0,minY-padY)/height,
        right:Math.min(width,maxX+1+padX)/width,
        bottom:Math.min(height,maxY+1+padY)/height
      };
      ARTWORK_BOUNDS_CACHE.set(image,bounds);
      return bounds;
    } catch {
      ARTWORK_BOUNDS_CACHE.set(image,full);
      return full;
    }
  }

  function artworkFit(image,box,slot) {
    const sourceWidth = image.naturalWidth || image.width;
    const sourceHeight = image.naturalHeight || image.height;
    const bounds = artworkBounds(image);
    const visibleWidth = Math.max(.01,bounds.right-bounds.left)*sourceWidth;
    const visibleHeight = Math.max(.01,bounds.bottom-bounds.top)*sourceHeight;
    const scale = Math.min(box.width/visibleWidth,box.height/visibleHeight);
    const boundCenterX = (bounds.left+bounds.right)*.5*sourceWidth;
    const boundCenterY = (bounds.top+bounds.bottom)*.5*sourceHeight;
    const positionX = Math.min(.9,Math.max(.1,(Number(slot.position)||50)/100));
    const rawPositionY = Number(slot.positionY);
    const positionY = Math.min(1,Math.max(0,(Number.isFinite(rawPositionY)?rawPositionY:52)/100));
    const targetX = box.x+box.width*positionX;
    const targetY = box.y+box.height*positionY;
    return {
      scale,
      sourceWidth,
      sourceHeight,
      boundCenterX,
      boundCenterY,
      targetX,
      targetY,
      width:sourceWidth*scale,
      height:sourceHeight*scale,
      left:targetX-(boundCenterX-sourceWidth*.5)*scale,
      top:targetY-(boundCenterY-sourceHeight*.5)*scale,
      drawX:targetX-boundCenterX*scale,
      drawY:targetY-boundCenterY*scale
    };
  }

  function fitSlotArtwork(index) {
    const slot = state.slots[index];
    const card = slotNode(index);
    const image = card && $('[data-slot-image]',card);
    const frame = card && $('.banner-studio-frame',card);
    if (!slot || !image || !frame || image.hidden || !image.naturalWidth || !image.naturalHeight) return;
    const frameRect = frame.getBoundingClientRect();
    const frameWidth = frameRect.width || frame.clientWidth;
    const frameHeight = frameRect.height || frame.clientHeight;
    if (!frameWidth || !frameHeight) return;
    const box = state.frameStyle === 'elemental'
      ? {x:frameWidth*.07,y:frameHeight*.035,width:frameWidth*.86,height:frameHeight*.84}
      : state.frameStyle === 'reference'
        ? {x:frameWidth*.025,y:frameHeight*.015,width:frameWidth*.95,height:frameHeight*.97}
        : {x:frameWidth*.04,y:frameHeight*.035,width:frameWidth*.92,height:frameHeight*.90};
    const fit = artworkFit(image,box,slot);
    image.style.width = (fit.width/frameWidth*100)+'%';
    image.style.height = (fit.height/frameHeight*100)+'%';
    image.style.left = (fit.left/frameWidth*100)+'%';
    image.style.top = (fit.top/frameHeight*100)+'%';
    image.dataset.artworkDimensions = image.naturalWidth+'x'+image.naturalHeight;
  }

  function drawFittedArtwork(ctx,image,box,slot) {
    const fit = artworkFit(image,box,slot);
    const zoom = Math.min(2.4,Math.max(.4,Number(slot.zoom)||1));
    const width = fit.width*zoom;
    const height = fit.height*zoom;
    const centerX = fit.drawX+fit.width*.5;
    const centerY = fit.drawY+fit.height*.5;
    ctx.drawImage(image,centerX-width*.5,centerY-height*.5,width,height);
  }

  window.addEventListener('resize',()=>{
    for(let index=0;index<SLOT_COUNT;index+=1) fitSlotArtwork(index);
  },{passive:true});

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
    const frameArt = $('[data-slot-elemental-art]',card);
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
    const captionInput = $('[data-caption-slot]',card);
    const colorInput = $('[data-color-slot]',card);
    if (kind) kind.textContent = t('bannerStudioFrameKind') + ' · ' + String(index + 1).padStart(2,'0');
    frame.style.setProperty('--slot-accent',/^#[0-9a-f]{6}$/i.test(slot.color || '') ? slot.color : SLOT_ACCENTS[index]);
    frame.style.setProperty('--element-color',elementColor(character?.vision));
    frame.dataset.element = slug(character?.vision || 'none');
    if (frameArt) frameArt.style.backgroundImage = elementalFrameDataUri(character?.vision);
    if (character) {
      card.classList.add('has-character');
      empty.hidden = true;
      name.textContent = String(slot.caption || '').trim() || characterName(character);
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
      const artworkCandidates = Array.isArray(character.artworkCandidates) && character.artworkCandidates.length
        ? character.artworkCandidates
        : (character.artwork ? [character.artwork] : []);
      if (artworkCandidates.length) {
        let candidateIndex = artworkCandidates.indexOf(image.getAttribute('src'));
        if (candidateIndex < 0) candidateIndex = 0;
        image.dataset.artworkCandidateIndex = String(candidateIndex);
        image.onerror = () => {
          const nextIndex = candidateIndex + 1;
          if (nextIndex < artworkCandidates.length) {
            candidateIndex = nextIndex;
            image.dataset.artworkCandidateIndex = String(candidateIndex);
            ARTWORK_BOUNDS_CACHE.delete(image);
            image.src = artworkCandidates[candidateIndex];
            return;
          }
          image.hidden = true;
          empty.hidden = false;
          empty.querySelector('b').textContent = t('bannerStudioImageLoadError');
        };
        image.onload = () => fitSlotArtwork(index);
        // The preview only needs to display the image; do not require CORS here.
        // PNG export separately fetches a readable CORS response in loadCanvasImage().
        const candidateUrl = artworkCandidates[candidateIndex];
        if (image.getAttribute('src') !== candidateUrl) {
          ARTWORK_BOUNDS_CACHE.delete(image);
          image.src = candidateUrl;
        }
        image.hidden = false;
        if (image.complete && image.naturalWidth) fitSlotArtwork(index);
      } else {
        image.removeAttribute('src');
        delete image.dataset.artworkCandidateIndex;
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
      name.textContent = String(slot.caption || '').trim() || t('bannerStudioCharacterPlaceholder');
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
    if (captionInput && document.activeElement !== captionInput) captionInput.value = slot.caption || '';
    if (colorInput) colorInput.value = /^#[0-9a-f]{6}$/i.test(slot.color || '') ? slot.color : SLOT_ACCENTS[index];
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
    fitSlotArtwork(index);
  }
  function renderCompositionLabels() {
    const title = el.title.value.trim() || 'Баннеры версии 7.3';
    const first = String(el.halfOne?.value || state.halfLabels[0] || '1 половина').trim();
    const second = String(el.halfTwo?.value || state.halfLabels[1] || '2 половина').trim();
    if (el.previewTitle) el.previewTitle.textContent = title;
    if (el.liveHalfOne) el.liveHalfOne.textContent = first;
    if (el.liveHalfTwo) el.liveHalfTwo.textContent = second;
  }
  function renderAllSlots() {
    renderCompositionLabels();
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
      : '2400 × 1080 px · 20:9';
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

  function elementalFrameMotif(vision, color) {
    const motifs = {
      Anemo:'<path d="M57 378 C22 359 25 323 52 317 C78 312 91 341 72 355 C58 365 43 350 52 337 C57 330 67 334 66 342"/><path d="M37 388 C53 378 73 379 89 391 M45 404 C59 395 73 397 83 406"/>',
      Geo:'<path d="M57 316 L81 350 L57 386 L33 350 Z M57 329 L69 350 L57 373 L45 350 Z"/><path d="M35 397 L57 381 L79 397 M42 405 L57 394 L72 405"/>',
      Electro:'<path d="M65 314 L40 356 L59 356 L47 398 L84 343 L64 343 Z"/><path d="M37 411 L53 391 M77 411 L61 391"/>',
      Cryo:'<path d="M57 315 L57 399 M21 357 L93 357 M32 332 L82 382 M82 332 L32 382"/><path d="M57 315 l-7 9 M57 315 l7 9 M57 399 l-7 -9 M57 399 l7 -9 M21 357 l11 -6 M21 357 l11 6 M93 357 l-11 -6 M93 357 l-11 6"/>',
      Dendro:'<path d="M49 400 C52 367 65 340 84 316 M53 366 C34 362 27 347 33 332 C51 334 62 348 59 363 M64 343 C69 326 84 319 95 324 C91 342 78 351 64 343"/><path d="M39 389 C28 377 29 365 40 356 C52 365 53 378 39 389"/>',
      Hydro:'<path d="M30 343 C47 323 66 323 83 343 C99 362 111 362 124 345 M30 369 C47 349 66 349 83 369 C99 388 111 388 124 371 M30 395 C47 375 66 375 83 395"/>',
      Pyro:'<path d="M57 407 C31 386 37 357 57 335 C61 357 80 360 80 381 C80 400 66 414 57 407 Z M57 393 C49 379 58 367 66 361 C72 379 67 390 57 393 Z"/>'
    };
    const motif = motifs[vision] || '<path d="M57 378 C27 355 31 324 55 317 C78 311 91 336 76 352 C63 365 45 352 53 338 M35 394 C52 382 72 384 88 397"/>';
    return '<g fill="none" stroke="' + color + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity=".92" filter="url(#softGlow)">' + motif + '</g>' +
      '<g transform="translate(400 0) scale(-1 1)" fill="none" stroke="' + color + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity=".92" filter="url(#softGlow)">' + motif + '</g>';
  }

  function elementalFrameSvg(vision) {
    const color = elementColor(vision);
    const cacheKey = slug(vision || 'neutral');
    const cached = ELEMENTAL_FRAME_SVG_CACHE.get(cacheKey);
    if (cached) return cached;

    const motif = elementalFrameMotif(vision,color);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="1000" viewBox="0 0 400 1000">
      <defs>
        <linearGradient id="metal" x1="0%" y1="8%" x2="100%" y2="92%">
          <stop offset="0%" stop-color="#fff5d5"/>
          <stop offset="16%" stop-color="#b98b48"/>
          <stop offset="34%" stop-color="#fff0bd"/>
          <stop offset="51%" stop-color="#9b6b32"/>
          <stop offset="70%" stop-color="#fff4d2"/>
          <stop offset="88%" stop-color="#b17e3e"/>
          <stop offset="100%" stop-color="#f8e6b6"/>
        </linearGradient>
        <linearGradient id="metalLight" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#fff9e6"/>
          <stop offset="45%" stop-color="#e7c98b"/>
          <stop offset="100%" stop-color="#fff2cb"/>
        </linearGradient>
        <linearGradient id="elementGem" x1="10%" y1="0%" x2="90%" y2="100%">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="25%" stop-color="${color}"/>
          <stop offset="68%" stop-color="${color}"/>
          <stop offset="100%" stop-color="#16233b"/>
        </linearGradient>
        <filter id="softGlow" x="-60%" y="-35%" width="220%" height="180%">
          <feGaussianBlur stdDeviation="3.2" result="blur"/>
          <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
        <filter id="gemGlow" x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="7" result="blur"/>
          <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>

      <path d="M200 22 C216 50 237 60 266 65 C330 76 365 117 365 180 L365 706 C365 759 340 807 300 847 L220 936 Q200 958 180 936 L100 847 C60 807 35 759 35 706 L35 180 C35 117 70 76 134 65 C163 60 184 50 200 22 Z"
        fill="none" stroke="#382719" stroke-width="15" opacity=".72" stroke-linejoin="round"/>
      <path d="M200 22 C216 50 237 60 266 65 C330 76 365 117 365 180 L365 706 C365 759 340 807 300 847 L220 936 Q200 958 180 936 L100 847 C60 807 35 759 35 706 L35 180 C35 117 70 76 134 65 C163 60 184 50 200 22 Z"
        fill="none" stroke="url(#metal)" stroke-width="8.5" stroke-linejoin="round"/>
      <path d="M200 46 C217 69 240 77 267 82 C317 91 346 124 346 180 L346 704 C346 749 323 789 286 827 L216 904 Q200 920 184 904 L114 827 C77 789 54 749 54 704 L54 180 C54 124 83 91 133 82 C160 77 183 69 200 46 Z"
        fill="none" stroke="url(#metalLight)" stroke-width="2.2" opacity=".9" stroke-linejoin="round"/>
      <path d="M200 103 C220 116 242 119 265 123 C301 129 326 153 326 193 L326 694 C326 733 306 770 275 802 L212 866 Q200 878 188 866 L125 802 C94 770 74 733 74 694 L74 193 C74 153 99 129 135 123 C158 119 180 116 200 103 Z"
        fill="none" stroke="${color}" stroke-width="2.6" opacity=".75" stroke-linejoin="round"/>
      <path d="M200 112 C223 126 247 129 269 134 C296 140 315 162 315 196 L315 690 C315 725 297 760 267 790"
        fill="none" stroke="#fff5d8" stroke-width="1.25" opacity=".62"/>
      <path d="M200 112 C177 126 153 129 131 134 C104 140 85 162 85 196 L85 690 C85 725 103 760 133 790"
        fill="none" stroke="#fff5d8" stroke-width="1.25" opacity=".62"/>

      <path d="M65 199 L65 686 M335 199 L335 686" stroke="url(#metalLight)" stroke-width="1.8" opacity=".82"/>
      <path d="M70 274 C79 286 79 302 70 315 M330 274 C321 286 321 302 330 315
               M70 424 C79 436 79 452 70 465 M330 424 C321 436 321 452 330 465
               M70 590 C79 602 79 618 70 631 M330 590 C321 602 321 618 330 631"
        fill="none" stroke="url(#metal)" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M54 350 L61 361 L54 372 L47 361 Z M346 350 L353 361 L346 372 L339 361 Z
               M54 525 L61 536 L54 547 L47 536 Z M346 525 L353 536 L346 547 L339 536 Z"
        fill="url(#metalLight)" stroke="#93682f" stroke-width="1.3"/>

      <g fill="none" stroke="url(#metal)" stroke-linecap="round" stroke-linejoin="round">
        <path d="M48 177 C28 159 27 126 47 105 C64 87 91 96 88 116 C86 131 67 136 60 122 C55 111 66 103 76 109"/>
        <path d="M48 176 C24 183 20 205 38 221 C52 234 72 220 63 205 C57 196 47 201 50 210"/>
        <path d="M47 236 C22 242 20 271 41 282 C58 291 72 276 61 265 C54 258 45 265 49 273"/>
        <path d="M42 474 C22 457 25 426 47 415 C69 405 88 428 75 447 C65 461 49 452 55 439 C58 432 68 435 67 442"/>
        <path d="M43 495 C62 488 82 500 86 521 C72 512 63 515 56 531"/>
        <path d="M41 666 C20 644 25 611 48 601 C71 591 90 616 75 634 C64 647 48 638 55 625 C59 617 70 621 68 629"/>
        <path d="M42 688 C63 679 82 694 87 715 C73 706 62 710 55 726"/>
        <path d="M87 796 C103 776 129 774 145 790 C161 806 149 826 133 817 C124 812 130 800 140 804"/>
        <path d="M94 824 C111 817 129 828 139 846 C123 838 112 843 105 855"/>
        <path d="M127 866 C144 857 160 860 174 876"/>
      </g>
      <g transform="translate(400 0) scale(-1 1)" fill="none" stroke="url(#metal)" stroke-linecap="round" stroke-linejoin="round">
        <path d="M48 177 C28 159 27 126 47 105 C64 87 91 96 88 116 C86 131 67 136 60 122 C55 111 66 103 76 109"/>
        <path d="M48 176 C24 183 20 205 38 221 C52 234 72 220 63 205 C57 196 47 201 50 210"/>
        <path d="M47 236 C22 242 20 271 41 282 C58 291 72 276 61 265 C54 258 45 265 49 273"/>
        <path d="M42 474 C22 457 25 426 47 415 C69 405 88 428 75 447 C65 461 49 452 55 439 C58 432 68 435 67 442"/>
        <path d="M43 495 C62 488 82 500 86 521 C72 512 63 515 56 531"/>
        <path d="M41 666 C20 644 25 611 48 601 C71 591 90 616 75 634 C64 647 48 638 55 625 C59 617 70 621 68 629"/>
        <path d="M42 688 C63 679 82 694 87 715 C73 706 62 710 55 726"/>
        <path d="M87 796 C103 776 129 774 145 790 C161 806 149 826 133 817 C124 812 130 800 140 804"/>
        <path d="M94 824 C111 817 129 828 139 846 C123 838 112 843 105 855"/>
        <path d="M127 866 C144 857 160 860 174 876"/>
      </g>

      <g fill="none" stroke="${color}" stroke-linecap="round" stroke-linejoin="round" opacity=".78" filter="url(#softGlow)">
        <path d="M57 330 C38 312 39 287 55 277 C70 269 84 283 76 296 C70 305 59 301 62 293
                 M57 335 C76 329 90 338 94 354 C81 346 72 350 66 363"/>
        <path d="M57 559 C38 541 39 516 55 506 C70 498 84 512 76 525 C70 534 59 530 62 522
                 M57 564 C76 558 90 567 94 583 C81 575 72 579 66 592"/>
      </g>
      <g transform="translate(400 0) scale(-1 1)" fill="none" stroke="${color}" stroke-linecap="round" stroke-linejoin="round" opacity=".78" filter="url(#softGlow)">
        <path d="M57 330 C38 312 39 287 55 277 C70 269 84 283 76 296 C70 305 59 301 62 293
                 M57 335 C76 329 90 338 94 354 C81 346 72 350 66 363"/>
        <path d="M57 559 C38 541 39 516 55 506 C70 498 84 512 76 525 C70 534 59 530 62 522
                 M57 564 C76 558 90 567 94 583 C81 575 72 579 66 592"/>
      </g>

      ${motif}

      <path d="M200 8 L230 51 L200 91 L170 51 Z" fill="url(#metal)" stroke="#6e4a22" stroke-width="3"/>
      <path d="M200 20 L218 51 L200 77 L182 51 Z" fill="url(#elementGem)" stroke="#fff2cb" stroke-width="2.1" filter="url(#gemGlow)"/>
      <path d="M200 27 L200 70 M187 51 L213 51" stroke="#ffffff" stroke-width="1.4" opacity=".82"/>
      <path d="M200 91 L200 109 M190 101 L200 111 L210 101" stroke="url(#metalLight)" stroke-width="2" fill="none"/>

      <path d="M101 833 C122 824 146 830 165 852 C177 867 186 884 200 902 C214 884 223 867 235 852 C254 830 278 824 299 833
               C282 856 258 868 241 885 C225 902 214 925 200 947 C186 925 175 902 159 885 C142 868 118 856 101 833 Z"
        fill="none" stroke="url(#metal)" stroke-width="5.2" stroke-linejoin="round"/>
      <path d="M119 844 C145 842 168 863 184 886 M281 844 C255 842 232 863 216 886"
        fill="none" stroke="url(#metalLight)" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M200 863 L228 906 L200 955 L172 906 Z" fill="url(#metal)" stroke="#6e4a22" stroke-width="3"/>
      <path d="M200 876 L216 906 L200 940 L184 906 Z" fill="url(#elementGem)" stroke="#fff0c7" stroke-width="2.2" filter="url(#gemGlow)"/>
      <path d="M200 881 L200 935 M188 906 L212 906" stroke="#ffffff" stroke-width="1.35" opacity=".82"/>
      <path d="M177 922 Q164 936 151 938 M223 922 Q236 936 249 938" fill="none" stroke="url(#metalLight)" stroke-width="2.2"/>

      <g fill="#fff0c7" stroke="#a77c40" stroke-width="1">
        <path d="M100 124 l4 8 8 4 -8 4 -4 8 -4 -8 -8 -4 8 -4 Z"/>
        <path d="M300 124 l4 8 8 4 -8 4 -4 8 -4 -8 -8 -4 8 -4 Z"/>
        <circle cx="53" cy="391" r="3.3"/><circle cx="347" cy="391" r="3.3"/>
        <circle cx="53" cy="621" r="3.3"/><circle cx="347" cy="621" r="3.3"/>
      </g>
    </svg>`;
    ELEMENTAL_FRAME_SVG_CACHE.set(cacheKey,svg);
    return svg;
  }

  function elementalFrameDataUri(vision) {
    return 'url("data:image/svg+xml;charset=utf-8,' + encodeURIComponent(elementalFrameSvg(vision)) + '")';
  }

  async function loadElementalFrameImage(vision) {
    const svg = elementalFrameSvg(vision);
    const objectUrl = URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}));
    return new Promise((resolve,reject) => {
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
  }

  function drawElementalFrame(ctx, slot, character, image, decorations, elementImage, x, y, width, height, index, palette, frameStyle, frameArtImage) {
    const color = elementColor(character?.vision);
    const centerX = x + width/2;
    ctx.save();

    if (state.customBackgroundImage) {
      drawImageCover(ctx,state.customBackgroundImage,x,y,width,height);
      ctx.fillStyle = 'rgba(4,13,31,.36)';
      ctx.fillRect(x,y,width,height);
    } else {
      const base = ctx.createLinearGradient(0,y,0,y+height);
      base.addColorStop(0,palette.top);
      base.addColorStop(.58,palette.middle);
      base.addColorStop(1,palette.bottom);
      ctx.fillStyle = base;
      ctx.fillRect(x,y,width,height);
    }

    const elementalWash = ctx.createLinearGradient(0,y,0,y+height);
    elementalWash.addColorStop(0,canvasColorAlpha(color,.025));
    elementalWash.addColorStop(.56,canvasColorAlpha(color,.12));
    elementalWash.addColorStop(1,canvasColorAlpha(color,.36));
    ctx.fillStyle = elementalWash;
    ctx.fillRect(x,y,width,height);

    const glow = ctx.createRadialGradient(centerX,y+height*.38,18,centerX,y+height*.38,height*.56);
    glow.addColorStop(0,canvasColorAlpha(color,.24));
    glow.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x,y,width,height);

    if (image) {
      const artBox = {x:x+width*.08,y:y+height*.035,width:width*.84,height:height*.76};
      ctx.save();
      roundedRect(ctx,artBox.x,artBox.y,artBox.width,artBox.height,Math.min(44,artBox.width*.14));
      ctx.clip();
      drawFittedArtwork(ctx,image,artBox,slot);
      ctx.restore();
    } else {
      const placeholder = ctx.createRadialGradient(centerX,y+height*.39,10,centerX,y+height*.39,height*.34);
      placeholder.addColorStop(0,canvasColorAlpha(color,.28));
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
      const decorationX = centerX + (itemIndex === 0 ? -1 : 1)*height*.108;
      drawMaterialArt(ctx,decoration.image,decorationX,y+height*.22,48,palette);
    });

    if (frameArtImage) {
      const frameWidth = width*.94;
      const frameX = centerX-frameWidth/2;
      ctx.save();
      ctx.shadowColor = '#e8d39f';
      ctx.shadowBlur = 9;
      ctx.drawImage(frameArtImage,frameX,y,frameWidth,height);
      ctx.restore();
    }

    const frameWidth = width*.94;
    const namePlateX = centerX-frameWidth*.43;
    const namePlateWidth = frameWidth*.86;
    const namePlate = ctx.createLinearGradient(x,y+height*.72,x,y+height*.86);
    namePlate.addColorStop(0,'rgba(3,12,29,0)');
    namePlate.addColorStop(.35,'rgba(3,12,29,.48)');
    namePlate.addColorStop(1,'rgba(3,12,29,.88)');
    ctx.fillStyle = namePlate;
    ctx.fillRect(namePlateX,y+height*.715,namePlateWidth,height*.16);

    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.font = '800 18px Manrope, sans-serif';
    ctx.shadowColor = '#020914';
    ctx.shadowBlur = 8;
    ctx.fillText(t('bannerStudioFrameKind')+' · '+String(index+1).padStart(2,'0'),centerX,y+height*.746);
    const name = character ? characterName(character) : t('bannerStudioEmptySlot');
    ctx.fillStyle = '#fff0d2';
    drawTextFit(ctx,name,centerX,y+height*.814,frameWidth*.82,'600 54px Cinzel, Georgia, serif',31);
    ctx.shadowBlur = 0;

    if (character) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f6d991';
      ctx.shadowColor = '#f0d18a';
      ctx.shadowBlur = 14;
      ctx.font = '800 44px Manrope, sans-serif';
      ctx.fillText('★★★★★',centerX,y+height*.887);
      ctx.shadowBlur = 0;

      if (elementImage) {
        const iconSize = Math.min(58,width*.09);
        ctx.save();
        ctx.shadowColor = color;
        ctx.shadowBlur = 17;
        ctx.drawImage(elementImage,centerX-iconSize/2,y+height*.935-iconSize/2,iconSize,iconSize);
        ctx.restore();
      } else {
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 12;
        ctx.font = '600 58px Cinzel, Georgia, serif';
        ctx.fillText(elementGlyph(character.vision),centerX,y+height*.962);
        ctx.shadowBlur = 0;
      }
    }

    ctx.restore();
  }

  function drawFrame(ctx, slot, character, image, decorations, elementImage, x, y, width, height, index, palette, frameStyle, frameArtImage) {
    if (state.frameStyle === 'elemental') {
      drawElementalFrame(ctx,slot,character,image,decorations,elementImage,x,y,width,height,index,palette,frameStyle,frameArtImage);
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
      const artBox = {x:x+width*.04,y:y+height*.035,width:width*.92,height:height*.82};
      drawFittedArtwork(ctx,image,artBox,slot);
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
  async function loadCharacterCanvasImage(character) {
    const candidates = Array.isArray(character?.artworkCandidates) && character.artworkCandidates.length
      ? character.artworkCandidates
      : (character?.artwork ? [character.artwork] : []);
    let lastError = null;
    for (const url of candidates) {
      try {
        return await loadCanvasImage(url);
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError || new Error(t('bannerStudioImageLoadError'));
  }

  function releaseCanvasImage(image) {
    if (!image) return;
    if (typeof image.close === 'function') image.close();
    if (image.__aurumObjectUrl) {
      URL.revokeObjectURL(image.__aurumObjectUrl);
      delete image.__aurumObjectUrl;
    }
  }

  function referenceAccent(slot,index) {
    return /^#[0-9a-f]{6}$/i.test(slot?.color || '') ? slot.color : SLOT_ACCENTS[index] || '#347fe9';
  }
  function referenceRgba(hex,alpha) {
    const value = String(hex || '#347fe9').replace('#','');
    const safe = /^[0-9a-f]{6}$/i.test(value) ? value : '347fe9';
    const red = parseInt(safe.slice(0,2),16);
    const green = parseInt(safe.slice(2,4),16);
    const blue = parseInt(safe.slice(4,6),16);
    return 'rgba(' + red + ',' + green + ',' + blue + ',' + alpha + ')';
  }
  function drawReferenceCloudBackground(ctx,width,height) {
    if (state.customBackgroundImage) {
      drawImageCover(ctx,state.customBackgroundImage,0,0,width,height);
      ctx.fillStyle = 'rgba(57,104,194,.08)';
      ctx.fillRect(0,0,width,height);
      return;
    }
    const sky = ctx.createLinearGradient(0,0,0,height);
    sky.addColorStop(0,'#1c3698');
    sky.addColorStop(.24,'#477bc5');
    sky.addColorStop(.62,'#9cc0ee');
    sky.addColorStop(1,'#eaf2ff');
    ctx.fillStyle = sky;
    ctx.fillRect(0,0,width,height);
    const clouds = [
      [-.03,.22,.22,.19,.68],[.15,.06,.18,.12,.43],[.38,.13,.20,.10,.26],
      [.72,.09,.18,.12,.32],[1.02,.16,.22,.23,.7],[-.04,.68,.22,.17,.48],
      [.12,1.02,.26,.15,.78],[.42,.98,.25,.13,.72],[.71,1.02,.24,.14,.82],
      [1.01,.75,.22,.2,.6],[.51,.48,.18,.09,.12],[.92,.98,.2,.13,.7]
    ];
    ctx.save();
    ctx.filter = 'blur(54px)';
    for (const [cx,cy,rx,ry,alpha] of clouds) {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(cx*width,cy*height,rx*width,ry*height,0,0,Math.PI*2);
      ctx.fill();
    }
    ctx.restore();
    ctx.save();
    ctx.filter = 'blur(24px)';
    ctx.globalAlpha = .33;
    ctx.fillStyle = '#ffffff';
    const puffs = [
      [.02,.18,.08,.08],[.09,.12,.09,.07],[.97,.2,.08,.1],[.89,.1,.11,.08],
      [.08,.95,.12,.08],[.27,1.03,.14,.07],[.58,1.02,.14,.06],[.88,.96,.13,.09],
      [.48,.04,.08,.04],[.7,.32,.07,.05]
    ];
    puffs.forEach(([cx,cy,rx,ry]) => {
      ctx.beginPath();
      ctx.ellipse(cx*width,cy*height,rx*width,ry*height,0,0,Math.PI*2);
      ctx.fill();
    });
    ctx.restore();
    const light = ctx.createRadialGradient(width*.52,height*.48,20,width*.52,height*.48,width*.65);
    light.addColorStop(0,'rgba(226,240,255,.26)');
    light.addColorStop(1,'rgba(18,43,119,.14)');
    ctx.fillStyle = light;
    ctx.fillRect(0,0,width,height);
  }
  function drawReferenceTitle(ctx,title,width) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.font = '700 124px Oswald, "Arial Narrow", sans-serif';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(26,42,99,.9)';
    ctx.shadowColor = '#d6e5ff';
    ctx.shadowBlur = 20;
    ctx.strokeText(title,width/2,137,width-300);
    const fill = ctx.createLinearGradient(0,12,0,145);
    fill.addColorStop(0,'#f5f7ff');
    fill.addColorStop(.48,'#bdc9ed');
    fill.addColorStop(1,'#7489c4');
    ctx.fillStyle = fill;
    ctx.shadowColor = '#14245b';
    ctx.shadowBlur = 7;
    ctx.fillText(title,width/2,137,width-300);
    ctx.restore();
  }
  function drawReferenceCard(ctx,frame,placement,index) {
    const {x,y,width,height} = placement;
    const slot = frame.slot || {};
    const character = frame.character;
    const accent = referenceAccent(slot,index);
    const centerX = x + width/2;
    const radius = Math.max(28,width*.075);
    ctx.save();
    roundedRect(ctx,x,y,width,height,radius);
    ctx.clip();
    const backdrop = ctx.createLinearGradient(x,y,x+width,y+height);
    backdrop.addColorStop(0,'#172a59');
    backdrop.addColorStop(.56,referenceRgba(accent,.48));
    backdrop.addColorStop(1,'#08172d');
    ctx.fillStyle = backdrop;
    ctx.fillRect(x,y,width,height);
    const glow = ctx.createRadialGradient(centerX,y+height*.36,12,centerX,y+height*.36,height*.72);
    glow.addColorStop(0,referenceRgba(accent,.34));
    glow.addColorStop(1,'rgba(2,10,26,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x,y,width,height);
    if (frame.image) {
      const artBox = {x:x+width*.018,y:y+height*.012,width:width*.964,height:height*.975};
      drawFittedArtwork(ctx,frame.image,artBox,slot);
    } else {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#dce8ff';
      ctx.font = '600 110px Cinzel, Georgia, serif';
      ctx.fillText('✧',centerX,y+height*.43);
    }
    const bandY = y + height*.805;
    const bandHeight = height*.095;
    const band = ctx.createLinearGradient(0,bandY,0,bandY+bandHeight);
    band.addColorStop(0,referenceRgba(accent,.82));
    band.addColorStop(.55,referenceRgba(accent,.96));
    band.addColorStop(1,referenceRgba(accent,.88));
    ctx.fillStyle = band;
    ctx.fillRect(x,bandY,width,bandHeight);
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    ctx.fillRect(x,bandY,width,4);
    const caption = String(slot.caption || (character ? characterName(character) : t('bannerStudioCharacterPlaceholder'))).trim();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,.92)';
    ctx.shadowBlur = 13;
    ctx.shadowOffsetY = 3;
    const fontSize = Math.round(height*.044);
    drawTextFit(ctx,caption,centerX,bandY+bandHeight*.52,width*.9,'800 ' + fontSize + 'px Manrope, sans-serif',Math.round(height*.029));
    ctx.restore();
    ctx.save();
    ctx.shadowColor = referenceRgba(accent,.75);
    ctx.shadowBlur = 18;
    roundedRect(ctx,x+3,y+3,width-6,height-6,radius-3);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.shadowBlur = 0;
    roundedRect(ctx,x+12,y+12,width-24,height-24,radius-9);
    ctx.strokeStyle = 'rgba(238,246,255,.58)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  function drawReferencePhase(ctx,label,centerX,y,maxWidth) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 82px Oswald, "Arial Narrow", sans-serif';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(30,48,98,.78)';
    ctx.lineWidth = 6;
    ctx.shadowColor = '#d7e7ff';
    ctx.shadowBlur = 12;
    ctx.strokeText(label,centerX,y,maxWidth);
    const fill = ctx.createLinearGradient(0,y-48,0,y+48);
    fill.addColorStop(0,'#f5f8ff');
    fill.addColorStop(1,'#7185b8');
    ctx.fillStyle = fill;
    ctx.shadowColor = '#1b2b65';
    ctx.shadowBlur = 6;
    ctx.fillText(label,centerX,y,maxWidth);
    ctx.restore();
  }

  async function drawComposition() {
    await document.fonts?.ready;
    const telegram = el.exportFormat.value === 'telegram';
    const reference = state.frameStyle === 'reference';
    const width = 2400;
    const height = telegram ? 3000 : 1080;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d',{alpha:false});
    if (!ctx) throw new Error(t('bannerStudioCanvasError'));
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const palette = BACKGROUNDS[state.backgroundStyle] || BACKGROUNDS.midnight;
    const frameStyle = FRAME_STYLES[state.frameStyle] || FRAME_STYLES.ornate;
    if (reference) drawReferenceCloudBackground(ctx,width,height);
    else drawBackground(ctx,width,height,palette);

    const margin = telegram ? 100 : 70;
    const compositionTitle = el.title.value.trim() || 'Баннеры версии 7.3';
    if (reference) {
      drawReferenceTitle(ctx,compositionTitle,width);
    } else {
      ctx.textAlign = 'center';
      ctx.fillStyle = frameStyle.accent;
      ctx.font = '800 18px Manrope, sans-serif';
      ctx.fillText('@aurumhell',width/2,telegram ? 76 : 54);
      ctx.fillStyle = palette.text;
      drawTextFit(ctx,compositionTitle,width/2,
        telegram ? 172 : 116,width-margin*2,'600 58px Cinzel, Georgia, serif',34);
      drawHeaderOrnament(ctx,margin,telegram ? 225 : 151,width-margin*2,frameStyle.accent);
    }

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
    } else if (reference) {
      const cardGap = 22;
      const halfGap = 76;
      const cardWidth = (width-margin*2-cardGap*2-halfGap)/4;
      const cardHeight = cardWidth*1.04;
      const firstX = margin;
      const secondHalfX = firstX + cardWidth*2 + cardGap + halfGap;
      const rowY = 220;
      placements = [
        {x:firstX,y:rowY,width:cardWidth,height:cardHeight},
        {x:firstX+cardWidth+cardGap,y:rowY,width:cardWidth,height:cardHeight},
        {x:secondHalfX,y:rowY,width:cardWidth,height:cardHeight},
        {x:secondHalfX+cardWidth+cardGap,y:rowY,width:cardWidth,height:cardHeight}
      ];
    } else {
      const cardWidth = 550;
      const cardHeight = 580;
      const gap = 20;
      const leftX = 70;
      const rowY = 210;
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
        let frameArtImage = null;
        const decorations = [];
        try {
          if (state.frameStyle === 'elemental') {
            frameArtImage = await loadElementalFrameImage(character?.vision);
          }
          if (character) {
            if (!character.artwork) throw new Error(t('bannerStudioImageLoadError'));
            image = await loadCharacterCanvasImage(character);
            if (!reference) {
              const iconUrl = elementIconUrl(character.vision);
              if (iconUrl) {
                try { elementImage = await loadCanvasImage(iconUrl); }
                catch (error) { console.warn('Element icon could not be exported:',error); }
              }
            }
          }
          if (!reference) {
            for (const material of getDecorationsForSlot(index)) {
              if (!material.imageUrl) throw new Error(t('bannerStudioImageLoadError'));
              decorations.push({...material,image:await loadCanvasImage(material.imageUrl)});
            }
          }
          frames.push({character,image,elementImage,frameArtImage,decorations,slot:state.slots[index]});
        } catch (error) {
          releaseCanvasImage(image);
          releaseCanvasImage(elementImage);
          releaseCanvasImage(frameArtImage);
          decorations.forEach(material=>releaseCanvasImage(material.image));
          throw error;
        }
      }
      frames.forEach((frame,index) => {
        const placement = placements[index];
        if (reference) drawReferenceCard(ctx,frame,placement,index);
        else drawFrame(ctx,frame.slot,frame.character,frame.image,frame.decorations,frame.elementImage,
          placement.x,placement.y,placement.width,placement.height,index,palette,frameStyle,frame.frameArtImage);
      });
      if (reference) {
        if (telegram) {
          const phaseY = 2870;
          drawReferencePhase(ctx,String(el.halfOne?.value || state.halfLabels[0]),width/2,phaseY-126,width-180);
          drawReferencePhase(ctx,String(el.halfTwo?.value || state.halfLabels[1]),width/2,phaseY,width-180);
        } else {
          const first = [placements[0],placements[1]];
          const second = [placements[2],placements[3]];
          const groupCenter = group => group.reduce((sum,item) => sum + item.x + item.width/2,0)/group.length;
          const groupWidth = group => group[1].x + group[1].width - group[0].x;
          const cardsBottom = Math.max(...placements.map(item => item.y + item.height));
          const phaseY = Math.min(height - 76,cardsBottom + 88);
          drawReferencePhase(ctx,String(el.halfOne?.value || state.halfLabels[0]),groupCenter(first),phaseY,groupWidth(first)-36);
          drawReferencePhase(ctx,String(el.halfTwo?.value || state.halfLabels[1]),groupCenter(second),phaseY,groupWidth(second)-36);
        }
      }
    } finally {
      frames.forEach(frame=>{
        releaseCanvasImage(frame.image);
        releaseCanvasImage(frame.elementImage);
        releaseCanvasImage(frame.frameArtImage);
        frame.decorations.forEach(material=>releaseCanvasImage(material.image));
      });
    }

    if (!reference) {
      ctx.textAlign='right';
      ctx.fillStyle='#a4b8cb';
      ctx.font='700 15px Manrope, sans-serif';
      ctx.fillText('GENSHIN IMPACT',width-margin,telegram ? 2920 : 1036);
    }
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
    const caption = event.target.closest('[data-caption-slot]');
    const color = event.target.closest('[data-color-slot]');
    const control = scale || position || positionY || caption || color;
    if (!control) return;
    const index = Number(control.dataset.scaleSlot ?? control.dataset.positionSlot ?? control.dataset.positionYSlot ?? control.dataset.captionSlot ?? control.dataset.colorSlot);
    if (!Number.isInteger(index) || index < 0 || index >= SLOT_COUNT) return;
    if (scale) state.slots[index].zoom = Math.min(2.4,Math.max(.8,Number(scale.value)/100));
    if (position) state.slots[index].position = Math.min(90,Math.max(10,Number(position.value)));
    if (positionY) state.slots[index].positionY = Math.min(100,Math.max(0,Number(positionY.value)));
    if (caption) state.slots[index].caption = caption.value.slice(0,32);
    if (color && /^#[0-9a-f]{6}$/i.test(color.value)) state.slots[index].color = color.value;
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
    el.title.addEventListener('input',() => { renderCompositionLabels(); saveSettings(); });
    el.frameStyle.addEventListener('change',updateExportFormatNote);
    [el.halfOne,el.halfTwo].filter(Boolean).forEach((input,index) => input.addEventListener('input',() => {
      state.halfLabels[index] = input.value.slice(0,32);
      renderCompositionLabels();
      saveSettings();
    }));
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
