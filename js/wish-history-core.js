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
        const rawSourceType = text(pull.type || pull.item_type || pull.itemType || metadata.type).toLowerCase();
        const expectedKind = /weapon|оруж|武器/.test(rawSourceType) || group.poolType === 'weapon'
          ? 'weapon'
          : /character|персонаж|角色/.test(rawSourceType) || group.poolType === 'character'
            ? 'character' : '';
        const normalizedItemKey = normalizeName(itemKey);
        const localAssetEntry = Object.entries(dictionaries.itemAssets || {}).find(([id,candidate]) => {
          if (!candidate || (expectedKind && candidate.kind !== expectedKind)) return false;
          if (normalizeName(candidate.name) === normalizedItemName) return true;
          if (!normalizedItemKey || !candidate.image) return false;
          try {
            const fileName = decodeURIComponent(new URL(candidate.image).pathname.split('/').pop() || '');
            const iconToken = fileName
              .replace(/^UI_AvatarIcon_Side_/i,'')
              .replace(/^UI_AvatarIcon_/i,'')
              .replace(/^UI_EquipIcon_/i,'')
              .replace(/\\.[^.]+$/,'');
            return normalizeName(iconToken) === normalizedItemKey;
          } catch {
            return false;
          }
        });
        const itemId = text(
          pull.item_id || pull.itemId ||
          itemIds[normalizedItemName] ||
          itemIds[rawName] ||
          localAssetEntry?.[0] ||
          ''
        );
        const asset = dictionaries.itemAssets?.[itemId] || localAssetEntry?.[1] || {};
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
        rows.push({
          id:'',
          uid,
          gacha_type:group.gachaType,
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
        count:text(row.count || '1'),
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
    if (id) return recordUid + ':' + id;
    const code = gachaType(row);
    const time = normalizeTime(row.time || row.date);
    const name = text(row.name || row.item_name);
    return [recordUid, code, time, name].join(':');
  }

  function naturalRecordKeys(row, uid = '') {
    const prefix = [
      text(uid || row.uid),
      gachaType(row),
      normalizeTime(row.time || row.date)
    ];
    const keys = [];
    const itemId = text(row.item_id || row.itemId);
    const name = normalizeName(row.name || row.item_name);
    if (itemId && itemId !== '0') keys.push(prefix.concat(['item',itemId]).join(':'));
    if (name) keys.push(prefix.concat(['name',name]).join(':'));
    return keys.length ? keys : [prefix.concat(['unknown']).join(':')];
  }

  function naturalRecordKey(row, uid = '') {
    return naturalRecordKeys(row,uid)[0];
  }

  function mergeRows(existing, incoming, uid = '') {
    const merged = [];
    const byId = new Map();
    const byNatural = new Map();
    const add = row => {
      if (!row || typeof row !== 'object') return;
      const id = text(row.id || row.wish_id);
      const identity = id ? text(uid || row.uid) + ':' + id : '';
      const naturalKeys = naturalRecordKeys(row,uid);
      let index = identity ? byId.get(identity) : undefined;
      if (index === undefined) {
        const candidates = [...new Set(naturalKeys.flatMap(key => byNatural.get(key) || []))];
        index = candidates.find(candidate => {
          const previous = merged[candidate] || {};
          const previousId = text(previous.id || previous.wish_id);
          const previousPity = text(previous.pity ?? previous.pityCounter ?? '');
          const incomingPity = text(row.pity ?? row.pityCounter ?? '');
          if (previousPity && incomingPity && previousPity !== incomingPity) return false;
          return !id || !previousId || (previousPity && previousPity === incomingPity);
        });
      }

      if (index !== undefined) {
        const previous = merged[index];
        const combined = {...previous};
        Object.entries(row).forEach(([key,value]) => {
          if (value !== undefined && value !== null && value !== '') combined[key] = value;
        });
        if (!text(combined.id || combined.wish_id) && text(previous.id || previous.wish_id)) {
          combined.id = text(previous.id || previous.wish_id);
        }
        merged[index] = combined;
        const combinedId = text(combined.id || combined.wish_id);
        if (combinedId) byId.set(text(uid || combined.uid) + ':' + combinedId, index);
        naturalRecordKeys(combined,uid).forEach(key => {
          if (!byNatural.has(key)) byNatural.set(key,[]);
          if (!byNatural.get(key).includes(index)) byNatural.get(key).push(index);
        });
        return;
      }

      const nextIndex = merged.length;
      merged.push(row);
      if (identity) byId.set(identity,nextIndex);
      naturalKeys.forEach(key => {
        if (!byNatural.has(key)) byNatural.set(key,[]);
        byNatural.get(key).push(nextIndex);
      });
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

  function featuredStatus(pull, archive) {
    if (pull.rarity !== 5) return '';
    const type = pull.poolType;
    if (type !== 'character' && type !== 'weapon') return 'unknown';
    const date = text(pull.time).slice(0,10);
    if (!date || !Array.isArray(archive)) return 'unknown';
    const records = archive.filter(record =>
      record.type === type && record.startDate <= date && record.endDate >= date
    );
    if (!records.length) return 'unknown';
    // HoYoverse exposes the two simultaneous character wishes as 301 and 400.
    // 301 maps to the first wish in the archive and 400 to the second; the pity pool is shared.
    if (type === 'character' && pull.gachaType === '400' && records.length < 2) return 'unknown';
    const selected = type === 'character'
      ? records[pull.gachaType === '400' ? 1 : 0]
      : records[0];
    const featured = (selected.featured || []).filter(item =>
      item.kind === type || (type === 'character' && item.kind === 'character') ||
      (type === 'weapon' && item.kind === 'weapon')
    );
    if (!featured.length) return 'unknown';
    const pulled = normalizeName(pull.name);
    return featured.some(item =>
      pulled === normalizeName(item.name) || pulled === normalizeName(item.nameRu)
    ) ? 'featured' : 'off-banner';
  }

  function summarize(rows, archive = []) {
    const normalized = normalizeRows(rows).pulls;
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
      pull.pity5 = counter.since5;
      pull.pity4 = counter.since4;
      pull.pity5Partial = !counter.hasFiveAnchor;
      pull.pity4Partial = !counter.hasFourAnchor;
      aggregate.pulls++;

      if (pull.rarity === 5) {
        aggregate.five++;
        if (!pull.pity5Partial) aggregate.fivePitySamples.push(pull.pity5);
        aggregate.bestFivePity = aggregate.bestFivePity == null
          ? pull.pity5 : Math.min(aggregate.bestFivePity,pull.pity5);
        aggregate.worstFivePity = aggregate.worstFivePity == null
          ? pull.pity5 : Math.max(aggregate.worstFivePity,pull.pity5);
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
    // The first visible record can start mid-pity because HoYoverse exposes only a
    // limited history window. Only pity intervals anchored by a known 5-star are
    // included in averages and best/worst comparisons.
    const fiveSamples = fivePulls.filter(p => !p.pity5Partial).map(p => p.pity5).filter(Number.isFinite);
    const knownBanner5 = featured + offBanner;
    return {
      pulls:normalized,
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
    const ordered = [...(rows || [])].sort((a,b) =>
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
    extractRows, extractPaimonAccounts, normalizePaimonAccount, normalizeRows,
    recordKey, mergeRows, summarize, exportUigf,
    featuredStatus, normalizeName
  };
});

