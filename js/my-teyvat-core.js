/* Pure state helpers shared by browser storage, cloud sync, and future mobile clients. */
((root) => {
  'use strict';

  const isoNow = () => new Date().toISOString();
  const clone = value => JSON.parse(JSON.stringify(value));

  function defaultState() {
    return {
      schemaVersion: 1,
      profile: { nickname: '', server: 'Europe', updatedAt: isoNow() },
      roster: {},
      materials: {}
    };
  }

  function normalizeState(value) {
    const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    const base = defaultState();
    const profile = source.profile && typeof source.profile === 'object' ? source.profile : {};
    return {
      schemaVersion: 1,
      profile: {
        nickname: typeof profile.nickname === 'string' ? profile.nickname.slice(0, 60) : '',
        server: ['Europe', 'America', 'Asia', 'TW, HK, MO'].includes(profile.server) ? profile.server : 'Europe',
        updatedAt: typeof profile.updatedAt === 'string' ? profile.updatedAt : base.profile.updatedAt
      },
      roster: source.roster && typeof source.roster === 'object' && !Array.isArray(source.roster) ? source.roster : {},
      materials: source.materials && typeof source.materials === 'object' && !Array.isArray(source.materials) ? source.materials : {}
    };
  }

  function recordTime(value) {
    const parsed = Date.parse(value && value.updatedAt || '');
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function mergeMap(left, right) {
    const result = {};
    const keys = new Set([...Object.keys(left || {}), ...Object.keys(right || {})]);
    keys.forEach(key => {
      const a = left && left[key];
      const b = right && right[key];
      if (!a) result[key] = b;
      else if (!b) result[key] = a;
      else result[key] = recordTime(b) >= recordTime(a) ? b : a;
    });
    return result;
  }

  function mergeState(left, right) {
    const a = normalizeState(left);
    const b = normalizeState(right);
    return {
      schemaVersion: 1,
      profile: recordTime(b.profile) >= recordTime(a.profile) ? b.profile : a.profile,
      roster: mergeMap(a.roster, b.roster),
      materials: mergeMap(a.materials, b.materials)
    };
  }

  function updateCharacter(state, characterId, patch, timestamp = isoNow()) {
    const next = normalizeState(clone(state));
    const key = String(characterId || '').toLowerCase().replace(/[^a-z0-9_-]/g, '');
    if (!key) throw new Error('Character ID is required.');
    const current = next.roster[key] || {
      owned: false,
      planned: false,
      level: 1,
      targetLevel: 90,
      constellation: 0,
      updatedAt: timestamp
    };
    const merged = Object.assign({}, current, patch || {}, { updatedAt: timestamp });
    merged.owned = Boolean(merged.owned);
    merged.planned = Boolean(merged.planned) && !merged.owned;
    const level = Number(merged.level);
    const targetLevel = Number(merged.targetLevel);
    const constellation = Number(merged.constellation);
    merged.level = Math.max(1, Math.min(90, Number.isFinite(level) ? level : 1));
    merged.targetLevel = Math.max(1, Math.min(90, Number.isFinite(targetLevel) ? targetLevel : 90));
    merged.constellation = Math.max(0, Math.min(6, Number.isFinite(constellation) ? constellation : 0));
    next.roster[key] = merged;
    return next;
  }

  function updateProfile(state, patch, timestamp = isoNow()) {
    const next = normalizeState(clone(state));
    next.profile = Object.assign({}, next.profile, patch || {}, { updatedAt: timestamp });
    next.profile.nickname = String(next.profile.nickname || '').trim().slice(0, 60);
    if (!['Europe', 'America', 'Asia', 'TW, HK, MO'].includes(next.profile.server)) next.profile.server = 'Europe';
    return next;
  }

  function normalizeCharacterLookupKey(value) {
    return String(value ?? '').trim().toLowerCase().normalize('NFKD')
      .replace(/\\p{M}/gu, '')
      .replace(/ё/g, 'е')
      .replace(/[^\\p{L}\\p{N}]/gu, '');
  }

  function applyWishHistoryToRoster(state, characters, pulls, timestamp = isoNow()) {
    const nextState = normalizeState(clone(state));
    if (!Array.isArray(characters) || !Array.isArray(pulls) || !pulls.length) {
      return { state: nextState, changed: [], matched: 0 };
    }

    const idByName = new Map();
    for (const character of characters) {
      const id = String(character?.key || character?.id || '')
        .toLowerCase().replace(/[^a-z0-9_-]/g, '');
      if (!id) continue;
      const aliases = [
        character.key, character.id, character.name, character.nameRu,
        character.nameEn, character.name_ru, character.name_en
      ];
      for (const alias of aliases) {
        const key = normalizeCharacterLookupKey(alias);
        if (key && !idByName.has(key)) idByName.set(key, id);
      }
    }

    const counts = new Map();
    for (const pull of pulls) {
      if (!pull || typeof pull !== 'object') continue;
      const itemType = String(pull.item_type || pull.itemType || pull.type || '').toLowerCase();
      if (/weapon|оруж|武器/.test(itemType)) continue;

      const rarityRaw = pull.rank_type ?? pull.rarity ?? pull.stars ?? pull.star;
      const rarity = Number(rarityRaw);
      if (Number.isFinite(rarity) && rarity > 0 && rarity < 4) continue;

      const name = pull.name || pull.item_name || pull.itemName || pull.title;
      const key = normalizeCharacterLookupKey(name);
      const id = key ? idByName.get(key) : '';
      if (!id) continue;
      counts.set(id, (counts.get(id) || 0) + 1);
    }

    const changed = [];
    for (const [id, copies] of counts) {
      const current = nextState.roster[id] || {
        owned: false, planned: false, level: 1, targetLevel: 90, constellation: 0
      };
      const historyConstellation = Math.min(6, Math.max(0, copies - 1));
      const currentConstellation = Math.min(6, Math.max(0, Number(current.constellation) || 0));
      const constellation = Math.max(currentConstellation, historyConstellation);
      const alreadyApplied = Boolean(current.owned) && !current.planned &&
        currentConstellation === constellation &&
        Number(current.wishHistoryCopies) === copies &&
        Number(current.wishHistoryConstellation) === historyConstellation;
      if (alreadyApplied) continue;

      const updated = updateCharacter(nextState, id, {
        owned: true,
        planned: false,
        constellation,
        wishHistoryCopies: copies,
        wishHistoryConstellation: historyConstellation,
        wishHistoryUpdatedAt: timestamp
      }, timestamp);
      Object.assign(nextState, updated);
      changed.push({ id, copies, constellation, historyConstellation });
    }

    return { state: nextState, changed, matched: counts.size };
  }

  function summary(state) {
    const normalized = normalizeState(state);
    const entries = Object.values(normalized.roster);
    const owned = entries.filter(item => item && item.owned);
    const planned = entries.filter(item => item && item.planned);
    const leveling = owned.filter(item => Number(item.targetLevel) > Number(item.level));
    const trackedMaterials = Object.values(normalized.materials).filter(item => item && Number(item.quantity) > 0).length;
    return {
      owned: owned.length,
      planned: planned.length,
      leveling: leveling.length,
      trackedMaterials
    };
  }

  function hasUserData(state) {
    const normalized = normalizeState(state);
    return Boolean(
      normalized.profile.nickname ||
      normalized.roster && Object.keys(normalized.roster).length ||
      normalized.materials && Object.keys(normalized.materials).length
    );
  }

  root.AurumMyTeyvatCore = {
    defaultState,
    normalizeState,
    mergeState,
    updateCharacter,
    updateProfile,
    applyWishHistoryToRoster,
    summary,
    hasUserData
  };
})(typeof window !== 'undefined' ? window : globalThis);
