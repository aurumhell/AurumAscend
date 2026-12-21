(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.AurumWishHistoryCore = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const POOLS = {
    character: { key:'character', label:'Молитва события персонажа', labelEn:'Character Event', codes:['301','400'], hardPity:90 },
    weapon: { key:'weapon', label:'Молитва события оружия', labelEn:'Weapon Event', codes:['302'], hardPity:80 },
    standard: { key:'standard', label:'Стандартная молитва', labelEn:'Standard', codes:['200'], hardPity:90 },
    beginner: { key:'beginner', label:'Молитва новичка', labelEn:'Beginner', codes:['100'], hardPity:null },
    chronicled: { key:'chronicled', label:'Хроникальное / специальное желание', labelEn:'Chronicled / special', codes:['500'], hardPity:90 }
  };

  const ALIASES = {
    time:['time','date','datetime','wish_time','祈愿时间','时间','дата','время','дата и время','祈願时间'],
    name:['name','item_name','itemname','item','title','名称','物品名称','название','предмет','имя'],
    itemType:['item_type','itemtype','物品类型','类型','тип','вид'],
    gachaType:['gacha_type','gachaType','uigf_gacha_type','banner_type','wish_type','banner','祈愿类型','祈愿类别','тип молитвы','баннер'],
    rarity:['rank_type','rarity','star','stars','rank','稀有度','редкость','звёзды','звезды'],
    uid:['uid','player_uid','账号','uid аккаунта']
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

  function text(value) {
    return value == null ? '' : String(value).trim();
  }

  function normalizeTime(value) {
    if (value == null || value === '') return '';
    if (value instanceof Date && !Number.isNaN(value.getTime())) {
      const pad = n => String(n).padStart(2, '0');
      return value.getUTCFullYear() + '-' + pad(value.getUTCMonth() + 1) + '-' + pad(value.getUTCDate()) +
        ' ' + pad(value.getUTCHours()) + ':' + pad(value.getUTCMinutes()) + ':' + pad(value.getUTCSeconds());
    }
    if (typeof value === 'number' && Number.isFinite(value)) {
      // Excel serial dates: preserve the displayed calendar time rather than converting
      // the result through UTC and accidentally shifting the user's game timestamp.
      const date = new Date(Date.UTC(1899, 11, 30) + Math.round(value * 86400000));
      return normalizeTime(date);
    }
    const raw = text(value);
    const match = raw.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}:\d{2})/);
    if (match) return match[1] + ' ' + match[2];
    return raw;
  }

  function timestamp(value) {
    const raw = normalizeTime(value);
    const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})$/);
    if (match) return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]),
      Number(match[4]), Number(match[5]), Number(match[6]));
    const parsed = Date.parse(raw);
    return Number.isNaN(parsed) ? 0 : parsed;
  }

  function gachaType(row) {
    // Normalized Aurum rows use camelCase as the canonical field. Prefer it
    // over a stale snake_case alias that may survive inside imported backups.
    const canonical = text(row?.gachaType);
    if (canonical && ['100','200','301','302','400','500'].includes(canonical)) return canonical;
    const value = field(row, ['gacha_type','gachaType']);
    if (value != null && value !== '') return String(value);
    const compatible = field(row, ['uigf_gacha_type','banner_type','wish_type','banner','祈愿类型','祈愿类别','тип молитвы','баннер']);
    const s = text(compatible).toLowerCase();
    if (['100','200','301','302','400','500'].includes(s)) return s;
    if (/character|персонаж|角色/.test(s)) return '301';
    if (/weapon|оруж|武器/.test(s)) return '302';
    if (/standard|стандарт|常驻/.test(s)) return '200';
    if (/beginner|нович|初心者/.test(s)) return '100';
    if (/chronicled|летопис|хроник|集录|lightrace/.test(s)) return '500';
    return s;
  }

  function poolType(code) {
    const value = String(code || '');
    if (value === '301' || value === '400') return 'character';
    if (value === '302') return 'weapon';
    if (value === '200') return 'standard';
    if (value === '100') return 'beginner';
    if (value === '500') return 'chronicled';
    return 'unknown';
  }

  function bannerLabel(code, language = 'ru') {
    const pool = POOLS[poolType(code)];
    if (pool) return language === 'en' ? pool.labelEn : pool.label;
    return language === 'en' ? 'Other / unknown wish' : 'Другой / неизвестный тип';
  }

  function rarityValue(value, row) {
    let source = value;
    if (source == null || source === '') source = field(row, ALIASES.rarity);
    const match = text(source).toLowerCase().replace(/★|звезд|星/g, '').match(/[345]/);
    return match ? Number(match[0]) : null;
  }

  function itemType(value, name) {
    const source = text(value).toLowerCase();
    if (/weapon|оруж|武器/.test(source)) return 'weapon';
    if (/character|персонаж|角色/.test(source)) return 'character';
    if (source) return source;
    return '';
  }


  const PAIMON_GROUPS = [
    { suffix:'wish-counter-beginners', gachaType:'100', poolType:'beginner' },
    { suffix:'wish-counter-character-event', gachaType:'301', poolType:'character' },
    { suffix:'wish-counter-character-event-2', gachaType:'400', poolType:'character' },
    { suffix:'wish-counter-character-event2', gachaType:'400', poolType:'character' },
    { suffix:'wish-counter-weapon-event', gachaType:'302', poolType:'weapon' },
    { suffix:'wish-counter-standard', gachaType:'200', poolType:'standard' },
    { suffix:'wish-counter-chronicled', gachaType:'500', poolType:'chronicled' }
  ];

  function extractPaimonAccounts(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return [];
    const uidKeys = Object.keys(data).filter(key => key.includes('wish-uid'));
    return uidKeys.map(key => {
      const prefix = key.replace('wish-uid','');
      const uid = text(data[key]);
      const counts = {};
      let total = 0;
      for (const group of PAIMON_GROUPS) {
        const value = data[prefix + group.suffix];
        const pulls = Array.isArray(value?.pulls) ? value.pulls : [];
        if (pulls.length) counts[group.gachaType] = (counts[group.gachaType] || 0) + pulls.length;
        total += pulls.length;
      }
      return {
        key:prefix || 'default',
        prefix,
        uid,
        total,
        counts
      };
    }).filter(account => account.uid);
  }

  function humanizePaimonId(value) {
    return String(value || '').trim()
      .replace(/_s_/gi, "'s ")
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .replace(/\b([a-z])/g, letter => letter.toUpperCase());
  }

  // Paimon.moe keeps wish-item metadata in JavaScript catalog modules, not in
  // furnishing/en.json or weapons/en.json. Parse just the stable top-level
  // id/name/rarity fields from those modules.
  function parsePaimonCatalog(source, kind = 'characters') {
    const output = {};
    const textSource = String(source || '');
    const pattern = kind === 'weapons'
      ? /^\s*([a-z0-9_]+):\s*\{\s*name:\s*(['"])(.*?)\2,\s*id:\s*(['"])(.*?)\4,\s*rarity:\s*([345])/gm
      : /^\s*([a-z0-9_]+):\s*\{\s*id:\s*(['"])(.*?)\2,\s*name:\s*(['"])(.*?)\4,\s*rarity:\s*([345])/gm;
    let match;
    while ((match = pattern.exec(textSource))) {
      const isWeapon = kind === 'weapons';
      const key = match[1];
      const name = isWeapon ? match[3] : match[5];
      const id = isWeapon ? match[5] : match[3];
      const rarity = Number(isWeapon ? match[6] : match[6]);
      if (!key || !id || !name || ![3,4,5].includes(rarity)) continue;
      output[key] = {id,name,rarity};
    }
    return output;
  }

  function normalizePaimonAccount(data, account, dictionaries = {}) {
    if (!data || typeof data !== 'object' || !account || typeof account !== 'object') {
      throw new Error('Некорректный экспорт Paimon.moe.');
    }
    const uid = text(account.uid);
    const prefix = String(account.prefix ?? '');
    if (!uid || !Object.keys(data).some(key => key.includes('wish-uid') && key.replace('wish-uid','') === prefix)) {
      throw new Error('Не удалось определить UID аккаунта в экспорте Paimon.moe.');
    }
    const characters = dictionaries.characters || {};
    const weapons = dictionaries.weapons || {};
    const itemIds = dictionaries.itemIds || {};
    const assetIdsByName = new Map();
    const assetIdsByKey = new Map();
    for (const [assetId,asset] of Object.entries(dictionaries.itemAssets || {})) {
      if (asset?.name) assetIdsByName.set(normalizeName(asset.name),assetId);
      const image = String(asset?.image || '');
      const iconMatch = image.match(/UI_AvatarIcon_([^/?#]+?)(?:\.[a-z0-9]+)?(?:[?#]|$)/i);
      if (iconMatch?.[1]) assetIdsByKey.set(normalizeName(iconMatch[1]),assetId);
    }
    const rows = [];
    let skipped = 0;

    for (const group of PAIMON_GROUPS) {
      const container = data[prefix + group.suffix];
      const pulls = Array.isArray(container?.pulls) ? container.pulls : [];
      for (const pull of pulls) {
        if (!pull || typeof pull !== 'object') { skipped++; continue; }
        const itemKey = text(pull.id || pull.itemId || pull.item_id);
        const character = characters[itemKey];
        const weapon = weapons[itemKey];
        const metadata = character || weapon || {};
        let rawName = text(pull.name || pull.itemName || pull.item_name || metadata.name || humanizePaimonId(itemKey));
        const normalizedItemName = normalizeName(rawName);
        const itemId = text(
          pull.item_id || pull.itemId ||
          itemIds[normalizedItemName] ||
          itemIds[rawName] ||
          assetIdsByName.get(normalizedItemName) ||
          assetIdsByName.get(normalizeName(rawName)) ||
          assetIdsByKey.get(normalizeName(itemKey)) ||
          ''
        );
        const asset = dictionaries.itemAssets?.[itemId] || {};
        if (!pull.name && !pull.itemName && !pull.item_name && !metadata.name && asset.name) {
          rawName = text(asset.name);
        }
        const rawTime = normalizeTime(pull.time || pull.date);
        if (!rawTime || !timestamp(rawTime) || !rawName) { skipped++; continue; }

        const sourceType = text(pull.type || pull.item_type || pull.itemType || metadata.type || asset.kind).toLowerCase();
        const kind = /weapon|оруж|武器/.test(sourceType) || (!sourceType && (weapon || asset.kind === 'weapon'))
          ? 'Weapon'
          : /character|персонаж|角色/.test(sourceType) || (!sourceType && (character || asset.kind === 'character'))
            ? 'Character'
            : group.poolType === 'weapon' ? 'Weapon'
              : group.poolType === 'character' ? 'Character'
                : sourceType || '';
        const rarity = [pull.rank_type, pull.rarity, pull.stars, metadata.rarity, asset.rarity]
          .find(value => value !== undefined && value !== null && value !== '');
        // Paimon stores both character-event banners in one shared counter
        // bucket, but preserves the original 301/400 banner code on each pull.
        // Prefer that per-pull code; the group code is only a legacy fallback.
        const originalCode = text(pull.code || pull.gacha_type || pull.gachaType);
        const gachaCode = ['100','200','301','302','400','500'].includes(originalCode)
          ? originalCode : group.gachaType;
        rows.push({
          id:'',
          uid,
          gacha_type:gachaCode,
          time:rawTime,
          name:rawName,
          item_type:kind,
          rank_type:rarity == null ? '' : text(rarity),
          item_id:itemId,
          source_item_key:itemKey,
          pity:text(pull.pity ?? pull.pityCounter ?? pull.counter ?? ''),
          count:'1'
        });
      }
    }

    rows.sort((a,b) => timestamp(a.time) - timestamp(b.time) ||
      a.gacha_type.localeCompare(b.gacha_type) || a.name.localeCompare(b.name));
    return {
      uid,
      rows,
      skipped,
      total:rows.length
    };
  }

  function extractRows(data) {
    if (Array.isArray(data)) return { rows:data, uid:'' };
    if (!data || typeof data !== 'object') throw new Error('В файле не найден список записей.');
    const hk4e = Array.isArray(data.hk4e) ? data.hk4e[0] : null;
    if (hk4e && Array.isArray(hk4e.list)) return { rows:hk4e.list, uid:text(hk4e.uid) };
    if (data.hk4e && !Array.isArray(data.hk4e) && Array.isArray(data.hk4e.list)) {
      return { rows:data.hk4e.list, uid:text(data.hk4e.uid) };
    }
    const candidates = [
      data.list, data.data?.list, data.wishes, data.pulls, data.records,
      data.history, data.items, data.gachaLog, data.wishHistory, data.result?.list
    ];
    const found = candidates.find(Array.isArray);
    if (found) return { rows:found, uid:text(data.info?.uid || data.uid) };
    if (Array.isArray(data.data)) return { rows:data.data, uid:text(data.info?.uid || data.uid) };
    throw new Error('Не удалось найти массив истории. Нужен UIGF JSON, API JSON или объект с полем list / pulls / wishes.');
  }

  function normalizeRows(rows, defaultUid = '') {
    const normalized = [];
    let skipped = 0;
    for (const row of rows || []) {
      if (!row || typeof row !== 'object') { skipped++; continue; }
      const timeRaw = field(row, ALIASES.time);
      const nameRaw = field(row, ALIASES.name);
      const rawType = field(row, ALIASES.itemType);
      const code = gachaType(row);
      const time = normalizeTime(timeRaw);
      const name = text(nameRaw);
      if (!time || !timestamp(time) || !name) { skipped++; continue; }
      const rarity = rarityValue(field(row, ALIASES.rarity), row);
      const kind = itemType(rawType, name);
      normalized.push({
        id:text(row.id || row.wish_id),
        uid:text(row.uid || defaultUid),
        time,
        timestamp:timestamp(time),
        name,
        itemType:kind,
        rarity,
        gachaType:code,
        poolType:poolType(code),
        banner:bannerLabel(code),
        itemId:text(row.item_id || row.itemId),
        gachaId:text(row.gacha_id || row.gachaId),
        sourceItemKey:text(row.source_item_key || row.sourceItemKey || row.raw?.source_item_key || row.raw?.sourceItemKey),
        count:text(row.count || '1'),
        pity:text(row.pity ?? row.pityCounter ?? row.pity_counter ?? row.counter ?? ''),
        raw:row
      });
    }
    normalized.sort((a,b) => a.timestamp - b.timestamp || compareIds(a.id,b.id) || a.name.localeCompare(b.name));
    return { pulls:normalized, skipped };
  }

  function compareIds(a,b) {
    if (!a || !b) return 0;
    if (/^\d+$/.test(a) && /^\d+$/.test(b)) {
      try { const aa=BigInt(a), bb=BigInt(b); return aa<bb?-1:aa>bb?1:0; } catch {}
    }
    return String(a).localeCompare(String(b));
  }

  function recordKey(row, uid = '') {
    const recordUid = text(uid || row.uid);
    const id = text(row.id || row.wish_id);
    const base = naturalBaseKey(row,uid);
    if (id) return base + ':id:' + id;
    const itemId = normalizeItemId(row);
    const name = normalizeName(row.name || row.item_name);
    return base + ':' + (itemId || name);
  }

  function normalizeItemId(row) {
    const value = text(row?.item_id || row?.itemId || row?.itemID);
    return value && !/^0+$/.test(value) ? value : '';
  }

  function sourceItemKey(row) {
    return text(row?.sourceItemKey || row?.source_item_key ||
      row?.raw?.source_item_key || row?.raw?.sourceItemKey);
  }

  function officialRecordId(row) {
    const id = text(row?.id);
    if (!id) return '';
    const helperId = text(row?.wish_id || row?.raw?.wish_id);
    const rawId = text(row?.raw?.id);
    const hasPaimonMetadata = Boolean(
      sourceItemKey(row) ||
      text(row?.pity ?? row?.pityCounter ?? row?.pity_counter)
    );
    // Some historical imports copied wish_id into id. Actual HoYoverse wish
    // IDs are numeric; a non-numeric Paimon-marked id is only a helper key.
    if (hasPaimonMetadata && !/^\d+$/.test(id) &&
        (id === helperId || !rawId)) return '';
    return id;
  }

  function isPaimonBannerCodeDuplicate(previous, incoming) {
    const previousCode = gachaType(previous);
    const incomingCode = gachaType(incoming);
    if (!['301','400'].includes(previousCode) || !['301','400'].includes(incomingCode) ||
        previousCode === incomingCode) return false;
    // A Paimon row carries its item slug as source_item_key. That marker lets us
    // reconcile older records that were imported as 301 even when the real pull
    // belonged to banner 400. Require the exact item ID as an additional guard.
    const previousItemId = normalizeItemId(previous);
    const incomingItemId = normalizeItemId(incoming);
    const previousKey = sourceItemKey(previous);
    const incomingKey = sourceItemKey(incoming);
    const isPaimonLike = row =>
      Boolean(sourceItemKey(row) ||
        text(row?.pity ?? row?.pityCounter ?? row?.pity_counter));
    if (previousItemId && incomingItemId && previousItemId !== incomingItemId) return false;
    return Boolean(
      previousKey && incomingKey && previousKey === incomingKey ||
      (isPaimonLike(previous) || isPaimonLike(incoming)) &&
        previousItemId && incomingItemId && previousItemId === incomingItemId
    );
  }

  function naturalBaseKey(row, uid = '') {
    const recordUid = text(uid || row.uid);
    const code = gachaType(row);
    const time = normalizeTime(row.time || row.date);
    return [recordUid, code, time].join(':');
  }

  function naturalRecordKey(row, uid = '') {
    const itemId = normalizeItemId(row);
    const name = normalizeName(row.name || row.item_name);
    return naturalBaseKey(row, uid) + ':' + (itemId || name);
  }

  function isDuplicateRecord(previous, incoming, uid = '') {
    if (!previous || !incoming || typeof previous !== 'object' || typeof incoming !== 'object') return false;
    const previousUid = text(uid || previous.uid);
    const incomingUid = text(uid || incoming.uid);
    const previousCode = gachaType(previous);
    const incomingCode = gachaType(incoming);
    const previousTime = normalizeTime(previous.time || previous.date);
    const incomingTime = normalizeTime(incoming.time || incoming.date);
    if (previousUid !== incomingUid || !previousCode || !incomingCode ||
        !previousTime || previousTime !== incomingTime) return false;

    const previousId = text(previous.id || previous.wish_id);
    const incomingId = text(incoming.id || incoming.wish_id);
    const previousOfficialId = officialRecordId(previous);
    const incomingOfficialId = officialRecordId(incoming);
    const sharedHelperWishId = Boolean(
      text(previous.wish_id) && text(previous.wish_id) === text(incoming.wish_id)
    );
    // Exact source IDs take precedence over a stale banner slot. A shared
    // helper wish_id can also link an old pre-migration snapshot with the
    // repaired record, even when the stale snapshot has no item_id yet.
    if (previousId && incomingId && previousId === incomingId) return true;
    if (previousOfficialId && incomingOfficialId && previousOfficialId !== incomingOfficialId) return false;
    if (previousCode !== incomingCode &&
        !isPaimonBannerCodeDuplicate(previous,incoming) && !sharedHelperWishId) return false;
    // Never collapse two different official HoYoverse records, even if an
    // earlier Paimon merge copied pity metadata onto one of them.
    if (previousOfficialId && incomingOfficialId && previousOfficialId !== incomingOfficialId) return false;

    const previousPity = text(previous.pity ?? previous.pityCounter ?? '');
    const incomingPity = text(incoming.pity ?? incoming.pityCounter ?? '');
    if (previousPity && incomingPity && previousPity !== incomingPity) return false;
    const previousPaimonOnly = !previousOfficialId &&
      Boolean(sourceItemKey(previous) || previousPity);
    const incomingPaimonOnly = !incomingOfficialId &&
      Boolean(sourceItemKey(incoming) || incomingPity);
    const hasPaimonOnlySide = previousPaimonOnly || incomingPaimonOnly;

    const previousItemId = normalizeItemId(previous);
    const incomingItemId = normalizeItemId(incoming);
    if (previousItemId && incomingItemId) {
      if (previousItemId !== incomingItemId) return false;
      // Distinct pulls of the same item can share a second; differing pity
      // positions are never merged. If either row carries Paimon pity/identity,
      // an otherwise exact same-time item match can reconcile a Hoyo row without pity.
      if (previousId && incomingId && previousId !== incomingId &&
          !(previousPity && incomingPity && previousPity === incomingPity) &&
          !hasPaimonOnlySide) return false;
      return true;
    }
    const previousSourceKey = sourceItemKey(previous);
    const incomingSourceKey = sourceItemKey(incoming);
    if (previousSourceKey && incomingSourceKey && previousSourceKey === incomingSourceKey) return true;

    const previousName = normalizeName(previous.name || previous.item_name);
    const incomingName = normalizeName(incoming.name || incoming.item_name);
    if (!previousName || !incomingName || previousName !== incomingName) return false;
    // Two different source record IDs are distinct unless the pity position confirms
    // that the records describe the same pull. An ID-less Paimon row can still match
    // the corresponding HoYoverse/UIGF row by name and timestamp.
    if (previousId && incomingId && previousId !== incomingId) {
      return Boolean(
        previousPity && incomingPity && previousPity === incomingPity ||
        hasPaimonOnlySide
      );
    }
    return true;
  }

  function mergeRows(existing, incoming, uid = '') {
    const merged = [];
    const byId = new Map();
    const byWishId = new Map();
    const byBase = new Map();
    const byUidTime = new Map();
    const uidTimeKey = row => [
      text(uid || row.uid),
      normalizeTime(row.time || row.date)
    ].join(':');
    const add = row => {
      if (!row || typeof row !== 'object') return;
      const id = text(row.id || row.wish_id);
      const identity = id ? recordKey(row,uid) : '';
      const base = naturalBaseKey(row, uid);
      let index = identity ? byId.get(identity) : undefined;
      if (index === undefined) {
        const helperId = text(row.wish_id);
        const helperCandidate = helperId ? byWishId.get(helperId) : undefined;
        if (helperCandidate !== undefined && isDuplicateRecord(merged[helperCandidate],row,uid)) {
          index = helperCandidate;
        }
      }
      if (index === undefined) {
        const candidates = byBase.get(base) || [];
        index = candidates.find(candidate => isDuplicateRecord(merged[candidate], row, uid));
      }
      if (index === undefined) {
        // Older Paimon imports may already have the wrong 301 code on a pull that
        // actually came from banner 400. Match by UID + exact timestamp, then let
        // isDuplicateRecord require the Paimon marker and identical item ID.
        const candidates = byUidTime.get(uidTimeKey(row)) || [];
        index = candidates.find(candidate => isDuplicateRecord(merged[candidate], row, uid));
      }

      if (index !== undefined) {
        const previous = merged[index];
        const previousId = text(previous.id || previous.wish_id);
        const incomingId = text(row.id || row.wish_id);
        const previousOfficialId = officialRecordId(previous);
        const incomingOfficialId = officialRecordId(row);
        const bannerCodeMismatch = gachaType(previous) !== gachaType(row);
        const previousCompleteness =
          (normalizeItemId(previous) ? 4 : 0) +
          (sourceItemKey(previous) ? 3 : 0) +
          (previous.rarity != null && previous.rarity !== '' ? 1 : 0) +
          (text(previous.pity ?? previous.pityCounter ?? '') ? 1 : 0);
        const incomingCompleteness =
          (normalizeItemId(row) ? 4 : 0) +
          (sourceItemKey(row) ? 3 : 0) +
          (row.rarity != null && row.rarity !== '' ? 1 : 0) +
          (text(row.pity ?? row.pityCounter ?? '') ? 1 : 0);
        const combined = {...previous, ...row};
        if (bannerCodeMismatch) {
          // Official HoYoverse IDs win; otherwise prefer the more complete,
          // repaired metadata row over an older snapshot with the same wish ID.
          const codeSource = incomingOfficialId ? row : previousOfficialId ? previous :
            incomingCompleteness > previousCompleteness ? row : previousId ? previous : row;
          combined.gachaType = gachaType(codeSource);
          combined.gacha_type = gachaType(codeSource);
          combined.poolType = poolType(gachaType(codeSource));
          combined.banner = bannerLabel(gachaType(codeSource));
        }
        // Keep useful metadata from the earlier source when a later import omits it.
        for (const [key,value] of Object.entries(previous)) {
          if ((combined[key] === '' || combined[key] == null) && value !== '' && value != null) combined[key] = value;
        }
        if (previousOfficialId) combined.id = previousOfficialId;
        else if (incomingOfficialId) combined.id = incomingOfficialId;
        else combined.id = ''; // Keep helper wish_id separate; it is not an official Hoyo id.
        merged[index] = combined;
        if (previousId || incomingId) byId.set(recordKey(combined,uid), index);
        if (id) byId.set(identity, index);
        const helperId = text(combined.wish_id || row.wish_id || previous.wish_id);
        if (helperId) byWishId.set(helperId,index);
        return;
      }

      const nextIndex = merged.length;
      merged.push(row);
      if (identity) byId.set(identity, nextIndex);
      if (!byBase.has(base)) byBase.set(base, []);
      byBase.get(base).push(nextIndex);
      const helperId = text(row.wish_id);
      if (helperId) byWishId.set(helperId,nextIndex);
      const uidTime = uidTimeKey(row);
      if (!byUidTime.has(uidTime)) byUidTime.set(uidTime, []);
      byUidTime.get(uidTime).push(nextIndex);
    };

    for (const row of existing || []) add(row);
    for (const row of incoming || []) add(row);
    return merged.sort((a,b) =>
      timestamp(a.time || a.date) - timestamp(b.time || b.date) ||
      compareIds(text(a.id || a.wish_id),text(b.id || b.wish_id))
    );
  }

  function normalizeName(value) {
    return text(value).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'')
      .replace(/ё/g,'е').replace(/[^a-zа-я0-9]+/gi,'');
  }

  const STANDARD_FIVE_STAR_CHARACTER_IDS = new Set([
    '10000003', // Jean
    '10000016', // Diluc
    '10000035', // Qiqi
    '10000041', // Mona
    '10000042', // Keqing (had a limited banner, but remains in the standard pool)
    '10000069', // Tighnari
    '10000079', // Dehya
    '10000109'  // Yumemizuki Mizuki (standard since Version 5.5; also appears on Lightrace Wish)
  ]);
  const STANDARD_FIVE_STAR_CHARACTER_NAMES = new Set([
    'джинн','jean','дилюк','diluc','цици','qiqi','мона','mona',
    'кэцин','keqing','тигнари','tighnari','дэхья','dehya',
    'мидзуки','yumemizuki mizuki','юмэмидзуки мидзуки'
  ].map(normalizeName));

  function featuredStatus(pull, archive) {
    if (pull.rarity !== 5) return '';
    const type = pull.poolType;
    if (type !== 'character' && type !== 'weapon') return 'unknown';

    const records = Array.isArray(archive) ? archive.filter(record =>
      record.type === type &&
      pull.time &&
      record.startDate <= text(pull.time).slice(0,10) &&
      record.endDate >= text(pull.time).slice(0,10)
    ) : [];
    const pulled = normalizeName(pull.name);

    if (type === 'character') {
      const isActiveFeatured = records.some(record =>
        (record.featured || []).some(item =>
          item.kind === 'character' &&
          (pulled === normalizeName(item.name) || pulled === normalizeName(item.nameRu))
        )
      );
      // The exact active-banner match takes priority, including Keqing's historical
      // limited banner. Both simultaneous character banners count as UP.
      if (isActiveFeatured) return 'featured';

      const itemId = text(pull.itemId);
      const isStandardCharacter = STANDARD_FIVE_STAR_CHARACTER_IDS.has(itemId) ||
        STANDARD_FIVE_STAR_CHARACTER_NAMES.has(pulled);
      if (isStandardCharacter) return 'off-banner';

      // In a character event wish, an archived limited 5-star character cannot be
      // an off-banner result: only the current featured character(s) can be limited.
      // This fallback also survives one-day timestamp shifts and incomplete date
      // coverage in the banner archive. Standard characters are excluded above.
      const wasLimitedEventCharacter = Array.isArray(archive) && archive.some(record =>
        record.type === 'character' &&
        (record.featured || []).some(item =>
          item.kind === 'character' &&
          (pulled === normalizeName(item.name) || pulled === normalizeName(item.nameRu))
        )
      );
      if (wasLimitedEventCharacter) return 'featured';
      // On a character-event wish, an off-banner 5-star is a member of the
      // standard roster. Never turn an unrecognised event-character name or
      // an archive language mismatch into a 50/50 loss.
      if (records.length && (!pull.itemType || pull.itemType === 'character')) return 'featured';
      return 'unknown';
    }

    if (!records.length) return 'unknown';
    const featured = (records[0].featured || []).filter(item=>item.kind === 'weapon');
    if (!featured.length) return 'unknown';
    return featured.some(item =>
      pulled === normalizeName(item.name) || pulled === normalizeName(item.nameRu)
    ) ? 'featured' : 'off-banner';
  }

  function reclassifyFeaturedEventCharacters(pulls, archive = []) {
    if (!Array.isArray(archive) || !archive.length) return pulls;
    pulls.forEach(pull=>{
      if (pull.rarity !== 5) return;
      const date = text(pull.time).slice(0,10);
      if (!date) return;
      const activeCharacterBanners = archive.filter(record =>
        record.type === 'character' && record.startDate <= date && record.endDate >= date
      );
      const normalizedPulledName = normalizeName(pull.name);
      const matchingIndex = activeCharacterBanners.findIndex(record =>
        (record.featured || []).some(item =>
          item.kind === 'character' && (
            normalizedPulledName === normalizeName(item.name) ||
            normalizedPulledName === normalizeName(item.nameRu)
          )
        )
      );
      if (matchingIndex < 0) return;

      // Trust the dated event lineup over a possibly incorrect pool code or banner slot.
      // This also corrects the 301/400 slot without changing their shared pity counter.
      pull.poolType = 'character';
      pull.itemType = 'character';
      pull.gachaType = matchingIndex === 1 ? '400' : '301';
      pull.gacha_type = pull.gachaType;
      pull.poolType = 'character';
      pull.banner = bannerLabel(pull.gachaType);
    });
    return pulls;
  }

  function summarize(rows, archive = []) {
    const normalized = reclassifyFeaturedEventCharacters(normalizeRows(rows).pulls,archive);
    const counters = {};
    const stats = {};
    Object.keys(POOLS).forEach(key => {
      counters[key] = { since5:0, since4:0, total:0, hasFiveAnchor:false, hasFourAnchor:false };
      stats[key] = {
        key, ...POOLS[key], pulls:0, five:0, four:0,
        fivePitySamples:[], fourPitySamples:[], featured:0, offBanner:0,
        bestFivePity:null, worstFivePity:null, current5Pity:0, current4Pity:0
      };
    });
    let unknown = 0;
    let featured = 0;
    let offBanner = 0;

    for (const pull of normalized) {
      const key = pull.poolType;
      if (!stats[key]) { unknown++; pull.pity5 = null; pull.pity4 = null; continue; }
      const counter = counters[key];
      const aggregate = stats[key];
      counter.total++;
      counter.since5++;
      counter.since4++;
      pull.pullNumber = counter.total;
      const suppliedPaimonPity = Number(pull.pity);
      const hasAuthoritativePaimonPity = Boolean(
        pull.sourceItemKey || pull.raw?.source_item_key || pull.raw?.sourceItemKey
      ) && Number.isInteger(suppliedPaimonPity) &&
        suppliedPaimonPity >= 1 && suppliedPaimonPity <= aggregate.hardPity;
      // Paimon.moe stores the calculated pity on each exported wish. Keep that
      // value for 5-star drops when a local/API merge has incomplete rows; a
      // counter rebuilt from a partial history can otherwise exceed hard pity.
      let calculatedPity5 = pull.rarity === 5 && hasAuthoritativePaimonPity
        ? suppliedPaimonPity : counter.since5;
      const beyondHardPity = pull.rarity === 5 &&
        calculatedPity5 > aggregate.hardPity;
      if (beyondHardPity) calculatedPity5 = null;
      pull.pity5 = calculatedPity5;
      pull.pity4 = counter.since4;
      pull.pity5Partial = (!counter.hasFiveAnchor && !hasAuthoritativePaimonPity) || beyondHardPity;
      pull.pity4Partial = !counter.hasFourAnchor;
      aggregate.pulls++;

      if (pull.rarity === 5) {
        aggregate.five++;
        if (!pull.pity5Partial && Number.isFinite(pull.pity5)) {
          aggregate.fivePitySamples.push(pull.pity5);
          aggregate.bestFivePity = aggregate.bestFivePity == null
            ? pull.pity5 : Math.min(aggregate.bestFivePity,pull.pity5);
          aggregate.worstFivePity = aggregate.worstFivePity == null
            ? pull.pity5 : Math.max(aggregate.worstFivePity,pull.pity5);
        }
        pull.featuredStatus = featuredStatus(pull,archive);
        if (pull.featuredStatus === 'featured') { aggregate.featured++; featured++; }
        if (pull.featuredStatus === 'off-banner') { aggregate.offBanner++; offBanner++; }
        counter.since5 = 0;
        counter.hasFiveAnchor = true;
        // A 5-star is an item of 4-star rarity or higher and fulfils the 4-star guarantee.
        counter.since4 = 0;
        counter.hasFourAnchor = true;
      } else if (pull.rarity === 4) {
        aggregate.four++;
        if (!pull.pity4Partial) aggregate.fourPitySamples.push(pull.pity4);
        counter.since4 = 0;
        counter.hasFourAnchor = true;
      }
    }

    Object.keys(stats).forEach(key => {
      const s = stats[key];
      s.current5Pity = counters[key].since5;
      s.current4Pity = counters[key].since4;
      s.current5PityPartial = !counters[key].hasFiveAnchor;
      s.current4PityPartial = !counters[key].hasFourAnchor;
      s.avgFivePity = average(s.fivePitySamples);
      s.avgFourPity = average(s.fourPitySamples);
      s.fivePitySamples = undefined;
      s.fourPitySamples = undefined;
      s.fiveRate = s.pulls ? s.five / s.pulls * 100 : 0;
      s.fourRate = s.pulls ? s.four / s.pulls * 100 : 0;
    });

    const fivePulls = normalized.filter(p => p.rarity === 5);
    const fiveStarDrops = { character:[], weapon:[], standard:[], beginner:[], chronicled:[] };
    fivePulls.forEach(pull => {
      if (fiveStarDrops[pull.poolType]) fiveStarDrops[pull.poolType].push(pull);
    });
    // The first visible record can start mid-pity because HoYoverse exposes only a
    // limited history window. Only pity intervals anchored by a known 5-star are
    // included in averages and best/worst comparisons.
    const fiveSamples = fivePulls.filter(p => !p.pity5Partial).map(p => p.pity5).filter(Number.isFinite);
    const knownBanner5 = featured + offBanner;
    return {
      pulls:normalized,
      fiveStarDrops,
      unknown,
      total:normalized.length,
      five:fivePulls.length,
      four:normalized.filter(p => p.rarity === 4).length,
      fiveRate:normalized.length ? fivePulls.length / normalized.length * 100 : 0,
      avgFivePity:average(fiveSamples),
      bestFivePity:fiveSamples.length ? Math.min(...fiveSamples) : null,
      worstFivePity:fiveSamples.length ? Math.max(...fiveSamples) : null,
      featured, offBanner,
      featuredRate:knownBanner5 ? featured / knownBanner5 * 100 : null,
      pools:stats
    };
  }

  function average(values) {
    if (!values || !values.length) return null;
    return values.reduce((sum,value) => sum + value,0) / values.length;
  }

  function exportUigf(rows, uid = '', timezone = 1, language = 'ru-ru', itemIdByName = {}) {
    const ordered = mergeRows([], rows || [], uid).sort((a,b) =>
      timestamp(a.time || a.date) - timestamp(b.time || b.date) ||
      text(a.name || a.item_name).localeCompare(text(b.name || b.item_name))
    );
    const usedIds = new Set(ordered.map(row => text(row.id || row.wish_id))
      .filter(id => /^\d{1,19}$/.test(id)));
    const emittedIds = new Set();
    const uidDigits = text(uid).replace(/\D/g, '');
    let nextId;
    try {
      nextId = uidDigits ? BigInt(uidDigits + '000000') : 1n;
    } catch { nextId = 1n; }
    if (nextId <= 0n || nextId.toString().length > 19) nextId = 1n;
    if (usedIds.size) {
      const maximum = [...usedIds].reduce((max,id) => BigInt(id) > max ? BigInt(id) : max, 0n);
      if (maximum >= nextId && maximum < 9999999999999999999n) nextId = maximum + 1n;
    }

    const nextUniqueId = () => {
      let attempts = 0;
      while (attempts < 1000) {
        if (nextId.toString().length > 19) nextId = 1n;
        const candidate = nextId.toString();
        nextId += 1n;
        attempts += 1;
        if (!usedIds.has(candidate) && !emittedIds.has(candidate)) {
          usedIds.add(candidate);
          emittedIds.add(candidate);
          return candidate;
        }
      }
      throw new Error('Unable to generate a unique UIGF record ID.');
    };

    const list = ordered.map(row => {
      const code = gachaType(row);
      const originalId = text(row.id || row.wish_id);
      const id = /^\d{1,19}$/.test(originalId) && !emittedIds.has(originalId)
        ? (emittedIds.add(originalId), originalId)
        : nextUniqueId();
      const name = text(row.name || row.item_name);
      const knownItemId = itemIdByName[normalizeName(name)] || itemIdByName[name] || '';
      const originalItemId = text(row.item_id || row.itemId);
      const itemId = /^\d+$/.test(originalItemId) && originalItemId !== '0'
        ? originalItemId
        : text(knownItemId || originalItemId || '0');
      return {
        uigf_gacha_type:code === '400' ? '301' : code,
        gacha_type:code,
        item_id:itemId,
        count:text(row.count || '1'),
        time:normalizeTime(row.time || row.date),
        name,
        item_type:text(row.item_type || row.itemType || row.raw?.item_type || ''),
        rank_type:text(row.rank_type || row.rarity || row.raw?.rank_type || ''),
        id
      };
    });
    return {
      info:{
        export_timestamp:Math.floor(Date.now()/1000),
        export_app:'AurumAscend',
        export_app_version:'1.1',
        version:'v4.2'
      },
      hk4e:[{
        uid:text(uid),
        timezone:Number.isInteger(Number(timezone)) ? Number(timezone) : 1,
        lang:language,
        list
      }]
    };
  }

  return {
    POOLS, field, normalizeTime, timestamp, gachaType, poolType, bannerLabel,
    extractRows, extractPaimonAccounts, parsePaimonCatalog, normalizePaimonAccount, normalizeRows, officialRecordId,
    recordKey, naturalBaseKey, isDuplicateRecord, mergeRows, reclassifyFeaturedEventCharacters, summarize, exportUigf,
    featuredStatus, normalizeName
  };
});

