import { createHash } from 'node:crypto';

/**
 * AurumAssetManager: миграция уже собранного legacy-каталога в нормализованные таблицы.
 * Источник истины для первого этапа — public.character_catalog.
 * Скрипт не выдумывает названия материалов из числовых сводок.
 */
const base = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const bucket = 'aurum-assets';
if (!base || !key) throw new Error('Нужны SUPABASE_URL и SUPABASE_SECRET_KEY.');

const headers = { apikey:key, 'Content-Type':'application/json' };
if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`;
const request = async (path, options={}) => {
  const r = await fetch(`${base}/rest/v1/${path}`, { ...options, headers:{...headers,...options.headers} });
  if (!r.ok) throw new Error(`${options.method || 'GET'} ${path}: HTTP ${r.status} ${(await r.text()).slice(0,800)}`);
  if (r.status === 204) return null;
  return r.json().catch(()=>null);
};
let syncRunId = null;

async function startSyncRun() {
  try {
    const rows = await request('aa_sync_runs', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ status: 'running', source: 'GachaBase legacy catalog import' })
    });
    const id = Number(rows?.[0]?.id);
    if (Number.isSafeInteger(id) && id > 0) return id;
    console.warn('Не удалось получить ID записи aa_sync_runs; импорт продолжится без журнала.');
  } catch (error) {
    console.warn('Не удалось начать запись aa_sync_runs; импорт продолжится:', error.message);
  }
  return null;
}

async function finishSyncRun(status, counts = {}, errorMessage = null) {
  if (!syncRunId) return;
  const payload = {
    status,
    finished_at: new Date().toISOString(),
    characters_count: Number(counts.characters) || 0,
    materials_count: Number(counts.materials) || 0,
    assets_count: Number(counts.assets) || 0,
    error_message: errorMessage ? String(errorMessage).slice(0, 2000) : null
  };
  try {
    await request(`aa_sync_runs?id=eq.${syncRunId}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify(payload)
    });
  } catch (error) {
    console.warn('Не удалось завершить запись aa_sync_runs:', error.message);
  }
}

async function exactTableCount(table) {
  const response = await fetch(`${base}/rest/v1/${table}?select=id&limit=1`, {
    headers: { ...headers, Prefer: 'count=exact', Range: '0-0' },
    signal: AbortSignal.timeout(30_000)
  });
  if (!response.ok) {
    throw new Error(`Не удалось получить точное количество строк ${table}: HTTP ${response.status} ${(await response.text()).slice(0, 500)}`);
  }
  const contentRange = response.headers.get('content-range') || '';
  const match = contentRange.match(/\\/(\\d+)$/);
  if (!match) throw new Error(`Supabase не вернул точный Content-Range для ${table}.`);
  return Number(match[1]);
}

const upsert = async (table, rows, conflict) => {
  if (!rows.length) return;
  for (let i=0;i<rows.length;i+=250) {
    await request(`${table}?on_conflict=${conflict}`, {
      method:'POST', headers:{Prefer:'resolution=merge-duplicates,return=minimal'},
      body:JSON.stringify(rows.slice(i,i+250))
    });
  }
};
const slug = v => String(v||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const storagePrefix = `${base}/storage/v1/object/public/${bucket}/`;
const assetUrl = a => typeof a==='string' ? a : a?.image || a?.portrait || a?.splashArt || a?.['splash-art'] || a?.icon || '';
const validStorageUrl = u => typeof u==='string' && u.startsWith(storagePrefix);

async function main(){
  syncRunId = await startSyncRun();
  const legacy = await request('character_catalog?select=characters,asset_catalog,synced_at,source&id=eq.1');
  if (!legacy?.[0]?.characters?.length) throw new Error('В public.character_catalog нет legacy-каталога. Сначала выполните старую синхронизацию персонажей.');
  const snapshot = legacy[0], assets = snapshot.asset_catalog || {};
  const chars = snapshot.characters;
  const charRows = chars.map(c=>({
    id:c.key, name_en:c.name || c.apiName || c.key, name_ru:c.nameRu || c.aliasRu || null,
    element:c.vision || null, weapon:c.weapon || null, rarity:c.rarity || null,
    region:c.nation || null, stats:c.baseStats || {}, talents:c.talents || {},
    source_url:c.sourceUrl || c.gachabaseUrl || null,
    source_revision:c.gachabaseRevision || null, data_status:c.dataStatus || 'imported',
    updated_at:new Date().toISOString()
  })).filter(c=>c.id);
  const requiredKeys=['anastasya','danica','qingping','pingmo'];
  const requiredMaterialIds = new Set();
  const addRequiredMaterials = (items) => {
    for (const item of items || []) {
      const id = item.key || slug(item.nameEn || item.name);
      if (id) requiredMaterialIds.add(id);
    }
  };
  for (const character of chars) {
    addRequiredMaterials(character.ascensionMaterials);
    addRequiredMaterials(character.talentMaterials);
    const plan = assets.characterPlans?.[character.key] || assets['betaPlans']?.[character.key];
    addRequiredMaterials(plan?.materials);
  }

  const materialMap = new Map();
  for (const [k,m] of Object.entries(assets.materials || {})) {
    if (!m || k !== m.key || !m.name || !requiredMaterialIds.has(m.key)) continue;
    materialMap.set(m.key,{
      id:m.key, name_en:m.nameEn || m.name, name_ru:m.nameRu || null,
      category:m.category || 'other', rarity:m.rarity || null,
      description:m.description || null, source_url:m.sourceUrl || null,
      updated_at:new Date().toISOString()
    });
  }
  const missingCharacters=requiredKeys.filter(id=>!chars.some(c=>c.key===id));
  if(missingCharacters.length) throw new Error('Не найдены записи персонажей: ' + missingCharacters.join(', '));
  for(const id of requiredKeys){
    const portrait=assets.characters?.[id];
    const splash=portrait?.['splash-art'] || portrait?.splashArt || assetUrl(portrait);
    const namecard=portrait?.['namecard-background'];
    if(!validStorageUrl(splash)) throw new Error('Для ' + id + ' отсутствует splash-art в Storage.');
    if(!validStorageUrl(namecard)) throw new Error('Для ' + id + ' отсутствует фон namecard в Storage.');
    const plan=assets.characterPlans?.[id] || assets['betaPlans']?.[id];
    if(!plan?.materials?.length) throw new Error('Для ' + id + ' отсутствует полный список материалов.');
    const missingMaterials=plan.materials.filter(item=>{
      const materialId=item.key || slug(item.nameEn || item.name);
      return !materialId || !materialMap.has(materialId);
    });
    if(missingMaterials.length){
      throw new Error('Для ' + id + ' не импортированы материалы: ' + missingMaterials.map(item=>item.name || item.key || 'unknown').join(', '));
    }
  }
  const assetRows = [];
  const addAsset = (ownerType,ownerId,assetType,obj) => {
    const url=assetUrl(obj);
    if (!validStorageUrl(url)) return;
    const path=url.slice(storagePrefix.length);
    assetRows.push({
      id:`${ownerType}:${ownerId}:${assetType}`, owner_type:ownerType, owner_id:ownerId,
      asset_type:assetType, storage_path:path, public_url:url,
      source_url:obj?.sourceUrl || null,
      mime_type:obj?.mime_type || null,
      file_size:Number(obj?.file_size) || null,
      checksum:obj?.checksum || null,
      source:'GachaBase cached catalog', updated_at:new Date().toISOString()
    });
  };
  for (const [id,a] of Object.entries(assets.characters || {})) {
    const splash = a?.['splash-art'] || a?.splashArt || a?.portrait || assetUrl(a);
    if (splash) addAsset('character',id,'splash-art',{
      image:splash, sourceUrl:a?.sourceUrl || null, ...(a?.['splash-art-meta'] || {})
    });
    if (a?.['namecard-background']) addAsset('character',id,'namecard-background',{
      image:a['namecard-background'], sourceUrl:a.namecardSourceUrl || null, ...(a?.['namecard-background-meta'] || {})
    });
    if (a?.card) addAsset('character',id,'card',{
      image:a.card, sourceUrl:a.sourceUrl, ...(a?.['card-meta'] || {})
    });
    if (a?.icon) addAsset('character',id,'icon',{
      image:a.icon, sourceUrl:a.sourceUrl, ...(a?.['icon-meta'] || {})
    });
    // Optional GachaBase detail-page skill images. These are kept separate from the main portrait.
    for (const assetType of ['skill-normal','skill-elemental','skill-burst','talent-passive-1','talent-passive-2','talent-passive-3']) {
      if (a?.[assetType]) addAsset('character',id,assetType,a[assetType]);
    }
  }
  for (const [id,a] of materialMap) {
    const m=assets.materials[id];
    addAsset('material',id,'icon',m);
  }

  // Older import runs may have left metadata fields blank. Re-read only those
  // public Storage objects and restore MIME, byte size and SHA-256 before upsert.
  async function enrichMissingAssetMetadata(rows) {
    const missing = rows.filter(row =>
      !row.mime_type || !(Number(row.file_size) > 0) || !/^[0-9a-f]{64}$/i.test(row.checksum || '')
    );
    let cursor = 0;
    const workers = Array.from({ length: Math.min(8, missing.length) }, async () => {
      while (cursor < missing.length) {
        const row = missing[cursor++];
        const response = await fetch(row.public_url, {
          headers: { Accept: 'image/*' },
          signal: AbortSignal.timeout(60_000)
        });
        if (!response.ok) throw new Error(`Не удалось восстановить метаданные ${row.id}: Storage HTTP ${response.status}`);
        const mimeType = (response.headers.get('content-type') || '').split(';')[0].trim();
        if (!mimeType.startsWith('image/')) throw new Error(`Некорректный MIME для ${row.id}: ${mimeType || 'пусто'}`);
        const buffer = Buffer.from(await response.arrayBuffer());
        if (!buffer.length) throw new Error(`Пустой Storage-файл для ${row.id}`);
        row.mime_type = mimeType;
        row.file_size = buffer.byteLength;
        row.checksum = createHash('sha256').update(buffer).digest('hex');
      }
    });
    await Promise.all(workers);
    if (rows.some(row => !row.mime_type || !(Number(row.file_size) > 0) || !/^[0-9a-f]{64}$/i.test(row.checksum || ''))) {
      throw new Error('В assetRows остались неполные MIME/size/SHA-256 метаданные.');
    }
    console.log(`Метаданные Storage восстановлены: ${missing.length} файлов (MIME, размер, SHA-256).`);
  }
  await enrichMissingAssetMetadata(assetRows);

  const links=[];
  const pushPlan=(characterId,plan,purpose)=>{
    for(const item of plan || []){
      const id=item.key || slug(item.nameEn || item.name);
      if(!id || !materialMap.has(id)) continue;
      links.push({
        character_id:characterId, material_id:id, purpose,
        quantity:Number(item.quantity)||0, source:'GachaBase calculator',
        confidence:'verified'
      });
    }
  };
  for(const c of chars){
    pushPlan(c.key,c.ascensionMaterials,'ascension');
    pushPlan(c.key,c.talentMaterials,'talent');
    const plan=assets.characterPlans?.[c.key] || assets['betaPlans']?.[c.key];
    if(plan?.materials){
      // characterPlans — единый итоговый план; не делим его на секции без исходных этапов.
      for(const item of plan.materials){
        const id=item.key || slug(item.nameEn || item.name);
        if(!id || !materialMap.has(id)) continue;
        links.push({character_id:c.key,material_id:id,purpose:'shared',
          quantity:Number(item.quantity)||0,source:'GachaBase calculator',confidence:'verified'});
      }
    }
  }
  // Импортируем строки только после успешного чтения и подготовки всего снимка.
  await upsert('aa_characters',charRows,'id');
  await upsert('aa_materials',[...materialMap.values()],'id');
  await upsert('aa_character_materials',links,'character_id,material_id,purpose');
  await upsert('aa_assets',assetRows,'id');
  const version=`legacy-${snapshot.synced_at || new Date().toISOString()}`;
  const [totalCharacters, totalMaterials, totalAssets] = await Promise.all([
    exactTableCount('aa_characters'),
    exactTableCount('aa_materials'),
    exactTableCount('aa_assets')
  ]);
  const completedAt = new Date().toISOString();
  await request('aa_catalog_state?on_conflict=singleton',{
    method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},
    body:JSON.stringify({singleton:true,active_version:version,status:'ready',
      character_count:totalCharacters,material_count:totalMaterials,asset_count:totalAssets,
      last_success_at:completedAt,updated_at:completedAt,
      source_revision:assets.source || snapshot.source || 'legacy'})
  });
  await finishSyncRun('succeeded', {
    characters: charRows.length,
    materials: materialMap.size,
    assets: assetRows.length
  });
  console.log(`AurumAssetManager: ${charRows.length} персонажей, ${materialMap.size} материалов, ${assetRows.length} локальных ассетов.`);
  console.log(`В БД сейчас: ${totalCharacters} персонажей, ${totalMaterials} материалов, ${totalAssets} ассетов.`);
  console.log(`Связей материалов: ${links.length}. Числовые массивы без названий не импортировались.`);
  console.log('Полный снимок источника проверен; портреты, словарь материалов и связи персонажей импортированы.');
}
main().catch(async e=>{
  await finishSyncRun('failed', {}, e.message);
  console.error(`AurumAssetManager: ${e.message}`);
  process.exitCode=1;
});
