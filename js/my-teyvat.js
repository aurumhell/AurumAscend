(() => {
  'use strict';

  const core = window.AurumMyTeyvatCore;
  const store = window.AurumMyTeyvatStore;
  const auth = window.AurumAuth;
  const $ = id => document.getElementById(id);
  const levelOptions = [1, 20, 40, 50, 60, 70, 80, 90];
  let characters = [];
  let state = core.defaultState();
  let documentRecord = null;
  let currentUser = null;
  let syncTimer = null;
  let syncing = false;
  let currentLanguage = 'ru';
  let importingWishHistory = false;
  let lastWishHistorySignature = '';
  let pendingRosterImport = null;

  const WISH_HISTORY_DB = 'aurumascend-wish-history';
  const SYNC_DELAY_MS = 60 * 1000;
  const WISH_HISTORY_UPDATED_KEY = 'aurumascend.wish-history.updatedAt';
  const LEGACY_WISH_HISTORY_KEY = 'aurumascend.wish-history.v1';

  const isEnglish = () => currentLanguage === 'en';
  const tx = (ru, en) => isEnglish() ? en : ru;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);

  function getCharacterId(character) {
    return String(character?.key || character?.id || '').toLowerCase().replace(/[^a-z0-9_-]/g, '');
  }

  function isExcludedCharacterId(value) {
    const id = typeof value === 'string' ? value : getCharacterId(value);
    return id === 'manekin' || id === 'manekina' || /^(aether|lumine)-/.test(id);
  }

  function characterName(character) {
    if (isEnglish()) return character?.name || character?.nameEn || character?.key || 'Unknown';
    const known = window.AurumI18n?.getKnownName?.('characters', character?.name || '', character?.key || '');
    return character?.nameRu || known || character?.name || character?.key || 'Неизвестный персонаж';
  }

  function imageFor(character) {
    const candidates = [
      character?.splashArt,
      character?.['splash-art'],
      character?.img?.banner,
      character?.img?.card,
      character?.img?.portrait,
      character?.img?.['icon-big'],
      character?.img?.icon,
      character?.image
    ];
    return candidates.find(value => typeof value === 'string' && /^https:\/\//i.test(value)) || '';
  }

  function enrichCharacterArt(character, assetCatalog) {
    const id = getCharacterId(character);
    const asset = assetCatalog?.characters?.[id] || {};
    const splash = asset.splashArt || asset['splash-art'] || asset.image || asset.portrait || '';
    if (typeof splash !== 'string' || !/^https:\/\//i.test(splash)) return character;

    const img = character?.img && typeof character.img === 'object' ? {...character.img} : {};
    for (const field of ['banner', 'card', 'portrait']) {
      if (typeof img[field] !== 'string' || !/^https:\/\//i.test(img[field])) img[field] = splash;
    }
    return {...character, img, splashArt: splash};
  }

  function defaultEntry() {
    return { owned: false, planned: false, level: 1, targetLevel: 90, constellation: 0 };
  }

  function entryFor(character) {
    return state.roster[getCharacterId(character)] || defaultEntry();
  }

  function setSyncStatus(message, status = 'local') {
    $('my-sync-status').textContent = message;
    $('my-sync-bar').dataset.state = status;
  }

  function renderStats() {
    const visibleState = {
      ...state,
      roster: Object.fromEntries(
        Object.entries(state.roster).filter(([id]) => !isExcludedCharacterId(id))
      )
    };
    const stats = core.summary(visibleState);
    $('my-owned-count').textContent = String(stats.owned);
    $('my-planned-count').textContent = String(stats.planned);
    $('my-leveling-count').textContent = String(stats.leveling);
    $('my-roster-total').textContent = String(characters.length || '—');
  }

  function levelSelect(characterId, field, value, label) {
    return '<label>' + esc(label) + '<select data-character-field="' + esc(field) + '" data-character-id="' + esc(characterId) + '">' +
      levelOptions.map(level => '<option value="' + level + '"' + (Number(value) === level ? ' selected' : '') + '>' + level + '</option>').join('') +
      '</select></label>';
  }

  function constellationSelect(characterId, value, label = tx('Созвездие', 'Constellation')) {
    return '<label>' + esc(label) + '<select data-character-field="constellation" data-character-id="' + esc(characterId) + '">' +
      Array.from({length:7}, (_, index) => '<option value="' + index + '"' + (Number(value) === index ? ' selected' : '') + '>C' + index + '</option>').join('') +
      '</select></label>';
  }

  function renderCharacters() {
    const grid = $('my-character-grid');
    const query = $('my-character-search').value.trim().toLocaleLowerCase();
    const filter = $('my-character-filter').value;
    const visible = characters.filter(character => {
      const id = getCharacterId(character);
      const entry = entryFor(character);
      const matchesText = !query || (characterName(character) + ' ' + (character.name || '') + ' ' + id).toLocaleLowerCase().includes(query);
      const matchesFilter = filter === 'all' || (filter === 'owned' && entry.owned) || (filter === 'planned' && entry.planned);
      return matchesText && matchesFilter;
    });

    if (!characters.length) {
      grid.innerHTML = '<div class="my-catalog-message">' +
        tx('Каталог пока недоступен. Подключись к интернету и обнови страницу, чтобы сохранить его для офлайн-режима.',
           'The character catalog is not available yet. Connect to the internet and reload to cache it for offline use.') +
        '</div>';
      return;
    }
    if (!visible.length) {
      grid.innerHTML = '<div class="my-catalog-message">' +
        tx('Ничего не найдено. Измени поиск или фильтр.', 'No characters found. Change your search or filter.') +
        '</div>';
      return;
    }

    grid.innerHTML = visible.map(character => {
      const id = getCharacterId(character);
      const entry = entryFor(character);
      const active = entry.owned || entry.planned;
      const plannedOnly = entry.planned && !entry.owned;
      const image = imageFor(character);
      const element = character.vision || character.element || '';
      const rarity = Math.max(1, Math.min(5, Number(character.rarity) || 4));
      const progression = entry.owned
        ? levelSelect(id, 'level', entry.level, tx('Сейчас', 'Current')) +
          levelSelect(id, 'targetLevel', entry.targetLevel, tx('Цель', 'Target')) +
          constellationSelect(id, entry.constellation)
        : plannedOnly
          ? constellationSelect(id, entry.constellation, tx('Целевое созвездие', 'Target constellation'))
          : '';
      return '<article class="my-char-card" data-character-card="' + esc(id) + '">' +
        '<div class="my-char-art">' +
          (image ? '<img src="' + esc(image) + '" alt="" loading="lazy" decoding="async" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span class="my-char-art-fallback" hidden>' + esc(characterName(character).slice(0,1)) + '</span>' : '<span class="my-char-art-fallback">' + esc(characterName(character).slice(0,1)) + '</span>') +
        '</div>' +
        '<div class="my-char-copy">' +
          '<h3>' + esc(characterName(character)) + '</h3>' +
          '<p class="my-char-meta">' + esc(element) + ' · ' + '★'.repeat(rarity) + '</p>' +
          '<div class="my-char-toggles">' +
            '<label class="my-char-toggle my-char-toggle--owned">' +
              '<input type="checkbox" data-character-action="owned" data-character-id="' + esc(id) + '"' + (entry.owned ? ' checked' : '') + '>' +
              '<span class="my-char-toggle-face"><span class="my-char-toggle-icon" aria-hidden="true">✓</span><span>' + tx('Получен', 'Owned') + '</span></span>' +
            '</label>' +
            '<label class="my-char-toggle my-char-toggle--planned">' +
              '<input type="checkbox" data-character-action="planned" data-character-id="' + esc(id) + '"' + (entry.planned ? ' checked' : '') + '>' +
              '<span class="my-char-toggle-face"><span class="my-char-toggle-icon" aria-hidden="true">✦</span><span>' + tx('В планах', 'Wishlist') + '</span></span>' +
            '</label>' +
          '</div>' +
          '<div class="my-char-progress' + (plannedOnly ? ' my-char-progress--planned' : '') + '"' + (active ? '' : ' hidden') + '>' +
            progression +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  function renderGoals() {
    const host = $('my-goal-list');
    const items = Object.entries(state.roster).map(([id, entry]) => {
      if (isExcludedCharacterId(id)) return null;
      if (!entry || (!entry.planned && !(entry.owned && Number(entry.targetLevel) > Number(entry.level)))) return null;
      const character = characters.find(item => getCharacterId(item) === id);
      return {id, entry, name: character ? characterName(character) : id};
    }).filter(Boolean).sort((a,b) => a.name.localeCompare(b.name));
    if (!items.length) {
      host.innerHTML = '<div class="my-goal-empty">' +
        tx('Пока нет целей. Отметь персонажа в планах или задай ему целевой уровень.',
           'No goals yet. Add a character to your wishlist or set a target level.') +
        '</div>';
      return;
    }
    host.innerHTML = items.map(item => {
      const line = item.entry.planned && !item.entry.owned
        ? tx('Хочу получить · целевое созвездие C', 'Wishlist · target constellation C') + Number(item.entry.constellation || 0)
        : tx('Уровень ', 'Level ') + Number(item.entry.level || 1) + ' → ' + Number(item.entry.targetLevel || 90);
      return '<article class="my-goal-item"><div><b>' + esc(item.name) + '</b><small>' + esc(line) + '</small></div><span class="my-goal-chip">' + (item.entry.owned ? tx('Прокачка', 'Building') : tx('Желаемый', 'Wanted')) + '</span></article>';
    }).join('');
  }

  function renderProfile() {
    $('my-user-label').textContent = currentUser ? currentUser.email || '' : tx('Локальный профиль', 'Local profile');
    $('my-account-link').textContent = currentUser ? tx('Аккаунт', 'Account') : tx('Войти / регистрация', 'Sign in / Register');
  }

  function render() {
    renderStats();
    renderCharacters();
    renderGoals();
    renderProfile();
  }

  async function persistLocal() {
    if (!documentRecord) return;
    documentRecord.state = state;
    documentRecord.dirty = true;
    documentRecord.savedAt = new Date().toISOString();
    if (documentRecord.userId && !documentRecord.baseRevision) documentRecord.baseRevision = documentRecord.revision || 0;
    try {
      const storage = await store.putDocument(documentRecord);
      setSyncStatus(
        storage === 'indexeddb'
          ? tx('Сохранено на устройстве', 'Saved on this device')
          : tx('Сохранено в резервном хранилище браузера', 'Saved in browser fallback storage'),
        currentUser ? (navigator.onLine ? 'local' : 'offline') : 'local'
      );
    } catch (error) {
      setSyncStatus(error.message || tx('Не удалось сохранить данные', 'Could not save data'), 'error');
    }
    scheduleSync();
  }

  function scheduleSync() {
    clearTimeout(syncTimer);
    if (!currentUser) return;
    syncTimer = setTimeout(() => { syncRemote(); }, SYNC_DELAY_MS);
  }

  function applySyncedState(nextState) {
    const previous = JSON.stringify(state);
    state = core.normalizeState(nextState);
    if (documentRecord) documentRecord.state = state;
    if (JSON.stringify(state) !== previous) render();
  }

  async function syncRemote() {
    if (syncing || !currentUser || !navigator.onLine || !auth?.client || !documentRecord) {
      if (!navigator.onLine) setSyncStatus(tx('Нет интернета · изменения сохранены локально', 'Offline · changes saved locally'), 'offline');
      return;
    }
    syncing = true;
    const userId = currentUser.id;
    setSyncStatus(tx('Синхронизируем аккаунт…', 'Syncing account…'), 'local');
    try {
      for (let attempt = 0; attempt < 4; attempt += 1) {
        if (!currentUser || currentUser.id !== userId) return;
        const { data: remote, error: readError } = await auth.client
          .from('my_teyvat_state')
          .select('state,revision,updated_at')
          .eq('user_id', userId)
          .maybeSingle();
        if (readError) throw readError;

        if (!remote) {
          if (!documentRecord.dirty || !core.hasUserData(state)) {
            documentRecord.revision = 0;
            documentRecord.baseRevision = 0;
            await store.putDocument(documentRecord);
            setSyncStatus(tx('Аккаунт готов · изменения появятся после первого сохранения', 'Account ready · data will sync after your first change'), 'synced');
            return;
          }
          const { data: inserted, error: insertError } = await auth.client
            .from('my_teyvat_state')
            .insert({user_id: userId, state: state, revision: 1})
            .select('revision,updated_at')
            .maybeSingle();
          if (insertError && insertError.code === '23505') continue;
          if (insertError) throw insertError;
          documentRecord.revision = Number(inserted?.revision || 1);
          documentRecord.baseRevision = documentRecord.revision;
          documentRecord.dirty = false;
          await store.putDocument(documentRecord);
          setSyncStatus(tx('Профиль синхронизирован', 'Profile synchronized'), 'synced');
          return;
        }

        const remoteRevision = Number(remote.revision || 1);
        const merged = documentRecord.dirty ? core.mergeState(remote.state, state) : core.normalizeState(remote.state);
        const changed = JSON.stringify(merged) !== JSON.stringify(core.normalizeState(remote.state));
        if (!changed) {
          applySyncedState(remote.state);
          documentRecord.state = state;
          documentRecord.revision = remoteRevision;
          documentRecord.baseRevision = remoteRevision;
          documentRecord.dirty = false;
          await store.putDocument(documentRecord);
          setSyncStatus(tx('Синхронизировано с аккаунтом', 'Synced with your account'), 'synced');
          return;
        }

        const { data: updated, error: updateError } = await auth.client
          .from('my_teyvat_state')
          .update({
            state: merged,
            revision: remoteRevision + 1,
            updated_at: new Date().toISOString()
          })
          .eq('user_id', userId)
          .eq('revision', remoteRevision)
          .select('revision,updated_at')
          .maybeSingle();
        if (updateError) throw updateError;
        if (!updated) continue;

        applySyncedState(merged);
        documentRecord.state = merged;
        documentRecord.revision = Number(updated.revision || remoteRevision + 1);
        documentRecord.baseRevision = documentRecord.revision;
        documentRecord.dirty = false;
        await store.putDocument(documentRecord);
        setSyncStatus(tx('Синхронизировано с аккаунтом', 'Synced with your account'), 'synced');
        return;
      }
      setSyncStatus(tx('Профиль менялся на другом устройстве. Нажми «Синхронизировать» ещё раз.', 'This profile changed on another device. Press Sync again.'), 'error');
    } catch (error) {
      console.warn('My Teyvat sync failed:', error);
      setSyncStatus(
        navigator.onLine
          ? tx('Не удалось синхронизировать. Локальная копия сохранена.', 'Sync failed. Your local copy is safe.')
          : tx('Нет интернета · изменения сохранены локально', 'Offline · changes saved locally'),
        navigator.onLine ? 'error' : 'offline'
      );
    } finally {
      syncing = false;
    }
  }

  async function activateUser(user) {
    currentUser = user || null;
    const key = currentUser ? 'user:' + currentUser.id : 'guest';
    let saved = await store.getDocument(key);
    if (!saved && currentUser) {
      const guest = await store.getDocument('guest');
      if (guest && core.hasUserData(guest.state)) {
        const shouldImport = window.confirm(tx(
          'На этом устройстве найден гостевой профиль. Перенести его коллекцию в аккаунт ' + (currentUser.email || '') + '?',
          'A guest profile was found on this device. Move its collection into account ' + (currentUser.email || '') + '?'
        ));
        if (shouldImport) {
          saved = {
            key,
            userId: currentUser.id,
            state: guest.state,
            revision: 0,
            baseRevision: 0,
            dirty: true,
            savedAt: new Date().toISOString()
          };
        }
      }
    }
    documentRecord = saved || {
      key,
      userId: currentUser?.id || null,
      state: core.defaultState(),
      revision: 0,
      baseRevision: 0,
      dirty: false,
      savedAt: new Date().toISOString()
    };
    documentRecord.key = key;
    documentRecord.userId = currentUser?.id || null;
    state = core.normalizeState(documentRecord.state);
    render();
    if (currentUser) {
      if (navigator.onLine) await syncRemote();
      else setSyncStatus(tx('Вход выполнен · офлайн-копия доступна на этом устройстве', 'Signed in · offline copy available on this device'), 'offline');
    } else {
      setSyncStatus(tx('Локальный режим · войди, чтобы синхронизировать данные между устройствами', 'Local mode · sign in to sync across devices'), 'local');
    }
  }

  async function loadCatalog() {
    try {
      const row = await window.GenshinSupabase.getCharacterCatalog();
      characters = Array.isArray(row.characters)
        ? row.characters
          .filter(character => !isExcludedCharacterId(getCharacterId(character)))
          .map(character => enrichCharacterArt(character, row.asset_catalog))
        : [];
      await store.putCatalog(characters);
    } catch (error) {
      console.warn('Could not refresh the character catalog:', error);
      const cached = await store.getCatalog();
      characters = Array.isArray(cached?.characters)
        ? cached.characters.filter(character => !isExcludedCharacterId(getCharacterId(character)))
        : [];
      if (characters.length) setSyncStatus(tx('Офлайн-каталог загружен из кеша устройства', 'Offline catalog loaded from device cache'), 'offline');
    }
    renderStats();
    renderCharacters();
    renderGoals();
  }

  function openWishHistoryDatabase() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error('IndexedDB недоступна'));
        return;
      }
      const request = window.indexedDB.open(WISH_HISTORY_DB, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains('histories')) {
          db.createObjectStore('histories', {keyPath: 'profileId'});
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Не удалось открыть историю молитв.'));
      request.onblocked = () => reject(new Error('База истории молитв занята другой вкладкой.'));
    });
  }

  async function readWishHistory() {
    if (window.indexedDB) {
      let db = null;
      try {
        db = await openWishHistoryDatabase();
        const stored = await new Promise((resolve, reject) => {
          const transaction = db.transaction('histories', 'readonly');
          const request = transaction.objectStore('histories').get('active');
          request.onsuccess = () => resolve(request.result || null);
          request.onerror = () => reject(request.error || new Error('Не удалось прочитать историю молитв.'));
        });
        if (stored && Array.isArray(stored.pulls)) return stored;
      } catch (error) {
        console.warn('Wish history IndexedDB read failed:', error);
      } finally {
        db?.close();
      }
    }

    try {
      const legacy = JSON.parse(localStorage.getItem(LEGACY_WISH_HISTORY_KEY) || 'null');
      if (legacy && Array.isArray(legacy.pulls)) return legacy;
    } catch (error) {
      console.warn('Wish history fallback could not be read.');
    }
    return null;
  }

  async function importWishHistoryIntoRoster() {
    if (importingWishHistory || !documentRecord || !characters.length) return;
    importingWishHistory = true;
    try {
      const history = await readWishHistory();
      if (!history || !Array.isArray(history.pulls) || !history.pulls.length) return;

      const signature = [
        String(history.uid || ''),
        String(history.updatedAt || ''),
        String(history.pulls.length)
      ].join(':');
      if (signature === lastWishHistorySignature) return;
      lastWishHistorySignature = signature;

      const result = core.applyWishHistoryToRoster(state, characters, history.pulls);
      if (!result.changed.length) return;

      state = result.state;
      render();
      await persistLocal();
      setSyncStatus(
        tx('История круток учтена: обновлено персонажей — ', 'Wish history applied: characters updated — ') +
          result.changed.length + '.',
        'local'
      );
    } catch (error) {
      console.warn('Could not apply wish history to My Teyvat:', error);
    } finally {
      importingWishHistory = false;
    }
  }


  function setRosterImportStatus(message, kind = 'info') {
    const status = $('my-roster-import-status');
    status.textContent = message;
    status.dataset.kind = kind;
  }

  async function readRosterZip(file) {
    if (file.size > 20 * 1024 * 1024) throw new Error(tx('ZIP слишком большой (максимум 20 МБ).', 'ZIP file is too large (20 MB maximum).'));
    const bytes = new Uint8Array(await file.arrayBuffer());
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const u16 = offset => view.getUint16(offset, true);
    const u32 = offset => view.getUint32(offset, true);
    let endOffset = -1;
    const minOffset = Math.max(0, bytes.length - 65557);
    for (let offset = bytes.length - 22; offset >= minOffset; offset -= 1) {
      if (u32(offset) === 0x06054b50) {
        endOffset = offset;
        break;
      }
    }
    if (endOffset < 0) throw new Error(tx('Не удалось прочитать ZIP-архив.', 'Could not read the ZIP archive.'));
    const totalEntries = u16(endOffset + 10);
    const centralOffset = u32(endOffset + 16);
    if (totalEntries === 0xffff || centralOffset === 0xffffffff || totalEntries > 500) {
      throw new Error(tx('Этот ZIP использует неподдерживаемый формат архива.', 'This ZIP uses an unsupported archive format.'));
    }

    const decoder = new TextDecoder('utf-8');
    const files = [];
    let cursor = centralOffset;
    let totalExpanded = 0;
    for (let index = 0; index < totalEntries; index += 1) {
      if (cursor + 46 > bytes.length || u32(cursor) !== 0x02014b50) {
        throw new Error(tx('Структура ZIP-архива повреждена.', 'The ZIP archive structure is damaged.'));
      }
      const flags = u16(cursor + 8);
      const method = u16(cursor + 10);
      const compressedSize = u32(cursor + 20);
      const uncompressedSize = u32(cursor + 24);
      const nameLength = u16(cursor + 28);
      const extraLength = u16(cursor + 30);
      const commentLength = u16(cursor + 32);
      const localOffset = u32(cursor + 42);
      const nameStart = cursor + 46;
      const name = decoder.decode(bytes.slice(nameStart, nameStart + nameLength));
      cursor = nameStart + nameLength + extraLength + commentLength;

      const lowerName = name.toLowerCase();
      if (!(lowerName.endsWith('.json') || lowerName.endsWith('.csv')) || lowerName.endsWith('/')) continue;
      if (flags & 1) throw new Error(tx('ZIP содержит защищённый паролем файл. Убери защиту и повтори импорт.', 'The ZIP contains a password-protected file. Remove the protection and retry.'));
      if (compressedSize > 12 * 1024 * 1024 || uncompressedSize > 12 * 1024 * 1024) {
        throw new Error(tx('Файл внутри ZIP слишком большой.', 'A file inside the ZIP is too large.'));
      }
      totalExpanded += uncompressedSize;
      if (totalExpanded > 24 * 1024 * 1024) throw new Error(tx('Содержимое ZIP превышает лимит 24 МБ.', 'The ZIP contents exceed the 24 MB limit.'));
      if (localOffset + 30 > bytes.length || u32(localOffset) !== 0x04034b50) {
        throw new Error(tx('Не удалось прочитать файл внутри ZIP.', 'Could not read a file inside the ZIP.'));
      }
      const localNameLength = u16(localOffset + 26);
      const localExtraLength = u16(localOffset + 28);
      const dataOffset = localOffset + 30 + localNameLength + localExtraLength;
      if (dataOffset + compressedSize > bytes.length) throw new Error(tx('Данные файла в ZIP обрезаны.', 'A file in the ZIP is truncated.'));
      const compressed = bytes.slice(dataOffset, dataOffset + compressedSize);
      let expanded;
      if (method === 0) expanded = compressed;
      else if (method === 8) {
        if (typeof DecompressionStream !== 'function') {
          throw new Error(tx('Этот браузер не умеет распаковывать ZIP. Скачай JSON отдельно или открой сайт в актуальном Chrome.', 'This browser cannot decompress ZIP files. Extract the JSON separately or use an up-to-date Chrome browser.'));
        }
        try {
          const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
          expanded = new Uint8Array(await new Response(stream).arrayBuffer());
        } catch {
          throw new Error(tx('Не удалось распаковать файл из ZIP.', 'Could not decompress a file from the ZIP.'));
        }
      } else {
        continue;
      }
      if (expanded.length !== uncompressedSize) throw new Error(tx('Размер файла в ZIP не совпадает с заголовком.', 'The ZIP entry size does not match its header.'));
      files.push({ name, type: lowerName.endsWith('.json') ? 'json' : 'csv', text: decoder.decode(expanded) });
    }
    if (!files.length) throw new Error(tx('В ZIP не найдено файлов JSON или CSV.', 'No JSON or CSV files were found in the ZIP.'));
    return files;
  }

  async function analyzeRosterImportFile(file) {
    const extension = file.name.split('.').pop().toLowerCase();
    let files;
    if (extension === 'zip') files = await readRosterZip(file);
    else if (extension === 'json' || file.type === 'application/json') files = [{name:file.name, type:'json', text:await file.text()}];
    else if (extension === 'csv' || file.type === 'text/csv') files = [{name:file.name, type:'csv', text:await file.text()}];
    else throw new Error(tx('Выбери ZIP, JSON или CSV-файл.', 'Choose a ZIP, JSON, or CSV file.'));

    files.sort((a, b) => {
      const score = item => (item.type === 'json' ? 10 : 0) + (/character|avatar|roster/i.test(item.name) ? 5 : 0);
      return score(b) - score(a);
    });
    const combined = new Map();
    const errors = [];
    for (const item of files) {
      try {
        const parsed = item.type === 'json'
          ? core.parseCharacterRosterImport(JSON.parse(item.text), characters)
          : core.parseCharacterRosterCsv(item.text, characters);
        for (const entry of parsed.entries) {
          const previous = combined.get(entry.id);
          combined.set(entry.id, previous ? {
            id: entry.id,
            level: previous.level ?? entry.level,
            constellation: previous.constellation ?? entry.constellation
          } : entry);
        }
      } catch (error) {
        errors.push(error.message || String(error));
      }
    }
    const entries = [...combined.values()];
    if (!entries.length) {
      throw new Error(errors[0] || tx(
        'В файле не найдены персонажи из каталога AurumAscend. Проверь, что это экспорт персонажей HoYoLAB, а не файл оружия или артефактов.',
        'No characters from the AurumAscend catalog were found. Make sure this is a HoYoLAB character export, not a weapon or artifact file.'
      ));
    }
    return { entries, sourceFiles: files.length };
  }

  function showRosterImportPreview(entries, fileName) {
    const preview = $('my-roster-import-preview');
    const list = $('my-roster-import-list');
    const count = entries.length;
    $('my-roster-import-summary').textContent = tx(
      'Файл «' + fileName + '»: найдено персонажей — ' + count + '. Будут обновлены уровень и созвездие; целевые уровни сохранятся. Остальные записи коллекции не изменятся.',
      'File "' + fileName + '": found ' + count + ' characters. Level and constellation will be updated; target levels will be preserved. Other roster entries will stay unchanged.'
    );
    const rows = entries.slice(0, 15).map(entry => {
      const character = characters.find(item => getCharacterId(item) === entry.id);
      const name = character ? characterName(character) : entry.id;
      const level = entry.level === null ? '' : tx(' · ур. ', ' · Lv. ') + entry.level;
      const constellation = entry.constellation === null ? '' : ' · C' + entry.constellation;
      return '<li>' + esc(name + level + constellation) + '</li>';
    });
    if (count > 15) rows.push('<li>' + esc(tx('И ещё персонажей: ', 'And more characters: ') + (count - 15)) + '</li>');
    list.innerHTML = rows.join('');
    preview.hidden = false;
    $('my-roster-import-apply').disabled = false;
  }

  $('my-roster-import-file').addEventListener('change', async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    pendingRosterImport = null;
    $('my-roster-import-preview').hidden = true;
    $('my-roster-import-apply').disabled = true;
    setRosterImportStatus(tx('Читаем файл локально…', 'Reading file locally…'));
    try {
      if (!characters.length) throw new Error(tx('Каталог персонажей ещё не загружен. Обнови страницу и повтори импорт.', 'The character catalog has not loaded yet. Reload the page and retry.'));
      const result = await analyzeRosterImportFile(file);
      pendingRosterImport = result.entries;
      showRosterImportPreview(result.entries, file.name);
      setRosterImportStatus(tx('Файл проверен. Данные не отправлялись на сервер.', 'File validated. No data was sent to a server.'), 'success');
    } catch (error) {
      setRosterImportStatus(error.message || tx('Не удалось прочитать файл.', 'Could not read the file.'), 'error');
    } finally {
      event.target.value = '';
    }
  });

  $('my-roster-import-apply').addEventListener('click', async () => {
    if (!pendingRosterImport?.length || !documentRecord) return;
    const result = core.applyCharacterRosterImport(state, pendingRosterImport);
    pendingRosterImport = null;
    $('my-roster-import-apply').disabled = true;
    if (!result.changed.length) {
      $('my-roster-import-preview').hidden = true;
      setRosterImportStatus(tx('Коллекция уже совпадает с файлом — изменений нет.', 'Your roster already matches this file — no changes were needed.'), 'success');
      return;
    }
    state = result.state;
    render();
    await persistLocal();
    $('my-roster-import-preview').hidden = true;
    setRosterImportStatus(
      tx('Импорт завершён: обновлено персонажей — ', 'Import complete: characters updated — ') + result.changed.length + '.',
      'success'
    );
  });

  document.addEventListener('change', event => {
    const input = event.target;
    const id = input.dataset.characterId;
    if (id && input.dataset.characterAction) {
      const action = input.dataset.characterAction;
      const current = state.roster[id] || defaultEntry();
      const patch = {};
      if (action === 'owned') {
        patch.owned = input.checked;
        if (input.checked) patch.planned = false;
      } else if (action === 'planned') {
        patch.planned = input.checked && !current.owned;
      }
      state = core.updateCharacter(state, id, patch);
      persistLocal();
      render();
      return;
    }
    if (id && input.dataset.characterField) {
      state = core.updateCharacter(state, id, {[input.dataset.characterField]: Number(input.value)});
      persistLocal();
      renderStats();
      renderGoals();
      return;
    }
  });

  $('my-character-search').addEventListener('input', renderCharacters);
  $('my-character-filter').addEventListener('change', renderCharacters);
  $('my-sync-now').addEventListener('click', syncRemote);
  $('my-export-data').addEventListener('click', () => {
    const output = {
      format: 'AurumAscend-MyTeyvat',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      state: state
    };
    const blob = new Blob([JSON.stringify(output, null, 2)], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'AurumAscend-MyTeyvat.json';
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  window.addEventListener('online', () => {
    setSyncStatus(tx('Интернет восстановлен · проверяем синхронизацию…', 'Back online · checking sync…'), 'local');
    syncRemote();
  });
  window.addEventListener('offline', () => {
    setSyncStatus(tx('Нет интернета · изменения сохраняются на устройстве', 'Offline · changes are saved on this device'), 'offline');
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') importWishHistoryIntoRoster();
  });
  window.addEventListener('focus', importWishHistoryIntoRoster);
  window.addEventListener('storage', event => {
    if (event.key === WISH_HISTORY_UPDATED_KEY) {
      lastWishHistorySignature = '';
      importWishHistoryIntoRoster();
    }
  });
  document.addEventListener('aurum-language-change', event => {
    currentLanguage = event.detail?.language === 'en' ? 'en' : 'ru';
    render();
  });

  async function init() {
    try { await window.AurumI18n?.ready; } catch {}
    currentLanguage = window.AurumI18n?.getLanguage?.() === 'en' ? 'en' : 'ru';
    await loadCatalog();
    if (auth?.available) {
      auth.onChange((event, session) => {
        const nextUser = session?.user || null;
        if ((nextUser?.id || null) !== (currentUser?.id || null)) {
          setTimeout(() => activateUser(nextUser), 0);
        }
      });
      try {
        const result = await auth.ready;
        await activateUser(result?.data?.session?.user || null);
      } catch {
        await activateUser(null);
      }
    } else {
      await activateUser(null);
    }
    await importWishHistoryIntoRoster();
    if (!navigator.onLine) setSyncStatus(tx('Нет интернета · работаем с локальной копией', 'Offline · using the local copy'), 'offline');
  }

  init().catch(error => {
    console.error('My Teyvat initialization failed:', error);
    setSyncStatus(tx('Не удалось загрузить профиль. Перезагрузи страницу.', 'Could not load your profile. Reload the page.'), 'error');
  });
})();
