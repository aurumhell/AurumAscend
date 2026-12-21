/**
 * Ежедневная синхронизация Genshin-каталога и медиа GachaBase в Supabase.
 * В браузерном приложении используется только публичный ключ Supabase.
 * Секретный ключ применяется только этим серверным скриптом GitHub Actions.
 */

import { createHash } from 'node:crypto';
import { GACHABASE_EXTRA_MEDIA, GACHABASE_EXTRA_PLANS, GACHABASE_EXTRA_MATERIALS, GACHABASE_EXTRA_MATERIAL_MEDIA, GACHABASE_EXTRA_CHARACTER_PAGES } from './gachabase-extra-data.mjs';

const API_BASE = (process.env.GENSHIN_API_BASE || 'https://genshin-api.deve.sh').replace(/\/$/, '');
const GACHABASE_BASE = 'https://gi.gachabase.net';
const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const STORAGE_BUCKET = 'aurum-assets';
const UPLOADED_ASSET_METADATA = new Map();

function requireEnv(name, value) {
  if (!value) throw new Error(`Не задана переменная окружения ${name}.`);
}

function slug(value) {
  return String(value || '').toLowerCase().trim()
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function absoluteUrl(value, base = GACHABASE_BASE) {
  try { return new URL(value, base).toString(); } catch { return ''; }
}

async function getJson(url) {
  const response = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'AurumAscend-CatalogSync/2.0' },
    signal: AbortSignal.timeout(45_000)
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(`Источник вернул HTTP ${response.status}: ${JSON.stringify(body).slice(0, 500)}`);
  return body;
}

function normalizeCharacter(record) {
  const key = String(record.key || '').trim();
  const name = String(record.name || '').trim();
  if (!key || !name) return null;
  const image = record.img || record.images || {};
  return {
    key,
    name,
    apiName: record.apiName || record.name || record.key,
    title: record.title || '',
    titleRu: record.titleRu || null,
    vision: record.vision || record.element || null,
    weapon: record.weapon || record.weapon_type || null,
    rarity: record.rarity === null || record.rarity === undefined ? null : (Number(record.rarity) || null),
    nation: record.nation || record.region || null,
    description: record.description || '',
    nameRu: record.nameRu || null,
    aliasRu: record.aliasRu || null,
    dataStatus: record.dataStatus || null,
    plannerAvailable: record.plannerAvailable ?? null,
    baseStats: record.baseStats ?? null,
    talents: record.talents ?? null,
    materialTotals: record.materialTotals ?? null,
    gachabaseId: record.gachabaseId || null,
    gachabaseRevision: record.gachabaseRevision || null,
    gachabaseUrl: record.gachabaseUrl || null,
    ascensionMaterials: record.ascensionMaterials ?? null,
    talentMaterials: record.talentMaterials ?? null,
    sourceUrl: record.sourceUrl || record.gachabaseUrl || null,
    img: {
      portrait: image.portrait || image.splash || '',
      card: image.card || '',
      banner: image.banner || '',
      icon: image.icon || '',
      'icon-big': image['icon-big'] || image.iconBig || ''
    }
  };
}

// Записи взяты из GachaBase 7.3.50. Неподтверждённые в источнике поля не подменяем.
const GACHABASE_EXTRA_CHARACTERS = [
  {
    key: 'anastasya', name: 'Anastasya', apiName: 'Anastasya', nameRu: 'Анастасия', aliasRu: 'Царица',
    title: 'Frostcrown Revival', titleRu: 'Возрождение морозного венца', vision: 'Cryo', weapon: 'Bow', rarity: 5, nation: 'Snezhnaya',
    gachabaseId: 10000149, gachabaseRevision: '7.3.50',
    gachabaseUrl: `${GACHABASE_BASE}/characters/10000149/anastasya/release?lang=ru`, dataStatus: 'gachabase', plannerAvailable: false,
    baseStats: { hp: 12736, atk: 356, def: 779, ascensionStat: 'Крит. урон', ascensionValue: '38,4%' },
    talents: { normal: 'Рассвет после вечной зимы', skill: 'Священный суд Полярной звезды', burst: 'За новый мир' },
    materialTotals: [7050030, 168, 1, 9, 9, 6, 3, 9, 63, 114, 36, 96, 129, 46, 18],
    sourceUrl: `${GACHABASE_BASE}/characters/10000149/anastasya/release?lang=ru`, img: {}
  },
  {
    key: 'danica', name: 'Danica', apiName: 'Danica', nameRu: 'Даника',
    title: "Winter Palace's Attendant Shadow", titleRu: 'Тень Зимнего дворца', vision: 'Electro', weapon: 'Claymore', rarity: 5, nation: 'Snezhnaya',
    gachabaseId: 10000147, gachabaseRevision: '7.3.50',
    gachabaseUrl: `${GACHABASE_BASE}/characters/10000147/danica?lang=ru`, dataStatus: 'gachabase', plannerAvailable: false,
    baseStats: { hp: 13042, atk: 337, def: 776, ascensionStat: 'Сила атаки', ascensionValue: '28,8%' },
    talents: { normal: 'Канон чистоты', skill: 'Якорь очищения', burst: 'Ритуал очищения мира' },
    materialTotals: [7050030, 168, 1, 9, 9, 6, 3, 9, 63, 114, 36, 96, 129, 18, 46],
    sourceUrl: `${GACHABASE_BASE}/characters/10000147/danica?lang=ru`, img: {}
  },
  {
    key: 'qingping', name: 'Qingping', apiName: 'Qingping', nameRu: 'Цинпин',
    title: '', titleRu: '', vision: 'Cryo', weapon: 'Catalyst', rarity: 4, nation: 'Liyue',
    gachabaseId: 10000144, gachabaseRevision: '7.3.50',
    gachabaseUrl: `${GACHABASE_BASE}/characters/10000144/qingping/beta?lang=ru`, dataStatus: 'gachabase', plannerAvailable: false,
    baseStats: { hp: 9081, atk: 268, def: 570, ascensionStat: 'Сила атаки', ascensionValue: '24,0%' },
    talents: { normal: 'Перехваченная инициатива', skill: 'Битва за трон', burst: 'Формация крыла феникса' },
    materialTotals: [7050030, 168, 1, 9, 9, 6, 9, 63, 114, 3, 36, 96, 129, 18, 46],
    sourceUrl: `${GACHABASE_BASE}/characters/10000144/qingping/beta?lang=ru`, img: {}
  },
  {
    key: 'pingmo', name: 'Pingmo', apiName: 'Pingmo', nameRu: 'Пин Мо', aliasRu: 'Пинмо',
    title: '', titleRu: '', vision: 'Hydro', weapon: 'Polearm', rarity: 5, nation: 'Liyue',
    gachabaseId: 10000142, gachabaseRevision: '7.3.50',
    gachabaseUrl: `${GACHABASE_BASE}/characters/10000142/pingmo?lang=ru`, dataStatus: 'gachabase', plannerAvailable: false,
    baseStats: { hp: 12368, atk: 359, def: 811, ascensionStat: 'Крит. урон', ascensionValue: '38,4%' },
    talents: { normal: 'Шёпот очищения', skill: 'Освящающие напевы', burst: 'Тройные струны сердца' },
    materialTotals: [7050030, 168, 1, 9, 9, 6, 9, 63, 114, 3, 36, 96, 129, 18, 46],
    sourceUrl: `${GACHABASE_BASE}/characters/10000142/pingmo?lang=ru`, img: {}
  }
].map(normalizeCharacter);

function supabaseHeaders(contentType) {
  const headers = { apikey: SUPABASE_SECRET_KEY };
  if (SUPABASE_SECRET_KEY.startsWith('eyJ')) headers.Authorization = `Bearer ${SUPABASE_SECRET_KEY}`;
  if (contentType) headers['Content-Type'] = contentType;
  return headers;
}

async function uploadToStorage(sourceUrl, storagePath) {
  let parsedSource;
  try { parsedSource = new URL(sourceUrl); } catch { return ''; }
  const isGachaBaseSource = parsedSource.protocol === 'https:' &&
    (parsedSource.hostname === 'gachabase.net' || parsedSource.hostname.endsWith('.gachabase.net'));
  const genshinPath = parsedSource.pathname.split('/').filter(Boolean);
  const isGenshinApiCharacterImage = parsedSource.protocol === 'https:' &&
    parsedSource.hostname === 'gi.deve.sh' &&
    genshinPath.length === 2 &&
    /^[a-z0-9-]+$/i.test(genshinPath[0]) &&
    ['portrait.png', 'icon-big.png', 'icon.png'].includes(genshinPath[1].toLowerCase());
  const isApprovedExternalMaterialIcon = ALLOWED_EXTERNAL_MATERIAL_ICON_URLS.has(parsedSource.href);
  if (!isGachaBaseSource && !isGenshinApiCharacterImage && !isApprovedExternalMaterialIcon) return '';
  try {
    const sourceResponse = await fetch(sourceUrl, {
      headers: {
        Referer: isApprovedExternalMaterialIcon ? `${parsedSource.origin}/` :
          isGenshinApiCharacterImage ? 'https://gi.deve.sh/' : `${GACHABASE_BASE}/`,
        'User-Agent': 'Mozilla/5.0 AurumAscend/2.0'
      },
      signal: AbortSignal.timeout(30_000)
    });
    if (!sourceResponse.ok) throw new Error(`HTTP ${sourceResponse.status}`);
    const contentType = sourceResponse.headers.get('content-type') || 'image/webp';
    if (!contentType.startsWith('image/')) throw new Error(`не изображение: ${contentType}`);
    const buffer = Buffer.from(await sourceResponse.arrayBuffer());
    if (!buffer.length || buffer.length > 8 * 1024 * 1024) throw new Error(`неподходящий размер: ${buffer.length}`);
    UPLOADED_ASSET_METADATA.set(storagePath, {
      mime_type: contentType.split(';')[0].trim(),
      file_size: buffer.byteLength,
      checksum: createHash('sha256').update(buffer).digest('hex')
    });

    const uploadUrl = `${SUPABASE_URL}/storage/v1/object/${STORAGE_BUCKET}/${storagePath}`;
    const response = await fetch(uploadUrl, {
      method: 'POST',
      headers: {
        ...supabaseHeaders(contentType),
        'x-upsert': 'true',
        'cache-control': 'public, max-age=31536000'
      },
      body: buffer,
      signal: AbortSignal.timeout(45_000)
    });
    if (!response.ok) throw new Error(`Storage HTTP ${response.status}: ${(await response.text()).slice(0, 250)}`);
    return `${SUPABASE_URL}/storage/v1/object/public/${STORAGE_BUCKET}/${storagePath}`;
  } catch (error) {
    console.warn(`  Не удалось кешировать ${sourceUrl}: ${error.message}`);
    // Не сохраняем прямую ссылку на CDN: она может отображаться в <img>,
    // но быть заблокирована CORS при экспорте Canvas. Повторный запуск попробует кешировать заново.
    return '';
  }
}

function prettyMaterialName(key) {
  return String(key || '').replace(/-/g, ' ').replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
}

async function loadRegisteredAssetCatalog() {
  const catalog = { characters: {}, materials: {}, elements: {}, characterPlans: {}, characterDetails: {} };
  const rows = [];
  const pageSize = 1000;
  for (let offset = 0; offset < 10_000; offset += pageSize) {
    const url = `${SUPABASE_URL}/rest/v1/aa_assets?select=id,owner_type,owner_id,asset_type,storage_path,public_url,source_url,mime_type,file_size,checksum&order=id.asc`;
    const response = await fetch(url, {
      headers: {
        ...supabaseHeaders(),
        'Range-Unit': 'items',
        Range: `${offset}-${offset + pageSize - 1}`
      },
      signal: AbortSignal.timeout(45_000)
    });
    if (!response.ok) throw new Error(`Не удалось прочитать реестр aa_assets: HTTP ${response.status} ${(await response.text()).slice(0, 300)}`);
    const page = await response.json();
    rows.push(...page);
    if (page.length < pageSize) break;
  }

  for (const row of rows) {
    if (!row?.owner_id || !row?.asset_type) continue;
    const url = row.public_url || (row.storage_path
      ? `${SUPABASE_URL}/storage/v1/object/public/${STORAGE_BUCKET}/${row.storage_path}`
      : '');
    if (!url) continue;
    const ownerId = String(row.owner_id);
    const type = String(row.asset_type).toLowerCase();
    if (row.owner_type === 'character') {
      const current = catalog.characters[ownerId] || { name: ownerId, key: ownerId };
      current[type] = url;
      current[`${type}-meta`] = {
        mime_type: row.mime_type || null,
        file_size: row.file_size || null,
        checksum: row.checksum || null
      };
      if (row.source_url) current.sourceUrl = row.source_url;
      if (type === 'namecard-background' && row.source_url) current.namecardSourceUrl = row.source_url;
      if (type === 'portrait') {
        current.portrait = url;
        current.portraitSourceUrl = row.source_url || current.portraitSourceUrl || '';
      }
      if (type === 'splash-art') {
        current.image = url;
        current.splashArt = url;
      }
      catalog.characters[ownerId] = current;
    } else if (row.owner_type === 'material' && type === 'icon') {
      const current = catalog.materials[ownerId] || {
        key: ownerId,
        name: prettyMaterialName(ownerId),
        nameEn: prettyMaterialName(ownerId)
      };
      current.image = url;
      current.icon = url;
      current.sourceUrl = row.source_url || current.sourceUrl || '';
      current.mime_type = row.mime_type || null;
      current.file_size = row.file_size || null;
      current.checksum = row.checksum || null;
      catalog.materials[ownerId] = current;
    } else if (row.owner_type === 'element' && type === 'icon') {
      catalog.elements[ownerId.toLowerCase()] = { image: url, icon: url };
    }
  }

  console.log(`Реестр Supabase: ${rows.length} файлов, ${Object.keys(catalog.characters).length} персонажей, ${Object.keys(catalog.materials).length} материалов.`);
  return { catalog, rows };
}

async function uploadCharacterPortraitAssets(characters, registeredRows = []) {
  const publicStoragePrefix = `${SUPABASE_URL}/storage/v1/object/public/${STORAGE_BUCKET}/`;
  const existingById = new Map((registeredRows || []).map(row => [row.id, row]));
  const splashFallbackByKey = new Map((registeredRows || [])
    .filter(row => row?.owner_type === 'character' && row.asset_type === 'splash-art')
    .map(row => [row.owner_id, row]));
  const candidates = characters.map(character => {
    const image = character.img || {};
    const fallback = splashFallbackByKey.get(character.key);
    const apiSourceUrl = image.portrait || image['icon-big'] || image.icon || '';
    if (apiSourceUrl) {
      let parsed;
      try { parsed = new URL(apiSourceUrl); } catch { return null; }
      const pathParts = parsed.pathname.split('/').filter(Boolean);
      if (parsed.protocol !== 'https:' || parsed.hostname !== 'gi.deve.sh' ||
          pathParts.length !== 2 || !/^[a-z0-9-]+$/i.test(pathParts[0]) ||
          !['portrait.png', 'icon-big.png', 'icon.png'].includes(pathParts[1].toLowerCase())) return null;
      const id = `character:${character.key}:portrait`;
      const existing = existingById.get(id);
      return { character, sourceUrl: apiSourceUrl, existing, fallback: null, id };
    }
    if (fallback?.public_url?.startsWith(publicStoragePrefix)) {
      const id = `character:${character.key}:portrait`;
      const existing = existingById.get(id);
      return {
        character,
        sourceUrl: fallback.source_url || fallback.public_url,
        existing,
        fallback,
        id
      };
    }
    return null;
  }).filter(Boolean);

  const uploaded = await mapLimit(candidates, 6, async item => {
    const { character, sourceUrl, existing, fallback, id } = item;
    let publicUrl = '';
    let storagePath = '';
    if (fallback?.public_url?.startsWith(publicStoragePrefix) && !existing) {
      publicUrl = fallback.public_url;
      storagePath = `external/characters/${character.key}/portrait-reference.webp`;
    } else if (existing?.source_url === sourceUrl &&
        typeof existing.public_url === 'string' && existing.public_url.startsWith(publicStoragePrefix)) {
      publicUrl = existing.public_url;
      storagePath = existing.storage_path;
    } else {
      const pathExt = new URL(sourceUrl).pathname.split('.').pop().toLowerCase();
      const ext = ['png', 'jpg', 'jpeg', 'webp'].includes(pathExt) ? pathExt.replace('jpeg', 'jpg') : 'png';
      storagePath = `characters/${character.key}/portrait.${ext}`;
      publicUrl = await uploadToStorage(sourceUrl, storagePath);
      if (!publicUrl) {
        console.warn(`  Не удалось кешировать портрет ${character.name}; в реестр будет сохранена открытая ссылка.`);
        publicUrl = sourceUrl;
        storagePath = `external/characters/${character.key}/portrait.${ext}`;
      }
    }
    const meta = UPLOADED_ASSET_METADATA.get(storagePath) || {};
    return {
      id,
      owner_type: 'character',
      owner_id: character.key,
      asset_type: 'portrait',
      storage_path: storagePath,
      public_url: publicUrl,
      source_url: sourceUrl,
      mime_type: meta.mime_type || 'image/png',
      file_size: meta.file_size || existing?.file_size || null,
      checksum: meta.checksum || existing?.checksum || null,
      source: fallback ? 'GachaBase cached character artwork — portrait fallback' : 'Genshin Impact API — character portrait',
      updated_at: new Date().toISOString()
    };
  });

  if (uploaded.length) {
    const endpoint = `${SUPABASE_URL}/rest/v1/aa_assets?on_conflict=id`;
    for (let offset = 0; offset < uploaded.length; offset += 100) {
      const batch = uploaded.slice(offset, offset + 100);
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          ...supabaseHeaders('application/json'),
          Prefer: 'resolution=merge-duplicates,return=minimal'
        },
        body: JSON.stringify(batch),
        signal: AbortSignal.timeout(60_000)
      });
      if (!response.ok) {
        const detail = await response.text().catch(() => 'не удалось прочитать ответ');
        throw new Error(`Не удалось зарегистрировать портреты в aa_assets: HTTP ${response.status} ${detail.slice(0, 900)}`);
      }
    }
  }
  console.log(`Реестр портретов: ${uploaded.length}/${candidates.length} персонажей, включая ${uploaded.filter(row => row.public_url.startsWith(publicStoragePrefix)).length} изображений в Supabase Storage.`);
  return uploaded;
}

async function uploadGachaBaseCharacterMedia(existingCharacters = {}) {
  const uploaded = {};
  for (const [key, media] of Object.entries(GACHABASE_EXTRA_MEDIA)) {
    const portrait = await uploadToStorage(media.portrait, `characters/${key}-splash.webp`);
    const namecard = await uploadToStorage(media.namecard, `characters/${key}-namecard.webp`);
    if (!portrait || !namecard) {
      throw new Error(`GachaBase media для ${key}: не удалось загрузить портрет и/или фон namecard в Supabase Storage.`);
    }
    uploaded[key] = {
      ...(existingCharacters[key] || {}),
      key,
      name: key,
      image: portrait,
      portrait,
      splashArt: portrait,
      'splash-art': portrait,
      'namecard-background': namecard,
      background: namecard,
      sourceUrl: media.portrait,
      namecardSourceUrl: media.namecard,
      'splash-art-meta': UPLOADED_ASSET_METADATA.get(`characters/${key}-splash.webp`) || {},
      'namecard-background-meta': UPLOADED_ASSET_METADATA.get(`characters/${key}-namecard.webp`) || {}
    };
    console.log(`  GachaBase artwork загружен: ${key} (splash + namecard).`);
  }
  return uploaded;
}

function buildExtraCharacterPlans(materialAssets) {
  return Object.fromEntries(Object.entries(GACHABASE_EXTRA_PLANS).map(([key, plan]) => {
    const materials = plan.materials.map((item) => {
      const asset = materialAssets[item.key] || {};
      return {
        ...item,
        image: asset.image || asset.icon || '',
        nameRu: asset.nameRu || item.nameRu || null,
        rarity: asset.rarity || item.rarity || null
      };
    });
    return [key, {
      source: 'GachaBase calculator · full target',
      character: key,
      level: plan.level,
      characterExp: Number(plan.characterExp) || 0,
      talents: plan.talents,
      mora: plan.mora,
      moraBreakdown: plan.moraBreakdown || null,
      materials,
      note: 'GachaBase full target for level 1→90 and all three talents 1→10.'
    }];
  }));
}

function mergeExtraMaterialMetadata(materialAssets) {
  const merged = { ...(materialAssets || {}) };
  for (const [key, material] of Object.entries(GACHABASE_EXTRA_MATERIALS)) {
    const existing = merged[key] || {};
    merged[key] = {
      ...existing,
      ...material,
      key,
      image: existing.image || existing.icon || '',
      icon: existing.icon || existing.image || ''
    };
  }
  return merged;
}

const ALLOWED_EXTERNAL_MATERIAL_ICON_URLS = new Set([
  'https://kaption.one/img/characters/genshin/material/UI_ItemIcon_113095.webp'
]);

function parsedMaterialExtension(sourceUrl) {
  try {
    const extension = new URL(sourceUrl).pathname.split('.').pop().toLowerCase();
    return ['png', 'webp', 'jpg', 'jpeg'].includes(extension) ? extension : 'webp';
  } catch {
    return 'webp';
  }
}

function approvedMaterialSourceUrl(value) {
  const gachaBase = gachaBaseAssetUrl(value);
  if (gachaBase) return gachaBase;
  try {
    const parsed = new URL(String(value || ''));
    return ALLOWED_EXTERNAL_MATERIAL_ICON_URLS.has(parsed.href) ? parsed.href : '';
  } catch {
    return '';
  }
}

function gachaBaseAssetUrl(value) {
  try {
    const parsed = new URL(String(value || ''), GACHABASE_BASE);
    if (parsed.protocol !== 'https:' ||
        !(parsed.hostname === 'gachabase.net' || parsed.hostname.endsWith('.gachabase.net'))) return '';
    const candidates = [parsed];
    const nested = parsed.searchParams.get('url') || parsed.searchParams.get('src') || parsed.searchParams.get('path');
    if (nested) {
      try { candidates.unshift(new URL(decodeURIComponent(nested), parsed.origin)); }
      catch { candidates.unshift(new URL(nested, parsed.origin)); }
    }
    const asset = candidates.find((candidate) =>
      candidate.protocol === 'https:' &&
      candidate.hostname === 'i.gachabase.net' &&
      /\/plain\/gi\/assets\//i.test(candidate.pathname)
    );
    return asset ? asset.toString() : '';
  } catch { return ''; }
}

function pageMaterialImageFromRow(row, material) {
  if (!row || row.className === 'network-image') return null;
  const wanted = slug(material.name || material.key);
  if (!wanted) return null;
  const primary = slug([row.alt, row.text].filter(Boolean).join(' '));
  const contextRows = (row.context || []).map((value) => slug(value)).filter(Boolean);
  const contextIndex = contextRows.findIndex((value) => value.includes(wanted));
  const primaryMatch = primary.includes(wanted);
  if (!primaryMatch && contextIndex < 0) return null;
  const candidates = [
    ...(row.sources || []),
    ...String(row.srcset || '').split(',').map((part) => part.trim().split(/\s+/)[0]),
    row.src,
    row.href
  ].filter(Boolean);
  const imageUrl = candidates.map(gachaBaseAssetUrl).find(Boolean);
  if (!imageUrl) return null;
  const score =
    (primaryMatch ? 100 : 0) +
    (contextIndex >= 0 ? Math.max(0, 50 - contextIndex * 10) : 0) +
    (gachaBaseAssetUrl(row.href) ? 80 : 0) +
    (row.width && row.height ? 10 - Math.min(10, Math.abs(row.width - row.height) / Math.max(row.width, row.height) * 10) : 0);
  return { imageUrl, score, source: row.href || row.src, alt: row.alt || '', text: row.text || '' };
}

function findMaterialImageOnCharacterPage(pageMedia, material) {
  const links = (pageMedia?.imageLinks || []).map((link) => {
    const text = slug(String(link.text || '').replace(/^image\s*[:：]?\s*/i, ''));
    const wanted = slug(material.name || material.key);
    if (!wanted || !text || !(text === wanted || text.includes(wanted))) return null;
    const imageUrl = [link.href, ...(link.imageSources || [])].map(gachaBaseAssetUrl).find(Boolean);
    return imageUrl ? { imageUrl, score: 1000, source: link.href, text: link.text || '' } : null;
  }).filter(Boolean);
  const rows = (pageMedia?.images || [])
    .map((row) => pageMaterialImageFromRow(row, material))
    .filter(Boolean);
  return [...links, ...rows].sort((a, b) => b.score - a.score)[0]?.imageUrl || '';
}

async function collectExtraCharacterPageMedia() {
  let chromium;
  try {
    ({ chromium } = await import('playwright'));
  } catch (error) {
    throw new Error(`Playwright необходим для сбора материалов с beta-страниц персонажей: ${error.message}`);
  }
  let browser;
  try {
    browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
    const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 });
    page.setDefaultNavigationTimeout(75_000);
    page.setDefaultTimeout(25_000);
    const mediaByCharacter = {};
    for (const [key, url] of Object.entries(GACHABASE_EXTRA_CHARACTER_PAGES)) {
      console.log(`  Читаю калькулятор материалов GachaBase: ${key}…`);
      mediaByCharacter[key] = await collectPageMedia(page, url);
      const media = mediaByCharacter[key];
      console.log(`  ${key}: найдено DOM-изображений ${media.images?.length || 0}, подписанных image-ссылок ${media.imageLinks?.length || 0}.`);
    }
    return mediaByCharacter;
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
}

async function uploadExtraMaterialIcons(materialAssets) {
  const storagePrefix = `${SUPABASE_URL}/storage/v1/object/public/${STORAGE_BUCKET}/`;
  const needsPageMedia = Object.entries(GACHABASE_EXTRA_MATERIAL_MEDIA).some(([key, media]) => {
    const currentAsset = materialAssets[key] || {};
    const existingUrl = currentAsset.image || currentAsset.icon || '';
    return !(typeof existingUrl === 'string' && existingUrl.startsWith(storagePrefix)) &&
      !media.imageUrl && Boolean(media.characterKey);
  });
  const pageMedia = needsPageMedia ? await collectExtraCharacterPageMedia() : {};
  let uploaded = 0;
  const unresolved = [];
  for (const [key, media] of Object.entries(GACHABASE_EXTRA_MATERIAL_MEDIA)) {
    const currentAsset = materialAssets[key] || {};
    const existingUrl = currentAsset.image || currentAsset.icon || '';
    if (typeof existingUrl === 'string' && existingUrl.startsWith(storagePrefix)) continue;
    const material = GACHABASE_EXTRA_MATERIALS[key];
    if (!material) {
      unresolved.push(key);
      continue;
    }
    let sourceUrl = media.imageUrl || '';
    if (!sourceUrl && media.characterKey) {
      sourceUrl = findMaterialImageOnCharacterPage(pageMedia[media.characterKey], material);
    }
    // A requested material may appear on more than one of the four pages.
    if (!sourceUrl) {
      for (const detail of Object.values(pageMedia)) {
        sourceUrl = findMaterialImageOnCharacterPage(detail, material);
        if (sourceUrl) break;
      }
    }
    if (!sourceUrl) {
      unresolved.push(key);
      console.warn(`  Не удалось сопоставить иконку ${material.name} ни на одной beta-странице персонажа.`);
      continue;
    }
    sourceUrl = approvedMaterialSourceUrl(sourceUrl);
    if (!sourceUrl) {
      unresolved.push(key);
      console.warn(`  Пропущен неожиданный URL иконки ${material.name}: ${sourceUrl}`);
      continue;
    }
    const storageExtension = parsedMaterialExtension(sourceUrl);
    const storagePath = `materials/${key}.${storageExtension}`;
    const publicUrl = await uploadToStorage(sourceUrl, storagePath);
    if (!publicUrl) {
      unresolved.push(key);
      continue;
    }
    const metadata = UPLOADED_ASSET_METADATA.get(storagePath) || {};
    materialAssets[key] = {
      ...currentAsset,
      ...material,
      key,
      image: publicUrl,
      icon: publicUrl,
      sourceUrl,
      ...metadata
    };
    uploaded += 1;
    console.log(`  Иконка материала GachaBase загружена: ${material.name} → ${storagePath}`);
  }
  console.log(`GachaBase: загружено ${uploaded} новых иконок материалов из ${Object.keys(GACHABASE_EXTRA_MATERIAL_MEDIA).length} проверяемых.`);
  if (unresolved.length) throw new Error(`Не удалось получить иконки материалов: ${unresolved.join(', ')}.`);
  return uploaded;
}

async function collectPageMedia(page, url) {
  // Дополнительно фиксируем сетевые ответы image/*: часть ресурсов GachaBase
  // не имеет <img src>, потому что сайт использует lazy-load и CSS background.
  const networkImages = [];
  const onResponse = (response) => {
    try {
      const headers = response.headers();
      const contentType = String(headers['content-type'] || '').toLowerCase();
      const request = response.request();
      if (!contentType.startsWith('image/') || request.resourceType() !== 'image') return;
      const src = response.url();
      const parsed = new URL(src);
      if (parsed.protocol !== 'https:' || !(parsed.hostname === 'gachabase.net' || parsed.hostname.endsWith('.gachabase.net'))) return;
      const imageBytes = Number(headers['content-length']) || 512;
      networkImages.push({
        src, srcset: '', alt: '', width: 512, height: Math.max(1, Math.min(imageBytes, 4096)), imageBytes,
        href: page.url(), text: '', context: [src],
        className: 'network-image', rarity: null, calculator: false
      });
    } catch { /* Не каждый сетевой ответ является изображением сайта. */ }
  };
  page.on('response', onResponse);

  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 75_000 });
    // Не ориентируемся только на длину текста: навигация сама по себе длинная,
    // тогда как каталог ещё может показывать Loading... и не иметь карточек.
    await page.waitForFunction(() => {
      const text = document.body?.innerText || '';
      const images = document.querySelectorAll('img, picture source, [style*="background"]').length;
      const stillLoading = /loading\.\.\./i.test(text);
      return (!stillLoading && (images >= 8 || text.length > 900)) || images >= 30;
    }, null, { timeout: 45_000 }).catch(() => {});
    await page.waitForTimeout(3_500);

    await page.evaluate(async () => {
      const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const step = Math.max(420, Math.floor(window.innerHeight * 0.68));
      let y = 0;
      let stableRounds = 0;
      let previousHeight = 0;
      for (let round = 0; round < 80 && stableRounds < 3; round += 1) {
        window.scrollTo(0, y);
        await wait(230);
        const currentHeight = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
        if (currentHeight === previousHeight && y + step >= currentHeight) stableRounds += 1;
        else stableRounds = 0;
        previousHeight = currentHeight;
        if (y + step >= currentHeight && stableRounds >= 2) break;
        y += step;
      }
      window.scrollTo(0, 0);
      await wait(700);
      // Даём загруженным изображениям завершить декодирование.
      await Promise.all(Array.from(document.images).map((img) => img.decode?.().catch(() => null)));
    });

    const result = await page.evaluate(() => {
      const absolute = (value) => {
        try { return new URL(value, location.href).href; } catch { return ''; }
      };
      const backgroundUrl = (value) => {
        const match = String(value || '').match(/url\(["']?(.*?)["']?\)/i);
        return match ? absolute(match[1]) : '';
      };
      const materialHeading = Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,div,p,span'))
        .find((node) => /^(materials required|необходимые материалы|материалы для возвышения|материалы для прокачки)$/i.test((node.innerText || '').trim()) && node.children.length < 5);
      let materialRoot = materialHeading?.parentElement || null;
      for (let depth = 0; materialRoot && depth < 6; depth += 1) {
        if (materialRoot.querySelectorAll('img').length >= 5) break;
        materialRoot = materialRoot.parentElement;
      }
      const readDataContext = (node) => {
        const values = [];
        if (!node?.getAttribute) return values;
        for (const attr of Array.from(node.attributes || [])) {
          if (/^(data-|aria-label$|title$)/i.test(attr.name)) values.push(`${attr.name}=${attr.value}`);
        }
        return values;
      };
      const imageRows = Array.from(document.images).map((img) => {
        const anchor = img.closest('a[href]');
        const parent = img.closest('article, li, [class*="card"], [class*="item"], [class*="entry"]') || anchor || img.parentElement;
        const candidates = [
          img.getAttribute('data-full'), img.getAttribute('data-original'),
          img.getAttribute('data-lazy-src'), img.getAttribute('data-src'),
          img.getAttribute('data-url'), img.currentSrc, img.getAttribute('src')
        ].filter((value) => value && !/^data:image\//i.test(value));
        let node = img.parentElement;
        const context = [];
        for (let level = 0; node && level < 5; level += 1, node = node.parentElement) {
          const text = (node.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 220);
          if (text && !context.includes(text)) context.push(text);
          context.push(...readDataContext(node));
        }
        const pictureSources = Array.from(img.closest('picture')?.querySelectorAll('source') || [])
          .map((source) => source.getAttribute('data-srcset') || source.getAttribute('srcset') || '')
          .filter(Boolean);
        const sourceSets = [img.getAttribute('data-srcset'), img.getAttribute('srcset'), ...pictureSources].filter(Boolean).join(',');
        return {
          src: candidates[0] || '',
          srcset: sourceSets,
          alt: [img.alt, img.title, img.getAttribute('aria-label')].filter(Boolean).join(' '),
          width: img.naturalWidth || img.width || 0,
          height: img.naturalHeight || img.height || 0,
          href: anchor ? anchor.href : '',
          text: (parent?.innerText || anchor?.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 220),
          context,
          className: String(parent?.className || ''),
          rarity: (() => {
            let current = img;
            for (let depth = 0; current && depth < 8; depth += 1, current = current.parentElement) {
              const data = Number(current.getAttribute?.('data-rarity') || current.getAttribute?.('data-stars') || current.dataset?.rarity || current.dataset?.stars || 0);
              if (data >= 1 && data <= 5) return data;
              const classes = String(current.className || '');
              const match = classes.match(/(?:rarity|star|rank)[-_]?(\d)/i);
              if (match && Number(match[1]) >= 1 && Number(match[1]) <= 5) return Number(match[1]);
            }
            return null;
          })(),
          calculator: Boolean(materialRoot && materialRoot.contains(img))
        };
      }).filter((row) => row.src || row.srcset);

      // Некоторые карточки используют CSS background-image вместо <img>.
      const backgroundRows = Array.from(document.querySelectorAll('[style*="background"]')).map((node) => {
        const style = getComputedStyle(node);
        const src = backgroundUrl(style.backgroundImage);
        if (!src) return null;
        const anchor = node.closest('a[href]');
        const parent = node.closest('article, li, [class*="card"], [class*="item"], [class*="entry"]') || anchor || node.parentElement;
        return {
          src, srcset: '', alt: node.getAttribute('aria-label') || node.getAttribute('title') || '',
          width: node.clientWidth || 0, height: node.clientHeight || 0,
          href: anchor ? anchor.href : '',
          text: (parent?.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 220),
          context: readDataContext(parent), className: String(parent?.className || ''), rarity: null
        };
      }).filter(Boolean);

      const meta = {};
      document.querySelectorAll('meta[property="og:image"],meta[name="twitter:image"]').forEach((tag) => {
        if (tag.content) meta[tag.getAttribute('property') || tag.getAttribute('name')] = absolute(tag.content);
      });
      const ogImage = meta['og:image'] || meta['twitter:image'];
      if (ogImage) imageRows.push({ src: ogImage, srcset: '', alt: document.title, width: 1200, height: 1600, href: location.href, text: document.title, context: [document.title], className: 'og-image', rarity: null, calculator: false });
      return {
        title: document.title,
        headings: Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,h6')).map((node) => ({ level: Number(node.tagName.slice(1)), text: (node.innerText || '').trim() })).filter((item) => item.text),
        bodyText: (document.body?.innerText || '').slice(0, 120_000),
        images: [...imageRows, ...backgroundRows],
        imageLinks: Array.from(document.querySelectorAll('a[href]')).map((anchor) => ({
          href: absolute(anchor.href),
          text: (anchor.innerText || anchor.textContent || '').replace(/\s+/g, ' ').trim(),
          imageSources: Array.from(anchor.querySelectorAll('img')).map((img) =>
            absolute(img.currentSrc || img.getAttribute('data-src') || img.getAttribute('src') || '')
          ).filter(Boolean)
        })).filter((link) => /\bimage\s*[:：]/i.test(link.text) || /i\.gachabase\.net\/.*\/plain\/gi\/assets\//i.test(link.href)),
        meta
      };
    });

    // Сетевые image/* добавляем как резерв: в Next.js/ленивых карточках DOM может
    // содержать только placeholder, а фактический URL виден в запросах браузера.
    const unique = new Set((result.images || []).map((row) => row.src).filter(Boolean));
    for (const row of networkImages) {
      if (!unique.has(row.src)) {
        result.images.push(row);
        unique.add(row.src);
      }
    }
    console.log(`  GachaBase media ${new URL(url).pathname}: DOM ${result.images.length - networkImages.length}, network ${networkImages.length}, text ${result.bodyText.length} chars.`);
    return result;
  } catch (error) {
    console.warn(`  GachaBase страница недоступна ${url}: ${error.message}`);
    return { title: '', bodyText: '', images: networkImages, imageLinks: [], meta: {} };
  } finally {
    page.off('response', onResponse);
  }
}

function imageUrlFromRow(row) {
  // Выбираем самое крупное разрешение из srcset, а не первый thumbnail,
  // который часто отдаётся в DOM для компактной плитки каталога.
  const srcsetCandidates = String(row.srcset || '').split(',').map((part) => {
    const bits = part.trim().split(/\s+/);
    const descriptor = bits[1] || '';
    const score = descriptor.endsWith('w') ? Number.parseInt(descriptor, 10) : descriptor.endsWith('x') ? Number.parseFloat(descriptor) * 1000 : 0;
    return { url: bits[0], score: Number.isFinite(score) ? score : 0 };
  }).filter((item) => item.url).sort((a, b) => b.score - a.score).map((item) => item.url);
  const candidates = [...(row.sources || []), ...srcsetCandidates, row.src].filter(Boolean);
  for (const candidate of candidates) {
    const url = absoluteUrl(candidate, GACHABASE_BASE);
    try {
      const parsed = new URL(url);
      const hostAllowed = parsed.hostname === 'gachabase.net' || parsed.hostname.endsWith('.gachabase.net');
      if (parsed.protocol === 'https:' && hostAllowed && !/\.(?:svg|gif)(?:\?|$)/i.test(parsed.pathname)) return url;
    } catch { /* Перебираем следующий srcset. */ }
  }
  return '';
}

// Сопоставляет URL одинаковых изображений даже если GachaBase отдаёт их через
// Next/Image (/_next/image?url=...), где pathname у всех картинок одинаковый.
function imageIdentity(value) {
  try {
    const parsed = new URL(value, GACHABASE_BASE);
    const nested = parsed.searchParams.get('url') || parsed.searchParams.get('src') || parsed.searchParams.get('path');
    if (nested) {
      try {
        const inner = new URL(decodeURIComponent(nested), parsed.origin);
        return decodeURIComponent(inner.pathname).replace(/\/+$/, '').toLowerCase();
      } catch {
        return decodeURIComponent(nested).split('?')[0].replace(/\/+$/, '').toLowerCase();
      }
    }
    return decodeURIComponent(parsed.pathname).replace(/\/+$/, '').toLowerCase();
  } catch { return String(value || '').split('?')[0].toLowerCase(); }
}

function quantityFromRow(row, materialName = '') {
  const primary = [row.text, row.alt].filter(Boolean).map((text) => String(text).replace(/\s+/g, ' ').trim());
  const contexts = (row.context || []).filter(Boolean).map((text) => String(text).replace(/\s+/g, ' ').trim());
  const nameToken = slug(materialName);
  const relatedContexts = contexts.filter((text) => {
    const normalized = slug(text);
    return nameToken && normalized.includes(nameToken);
  });
  const texts = [...primary, ...relatedContexts];
  // В первую очередь используем явную запись количества рядом с иконкой.
  for (const text of texts) {
    const matches = [...text.matchAll(/[×xх]\s*(\d{1,3}(?:[ ,. ]\d{3})*|\d{1,6})/gi)];
    if (matches.length) {
      const value = Number(matches[matches.length - 1][1].replace(/[ ,.]/g, ''));
      if (value > 0 && value <= 10_000_000) return value;
    }
  }
  // Запасной вариант допустим только для ближайшей карточки внутри блока калькулятора.
  if (row.calculator) {
    const text = primary[0] || '';
    if (!/\b(?:lv|level|уровень)\b|\d+\s*\/\s*\d+/i.test(text)) {
      const match = text.match(/(?:^|\s)(\d{1,6})\s*$/);
      if (match) {
        const value = Number(match[1]);
        if (value > 0 && value <= 10_000_000) return value;
      }
    }
  }
  return 0;
}

function extractGachaBaseCharacterDetails(media, character) {
  const body = String(media.bodyText || '');
  const readNumber = (label) => {
    const match = body.match(new RegExp(`${label}\\s+([\\d,]+)`, 'i'));
    return match ? Number(match[1].replace(/,/g, '')) : null;
  };
  const profile = body.match(/([1-5])\s*Star\s+(Sword|Claymore|Polearm|Bow|Catalyst)\s+(Anemo|Cryo|Dendro|Electro|Geo|Hydro|Pyro)/i);
  const hp = readNumber('Base HP');
  const atk = readNumber('Base ATK');
  const def = readNumber('Base DEF');
  const ascension = body.match(/(CRIT DMG|CRIT Rate|ATK|HP|DEF|Energy Recharge|Elemental Mastery)\s+([\d.]+)%/i);
  const baseStats = hp && atk && def ? {
    hp, atk, def,
    ascensionStat: ascension ? ({ 'CRIT DMG': 'Крит. урон', 'CRIT Rate': 'Шанс крит. попадания', 'ATK': 'Сила атаки', 'HP': 'Здоровье', 'DEF': 'Защита', 'Energy Recharge': 'Восстановление энергии', 'Elemental Mastery': 'Мастерство стихий' }[ascension[1]] || ascension[1]) : character.baseStats?.ascensionStat || null,
    ascensionValue: ascension ? `${ascension[2].replace('.', ',')}%` : character.baseStats?.ascensionValue || null
  } : null;
  const headings = media.headings || [];
  const titleIndex = headings.findIndex((item) => item.level <= 2 && item.text === character.name);
  const titleCandidate = titleIndex >= 0 ? headings.slice(titleIndex + 1).find((item) => item.level <= 2 && !/^(stats|talents|materials calculator|materials required|voice lines|story|constellations)$/i.test(item.text))?.text : '';
  const lines = body.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const lineAfter = (label) => {
    const index = lines.findIndex((line) => line.toLowerCase() === label.toLowerCase());
    return index >= 0 ? (lines[index + 1] || null) : null;
  };
  const descriptionIndex = lines.findIndex((line) => /^(character details|description)$/i.test(line));
  const description = descriptionIndex >= 0 ? lines.slice(descriptionIndex + 1, descriptionIndex + 5).filter((line) => line.length > 30).join(' ').slice(0, 700) : null;
  const birthday = body.match(/Birthday\s+([^\n]+)/i)?.[1]?.trim() || null;
  const constellation = body.match(/Constellation\s+([^\n]+)/i)?.[1]?.trim() || null;
  const affiliation = body.match(/Affiliation\s+([^\n]+)/i)?.[1]?.trim() || null;
  const detail = {
    key: character.key,
    dataStatus: 'gachabase',
    gachabaseRevision: (body.match(/v?([0-9]+\.[0-9]+\.[0-9]+)/i) || [])[1] || character.gachabaseRevision,
    vision: profile?.[3] || character.vision || null,
    weapon: profile?.[2] || character.weapon || null,
    rarity: profile ? Number(profile[1]) : character.rarity || null,
    title: titleCandidate || character.title || null,
    baseStats: baseStats || character.baseStats || null,
    birthday,
    constellation,
    affiliation,
    description: description || character.description || null,
    sourceUrl: character.gachabaseUrl
  };
  return detail;
}

function searchableText(row) {
  // Ищем имя персонажа сразу во всех доступных атрибутах карточки и её ссылки.
  // GachaBase часто использует пустой alt у изображения, но slug находится в href.
  return [
    row?.alt,
    row?.title,
    row?.text,
    row?.href,
    row?.src,
    row?.url,
    // Не используем весь текст страницы: у соседних карточек общий ancestor
    // может содержать имена нескольких персонажей и приводить к чужим портретам.
    ...(Array.isArray(row?.context) ? row.context.slice(0, 2) : [])
  ].filter(Boolean).join(' ').toLowerCase();
}

function characterImageMatch(row, character) {
  const haystack = searchableText(row);
  if (!haystack) return false;
  const terms = [character.key, character.name, character.apiName, character.nameRu, character.aliasRu, character.gachabaseId]
    .map((value) => slug(value)).filter((value) => value && value.length >= 3);
  return terms.some((term) => haystack.includes(term));
}

function chooseCharacterArtwork(media, character) {
  const candidates = (media.images || []).map((row) => ({ ...row, url: imageUrlFromRow(row) }))
    .filter((row) => row.url && ((row.width || 0) >= 96 || (row.height || 0) >= 96));
  const relevant = candidates.filter((row) => {
    if (!characterImageMatch(row, character)) return false;
    if (row.className === 'og-image') {
      const imageUrl = String(row.url || '').toLowerCase();
      const terms = [character.key, character.name, character.apiName, character.gachabaseId].map((value) => slug(value)).filter(Boolean);
      return terms.some((term) => imageUrl.includes(term));
    }
    return true;
  });
  // Сначала берём реальные DOM-карточки: сетевые ответы — резерв на случай,
  // когда сайт скрывает <img> за lazy-load. Это исключает выбор фонового
  // спрайта или аватара вместо портрета персонажа.
  const domRelevant = relevant.filter((row) => row.className !== 'network-image');
  const pool = domRelevant.length ? domRelevant : relevant.filter((row) => {
    const url = String(row.url || row.src || '').toLowerCase();
    const id = String(character.gachabaseId || '');
    const terms = [character.key, character.name, character.apiName, id].map((value) => slug(value)).filter(Boolean);
    return terms.some((term) => url.includes(term));
  });
  pool.sort((a, b) => {
    const score = (row) => {
      const area = row.className === 'network-image'
        ? Math.max(1, Number(row.imageBytes) || 512) * 100
        : Math.max(1, (row.width || 1) * (row.height || 1));
      const ratio = (row.width || 1) / Math.max(1, row.height || 1);
      const portraitBias = ratio > 1.8 ? 0.58 : ratio > 1.35 ? 0.82 : 1;
      return area * portraitBias;
    };
    return score(b) - score(a);
  });
  return pool[0]?.url || '';
}

function materialRowRarity(row) {
  if (row.rarity >= 1 && row.rarity <= 5) return row.rarity;
  const classes = String(row.className || '').toLowerCase();
  const text = `${row.alt || ''} ${row.text || ''} ${classes}`;
  const match = classes.match(/(?:rarity|star|rank)[-_]?(\d)/i) || text.match(/([1-5])\s*(?:star|★)/i);
  return match ? Number(match[1]) : null;
}

function cleanMaterialName(value) {
  return String(value || '').replace(/\s+/g, ' ').trim()
    .replace(/\s*[×xх]\s*\d[\d ,.]*$/i, '')
    .replace(/\s+\d[\d ,.]*$/, '')
    .replace(/\s+(?:rarity|редкость)\s*[1-5]$/i, '')
    .trim();
}

function buildMaterialAssets(englishMedia, russianMedia, detailMediaList = []) {
  const englishPages = Array.isArray(englishMedia) ? englishMedia : [englishMedia];
  const russianRows = russianMedia.images || [];
  const ruByHref = new Map();
  const ruByImage = new Map();
  const rarityByImage = new Map();

  for (const row of russianRows) {
    const image = imageUrlFromRow(row);
    let path = '';
    try { path = row.href ? new URL(row.href).pathname : ''; } catch { /* пропускаем */ }
    const nameRu = cleanMaterialName(row.text || row.alt || '');
    if (path && nameRu) ruByHref.set(path, nameRu);
    if (image && nameRu) ruByImage.set(imageIdentity(image), nameRu);
  }

  // Страницы фильтрации GachaBase r:1…r:5 дают достоверную редкость,
  // даже когда сама карточка предмета не содержит data-rarity в DOM.
  for (const page of englishPages) {
    const pageRarity = Number(page.rarity) || null;
    if (!pageRarity) continue;
    for (const row of page.images || []) {
      const image = imageUrlFromRow(row);
      if (image) rarityByImage.set(imageIdentity(image), pageRarity);
    }
  }

  const allRows = [
    ...englishPages.flatMap((page) => page.images || []),
    ...detailMediaList.flatMap((media) => media.images || [])
  ];
  const map = {};
  for (const row of allRows) {
    const image = imageUrlFromRow(row);
    if (!image || row.className === 'network-image') continue;
    const candidates = [row.text, row.alt, ...(row.context || [])]
      .map((value) => cleanMaterialName(value)).filter(Boolean);
    const rawName = candidates.find((value) => value.length >= 3 && value.length <= 95 &&
      !/^(?:image|item|material|upgrade material|иконка|предмет|материал)(?:\s|$)/i.test(value) && !/^\d+$/.test(value));
    if (!rawName) continue;
    let hrefPath = '';
    try { hrefPath = row.href ? new URL(row.href).pathname : ''; } catch { /* пропускаем */ }
    const identity = imageIdentity(image);
    const ruMatch = (hrefPath && ruByHref.get(hrefPath)) || ruByImage.get(identity) || null;
    const key = slug(rawName);
    if (!key || key.length < 2) continue;
    const previous = map[key] || map[rawName] || {};
    const entry = {
      ...previous,
      key,
      name: rawName,
      nameEn: rawName,
      nameRu: ruMatch && ruMatch !== rawName ? ruMatch : previous.nameRu || null,
      image,
      icon: image,
      rarity: materialRowRarity(row) || rarityByImage.get(identity) || previous.rarity || null,
      sourceUrl: image
    };
    map[key] = entry;
    map[rawName] = entry;
  }
  return map;
}

function classifyMaterial(name) {
  const value = String(name || '').toLowerCase();
  if (/^mora$/.test(value)) return 'mora';
  if (/hero.?s wit|adventurer.?s experience|wanderer.?s advice|character experience/.test(value)) return 'character-experience';
  if (/teachings of|guide to|philosophies of|crown of insight/.test(value)) return 'talent-book';
  if (/shivada jade|agnidus agate|varunada lazurite|vajrada amethyst|vayuda turquoise|prithiva topaz|nagadus emerald|sliver|fragment|chunk|gemstone/.test(value)) return 'character-ascension';
  if (/weekly|trounce|lightless|mudra|tusk|solvent|dream/.test(value)) return 'talent-boss';
  if (/mask|scroll|insignia|nectar|slime condensate|spectral|handguard|arrowhead|whopperflower|samachurl/.test(value)) return 'common-ascension';
  return 'other';
}

function extractCharacterPlan(detailMedia, materialAssets, character) {
  // Материалы в калькуляторе GachaBase могут рендериться вне ближайшего контейнера
  // заголовка; поэтому сверяем все изображения, но учитываем только иконки,
  // совпавшие с каталогом upgrade-materials, и строки с явным количеством.
  const rows = detailMedia.images || [];
  const byImage = new Map();
  for (const asset of Object.values(materialAssets || {})) {
    if (!asset || !asset.image || !asset.name) continue;
    byImage.set(imageIdentity(asset.sourceUrl || asset.image), asset);
  }
  const materialMap = new Map();
  for (const row of rows) {
    const image = imageUrlFromRow(row);
    if (!image || row.className === 'network-image') continue;
    let asset = byImage.get(imageIdentity(image)) || null;
    if (!asset) {
      const text = slug([row.alt, row.text, ...(row.context || [])].join(' '));
      asset = Object.values(materialAssets || {}).find((candidate) => {
        if (!candidate?.name) return false;
        const aliases = [candidate.name, candidate.nameEn, candidate.nameRu, candidate.key].map(slug).filter(Boolean);
        return aliases.some((alias) => alias.length >= 5 && text.includes(alias));
      }) || null;
    }
    if (!asset) continue;
    const quantity = quantityFromRow(row, asset.name);
    if (!quantity) continue;
    const key = asset.key || slug(asset.name);
    if (!materialMap.has(key)) {
      materialMap.set(key, {
        key, name: asset.name, nameRu: asset.nameRu || null,
        image: asset.image, rarity: asset.rarity || null,
        quantity, category: classifyMaterial(asset.name)
      });
    } else {
      // Если один ресурс встречается в нескольких подразделах (прорыв/таланты),
      // складываем значения, а не теряем повторное использование.
      materialMap.get(key).quantity += quantity;
    }
  }
  const materials = [...materialMap.values()];
  // Не выдаём частично распознанный DOM за полный рецепт прокачки.
  if (materials.length < 8) return null;
  const body = String(detailMedia.bodyText || '');
  const moraBlock = body.match(/(?:materials required|необходимые материалы)[\s\S]{0,300}?([\d, ]{5,})/i)?.[1] || '';
  const firstMoraNumber = moraBlock.match(/\d{1,3}(?:,\d{3})+|\d{5,}/)?.[0] || '';
  const mora = Number(firstMoraNumber.replace(/\D/g, '')) || Number(character.materialTotals?.[0]) || 0;
  if (!mora) return null;
  return {
    source: 'GachaBase calculator',
    character: character.key,
    level: { from: 1, to: 90 },
    talents: { normal: 10, skill: 10, burst: 10 },
    mora,
    materials,
    note: 'Снимок штатного калькулятора GachaBase: уровень 1→90 и три таланта 1→10. Это полный суммарный план, не отдельные этапы.'
  };
}

async function mapLimit(items, limit, handler) {
  const result = new Array(items.length);
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor++;
      result[index] = await handler(items[index], index);
    }
  });
  await Promise.all(workers);
  return result;
}

async function scrapeGachaBaseAssets(characters = []) {
  const empty = { characters: {}, materials: {}, characterPlans: {}, characterDetails: {}, source: 'GachaBase 7.3.50', syncedAt: new Date().toISOString() };
  let chromium;
  try {
    ({ chromium } = await import('playwright'));
  } catch {
    console.warn('Playwright недоступен: пропускаю сбор изображений GachaBase. Текущий медиакаталог будет сохранён.');
    return empty;
  }

  let browser;
  try {
    browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
    page.setDefaultNavigationTimeout(75_000);
    page.setDefaultTimeout(20_000);

    console.log('Собираю изображения персонажей из полного каталога GachaBase…');
    const characterList = await collectPageMedia(page, `${GACHABASE_BASE}/characters/beta?lang=en`);
    const imageRows = {};
    const roster = characters.length ? characters : GACHABASE_EXTRA_CHARACTERS;
    for (const character of roster) {
      const match = chooseCharacterArtwork(characterList, character);
      if (match) imageRows[character.key] = { original: match, name: character.name };
    }

    // Для четырёх дополнительных персонажей открываем также карточки деталей:
    // там GachaBase содержит крупный портрет, который может отсутствовать в сетке каталога.
    const detailMediaList = [];
    const characterDetails = {};
    for (const character of GACHABASE_EXTRA_CHARACTERS) {
      const detailUrl = new URL(character.gachabaseUrl);
      detailUrl.searchParams.set('lang', 'en'); // подпись калькулятора стабильна для парсера
      const detailMedia = await collectPageMedia(page, detailUrl.toString());
      detailMediaList.push(detailMedia);
      characterDetails[character.key] = extractGachaBaseCharacterDetails(detailMedia, character);
      const detailCandidate = chooseCharacterArtwork(detailMedia, character);
      if (detailCandidate) imageRows[character.key] = { original: detailCandidate, name: character.name };
    }

    const characterEntries = Object.entries(imageRows);
    const uploadedCharacters = await mapLimit(characterEntries, 5, async ([key, item]) => {
      const ext = (new URL(item.original).pathname.match(/\.(png|jpe?g|webp|avif)$/i)?.[1] || 'webp').toLowerCase().replace('jpeg','jpg');
      const stored = await uploadToStorage(item.original, `characters/${key}.${ext}`);
      console.log(`  Изображение персонажа: ${item.name}`);
      return stored ? [key, { image: stored, portrait: stored, sourceUrl: item.original, name: item.name }] : null;
    });
    const rawCharacters = Object.fromEntries(uploadedCharacters.filter(Boolean));

    console.log('Собираю иконки материалов и русские названия из GachaBase…');
    const materialInventoryBase = `${GACHABASE_BASE}/inventory/upgrade-materials/beta`;
    const materialEnPages = [await collectPageMedia(page, `${materialInventoryBase}?lang=en`)];
    // Фильтры редкости в GachaBase дают прямую связь предмета с его цветовой рамкой.
    for (const rarity of [1, 2, 3, 4, 5]) {
      const rarityPage = await collectPageMedia(page, `${materialInventoryBase}?filter=r%3A${rarity}&lang=en`);
      rarityPage.rarity = rarity;
      materialEnPages.push(rarityPage);
    }
    const materialRu = await collectPageMedia(page, `${materialInventoryBase}?lang=ru`);
    const rawMaterials = buildMaterialAssets(materialEnPages, materialRu, detailMediaList);
    const materialEntries = Object.entries(rawMaterials).filter(([key, asset]) => key === asset.key).slice(0, 500);
    const storedMaterials = await mapLimit(materialEntries, 6, async ([key, asset]) => {
      const ext = (new URL(asset.image).pathname.match(/\.(png|jpe?g|webp|avif)$/i)?.[1] || 'webp').toLowerCase().replace('jpeg','jpg');
      const stored = await uploadToStorage(asset.image, `materials/${key}.${ext}`);
      return stored ? [key, { ...asset, image: stored, icon: stored }] : null;
    });
    const completedMaterials = {};
    for (const [key, asset] of storedMaterials.filter(Boolean)) {
      completedMaterials[key] = asset;
      if (asset.name) completedMaterials[asset.name] = asset;
    }
    const characterPlans = {};
    for (let index = 0; index < GACHABASE_EXTRA_CHARACTERS.length; index += 1) {
      const character = GACHABASE_EXTRA_CHARACTERS[index];
      const detailMedia = detailMediaList[index];
      const plan = extractCharacterPlan(detailMedia, rawMaterials, character);
      if (plan) {
        // Подставляем уже кешированные публичные URL материалов в рецепт.
        plan.materials = plan.materials.map((item) => {
          const stored = completedMaterials[item.key] || completedMaterials[item.name];
          return { ...item, image: stored?.image || '', nameRu: stored?.nameRu || item.nameRu, rarity: stored?.rarity || item.rarity };
        });
        characterPlans[character.key] = plan;
        console.log(`  Калькулятор GachaBase распознан: ${character.name}, ${plan.materials.length} материалов.`);
      } else {
        console.warn(`  Не удалось полностью распознать калькулятор материалов: ${character.name}. Числовые итоги не будут подменять названия предметов.`);
      }
    }
    const uniqueMaterialCount = Object.entries(completedMaterials).filter(([key, asset]) => asset && key === asset.key).length;
    console.log(`GachaBase: кешировано ${Object.keys(rawCharacters).length} портретов персонажей и ${uniqueMaterialCount} уникальных иконок материалов.`);
    return {
      characters: rawCharacters,
      materials: completedMaterials,
      characterPlans,
      characterDetails,
      source: 'GachaBase 7.3.50',
      syncedAt: new Date().toISOString(),
      materialTotals: Object.fromEntries(GACHABASE_EXTRA_CHARACTERS.map((character) => [character.key, character.materialTotals]))
    };
  } catch (error) {
    console.warn(`Сбор медиа GachaBase завершился частично: ${error.message}`);
    return empty;
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
}

async function main() {
  requireEnv('SUPABASE_URL', SUPABASE_URL);
  requireEnv('SUPABASE_SECRET_KEY (или legacy SUPABASE_SERVICE_ROLE_KEY)', SUPABASE_SECRET_KEY);

  console.log(`Получаю каталог из ${API_BASE}…`);
  const upstream = await getJson(`${API_BASE}/characters?details=true&sort=name&order=asc`);
  if (!Array.isArray(upstream.characters)) throw new Error('В ответе API отсутствует массив characters. Таблица не изменена.');

  const characters = upstream.characters.map(normalizeCharacter).filter(Boolean);
  const byKey = new Map(characters.map((character) => [character.key, character]));
  for (const character of GACHABASE_EXTRA_CHARACTERS) {
    const existing = byKey.get(character.key) || {};
    byKey.set(character.key, {
      ...existing,
      ...character,
      img: { ...(existing.img || {}), ...(character.img || {}) },
      baseStats: character.baseStats || existing.baseStats || null,
      talents: character.talents || existing.talents || null,
      materialTotals: character.materialTotals || existing.materialTotals || null,
      plannerAvailable: true,
      dataStatus: 'gachabase'
    });
  }
  const completeCatalog = [...byKey.values()];
  if (completeCatalog.length < 20) {
    throw new Error(`Получено подозрительно мало персонажей (${completeCatalog.length}). Обновление отменено, чтобы не затереть рабочий каталог.`);
  }

  console.log('Читаю существующие изображения и иконки из реестра aa_assets…');
  const registered = await loadRegisteredAssetCatalog();
  const assetCatalog = registered.catalog;
  const portraitAssets = await uploadCharacterPortraitAssets(completeCatalog, registered.rows);
  for (const asset of portraitAssets) {
    const current = assetCatalog.characters[asset.owner_id] || { key: asset.owner_id, name: asset.owner_id };
    current.portrait = asset.public_url;
    current.portraitSourceUrl = asset.source_url;
    current['portrait-meta'] = {
      mime_type: asset.mime_type || null,
      file_size: asset.file_size || null,
      checksum: asset.checksum || null
    };
    assetCatalog.characters[asset.owner_id] = current;
  }
  const manualCharacterMedia = await uploadGachaBaseCharacterMedia(assetCatalog.characters);
  assetCatalog.characters = { ...assetCatalog.characters, ...manualCharacterMedia };
  assetCatalog.materials = mergeExtraMaterialMetadata(assetCatalog.materials);
  await uploadExtraMaterialIcons(assetCatalog.materials);
  assetCatalog.characterPlans = buildExtraCharacterPlans(assetCatalog.materials);
  assetCatalog.characterDetails = {
    ...(assetCatalog.characterDetails || {}),
    ...Object.fromEntries(GACHABASE_EXTRA_CHARACTERS.map((character) => [character.key, {
      key: character.key,
      dataStatus: 'gachabase',
      vision: character.vision,
      weapon: character.weapon,
      rarity: character.rarity,
      title: character.title,
      baseStats: character.baseStats,
      talents: character.talents,
      sourceUrl: character.gachabaseUrl
    }]))
  };
  assetCatalog.source = 'GachaBase 7.3.50';
  assetCatalog.syncedAt = new Date().toISOString();
  assetCatalog.materialTotals = Object.fromEntries(GACHABASE_EXTRA_CHARACTERS.map((character) => [character.key, character.materialTotals]));
  // Не затираем рабочие медиа-ссылки пустым снимком, если GachaBase временно не загрузил изображения.
  const previousResponse = await fetch(`${SUPABASE_URL}/rest/v1/character_catalog?select=asset_catalog&id=eq.1`, {
    headers: { ...supabaseHeaders(), Accept: 'application/json' },
    signal: AbortSignal.timeout(30_000)
  }).catch(() => null);
  const existingRows = previousResponse?.ok ? await previousResponse.json().catch(() => []) : [];
  const previousAssets = Array.isArray(existingRows) ? (existingRows[0]?.asset_catalog || {}) : {};
  const publicStoragePrefix = `${SUPABASE_URL}/storage/v1/object/public/${STORAGE_BUCKET}/`;
  const isCachedAsset = (value) => {
    const url = typeof value === 'string' ? value : (value?.image || value?.portrait || value?.icon || '');
    return typeof url === 'string' && url.startsWith(publicStoragePrefix);
  };
  const previousCharacters = Object.fromEntries(Object.entries(previousAssets.characters || {}).filter(([, value]) => isCachedAsset(value)));
  const previousMaterials = Object.fromEntries(Object.entries(previousAssets.materials || {}).filter(([key, value]) => key === value?.key && isCachedAsset(value)));
  const previousCharacterPlans = Object.fromEntries(Object.entries(previousAssets.characterPlans || previousAssets['betaPlans'] || {}).map(([key, plan]) => [key, {
    ...plan,
    materials: (plan.materials || []).map((item) => ({ ...item, image: isCachedAsset(item.image) ? item.image : '' }))
  }]));
  const previousCharacterDetails = previousAssets.characterDetails || previousAssets['betaCharacterDetails'] || {};
  const previousMaterialTotals = previousAssets.materialTotals || previousAssets['betaMaterialTotals'] || {};
  assetCatalog.characters = { ...previousCharacters, ...(assetCatalog.characters || {}) };
  assetCatalog.materials = { ...previousMaterials, ...(assetCatalog.materials || {}) };
  assetCatalog.characterPlans = { ...previousCharacterPlans, ...(assetCatalog.characterPlans || {}) };
  assetCatalog.characterDetails = { ...previousCharacterDetails, ...(assetCatalog.characterDetails || {}) };
  assetCatalog.materialTotals = { ...previousMaterialTotals, ...(assetCatalog.materialTotals || {}) };
  delete assetCatalog['betaPlans'];
  delete assetCatalog['betaCharacterDetails'];
  delete assetCatalog['betaMaterialTotals'];

  const uniqueMaterialAssets = Object.entries(assetCatalog.materials || {})
    .filter(([key, asset]) => asset && key === asset.key && isCachedAsset(asset)).length;
  const minCharacterImages = Number(process.env.MIN_GACHABASE_CHARACTER_IMAGES || 20);
  const minMaterialImages = Number(process.env.MIN_GACHABASE_MATERIAL_IMAGES || 20);
  console.log(`Проверка медиа: ${Object.keys(assetCatalog.characters || {}).length} портретов; ${uniqueMaterialAssets} уникальных иконок материалов.`);
  if (process.env.REQUIRE_GACHABASE_MEDIA === 'true' &&
      (Object.keys(assetCatalog.characters || {}).length < minCharacterImages || uniqueMaterialAssets < minMaterialImages)) {
    throw new Error(`GachaBase не вернул достаточно изображений: персонажи ${Object.keys(assetCatalog.characters || {}).length}/${minCharacterImages}, материалы ${uniqueMaterialAssets}/${minMaterialImages}. Таблица Supabase не перезаписана; проверьте шаг установки Playwright и DOM-скрейпер.`);
  }

  if (process.env.REQUIRE_EXTRA_CHARACTERS === 'true') {
    const missingExtraMaterialIcons = Object.entries(GACHABASE_EXTRA_MATERIAL_MEDIA)
      .filter(([key]) => !isCachedAsset(assetCatalog.materials?.[key]?.image || assetCatalog.materials?.[key]?.icon))
      .map(([key]) => key);
    if (missingExtraMaterialIcons.length) {
      throw new Error('Синхронизация отменена — не загружены иконки материалов GachaBase: ' +
        missingExtraMaterialIcons.join(', ') + '. Ни character_catalog, ни нормализованный реестр не перезаписаны.');
    }
    const missingPortraits = GACHABASE_EXTRA_CHARACTERS
      .filter((character) => !isCachedAsset(assetCatalog.characters?.[character.key]));
    const missingNamecards = GACHABASE_EXTRA_CHARACTERS
      .filter((character) => !isCachedAsset(assetCatalog.characters?.[character.key]?.['namecard-background']));
    const missingPlans = GACHABASE_EXTRA_CHARACTERS.filter((character) => {
      const plan = assetCatalog.characterPlans?.[character.key];
      const expectedPlan = GACHABASE_EXTRA_PLANS[character.key];
      if (!plan || !expectedPlan || !Array.isArray(plan.materials) ||
          plan.materials.length !== expectedPlan.materials.length) return true;
      return plan.materials.some((item) => {
        if (!item?.key || !item.name || !(Number(item.quantity) > 0)) return true;
        const material = assetCatalog.materials?.[item.key] ||
          Object.values(assetCatalog.materials || {}).find((candidate) => candidate?.name === item.name);
        return !material || !material.name || (material.image && !isCachedAsset(material));
      });
    });
    if (missingPortraits.length || missingNamecards.length || missingPlans.length) {
      const details = [
        missingPortraits.length ? 'нет портрета: ' + missingPortraits.map((item) => item.key).join(', ') : '',
        missingNamecards.length ? 'нет фона карточки: ' + missingNamecards.map((item) => item.key).join(', ') : '',
        missingPlans.length ? 'неполный список материалов: ' + missingPlans.map((item) => item.key).join(', ') : ''
      ].filter(Boolean).join('; ');
      throw new Error('Синхронизация отменена — ' + details + '. Legacy-каталог и нормализованные таблицы не обновлены.');
    }
  }

  const now = new Date().toISOString();
  const row = {
    id: 1,
    characters: completeCatalog,
    asset_catalog: assetCatalog,
    source: `${API_BASE} + ${GACHABASE_BASE}`,
    source_updated_at: upstream.updated_at || upstream.last_updated || null,
    synced_at: now,
    character_count: completeCatalog.length
  };

  console.log(`Отправляю ${completeCatalog.length} персонажей и медиа-каталог в Supabase…`);
  const endpoint = `${SUPABASE_URL}/rest/v1/character_catalog?on_conflict=id`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      ...supabaseHeaders('application/json'),
      Prefer: 'resolution=merge-duplicates,return=minimal'
    },
    body: JSON.stringify(row),
    signal: AbortSignal.timeout(60_000)
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => 'не удалось прочитать ответ');
    throw new Error(`Supabase вернул HTTP ${response.status}: ${detail.slice(0, 1200)}`);
  }

  console.log(`Готово: ${completeCatalog.length} персонажей синхронизировано в ${now}.`);
  console.log(`Медиа-каталог Supabase Storage: ${Object.keys(assetCatalog.characters).length} персонажей, ${Object.entries(assetCatalog.materials).filter(([key, item]) => item && key === item.key).length} уникальных материалов.`);
  if (!Object.keys(assetCatalog.characters).length) console.warn('Внимание: GachaBase не вернул публичные URL изображений. Проверьте логи браузерного сбора медиа.');
}

main().catch((error) => {
  console.error(`Ошибка синхронизации: ${error.message}`);
  process.exitCode = 1;
});
