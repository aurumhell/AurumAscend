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
      .replace(/\p{M}/gu, '')
      .replace(/ё/g, 'е')
      .replace(/[^\p{L}\p{N}]/gu, '');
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


  const ROSTER_IMPORT_NAME_KEYS = new Set([
    'name', 'character', 'charactername', 'avatarname', 'localizedname',
    'displayname', 'nickname', 'nameen', 'nameru', 'namejp', 'namezh',
    'rolename', 'персонаж', 'имя', 'имяперсонажа', 'названиеперсонажа',
    '角色名', '角色名称', '角色名稱', '名字', 'キャラクター', 'キャラクター名', 'キャラ名'
  ].map(normalizeRosterImportField));
  const ROSTER_IMPORT_ID_KEYS = new Set([
    'key', 'id', 'avatarid', 'avatar_id', 'characterid', 'character_id',
    'avatarcode', 'characterkey', 'gameid', 'avatar'
  ].map(normalizeRosterImportField));
  const ROSTER_IMPORT_LEVEL_KEYS = new Set([
    'level', 'lv', 'charlevel', 'characterlevel', 'avatarlevel',
    'currentlevel', '角色等级', '等级', 'レベル', 'уровень'
  ].map(normalizeRosterImportField));
  const ROSTER_IMPORT_CONSTELLATION_KEYS = new Set([
    'constellation', 'constellationlevel', 'activedconstellationnum',
    'activeconstellationnum', 'cons', 'c', '命座', '命之座', '星座',
    'созвездие', 'уровеньсозвездия'
  ].map(normalizeRosterImportField));

  function normalizeRosterImportField(value) {
    return String(value ?? '').toLowerCase().normalize('NFKD')
      .replace(/\p{M}/gu, '')
      .replace(/[^a-z0-9\p{L}]/gu, '');
  }

  function rosterImportNumber(value, maximum) {
    if (value && typeof value === 'object') {
      value = value.level ?? value.value ?? value.count ?? value.current ?? value.constellation;
    }
    if (typeof value === 'string') {
      const match = value.match(/-?\d+/);
      if (!match) return null;
      value = match[0];
    }
    const number = Number(value);
    if (!Number.isFinite(number)) return null;
    return Math.max(0, Math.min(maximum, Math.trunc(number)));
  }

  function rosterImportField(record, acceptedKeys) {
    if (!record || typeof record !== 'object' || Array.isArray(record)) return undefined;
    for (const [key, value] of Object.entries(record)) {
      if (acceptedKeys.has(normalizeRosterImportField(key))) return value;
    }
    return undefined;
  }

  function rosterImportAliases(characters) {
    const aliases = new Map();
    const add = (value, id) => {
      if (value === undefined || value === null || value === '') return;
      const normalized = normalizeCharacterLookupKey(value);
      if (normalized && !aliases.has(normalized)) aliases.set(normalized, id);
    };
    for (const character of Array.isArray(characters) ? characters : []) {
      const id = String(character?.key || character?.id || '')
        .toLowerCase().replace(/[^a-z0-9_-]/g, '');
      if (!id) continue;
      for (const value of [
        character.key, character.id, character.name, character.nameRu,
        character.nameEn, character.name_ru, character.name_en,
        character.nameJP, character.nameJp, character.nameZh, character.nameZhCN,
        character.nameZhTW, character.nameCN, character.nameCHS, character.nameCHT,
        character.nameKR, character.nameKo, character.nameJapanese,
        character.localizedName, character.title
      ]) add(value, id);
      for (const group of [character.names, character.translations, character.localizedNames]) {
        if (group && typeof group === 'object') {
          for (const value of Object.values(group)) add(value, id);
        }
      }
    }
    return aliases;
  }

  function rosterImportCandidate(record, parentKey, aliases) {
    if (!record || typeof record !== 'object' || Array.isArray(record)) return null;
    const nested = [record.character, record.avatar, record.char, record.role]
      .find(value => value && typeof value === 'object' && !Array.isArray(value));
    const nameValue = rosterImportField(record, ROSTER_IMPORT_NAME_KEYS);
    const nestedName = nested && rosterImportField(nested, ROSTER_IMPORT_NAME_KEYS);
    const identityValues = [
      nameValue, nestedName,
      rosterImportField(record, ROSTER_IMPORT_ID_KEYS),
      nested && rosterImportField(nested, ROSTER_IMPORT_ID_KEYS),
      parentKey
    ];
    let id = '';
    for (const value of identityValues) {
      const candidate = value && typeof value === 'object'
        ? (value.name ?? value.key ?? value.id ?? '')
        : value;
      const normalized = normalizeCharacterLookupKey(candidate);
      if (normalized && aliases.has(normalized)) {
        id = aliases.get(normalized);
        break;
      }
    }
    if (!id) return null;

    const rawLevel = rosterImportField(record, ROSTER_IMPORT_LEVEL_KEYS) ??
      (nested && rosterImportField(nested, ROSTER_IMPORT_LEVEL_KEYS));
    const rawConstellation = rosterImportField(record, ROSTER_IMPORT_CONSTELLATION_KEYS) ??
      (nested && rosterImportField(nested, ROSTER_IMPORT_CONSTELLATION_KEYS));
    const level = rawLevel === undefined ? null : rosterImportNumber(rawLevel, 90);
    const constellation = rawConstellation === undefined ? null : rosterImportNumber(rawConstellation, 6);
    if (level === null && constellation === null) return null;
    return { id, level, constellation };
  }

  function parseCharacterRosterImport(source, characters) {
    if (!source || (typeof source !== 'object' && !Array.isArray(source))) {
      return { entries: [], matched: 0 };
    }
    const aliases = rosterImportAliases(characters);
    const entries = new Map();
    const visited = new WeakSet();
    let scanned = 0;

    function visit(value, parentKey = '', depth = 0) {
      if (!value || typeof value !== 'object' || depth > 12 || visited.has(value)) return;
      visited.add(value);
      scanned += 1;
      if (scanned > 30000) return;

      if (Array.isArray(value)) {
        for (const item of value) visit(item, '', depth + 1);
        return;
      }

      const candidate = rosterImportCandidate(value, parentKey, aliases);
      if (candidate) {
        const previous = entries.get(candidate.id) || { id: candidate.id, level: null, constellation: null };
        entries.set(candidate.id, {
          id: candidate.id,
          level: candidate.level === null ? previous.level : candidate.level,
          constellation: candidate.constellation === null ? previous.constellation : candidate.constellation
        });
      }
      for (const [key, child] of Object.entries(value)) {
        if (child && typeof child === 'object') visit(child, key, depth + 1);
      }
    }

    visit(source);
    return { entries: [...entries.values()], matched: entries.size };
  }

  function parseCharacterRosterCsv(source, characters) {
    const text = String(source ?? '').replace(/^\uFEFF/, '');
    if (!text.trim()) return { entries: [], matched: 0 };
    const firstLine = text.split(/\r?\n/, 1)[0] || '';
    const delimiters = [',', ';', '\t'];
    const delimiter = delimiters.sort((a, b) =>
      firstLine.split(b).length - firstLine.split(a).length
    )[0];
    const rows = [];
    let row = [];
    let cell = '';
    let quoted = false;
    for (let index = 0; index < text.length; index += 1) {
      const char = text[index];
      if (quoted) {
        if (char === '"' && text[index + 1] === '"') {
          cell += '"';
          index += 1;
        } else if (char === '"') quoted = false;
        else cell += char;
      } else if (char === '"' && cell === '') quoted = true;
      else if (char === delimiter) {
        row.push(cell);
        cell = '';
      } else if (char === '\n' || char === '\r') {
        if (char === '\r' && text[index + 1] === '\n') index += 1;
        row.push(cell);
        if (row.some(value => String(value).trim())) rows.push(row);
        row = [];
        cell = '';
      } else cell += char;
    }
    row.push(cell);
    if (row.some(value => String(value).trim())) rows.push(row);
    if (rows.length < 2) return { entries: [], matched: 0 };

    const headerIndex = rows.findIndex(candidate => {
      const normalized = candidate.map(normalizeRosterImportField);
      const hasName = normalized.some(key => ROSTER_IMPORT_NAME_KEYS.has(key));
      const hasStats = normalized.some(key =>
        ROSTER_IMPORT_LEVEL_KEYS.has(key) || ROSTER_IMPORT_CONSTELLATION_KEYS.has(key)
      );
      return hasName && hasStats;
    });
    if (headerIndex < 0) return { entries: [], matched: 0 };

    const headers = rows[headerIndex];
    const records = rows.slice(headerIndex + 1).map(values => {
      const record = {};
      headers.forEach((header, index) => {
        record[header] = values[index] ?? '';
      });
      return record;
    });
    return parseCharacterRosterImport(records, characters);
  }

  function applyCharacterRosterImport(state, entries, timestamp = isoNow()) {
    const nextState = normalizeState(clone(state));
    const changed = [];
    for (const item of Array.isArray(entries) ? entries : []) {
      const id = String(item?.id || '').toLowerCase().replace(/[^a-z0-9_-]/g, '');
      if (!id) continue;
      const current = nextState.roster[id] || {
        owned: false, planned: false, level: 1, targetLevel: 90, constellation: 0
      };
      const patch = { owned: true, planned: false };
      const level = rosterImportNumber(item.level, 90);
      const constellation = rosterImportNumber(item.constellation, 6);
      if (level !== null && level > 0) patch.level = level;
      if (constellation !== null) patch.constellation = constellation;
      const hasChanges = !current.owned || current.planned ||
        (patch.level !== undefined && Number(current.level) !== patch.level) ||
        (patch.constellation !== undefined && Number(current.constellation) !== patch.constellation);
      if (!hasChanges) continue;
      const updated = updateCharacter(nextState, id, patch, timestamp);
      Object.assign(nextState, updated);
      changed.push({ id, level: patch.level ?? current.level, constellation: patch.constellation ?? current.constellation });
    }
    return { state: nextState, changed };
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
    parseCharacterRosterImport,
    parseCharacterRosterCsv,
    applyCharacterRosterImport,
    summary,
    hasUserData
  };
})(typeof window !== 'undefined' ? window : globalThis);
