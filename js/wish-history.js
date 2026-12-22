(() => {
  'use strict';

  const Core = window.AurumWishHistoryCore;
  if (!Core) throw new Error('Wish history core is not loaded.');

  const $ = id => document.getElementById(id);
  const DB_NAME = 'aurumascend-wish-history';
  const DB_VERSION = 1;
  const LEGACY_KEY = 'aurumascend.wish-history.v1';
  const ACTIVE_PROFILE_KEY = 'aurumascend.wish-history.active-profile';
  const PROFILE_STORAGE_PREFIX = 'aurumascend.wish-history.profile.';
  const PAGE_SIZE = 50;
  const API_PAGE_SIZE = 20;
  const MAX_PAGES_PER_TYPE = 500;
  const TYPES = [
    { code:'100', label:'Молитва новичка' },
    { code:'200', label:'Стандартная молитва' },
    { code:'301', label:'Молитва события персонажа I' },
    { code:'400', label:'Молитва события персонажа II' },
    { code:'302', label:'Молитва события оружия' },
    { code:'500', label:'Хроникальное / специальное желание' }
  ];
  const SERVER_TIMEZONES = { Europe:1, America:-5, Asia:8, China:8 };

  const ui = {
    file:$('file-input'), drop:$('drop-zone'),
    importMessage:$('import-message'), autoMessage:$('auto-import-message'),
    results:$('results-section'), empty:$('wish-empty-state'),
    importView:$('wish-import-view'), pullsView:$('wish-pulls-view'),
    tabImport:$('wish-tab-import'), tabPulls:$('wish-tab-pulls'),
    tabPullsCount:$('wish-tab-pulls-count'),
    dropCards:$('wish-drop-cards'), dropCount:$('wish-drop-count'),
    loadMoreDrops:$('wish-load-more-drops'),
    autoButton:$('auto-import-button'), cancelButton:$('cancel-auto-import-button'),
    progressWrap:$('auto-import-progress-wrap'), progress:$('auto-import-progress'),
    progressPercent:$('auto-import-percent'), progressStage:$('auto-import-stage'),
    url:$('wish-history-url'), server:$('wish-server'),
    bannerFilter:$('history-banner-filter'), rarityFilter:$('history-rarity-filter'),
    search:$('history-search'), rows:$('wish-rows'), loadMore:$('history-load-more'),
    pageLabel:$('history-page-label')
  };

  let saved = { version:2, uid:'', region:'', server:'Europe', updatedAt:'', pulls:[] };
  let archiveRecords = [];
  let wishItemAssets = {};
  let wishAssetsByName = new Map();
  let importController = null;
  let visibleRows = PAGE_SIZE;
  let currentSummary = null;
  let indexedDbAvailable = true;
  let pendingPaimonImport = null;
  let pendingUigfImport = null;
  let paimonLookups = null;
  let paimonLookupsPromise = null;
  let uigfItemIdByName = null;
  let uigfItemIdPromise = null;
  let uigfRussianNamesById = {};
  let selectedProfileUid = null;

  let historyChannel = null;
  try {
    if ('BroadcastChannel' in window) historyChannel = new BroadcastChannel('aurumascend-wish-history');
  } catch {}

  function profileStoreKey(uid) {
    return uid ? 'uid:' + String(uid) : 'active';
  }

  function profileStorageKey(uid) {
    return uid ? PROFILE_STORAGE_PREFIX + String(uid) : LEGACY_KEY;
  }

  async function refreshHistoryFromAnotherTab(uid) {
    const targetUid = String(uid || '');
    if (String(saved.uid || '') !== targetUid) return;
    try {
      const latest = await loadSavedHistory(targetUid);
      const pulls = Core.mergeRows(saved.pulls,latest.pulls,targetUid);
      if (pulls.length === saved.pulls.length && latest.updatedAt === saved.updatedAt) return;
      saved = {...latest,pulls};
      updateResults();
      void renderAccountSelector();
      showMessage(ui.importMessage,'История обновлена из другой открытой вкладки.','success');
    } catch (error) {
      console.warn('Could not refresh wish history from another tab.',error);
    }
  }

  historyChannel?.addEventListener('message',event=>{
    if (event.data?.type === 'updated') void refreshHistoryFromAnotherTab(event.data.uid);
  });
  window.addEventListener('storage',event=>{
    if (event.key === 'aurumascend.wish-history.updatedAt') {
      void refreshHistoryFromAnotherTab(saved.uid);
    }
  });

  function setSelectedProfileUid(uid) {
    selectedProfileUid = String(uid || '');
    try { localStorage.setItem(ACTIVE_PROFILE_KEY,selectedProfileUid || '__new__'); } catch {}
  }

  function getSelectedProfileUid() {
    if (selectedProfileUid !== null) return selectedProfileUid;
    try {
      const value = localStorage.getItem(ACTIVE_PROFILE_KEY);
      if (value === '__new__') return '';
      if (value) return value;
    } catch {}
    return null;
  }

  function emptyHistory(uid = '') {
    return {version:2,uid:String(uid || ''),region:'',server:'Europe',updatedAt:'',pulls:[]};
  }

  function normalizeStoredHistory(value,uid = '') {
    const recordUid = String(value?.uid || uid || '');
    return {
      version:2, uid:recordUid, region:String(value?.region || ''),
      server:String(value?.server || 'Europe'), updatedAt:String(value?.updatedAt || ''),
      pulls:Core.mergeRows([],Array.isArray(value?.pulls) ? value.pulls : [],recordUid)
    };
  }

  function openDatabase() {
    return new Promise((resolve,reject) => {
      if (!window.indexedDB) { reject(new Error('IndexedDB недоступна')); return; }
      const request = indexedDB.open(DB_NAME,DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains('histories')) db.createObjectStore('histories',{keyPath:'profileId'});
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Не удалось открыть локальную базу.'));
      request.onblocked = () => reject(new Error('Локальная база занята другой вкладкой.'));
    });
  }

  async function idbGetAll() {
    const db = await openDatabase();
    try {
      return await new Promise((resolve,reject) => {
        const tx = db.transaction('histories','readonly');
        const request = tx.objectStore('histories').getAll();
        request.onsuccess = () => resolve(Array.isArray(request.result) ? request.result : []);
        request.onerror = () => reject(request.error || new Error('Ошибка чтения IndexedDB.'));
      });
    } finally { db.close(); }
  }

  async function idbPut(value) {
    const db = await openDatabase();
    try {
      return await new Promise((resolve,reject) => {
        const tx = db.transaction('histories','readwrite');
        const store = tx.objectStore('histories');
        const uid = String(value.uid || '');
        const profileId = profileStoreKey(uid);
        const request = store.get(profileId);
        let persisted = null;
        request.onsuccess = () => {
          const previous = request.result || null;
          persisted = {
            ...(previous || {}),
            ...value,
            version:2,
            uid,
            region:String(value.region || previous?.region || ''),
            server:String(value.server || previous?.server || 'Europe'),
            updatedAt:new Date().toISOString(),
            pulls:(()=>{
              const combined = Core.mergeRows(
                Array.isArray(previous?.pulls) ? previous.pulls : [],
                Array.isArray(value.pulls) ? value.pulls : [],
                uid
              );
              // A repair pass can enrich one source row (for example with the
              // Paimon item slug) after the first merge. Re-run the merge so that
              // older copies in IndexedDB can now reconcile with that enriched row.
              return Core.mergeRows([],combined,uid);
            })(),
            profileId
          };
          store.put(persisted);
        };
        request.onerror = () => {
          try { tx.abort(); } catch {}
        };
        tx.oncomplete = () => resolve(persisted);
        tx.onerror = () => reject(tx.error || new Error('Ошибка записи IndexedDB.'));
        tx.onabort = () => reject(tx.error || request.error || new Error('Запись IndexedDB отменена.'));
      });
    } finally { db.close(); }
  }

  async function idbDelete(uid = '') {
    const db = await openDatabase();
    try {
      return await new Promise((resolve,reject) => {
        const tx = db.transaction('histories','readwrite');
        tx.objectStore('histories').delete(profileStoreKey(uid));
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error || new Error('Ошибка очистки IndexedDB.'));
      });
    } finally { db.close(); }
  }

  function readLegacyHistories(uid = '',allowOtherProfiles = false) {
    const keys = [profileStorageKey(uid)];
    if (uid || allowOtherProfiles) keys.push(LEGACY_KEY);
    if (allowOtherProfiles) {
      try {
        for (let index=0; index<localStorage.length; index++) {
          const key = localStorage.key(index);
          if (key && key.startsWith(PROFILE_STORAGE_PREFIX) && !keys.includes(key)) keys.push(key);
        }
      } catch {}
    }
    const records = [];
    for (const key of keys) {
      try {
        const value = JSON.parse(localStorage.getItem(key) || 'null');
        if (!value || !Array.isArray(value.pulls)) continue;
        if (uid && String(value.uid || '') !== uid) continue;
        if (!uid && !allowOtherProfiles && String(value.uid || '')) continue;
        records.push(value);
      } catch {}
    }
    return records.sort((a,b)=>String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
  }

  async function loadSavedHistory(uid) {
    const explicit = arguments.length > 0;
    const preference = explicit ? String(uid || '') : getSelectedProfileUid();
    let targetUid = preference == null ? '' : preference;
    let current = null;
    let databaseRecords = [];

    try {
      databaseRecords = await idbGetAll();
      if (preference === null) {
        current = databaseRecords.find(record => record.profileId === 'active') ||
          databaseRecords.filter(record => Array.isArray(record.pulls) && record.pulls.length)
            .sort((a,b)=>String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))[0] || null;
        targetUid = String(current?.uid || '');
      } else {
        current = databaseRecords.find(record => record.profileId === profileStoreKey(targetUid)) || null;
        if (!current && targetUid) {
          current = databaseRecords.find(record => record.profileId === 'active' && String(record.uid || '') === targetUid) || null;
        }
        if (!current && !targetUid) {
          current = databaseRecords.find(record => record.profileId === 'active' && !record.uid) || null;
        }
      }
      indexedDbAvailable = true;
    } catch (error) {
      indexedDbAvailable = false;
      console.warn('IndexedDB unavailable; using localStorage fallback.',error);
    }

    // Consolidate every local copy for the same UID. Choosing only the newest
    // timestamp can silently discard pulls imported from another browser/source.
    let legacyRecords = readLegacyHistories(
      targetUid,
      !explicit && preference === null && !current
    );
    if (!current && preference === null && legacyRecords.length) {
      const newest = legacyRecords[0];
      targetUid = String(newest.uid || '');
      legacyRecords = legacyRecords.filter(record => String(record.uid || '') === targetUid);
    }

    const candidates = [
      ...(current ? [current] : []),
      ...legacyRecords.filter(record => String(record.uid || '') === targetUid)
    ];
    if (!candidates.length) {
      if (!explicit) setSelectedProfileUid(targetUid);
      return emptyHistory(targetUid);
    }

    const newest = [...candidates].sort((a,b)=>
      String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))
    )[0];
    const restored = normalizeStoredHistory({
      ...newest,
      uid:targetUid,
      region:current?.region || newest.region || '',
      server:current?.server || newest.server || inferServerFromUid(targetUid) || 'Europe',
      pulls:candidates.reduce((merged,record)=>
        Core.mergeRows(merged,Array.isArray(record.pulls) ? record.pulls : [],targetUid),[])
    },targetUid);

    const historyRepaired = Boolean(current && (
      restored.pulls.length !== (Array.isArray(current.pulls) ? current.pulls.length : 0) ||
      restored.pulls.some((pull,index) =>
        String(pull.gachaType || pull.gacha_type || '') !==
        String(current.pulls?.[index]?.gachaType || current.pulls?.[index]?.gacha_type || '')
      )
    ));
    const shouldConsolidate = !current || candidates.length > 1 ||
      current.profileId !== profileStoreKey(targetUid) || historyRepaired;
    if (shouldConsolidate && indexedDbAvailable) {
      try {
        const persisted = await idbPut(restored);
        if (persisted) Object.assign(restored,persisted);
        if (current?.profileId === 'active' && targetUid) await idbDelete('');
        try {
          const keys = Array.from({length:localStorage.length},(_,index)=>localStorage.key(index));
          keys.forEach(key=>{
            if (!key || !(key === LEGACY_KEY || key.startsWith(PROFILE_STORAGE_PREFIX))) return;
            try {
              const record = JSON.parse(localStorage.getItem(key) || 'null');
              if (record && String(record.uid || '') === targetUid) localStorage.removeItem(key);
            } catch {}
          });
        } catch {}
      } catch (error) {
        indexedDbAvailable = false;
        console.warn('Could not consolidate local wish history copies.',error);
        try { localStorage.setItem(profileStorageKey(targetUid),JSON.stringify(restored)); } catch {}
      }
    } else if (!indexedDbAvailable) {
      try { localStorage.setItem(profileStorageKey(targetUid),JSON.stringify(restored)); } catch {}
    }

    if (!explicit) setSelectedProfileUid(targetUid);
    return restored;
  }

  async function persistHistory(value) {
    let next = {
      version:2, uid:String(value.uid || ''), region:String(value.region || ''),
      server:String(value.server || 'Europe'), updatedAt:new Date().toISOString(),
      pulls:Core.mergeRows([],Array.isArray(value.pulls) ? value.pulls : [],value.uid)
    };
    try {
      const persisted = await idbPut(next);
      if (persisted) next = persisted;
      indexedDbAvailable = true;
      try { localStorage.removeItem(profileStorageKey(next.uid)); } catch {}
    } catch (error) {
      indexedDbAvailable = false;
      const fallbackCopies = readLegacyHistories(next.uid,false);
      fallbackCopies.forEach(record=>{
        next.pulls = Core.mergeRows(record.pulls,next.pulls,next.uid);
        if (String(record.updatedAt || '') > String(next.updatedAt || '')) next.updatedAt = record.updatedAt;
      });
      try { localStorage.setItem(profileStorageKey(next.uid),JSON.stringify(next)); }
      catch { throw new Error('Браузер не смог сохранить историю. Скачай резервную копию и освободи место.'); }
    }
    saved = next;
    setSelectedProfileUid(next.uid);
    try { localStorage.setItem('aurumascend.wish-history.updatedAt',next.updatedAt); } catch {}
    try { historyChannel?.postMessage({type:'updated',uid:next.uid,updatedAt:next.updatedAt}); } catch {}
    try { if (navigator.storage?.persist) await navigator.storage.persist(); } catch {}
    void renderAccountSelector();
    return next;
  }

  async function getSavedAccountRecords() {
    const byUid = new Map();
    let records = [];
    try { records = await idbGetAll(); } catch {}
    const remember = record => {
      const uid = String(record?.uid || '');
      if (!uid || !Array.isArray(record?.pulls) || !record.pulls.length) return;
      const previous = byUid.get(uid);
      if (!previous) {
        byUid.set(uid,normalizeStoredHistory(record,uid));
        return;
      }
      const newest = String(record.updatedAt || '') > String(previous.updatedAt || '') ? record : previous;
      byUid.set(uid,normalizeStoredHistory({
        ...newest,
        uid,
        region:record.region || previous.region || '',
        server:record.server || previous.server || 'Europe',
        updatedAt:newest.updatedAt || '',
        pulls:Core.mergeRows(previous.pulls,record.pulls,uid)
      },uid));
    };
    records.forEach(remember);
    try {
      for (let index=0; index<localStorage.length; index++) {
        const key = localStorage.key(index);
        if (!key || !(key.startsWith(PROFILE_STORAGE_PREFIX) || key === LEGACY_KEY)) continue;
        try { remember(JSON.parse(localStorage.getItem(key) || 'null')); } catch {}
      }
    } catch {}
    return Array.from(byUid.values()).sort((a,b)=>
      String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))
    );
  }

  async function renderAccountSelector() {
    const select = $('wish-account-select');
    const switcher = $('wish-account-switcher');
    if (!select || !switcher) return;
    const accounts = await getSavedAccountRecords();
    select.replaceChildren();
    const addOption = document.createElement('option');
    addOption.value = '__new__';
    addOption.textContent = accounts.length ? 'Добавить новый аккаунт…' : 'Новый аккаунт';
    select.append(addOption);
    accounts.forEach(account => {
      const option = document.createElement('option');
      option.value = account.uid;
      option.textContent = 'UID ' + account.uid + ' · ' + account.pulls.length.toLocaleString('ru-RU') + ' записей';
      select.append(option);
    });
    const activeUid = saved.uid || getSelectedProfileUid() || '';
    select.value = activeUid && accounts.some(account => account.uid === activeUid) ? activeUid : '__new__';
    switcher.hidden = accounts.length === 0 && !saved.uid;
  }

  async function switchSavedAccount(uid) {
    if (uid === '__new__') {
      setSelectedProfileUid('');
      saved = emptyHistory();
      ui.server.value = 'Europe';
      updateResults();
      activateMainTab('import');
      showMessage(ui.importMessage,'Загрузи файл истории или выполни автоимпорт — новый UID будет сохранён отдельно.');
      await renderAccountSelector();
      return;
    }
    const restored = await loadSavedHistory(uid);
    saved = restored;
    setSelectedProfileUid(uid);
    ui.server.value = restored.server || inferServerFromUid(uid) || 'Europe';
    updateResults();
    activateMainTab(restored.pulls.length ? 'pulls' : 'import');
    showMessage(ui.importMessage,'Открыта история UID ' + uid + '. Новые записи будут объединены только с этим аккаунтом.','success');
    await renderAccountSelector();
  }

  function showMessage(node,text,kind) {
    if (!node) return;
    node.textContent = text;
    node.className = 'wish-lab-message' + (kind ? ' is-' + kind : '');
  }

  function setProgress(percent,stage) {
    ui.progressWrap.hidden = false;
    ui.progress.style.width = Math.max(0,Math.min(100,percent)) + '%';
    ui.progressPercent.textContent = Math.round(percent) + '%';
    ui.progressStage.textContent = stage;
  }

  function clearProgress() {
    ui.progressWrap.hidden = true;
    ui.progress.style.width = '0%';
    ui.progressPercent.textContent = '0%';
  }

  function getSupabaseConfig() {
    try {
      return typeof SUPABASE_CONFIG !== 'undefined' ? SUPABASE_CONFIG : null;
    } catch { return null; }
  }

  function parseHistoryUrl(value) {
    let url;
    try { url = new URL(value); }
    catch { throw new Error('Ссылка выглядит некорректно. Вставь полный URL истории, а не только authkey.'); }
    if (url.protocol !== 'https:' || url.username || url.password) {
      throw new Error('Принимается только полная HTTPS-ссылка истории молитв.');
    }
    const key = url.searchParams.get('authkey');
    if (!key || key.length < 20) throw new Error('В ссылке не найден параметр authkey. Скопируй полный URL из истории игры.');
    return url;
  }

  async function requestWishPage(historyUrl,server,gachaType,page,endId,signal) {
    const config = getSupabaseConfig();
    if (!config?.url || !config?.publishableKey || !config?.anonKey) {
      throw new Error('Не найдена публичная конфигурация Supabase. Обнови страницу после публикации.');
    }
    const endpoint = config.url.replace(/\/$/,'') + '/functions/v1/wish-history-proxy';
    const response = await fetch(endpoint,{
      method:'POST',
      headers:{
        'Content-Type':'application/json',
        apikey:config.publishableKey,
        Authorization:'Bearer ' + config.anonKey
      },
      body:JSON.stringify({
        historyUrl,server,gachaType,page,endId,size:API_PAGE_SIZE,lang:'ru-ru'
      }),
      cache:'no-store',
      signal
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = data.message || data.error || '';
      if (response.status === 401 || response.status === 403) {
        throw new Error('Прокси импорта отклонил запрос. Проверь авторизацию и адрес сайта.');
      }
      throw new Error(detail || ('Не удалось получить страницу истории (HTTP ' + response.status + ').'));
    }
    if (Number(data.retcode) !== 0) {
      const detail = String(data.message || '');
      if (/authkey|token|expired|invalid|失效/i.test(detail)) {
        throw new Error('Временная ссылка истекла или больше не действует. Получи новую ссылку из игры.');
      }
      throw new Error(detail || ('HoYoverse вернул код ошибки ' + data.retcode + '.'));
    }
    return data;
  }

  function addUidToRows(rows,uid,typeCode) {
    return rows.map(row => ({
      ...row,
      uid:String(row.uid || uid || ''),
      gacha_type:String(row.gacha_type || row.gachaType || typeCode)
    }));
  }

  function knownKeys(rows,uid) {
    const index = { byId:new Set(), byBase:new Map() };
    for (const row of rows || []) rememberKnownRecord(index,row,uid);
    return index;
  }

  function hasKnownRecord(index,row,uid) {
    const id = String(row?.id || row?.wish_id || '').trim();
    if (id && index.byId.has(Core.recordKey(row,uid))) return true;
    const base = Core.naturalBaseKey(row,uid);
    return (index.byBase.get(base) || []).some(previous => Core.isDuplicateRecord(previous,row,uid));
  }

  function rememberKnownRecord(index,row,uid) {
    if (!row || typeof row !== 'object') return;
    const id = String(row.id || row.wish_id || '').trim();
    if (id) index.byId.add(Core.recordKey(row,uid));
    const base = Core.naturalBaseKey(row,uid);
    if (!index.byBase.has(base)) index.byBase.set(base,[]);
    index.byBase.get(base).push(row);
  }

  function sleep(ms,signal) {
    return new Promise((resolve,reject) => {
      if (signal?.aborted) { reject(new DOMException('Импорт остановлен.','AbortError')); return; }
      const timer = setTimeout(done,ms);
      function done() { signal?.removeEventListener('abort',cancel); resolve(); }
      function cancel() { clearTimeout(timer); signal?.removeEventListener('abort',cancel); reject(new DOMException('Импорт остановлен.','AbortError')); }
      signal?.addEventListener('abort',cancel,{once:true});
    });
  }

  async function runAutomaticImport() {
    const historyUrl = ui.url.value.trim();
    const server = ui.server.value;
    if (!historyUrl) {
      showMessage(ui.autoMessage,'Вставь полную ссылку истории молитв из игры.','error');
      ui.url.focus();
      return;
    }
    try { parseHistoryUrl(historyUrl); }
    catch (error) { showMessage(ui.autoMessage,error.message,'error'); return; }

    const button = ui.autoButton;
    importController = new AbortController();
    const signal = importController.signal;
    let working = await loadSavedHistory();
    if (working.uid === '') working.uid = '';
    ui.server.disabled = true;
    ui.url.disabled = true;
    button.disabled = true;
    ui.cancelButton.hidden = false;
    button.textContent = 'Импорт выполняется…';
    setProgress(1,'Подключение к HoYoverse…');
    showMessage(ui.autoMessage,'Временная ссылка используется только для чтения истории и не сохраняется. Можно остановить импорт — уже сохранённые страницы останутся на месте.');

    let requestCount = 0;
    let totalAdded = 0;
    let detectedUid = working.uid;
    let detectedRegion = working.region;
    try {
      for (let typeIndex=0; typeIndex<TYPES.length; typeIndex++) {
        const type = TYPES[typeIndex];
        if (signal.aborted) throw new DOMException('Импорт остановлен.','AbortError');
        let page = 1;
        let endId = '0';
        let finished = false;
        let pagesForType = 0;
        let keys = knownKeys(working.pulls,detectedUid);

        while (page <= MAX_PAGES_PER_TYPE) {
          if (signal.aborted) throw new DOMException('Импорт остановлен.','AbortError');
          setProgress(2 + (typeIndex / TYPES.length) * 90,
            'Проверяю ' + type.label + ' · страница ' + page + '…');

          const payload = await requestWishPage(historyUrl,server,type.code,page,endId,signal);
          detectedRegion = payload.data?.region || detectedRegion;
          const apiRows = Array.isArray(payload.data?.list) ? payload.data.list : [];
          if (!apiRows.length) { finished = true; break; }

          const pageRows = addUidToRows(apiRows,detectedUid,type.code);
          const pageUid = pageRows.map(row => String(row.uid || '')).find(Boolean) || '';
          if (pageUid && detectedUid !== pageUid) {
            detectedUid = pageUid;
            working = await loadSavedHistory(pageUid);
            setSelectedProfileUid(pageUid);
            saved = working;
            keys = knownKeys(working.pulls,detectedUid);
          }

          const pageAlreadyKnown = pageRows.every(row => hasKnownRecord(keys,row,detectedUid));
          if (pageAlreadyKnown) { finished = true; break; }

          let pageAdded = 0;
          for (const row of pageRows) {
            if (hasKnownRecord(keys,row,detectedUid)) continue;
            rememberKnownRecord(keys,row,detectedUid);
            working.pulls.push(row);
            pageAdded++;
          }
          totalAdded += pageAdded;
          pagesForType++;
          requestCount++;
          working.uid = detectedUid;
          working.region = detectedRegion;
          working.server = server;
          working.pulls = Core.mergeRows([],working.pulls,detectedUid);

          // Checkpoint every few pages so a long first import can be resumed safely.
          if (pageAdded && (pagesForType % 5 === 0 || apiRows.length < API_PAGE_SIZE)) {
            working = await persistHistory(working);
          }

          const percent = Math.min(95,4 + ((typeIndex + Math.min(1,pagesForType / 18)) / TYPES.length) * 90);
          setProgress(percent,type.label + ' · ' + working.pulls.length.toLocaleString('ru-RU') + ' записей сохранено');
          if (apiRows.length < API_PAGE_SIZE) { finished = true; break; }

          const last = apiRows[apiRows.length - 1];
          if (!last.id) throw new Error('HoYoverse не вернул ID последней записи для перехода к следующей странице.');
          endId = String(last.id);
          page++;
          await sleep(220,signal);
        }

        if (!finished && page > MAX_PAGES_PER_TYPE) {
          throw new Error('Достигнут защитный предел страниц для «' + type.label + '». Импорт остановлен; уже полученная история сохранена.');
        }
        working = await persistHistory(working);
        const donePct = 4 + ((typeIndex + 1) / TYPES.length) * 90;
        setProgress(donePct,'Проверено: ' + type.label);
      }

      working.pulls = Core.mergeRows([],working.pulls,detectedUid);
      working.uid = detectedUid;
      working.region = detectedRegion;
      working.server = server;
      working = await persistHistory(working);
      const count = working.pulls.length;
      const summary = updateResults();
      activateMainTab('pulls');
      setProgress(100,'Импорт завершён');
      const detail = totalAdded
        ? 'Добавлено ' + totalAdded.toLocaleString('ru-RU') + ' новых записей.'
        : 'Новых записей нет — история уже актуальна.';
      showMessage(ui.autoMessage,detail + ' Всего в архиве: ' + count.toLocaleString('ru-RU') +
        (detectedUid ? ' · UID ' + detectedUid : '') + '. Запрошено страниц: ' + requestCount + '.','success');
      ui.url.value = '';
      if (!summary.total) showMessage(ui.autoMessage,'Импорт завершён, но API не вернул записей для выбранного аккаунта.','error');
    } catch (error) {
      if (error.name === 'AbortError') {
        try {
          if (working.pulls.length) await persistHistory(working);
        } catch (saveError) {
          console.warn('Could not checkpoint interrupted wish import.',saveError);
        }
        updateResults();
        showMessage(ui.autoMessage,'Импорт остановлен. Сохранено: ' + working.pulls.length.toLocaleString('ru-RU') + ' записей. Можно продолжить новым импортом.','error');
      } else {
        try {
          if (working.pulls.length) await persistHistory(working);
        } catch {}
        updateResults();
        showMessage(ui.autoMessage,(error.message || 'Не удалось получить историю от HoYoverse.') +
          (working.pulls.length ? ' Уже сохранённые записи не потеряны.' : ''),'error');
      }
    } finally {
      importController = null;
      ui.server.disabled = false;
      ui.url.disabled = false;
      button.disabled = false;
      button.innerHTML = 'Импортировать историю из HoYoverse <span>↗</span>';
      ui.cancelButton.hidden = true;
    }
  }

  function parseCsv(value) {
    const lines = String(value).replace(/^\uFEFF/,'').split(/\r?\n/).filter(line => line.trim());
    if (!lines.length) return [];
    const delimiter = (lines[0].match(/;/g)||[]).length > (lines[0].match(/,/g)||[]).length ? ';' : ',';
    const parseLine = line => {
      const cells = [];
      let current = '', quoted = false;
      for (let i=0;i<line.length;i++) {
        const ch = line[i];
        if (ch === '"') {
          if (quoted && line[i+1] === '"') { current += '"'; i++; }
          else quoted = !quoted;
        } else if (ch === delimiter && !quoted) { cells.push(current); current=''; }
        else current += ch;
      }
      cells.push(current);
      return cells;
    };
    const headers = parseLine(lines[0]).map(value=>value.trim());
    return lines.slice(1).map(line => {
      const cells = parseLine(line);
      return Object.fromEntries(headers.map((header,index)=>[header,cells[index] ?? '']));
    });
  }

  function inferServerFromUid(uid) {
    const first = String(uid || '').trim().charAt(0);
    if (first === '6') return 'America';
    if (first === '7') return 'Europe';
    if (first === '8') return 'Asia';
    if (first === '9' || first === '1' || first === '2') return 'China';
    return '';
  }

  async function importRawRows(rows,uid,label) {
    const incoming = Core.normalizeRows(rows,uid);
    if (!incoming.pulls.length) throw new Error('Не найдено записей с распознаваемыми датой и названием предмета.');
    const incomingUids = Array.from(new Set(incoming.pulls.map(pull=>String(pull.uid || '')).filter(Boolean)));
    if (incomingUids.length > 1) {
      throw new Error('В файле найдены записи нескольких UID. Выбери один аккаунт при импорте или раздели файл на отдельные UID.');
    }
    const activeUid = getSelectedProfileUid();
    const nextUid = incomingUids[0] || String(uid || (activeUid == null ? saved.uid : activeUid) || '');
    const current = await loadSavedHistory(nextUid);
    const merged = Core.mergeRows(current.pulls,incoming.pulls,nextUid);
    if (!merged.length) throw new Error('После объединения не осталось корректных записей.');
    const inferredServer = inferServerFromUid(nextUid);
    const server = current.uid && current.uid === nextUid
      ? (current.server || inferredServer || ui.server.value)
      : (inferredServer || current.server || ui.server.value);
    ui.server.value = server;
    saved = await persistHistory({...current,uid:nextUid,server,pulls:merged});
    updateResults();
    activateMainTab('pulls');
    const added = Math.max(0,merged.length-current.pulls.length);
    showMessage(ui.importMessage,'Добавлено ' + added.toLocaleString('ru-RU') +
      ' новых записей из «' + label + '». Всего сохранено: ' + merged.length.toLocaleString('ru-RU') +
      '. Пропущено строк: ' + incoming.skipped + '.','success');
    ui.file.value = '';
    return {added,total:merged.length,skipped:incoming.skipped};
  }

  async function loadFile(file) {
    if (!file) return;
    pendingPaimonImport = null;
    pendingUigfImport = null;
    $('paimon-account-picker').hidden = true;
    const extension = file.name.split('.').pop().toLowerCase();
    try {
      let raw;
      let uid = '';
      if (extension === 'json') {
        const source = JSON.parse(await file.text());
        const uigfAccounts = extractUigfAccounts(source);
        if (uigfAccounts.length > 1) {
          showUigfAccountPicker(file.name,uigfAccounts);
          ui.file.value = '';
          return;
        }
        if (uigfAccounts.length === 1) {
          raw = uigfAccounts[0].rows;
          uid = uigfAccounts[0].uid;
        } else {
          if (await preparePaimonImport(source,file.name)) { ui.file.value = ''; return; }
          const extracted = Core.extractRows(source);
          raw = extracted.rows;
          uid = extracted.uid;
        }
      } else if (extension === 'csv') {
        raw = parseCsv(await file.text());
      } else if (extension === 'xlsx' || extension === 'xls') {
        if (!window.XLSX) throw new Error('Библиотека Excel не загрузилась. Используй JSON / CSV или проверь подключение.');
        const bytes = await file.arrayBuffer();
        const workbook = window.XLSX.read(bytes,{type:'array',cellDates:true});
        let best = [];
        for (const sheet of workbook.SheetNames) {
          const values = window.XLSX.utils.sheet_to_json(workbook.Sheets[sheet],{defval:'',raw:true});
          if (values.length > best.length) best = values;
        }
        raw = best;
      } else {
        throw new Error('Этот формат файла не поддерживается.');
      }
      await importRawRows(raw,uid,file.name);
    } catch (error) {
      showMessage(ui.importMessage,error.message || 'Не удалось прочитать файл.','error');
    } finally {
      ui.file.value = '';
    }
  }

  function formatNumber(value,maximumFractionDigits = 1) {
    if (value == null || !Number.isFinite(value)) return '—';
    return value.toLocaleString('ru-RU',{maximumFractionDigits});
  }

  function formatTime(value) {
    const s = String(value || '');
    const match = s.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}:\d{2})(?::\d{2})?/);
    if (match) return match[3] + '.' + match[2] + '.' + match[1] + ' · ' + match[4];
    return s || '—';
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  }

  function activateMainTab(tab) {
    const showPulls = tab === 'pulls';
    ui.importView.hidden = showPulls;
    ui.pullsView.hidden = !showPulls;
    ui.tabImport.classList.toggle('is-active',!showPulls);
    ui.tabPulls.classList.toggle('is-active',showPulls);
    ui.tabImport.setAttribute('aria-selected',String(!showPulls));
    ui.tabPulls.setAttribute('aria-selected',String(showPulls));
    ui.tabImport.tabIndex = showPulls ? -1 : 0;
    ui.tabPulls.tabIndex = showPulls ? 0 : -1;
  }

  function pullKind(pull) {
    if (pull.itemType === 'weapon' || pull.poolType === 'weapon') return 'weapon';
    if (pull.itemType === 'character' || pull.poolType === 'character') return 'character';
    return 'item';
  }

  function pullBannerInfo(pull) {
    const date = String(pull.time || '').slice(0,10);
    const language = document.documentElement.lang === 'en' ? 'en' : 'ru';
    const matches = archiveRecords.filter(record =>
      record.startDate <= date && record.endDate >= date &&
      (record.type === pull.poolType ||
        (pull.poolType === 'chronicled' && ['chronicled','lightrace'].includes(record.type)))
    );
    let selectedIndex = 0;
    if (pull.poolType === 'character' && pull.gachaType === '400') selectedIndex = 1;
    const selected = matches[selectedIndex] || null;
    const featuredNames = Array.isArray(selected?.featured)
      ? selected.featured
        .filter(item => item.kind === pull.poolType || (pull.poolType === 'character' && item.kind === 'character') ||
          (pull.poolType === 'weapon' && item.kind === 'weapon'))
        .map(item => item.nameRu || item.name).filter(Boolean)
      : [];
    const fallback = TYPES.find(entry=>entry.code === String(pull.gachaType))?.label || Core.bannerLabel(pull.gachaType);
    const typeLabel = selected?.type === 'lightrace'
      ? (language === 'en' ? 'Lightrace Wish' : 'Молитва света')
      : pull.poolType === 'character'
        ? 'Ивентовый баннер персонажа ' + (pull.gachaType === '400' ? 'II' : 'I')
        : pull.poolType === 'weapon' ? 'Ивентовый баннер оружия'
        : pull.poolType === 'standard' ? 'Стандартный баннер'
        : pull.poolType === 'beginner' ? 'Молитва новичка'
        : pull.poolType === 'chronicled' ? (language === 'en' ? 'Chronicled Wish' : 'Хроникальная молитва')
        : fallback;
    if (selected) {
      const key = 'archive:' + String(selected.id || [selected.type,selected.startDate,selected.endDate,selected.title].join(':')) +
        ':' + String(pull.gachaType);
      const featuredTitle = featuredNames.join(' / ');
      const title = selected.type === 'lightrace'
        ? (language === 'en' ? (selected.title || 'Heavenlit Prophecy') : (selected.titleRu || 'Небесное пророчество'))
        : (featuredTitle || (language !== 'en' && selected.titleRu) || selected.title || typeLabel);
      const dateRange = selected.startDate && selected.endDate
        ? formatTime(selected.startDate + ' 00:00:00').split(' · ')[0] + ' — ' +
          formatTime(selected.endDate + ' 00:00:00').split(' · ')[0]
        : '';
      return {key,title,typeLabel,dateRange,latest:pull.timestamp,sortDate:selected.startDate || date};
    }
    const key = 'pool:' + String(pull.poolType || 'unknown');
    return {key,title:typeLabel,typeLabel,dateRange:'',latest:pull.timestamp,sortDate:date};
  }

  function pullBannerLabel(pull) {
    const banner = pullBannerInfo(pull);
    return banner.title === banner.typeLabel ? banner.typeLabel : banner.typeLabel + ': ' + banner.title;
  }

  function pullItemAsset(pull) {
    const expectedKind = pullKind(pull);
    const normalizedName = Core.normalizeName(pull.name);
    const candidates = [
      String(pull.itemId || pull.item_id || ''),
      String(uigfItemIdByName?.[normalizedName] || ''),
      String(uigfItemIdByName?.[String(pull.name || '')] || '')
    ].filter((value,index,all)=>value && all.indexOf(value) === index);
    for (const id of candidates) {
      const asset = wishItemAssets[id];
      if (asset && (!asset.kind || asset.kind === expectedKind)) return asset;
    }
    const matches = wishAssetsByName.get(normalizedName) || [];
    return matches.find(asset=>asset.kind === expectedKind) || matches[0] || null;
  }

  function wishIcon(url, className, placeholderClass) {
    const placeholder = document.createElement('span');
    placeholder.className = placeholderClass;
    placeholder.setAttribute('aria-hidden','true');
    placeholder.textContent = '✦';
    if (!url) return placeholder;
    const image = document.createElement('img');
    image.className = className;
    image.alt = '';
    image.loading = 'lazy';
    image.decoding = 'async';
    image.addEventListener('error', () => image.replaceWith(placeholder), {once:true});
    image.src = url;
    return image;
  }

  function pullDisplayName(pull) {
    const asset = pullItemAsset(pull);
    if (asset?.name) return asset.name;
    const normalizedName = Core.normalizeName(pull.name);
    const candidates = [
      String(pull.itemId || pull.item_id || ''),
      String(uigfItemIdByName?.[normalizedName] || ''),
      String(uigfItemIdByName?.[String(pull.name || '')] || '')
    ].filter(Boolean);
    const itemId = candidates.find(id=>uigfRussianNamesById[id]) || candidates[0] || '';
    return uigfRussianNamesById[itemId] || pull.name || 'Неизвестный предмет';
  }

  function createDropCard(pull) {
    const kind = pullKind(pull);
    const rarity = pull.rarity;
    const rarityClass = rarity === 5 ? 'is-five' : 'is-four';
    const pityValue = rarity === 5 ? pull.pity5 : pull.pity4;
    const pityPartial = rarity === 5 ? pull.pity5Partial : pull.pity4Partial;
    const pityLabel = pityValue == null ? '—' : (pityPartial ? '~' : '') + pityValue;
    const hasFeaturedStatus = rarity === 5 &&
      (pull.poolType === 'character' || pull.poolType === 'weapon');
    const featuredLabel = hasFeaturedStatus
      ? pull.featuredStatus === 'featured' ? 'UP'
        : pull.featuredStatus === 'off-banner' ? 'Не-UP' : 'Статус не определён'
      : '';
    const itemLabel = kind === 'weapon' ? 'ОРУЖИЕ' : kind === 'character' ? 'ПЕРСОНАЖ' : 'ПРЕДМЕТ';
    const symbol = kind === 'weapon' ? '⚔' : kind === 'character' ? '✦' : '✧';
    const pullNumber = Number.isFinite(pull.pullNumber) ? pull.pullNumber.toLocaleString('ru-RU') : '—';
    const asset = pullItemAsset(pull);
    const card = document.createElement('article');
    card.className = 'wish-lab-drop-card is-' + rarity + ' is-' + kind;
    card.innerHTML =
      '<div class="wish-lab-drop-art">' +
        '<span class="wish-lab-drop-art-rarity">' + rarity + '★</span>' +
        '<span class="wish-lab-drop-art-symbol" aria-hidden="true">' + symbol + '</span>' +
        (asset?.image ? '<img class="wish-lab-drop-image" src="' + escapeHtml(asset.image) +
          '" alt="' + escapeHtml(pullDisplayName(pull)) + '" loading="lazy" decoding="async">' : '') +
        '<span class="wish-lab-drop-art-type">' + itemLabel + '</span>' +
      '</div>' +
      '<div class="wish-lab-drop-info">' +
        '<h4 class="wish-lab-drop-name is-' + kind + ' ' + rarityClass + '">' + escapeHtml(pullDisplayName(pull)) + '</h4>' +
        '<p class="wish-lab-drop-banner">' + escapeHtml(pullBannerLabel(pull)) + '</p>' +
        '<div class="wish-lab-drop-meta">' +
          '<span class="wish-lab-drop-number" title="Сквозной порядковый номер крутки в общем счётчике этого типа молитвы. Не сбрасывается после выпадения 5★.">' +
            '<small>Номер крутки</small><b>' + pullNumber + '</b></span>' +
          '<span class="wish-lab-drop-pity" title="Количество круток с предыдущей легендарки в этом типе молитвы, включая текущее выпадение.">' +
            '<small>Пити до ' + rarity + '★</small><b>' + pityLabel + '</b></span>' +
          (featuredLabel ? '<span><small>Статус</small><b class="wish-lab-drop-status ' +
            (featuredLabel === 'UP' ? 'is-up' : '') + '">' + escapeHtml(featuredLabel) + '</b></span>' : '') +
        '</div>' +
      '</div>';
    const image = card.querySelector('.wish-lab-drop-image');
    if (image) image.addEventListener('error',()=>image.remove(),{once:true});
    return card;
  }

  function renderDropCards() {
    if (!currentSummary) return;
    // The featured-drop panel contains only legendary (5★) items in every wish type.
    const eligiblePulls = currentSummary.pulls.filter(pull=>pull.rarity === 5);
    ui.dropCount.textContent = eligiblePulls.length.toLocaleString('ru-RU') + ' легендарных выпадений';
    ui.dropCards.replaceChildren();

    if (!eligiblePulls.length) {
      const empty = document.createElement('p');
      empty.className = 'wish-lab-chart-note';
      empty.textContent = 'В истории пока нет легендарных (5★) выпадений.';
      ui.dropCards.append(empty);
      ui.loadMoreDrops.hidden = true;
      return;
    }

    // Keep distinct event/banner runs in their own sections: character event,
    // standard, chronicled/special (including lightrace), and weapon wishes.
    const groups = new Map();
    eligiblePulls.forEach(pull=>{
      const banner = pullBannerInfo(pull);
      if (!groups.has(banner.key)) groups.set(banner.key,{banner,pulls:[],earliest:Infinity});
      const group = groups.get(banner.key);
      group.pulls.push(pull);
      group.earliest = Math.min(group.earliest,pull.timestamp || 0);
    });

    const orderedGroups = Array.from(groups.values()).sort((a,b)=>
      a.earliest-b.earliest || String(a.banner.sortDate).localeCompare(String(b.banner.sortDate))
    );
    orderedGroups.forEach(group=>{
      const section = document.createElement('section');
      section.className = 'wish-lab-banner-group is-' + (group.pulls[0].poolType || 'unknown');
      const heading = document.createElement('div');
      heading.className = 'wish-lab-banner-group-heading';
      heading.innerHTML =
        '<div><span class="wish-lab-banner-group-type">' + escapeHtml(group.banner.typeLabel) + '</span>' +
        '<h4>' + escapeHtml(group.banner.title) + '</h4>' +
        (group.banner.dateRange ? '<p>' + escapeHtml(group.banner.dateRange) + '</p>' : '') +
        '</div><span class="wish-lab-banner-group-count">' +
        group.pulls.length.toLocaleString('ru-RU') + ' легендарных выпадений</span>';
      const cards = document.createElement('div');
      cards.className = 'wish-lab-banner-group-cards';
      group.pulls.sort((a,b)=>a.timestamp-b.timestamp).forEach(pull=>cards.append(createDropCard(pull)));
      section.append(heading,cards);
      ui.dropCards.append(section);
    });
    ui.loadMoreDrops.hidden = true;
  }

    function renderCharts(summary) {
    const three = Math.max(0,summary.total-summary.five-summary.four);
    const fivePct = summary.five / summary.total * 100;
    const fourPct = summary.four / summary.total * 100;
    const fourEnd = fivePct + fourPct;
    $('wish-rarity-donut').style.background =
      'conic-gradient(#efca78 0 ' + fivePct + '%, #b99af4 ' + fivePct + '% ' + fourEnd + '%, #68799d ' + fourEnd + '% 100%)';
    $('wish-rarity-donut').setAttribute('aria-label',
      '5 звёзд: ' + summary.five + ', 4 звезды: ' + summary.four + ', 3 звезды и другие: ' + three);
    $('wish-rarity-donut-total').textContent = summary.total.toLocaleString('ru-RU');
    $('wish-rarity-legend').innerHTML = [
      ['5★',summary.five,fivePct,'is-five'],
      ['4★',summary.four,fourPct,'is-four'],
      ['3★ / прочее',three,three/summary.total*100,'is-three']
    ].map(([label,count,percent,kind]) =>
      '<div class="wish-lab-chart-legend-row ' + kind + '"><span>' + label + '</span><b>' +
        count.toLocaleString('ru-RU') + '</b><small>' + formatNumber(percent) + '%</small></div>'
    ).join('');

    const pools = Object.values(summary.pools).filter(pool=>pool.pulls > 0);
    $('wish-pool-chart').innerHTML = pools.map(pool=>{
      const percent = pool.pulls / summary.total * 100;
      return '<div class="wish-lab-pool-chart-row is-' + pool.key + '">' +
        '<div class="wish-lab-pool-chart-label"><span>' + escapeHtml(pool.label) + '</span><b>' +
          pool.pulls.toLocaleString('ru-RU') + ' · ' + formatNumber(percent) + '%</b></div>' +
        '<div class="wish-lab-pool-chart-track"><span style="width:' + percent + '%"></span></div>' +
      '</div>';
    }).join('') || '<p class="wish-lab-chart-note">Нет данных для диаграммы.</p>';

    const buckets = [
      {label:'1–30',min:1,max:30},
      {label:'31–60',min:31,max:60},
      {label:'61–73',min:61,max:73},
      {label:'74–80',min:74,max:80},
      {label:'81–90',min:81,max:90}
    ];
    const confirmedFives = summary.pulls.filter(pull=>pull.rarity === 5 && !pull.pity5Partial && Number.isFinite(pull.pity5));
    const bucketCounts = buckets.map(bucket=>({
      ...bucket,count:confirmedFives.filter(pull=>pull.pity5 >= bucket.min && pull.pity5 <= bucket.max).length
    }));
    const maxBucket = Math.max(1,...bucketCounts.map(bucket=>bucket.count));
    $('wish-pity-chart-count').textContent = confirmedFives.length.toLocaleString('ru-RU') + ' точных интервалов';
    $('wish-pity-chart').innerHTML = bucketCounts.map(bucket=>{
      const height = bucket.count ? Math.max(8,bucket.count/maxBucket*100) : 3;
      return '<div class="wish-lab-pity-bar-wrap"><b>' + bucket.count + '</b>' +
        '<span class="wish-lab-pity-bar" style="height:' + height + '%"></span>' +
        '<small>' + bucket.label + '</small></div>';
    }).join('');
  }

  function getCharacterFiveStarOutcomes(summary) {
    const outcomes = new Map();
    const characterDrops = (summary.pulls || [])
      .filter(pull=>pull.poolType === 'character' && pull.rarity === 5)
      .slice()
      .sort((a,b)=>(a.timestamp || 0)-(b.timestamp || 0));
    let previousFeaturedStatus = null;

    characterDrops.forEach(pull=>{
      let outcome = 'unknown';
      if (pull.featuredStatus === 'off-banner') {
        outcome = 'loss';
      } else if (pull.featuredStatus === 'featured') {
        if (previousFeaturedStatus === 'off-banner') outcome = 'guaranteed';
        else if (previousFeaturedStatus === 'featured') outcome = 'win';
      }
      outcomes.set(pull,outcome);
      previousFeaturedStatus = pull.featuredStatus === 'featured' || pull.featuredStatus === 'off-banner'
        ? pull.featuredStatus : 'unknown';
    });
    return outcomes;
  }

  function getPityBand(pull) {
    if (pull.pity5Partial || !Number.isFinite(pull.pity5)) return 'partial';
    if (pull.pity5 >= 1 && pull.pity5 <= 20) return 'very-early';
    if (pull.pity5 >= 21 && pull.pity5 <= 40) return 'early';
    if (pull.pity5 >= 41 && pull.pity5 <= 64) return 'mid';
    if (pull.pity5 >= 65 && pull.pity5 <= 79) return 'late';
    if (pull.pity5 >= 80 && pull.pity5 <= 90) return 'very-late';
    return 'partial';
  }

  function renderFiveStarSummary(summary = currentSummary) {
    const root = $('wish-five-star-summary');
    if (!root || !summary) return;
    const language = document.documentElement.lang === 'en' ? 'en' : 'ru';
    const fateOutcomes = getCharacterFiveStarOutcomes(summary);
    const labels = language === 'en' ? {
      character:'Character Event Wish (I + II)',
      standard:'Standard Wish',
      weapon:'Weapon Event Wish',
      chronicled:'Chronicled / Special Wish',
      none:'No 5-star drops recorded yet',
      count:'5-star drops',
      won:'50/50 won',
      lost:'50/50 lost',
      guaranteed:'Guaranteed featured',
      unknown:'50/50 state unknown: previous character 5-star is not available'
    } : {
      character:'Ивентовый баннер персонажа I + II',
      standard:'Стандартный баннер',
      weapon:'Оружейный баннер',
      chronicled:'Хроникальный / специальный баннер',
      none:'В истории пока нет выпадений 5★',
      count:'выпадений 5★',
      won:'Выигрыш 50/50',
      lost:'Проигрыш 50/50',
      guaranteed:'Выпало по гарантии',
      unknown:'50/50 не определён: предыдущей легендарки нет в истории'
    };

    root.replaceChildren();
    const legend = document.createElement('div');
    legend.className = 'wish-lab-five-star-legend';
    const fateLegend = document.createElement('span');
    fateLegend.className = 'wish-lab-five-star-fate-legend';
    fateLegend.innerHTML = '<span class="is-win">✓</span> ' + escapeHtml(labels.won) +
      ' <span class="is-loss">×</span> ' + escapeHtml(labels.lost) +
      ' <span class="is-guaranteed">★</span> ' + escapeHtml(labels.guaranteed) +
      ' <span class="is-unknown">?</span> ' + escapeHtml(language === 'en' ? 'Unknown' : 'Неизвестно');
    legend.append(fateLegend);
    root.append(legend);
    const groups = [
      {key:'character',label:labels.character,rows:summary.fiveStarDrops?.character || []},
      {key:'standard',label:labels.standard,rows:summary.fiveStarDrops?.standard || []},
      {key:'weapon',label:labels.weapon,rows:summary.fiveStarDrops?.weapon || []}
    ];
    const chronicled = summary.fiveStarDrops?.chronicled || [];
    const chronicledGroups = new Map();
    chronicled.forEach(pull=>{
      const banner = pullBannerInfo(pull);
      const isLightrace = banner.typeLabel === (language === 'en' ? 'Lightrace Wish' : 'Молитва света');
      const key = isLightrace ? 'lightrace:' + banner.key : 'chronicled';
      if (!chronicledGroups.has(key)) {
        chronicledGroups.set(key,{
          key:isLightrace ? 'lightrace' : 'chronicled',
          label:isLightrace ? banner.typeLabel + ': ' + banner.title : labels.chronicled,
          rows:[]
        });
      }
      chronicledGroups.get(key).rows.push(pull);
    });
    groups.push(...chronicledGroups.values());
    groups.forEach(group => {
      const section = document.createElement('section');
      section.className = 'wish-lab-five-star-pool is-' + group.key;
      const heading = document.createElement('div');
      heading.className = 'wish-lab-five-star-pool-heading';
      const title = document.createElement('h4');
      title.textContent = group.label;
      const count = document.createElement('span');
      count.className = 'wish-lab-five-star-pool-count';
      count.textContent = group.rows.length.toLocaleString(language === 'en' ? 'en-US' : 'ru-RU') + ' ' + labels.count;
      heading.append(title,count);
      section.append(heading);
      if (!group.rows.length) {
        const empty = document.createElement('p');
        empty.className = 'wish-lab-five-star-empty';
        empty.textContent = labels.none;
        section.append(empty);
      } else {
        const entries = document.createElement('div');
        entries.className = 'wish-lab-five-star-entries';
        group.rows.forEach(pull => {
          const entry = document.createElement('article');
          const pityBand = getPityBand(pull);
          const fateOutcome = group.key === 'character' ? fateOutcomes.get(pull) || 'unknown' : '';
          entry.className = 'wish-lab-five-star-entry is-pity-' + pityBand +
            (fateOutcome ? ' is-fate-' + fateOutcome : '');

          const fateLabel = fateOutcome === 'win' ? labels.won
            : fateOutcome === 'loss' ? labels.lost
            : fateOutcome === 'guaranteed' ? labels.guaranteed
            : fateOutcome === 'unknown' && group.key === 'character' ? labels.unknown : '';
          const pityValue = (pull.pity5Partial ? '~' : '') + (pull.pity5 ?? '—');
          entry.title = fateLabel;
          entry.setAttribute('aria-label',pullDisplayName(pull) + ', ' + pityValue +
            (fateLabel ? ', ' + fateLabel : ''));

          const asset = pullItemAsset(pull);
          entry.append(wishIcon(asset?.image,'wish-lab-five-star-icon','wish-lab-five-star-icon-placeholder'));

          const name = document.createElement('strong');
          name.className = 'wish-lab-five-star-name';
          name.textContent = pullDisplayName(pull);
          entry.append(name);

          if (fateLabel) {
            const marker = document.createElement('span');
            marker.className = 'wish-lab-five-star-fate-marker is-' + fateOutcome;
            marker.textContent = fateOutcome === 'win' ? '✓'
              : fateOutcome === 'loss' ? '×'
              : fateOutcome === 'guaranteed' ? '★' : '?';
            marker.setAttribute('aria-label',fateLabel);
            entry.append(marker);
          }

          const pity = document.createElement('span');
          pity.className = 'wish-lab-five-star-pity';
          pity.textContent = pityValue;
          entry.append(pity);
          entries.append(entry);
        });
        section.append(entries);
      }
      root.append(section);
    });
  }

  function updateResults() {
    const hasSavedPulls = saved.pulls.length > 0;
    ['export-button','export-native-json-button','save-google-drive-button','clear-history-button'].forEach(id => {
      const button = $(id);
      if (!button) return;
      const driveNeedsSetup = id === 'save-google-drive-button' &&
        !window.AurumWishHistoryDrive?.isConfigured?.();
      button.disabled = !hasSavedPulls || driveNeedsSetup;
    });
    currentSummary = Core.summarize(saved.pulls,archiveRecords);
    const summary = currentSummary;
    if (!summary.total) {
      ui.results.hidden = true;
      ui.empty.hidden = false;
      ui.tabPullsCount.textContent = '0';
      return summary;
    }
    ui.empty.hidden = true;
    ui.results.hidden = false;
    ui.tabPullsCount.textContent = (summary.five + summary.four).toLocaleString('ru-RU');

    $('stat-total').textContent = summary.total.toLocaleString('ru-RU');
    $('stat-five').textContent = summary.five.toLocaleString('ru-RU');
    $('stat-four').textContent = summary.four.toLocaleString('ru-RU');
    $('stat-five-rate').textContent = formatNumber(summary.fiveRate) + '% от всех круток';
    $('stat-four-rate').textContent = formatNumber(summary.four / summary.total * 100) + '% от всех круток';
    $('stat-average-pity').textContent = summary.avgFivePity == null ? '—' : formatNumber(summary.avgFivePity);
    $('stat-average-pity-note').textContent = summary.five ? 'среднее число круток до 5★' : '5★ ещё не было в архиве';
    renderFiveStarSummary(summary);

    $('luck-best-pity').textContent = summary.bestFivePity == null ? '—' : summary.bestFivePity;
    $('luck-worst-pity').textContent = summary.worstFivePity == null ? '—' : summary.worstFivePity;
    $('luck-five-per-hundred').textContent = formatNumber(summary.fiveRate);
    const characterEvent = summary.pools.character;
    const knownCharacterFives = characterEvent.featured + characterEvent.offBanner;
    $('luck-featured').textContent = characterEvent.featured.toLocaleString('ru-RU');
    $('luck-off-banner').textContent = characterEvent.offBanner.toLocaleString('ru-RU');
    $('luck-featured-rate').textContent = knownCharacterFives
      ? formatNumber(characterEvent.featured / knownCharacterFives * 100) + '%'
      : '—';
    const lastCharacter5 = summary.pulls.slice().reverse().find(p => p.poolType === 'character' && p.rarity === 5);
    const guarantee = $('luck-guarantee-state');
    if (guarantee) {
      guarantee.textContent = lastCharacter5?.featuredStatus === 'off-banner'
        ? 'Следующее 5★ — гарантия UP'
        : lastCharacter5?.featuredStatus === 'featured' ? 'Последнее 5★ было UP · базовый объединённый шанс UP 55% (Capturing Radiance)'
        : 'Последний баннер не удалось сопоставить с архивом — гарант неизвестен';
    }
    $('luck-featured-note').textContent = 'Только персонажные баннеры: UP определяется по дате и архивному составу. Оружейные UP не смешиваются с этой статистикой; выбранный путь Эпитома API не раскрывает.';

    const activePools = Object.values(summary.pools).filter(pool=>pool.pulls>0);
    $('banner-summary').innerHTML = activePools.map(pool => {
      const pity = pool.hardPity ? Math.min(100,pool.current5Pity / pool.hardPity * 100) : 0;
      const shown5 = (pool.current5PityPartial ? '~' : '') + pool.current5Pity;
      const shown4 = (pool.current4PityPartial ? '~' : '') + pool.current4Pity;
      const hard = pool.hardPity ? shown5 + ' / ' + pool.hardPity : shown5 + ' круток';
      return '<article class="wish-lab-pool-card">' +
        '<div class="wish-lab-pool-top"><span>' + escapeHtml(pool.label) + '</span><strong>' + pool.pulls.toLocaleString('ru-RU') + '</strong></div>' +
        '<div class="wish-lab-pool-metrics"><div><small>5★ pity</small><b>' + hard + '</b></div><div><small>4★ pity</small><b>' + pool.current4Pity + ' / 10</b></div><div><small>Выпало 5★</small><b>' + pool.five + '</b></div></div>' +
        (pool.hardPity ? '<div class="wish-lab-pool-track"><span style="width:' + pity + '%"></span></div>' : '') +
        '<small class="wish-lab-pool-foot">Среднее пити 5★: ' + (pool.avgFivePity == null ? '—' : formatNumber(pool.avgFivePity)) + '</small>' +
      '</article>';
    }).join('');

    $('history-account-label').textContent = (saved.uid ? 'UID ' + saved.uid + ' · ' : '') +
      'Обновлено: ' + (saved.updatedAt ? new Date(saved.updatedAt).toLocaleString('ru-RU') : '—') +
      (indexedDbAvailable ? ' · IndexedDB' : ' · резервное хранилище браузера');

    renderCharts(summary);
    renderDropCards();
    renderTable(true);
    return summary;
  }

  function filteredPulls() {
    const banner = ui.bannerFilter.value;
    const rarity = ui.rarityFilter.value;
    const query = ui.search.value.trim().toLocaleLowerCase('ru-RU');
    return currentSummary.pulls.filter(pull => {
      if (banner !== 'all' && pull.poolType !== banner) return false;
      if (rarity !== 'all' && String(pull.rarity || '') !== rarity) return false;
      if (query && !pullDisplayName(pull).toLocaleLowerCase('ru-RU').includes(query)) return false;
      return true;
    });
  }

  function renderTable(reset = false) {
    if (!currentSummary) return;
    if (reset) visibleRows = PAGE_SIZE;
    const filtered = filteredPulls();
    const visible = filtered.slice(0,visibleRows);
    ui.rows.replaceChildren();
    visible.forEach((pull,index) => {
      const tr = document.createElement('tr');
      const rarityClass = pull.rarity === 5 ? 'wish-lab-rarity-5'
        : pull.rarity === 4 ? 'wish-lab-rarity-4' : 'wish-lab-unknown';
      const pityValue = pull.rarity === 5 ? pull.pity5 : pull.rarity === 4 ? pull.pity4 : null;
      const pityPartial = pull.rarity === 5 ? pull.pity5Partial : pull.rarity === 4 ? pull.pity4Partial : false;
      const pity = pityValue == null ? '—' : (pityPartial ? '~' : '') + pityValue;
      let up = '—';
      if (pull.rarity === 5 && (pull.featuredStatus === 'featured' || pull.featuredStatus === 'off-banner')) {
        up = pull.featuredStatus === 'featured' ? 'UP' : 'Не-UP';
      }
      const cells = [
        String(Number.isFinite(pull.pullNumber) ? pull.pullNumber : index + 1),
        pull.poolType === 'chronicled' && pullBannerInfo(pull).typeLabel ===
          (document.documentElement.lang === 'en' ? 'Lightrace Wish' : 'Молитва света')
          ? pullBannerLabel(pull) : Core.bannerLabel(pull.gachaType),
        pullDisplayName(pull),
        pull.rarity ? pull.rarity + '★' : '—',
        pity == null ? '—' : pity,
        up
      ];
      cells.forEach((value,i) => {
        const td = document.createElement('td');
        td.textContent = value;
        if (i === 0) td.title = 'Сквозной номер крутки в общем счётчике этого типа молитвы.';
        if (i === 4) td.title = 'Количество круток с предыдущего выпадения 5★ или 4★, включая текущую запись.';
        if (i === 2) {
          const kind = pullKind(pull);
          const rarity = pull.rarity === 5 ? 'is-five' : pull.rarity === 4 ? 'is-four' : 'is-other';
          const asset = pullItemAsset(pull);
          td.className = 'wish-lab-item-name is-' + kind + ' ' + rarity;
          const item = document.createElement('div');
          item.className = 'wish-lab-table-item';
          const name = document.createElement('span');
          name.textContent = value;
          item.append(wishIcon(asset?.image,'wish-lab-table-item-icon',
            'wish-lab-table-item-icon wish-lab-table-item-placeholder'),name);
          td.replaceChildren(item);
        }
        if (i === 3) td.className = rarityClass;
        if (i === 5 && up === 'UP') td.className = 'wish-lab-rarity-5';
        tr.append(td);
      });
      ui.rows.append(tr);
    });
    $('rows-count').textContent = filtered.length.toLocaleString('ru-RU') + ' записей';
    ui.pageLabel.textContent = 'Показано ' + Math.min(visibleRows,filtered.length).toLocaleString('ru-RU') +
      ' из ' + filtered.length.toLocaleString('ru-RU');
    ui.loadMore.hidden = visibleRows >= filtered.length;
  }

  async function loadUigfItemIdMap() {
    if (uigfItemIdByName) return uigfItemIdByName;
    if (!uigfItemIdPromise) {
      uigfItemIdPromise = (async () => {
        const languageCodes = ['en','ru'];
        const dictionaries = await Promise.allSettled(languageCodes.map(async language => {
          const response = await fetch('https://api.uigf.org/dict/genshin/' + language + '.json', {
            cache:'force-cache',
            signal:AbortSignal.timeout(15000)
          });
          if (!response.ok) throw new Error('UIGF ' + language + ' dictionary HTTP ' + response.status);
          return response.json();
        }));
        const result = {};
        for (let index=0; index<dictionaries.length; index++) {
          const dictionary = dictionaries[index];
          const language = languageCodes[index];
          if (dictionary.status !== 'fulfilled') continue;
          const source = dictionary.value?.items || dictionary.value?.genshin || dictionary.value;
          if (!source || typeof source !== 'object') continue;
          for (const [name, value] of Object.entries(source)) {
            const id = value && typeof value === 'object'
              ? (value.id ?? value.item_id ?? value.itemId ?? value.itemID)
              : value;
            if (/^\d+$/.test(String(id ?? ''))) {
              result[Core.normalizeName(name)] = String(id);
              result[name] = String(id);
              if (language === 'ru') uigfRussianNamesById[String(id)] = name;
            } else if (/^\d+$/.test(name) && typeof value === 'string') {
              result[Core.normalizeName(value)] = name;
              result[value] = name;
              if (language === 'ru') uigfRussianNamesById[name] = value;
            }
          }
        }
        if (!Object.keys(result).length) throw new Error('UIGF dictionaries did not contain item IDs.');
        uigfItemIdByName = result;
        return result;
      })().catch(error => {
        uigfItemIdPromise = null;
        throw error;
      });
    }
    return uigfItemIdPromise;
  }

  async function repairStoredPaimonMetadata() {
    const sourceKey = pull => String(
      pull?.sourceItemKey || pull?.source_item_key ||
      pull?.raw?.source_item_key || pull?.raw?.sourceItemKey || ''
    ).trim();
    const hasPity = pull => Boolean(String(
      pull?.pity ?? pull?.pityCounter ?? pull?.pity_counter ?? ''
    ).trim());
    // Early versions may have a helper wish_id but no HoYoverse id. A non-empty
    // per-drop pity value is a Paimon metadata marker regardless of helper IDs.
    const isPaimonLike = pull => Boolean(sourceKey(pull) || hasPity(pull));
    if (!saved.pulls.some(isPaimonLike)) return false;

    const lookups = await loadPaimonLookups();
    const catalogByName = new Map();
    const addCatalog = (catalog,kind) => Object.entries(catalog || {}).forEach(([key,value])=>{
      const metadata = {...value,key,kind};
      [key,value?.id,value?.name].filter(Boolean).forEach(name=>{
        catalogByName.set(Core.normalizeName(name),metadata);
      });
    });
    addCatalog(lookups.characters,'character');
    addCatalog(lookups.weapons,'weapon');

    // The local wish manifest contains current character IDs and icon names,
    // including new/custom characters which may not yet be present in UIGF.
    const gameItemIdByPaimonKey = new Map();
    const itemIdByAssetName = new Map();
    for (const [itemId,asset] of Object.entries(lookups.itemAssets || wishItemAssets || {})) {
      const image = String(asset?.image || '');
      const iconMatch = image.match(/UI_AvatarIcon_([^/?#]+?)(?:\.[a-z0-9]+)?(?:[?#]|$)/i);
      if (iconMatch?.[1]) gameItemIdByPaimonKey.set(Core.normalizeName(iconMatch[1]),itemId);
      if (asset?.name) itemIdByAssetName.set(Core.normalizeName(asset.name),itemId);
    }

    let changed = false;
    const repaired = saved.pulls.map(pull=>{
      if (!isPaimonLike(pull)) return pull;
      const storedKey = sourceKey(pull);
      const nameKey = Core.normalizeName(pull.name || pull.raw?.name || pull.item_name || '');
      const inferredKey = storedKey || nameKey;
      const metadata = lookups.characters?.[storedKey] || lookups.weapons?.[storedKey] ||
        catalogByName.get(nameKey) || catalogByName.get(Core.normalizeName(inferredKey)) || {};
      const currentItemIdRaw = String(pull.itemId || pull.item_id || pull.raw?.item_id || '').trim();
      const currentItemId = /^\d+$/.test(currentItemIdRaw) && !/^0+$/.test(currentItemIdRaw)
        ? currentItemIdRaw : '';
      const resolvedName = String(metadata.name || pull.name || '').trim();
      const lookupName = Core.normalizeName(pull.name || resolvedName || '');
      const catalogName = Core.normalizeName(resolvedName);
      const pullTime = Core.normalizeTime(pull.time || pull.date);
      const peer = saved.pulls.find(candidate=>{
        if (candidate === pull || !String(candidate?.id || candidate?.wish_id || '').trim()) return false;
        if (Core.normalizeTime(candidate.time || candidate.date) !== pullTime) return false;
        return Core.normalizeName(candidate.name || candidate.item_name) === nameKey ||
          Boolean(sourceKey(pull) && sourceKey(pull) === sourceKey(candidate));
      });
      const peerItemIdRaw = String(peer?.itemId || peer?.item_id || peer?.raw?.item_id || '').trim();
      const peerItemId = /^\d+$/.test(peerItemIdRaw) && !/^0+$/.test(peerItemIdRaw) ? peerItemIdRaw : '';
      const mappedItemId = String(
        lookups.itemIds?.[lookupName] ||
        lookups.itemIds?.[resolvedName] ||
        lookups.itemIds?.[catalogName] ||
        itemIdByAssetName.get(lookupName) ||
        itemIdByAssetName.get(catalogName) ||
        gameItemIdByPaimonKey.get(Core.normalizeName(metadata.key || storedKey || '')) ||
        peerItemId ||
        ''
      ).trim();
      const itemId = currentItemId || mappedItemId;
      const asset = lookups.itemAssets?.[itemId] || wishItemAssets[itemId] || {};
      const peerAsset = peerItemId ? (lookups.itemAssets?.[peerItemId] || wishItemAssets[peerItemId] || {}) : {};
      const rarityRaw = metadata.rarity ?? asset.rarity ?? peerAsset.rarity ?? peer?.rarity ?? pull.rarity;
      const rarity = rarityRaw == null || rarityRaw === '' ? null : Number(rarityRaw);
      const resolvedKind = metadata.kind ||
        (asset.kind === 'character' || asset.kind === 'weapon' ? asset.kind : '') ||
        (peer?.itemType === 'character' || peer?.itemType === 'weapon' ? peer.itemType : '');
      const next = {
        ...pull,
        ...(storedKey || metadata.key || sourceKey(peer) ? {sourceItemKey:storedKey || metadata.key || sourceKey(peer)} : {}),
        name:resolvedName || pull.name,
        itemType:resolvedKind || pull.itemType,
        itemId:itemId || pull.itemId || '',
        rarity:Number.isFinite(rarity) ? rarity : pull.rarity
      };
      if (pull.raw && typeof pull.raw === 'object') {
        next.raw = {
          ...pull.raw,
          ...(next.sourceItemKey ? {source_item_key:next.sourceItemKey} : {}),
          ...(itemId ? {item_id:itemId} : {}),
          ...(Number.isFinite(rarity) ? {rank_type:String(rarity)} : {})
        };
      }
      const rowChanged = next.name !== pull.name || next.itemId !== pull.itemId ||
        next.rarity !== pull.rarity || next.itemType !== pull.itemType ||
        next.sourceItemKey !== pull.sourceItemKey;
      if (rowChanged) changed = true;
      return next;
    });

    // The dated official banner archive can recover 301 vs 400 when old
    // imports overwrote the original slot code. This also synchronizes aliases.
    Core.reclassifyFeaturedEventCharacters(repaired,archiveRecords);

    // Re-run the cross-source merge after filling IDs, pity and the dated slot.
    const merged = Core.mergeRows([],repaired,saved.uid);
    if (!changed && merged.length === saved.pulls.length) return false;
    saved = await persistHistory({...saved,pulls:merged});
    return true;
  }

  async function loadPaimonLookups() {
    if (paimonLookups) return paimonLookups;
    if (!paimonLookupsPromise) {
      paimonLookupsPromise = (async () => {
        const urls = {
          characters:'https://raw.githubusercontent.com/MadeBaruna/paimon-moe/main/src/data/characters.js',
          weapons:'https://raw.githubusercontent.com/MadeBaruna/paimon-moe/main/src/data/weaponList.js'
        };
        if (!Object.keys(wishItemAssets).length) {
          try {
            const localAssetsResponse = await fetch('data/wish-item-assets.json', {
              cache:'force-cache',
              signal:AbortSignal.timeout(10000)
            });
            if (localAssetsResponse.ok) {
              const localManifest = await localAssetsResponse.json();
              wishItemAssets = localManifest?.items && typeof localManifest.items === 'object'
                ? localManifest.items : {};
            }
          } catch { /* Shared item dictionaries can still resolve most names. */ }
        }
        const fetchPaimonCatalog = async (url,kind) => {
          const response = await fetch(url, {
            cache:'force-cache',
            signal:AbortSignal.timeout(20000)
          });
          if (!response.ok) throw new Error('Paimon catalog HTTP ' + response.status);
          const source = await response.text();
          const catalog = Core.parsePaimonCatalog(source,kind);
          if (!Object.keys(catalog).length) throw new Error('Paimon ' + kind + ' catalog did not contain item metadata.');
          return catalog;
        };
        const [charactersResult,weaponsResult,itemIdsResult] = await Promise.allSettled([
          fetchPaimonCatalog(urls.characters,'characters'),
          fetchPaimonCatalog(urls.weapons,'weapons'),
          loadUigfItemIdMap()
        ]);
        const lookups = {
          characters:charactersResult.status === 'fulfilled' ? charactersResult.value : {},
          weapons:weaponsResult.status === 'fulfilled' ? weaponsResult.value : {},
          itemIds:itemIdsResult.status === 'fulfilled' ? itemIdsResult.value : {},
          itemAssets:wishItemAssets
        };
        if (!Object.keys(lookups.characters).length && !Object.keys(lookups.weapons).length) {
          throw new Error('Не удалось загрузить справочники названий. Подключись к интернету и повтори импорт.');
        }
        paimonLookups = lookups;
        return lookups;
      })().catch(error => {
        paimonLookupsPromise = null;
        throw error;
      });
    }
    return paimonLookupsPromise;
  }

  function extractUigfAccounts(source) {
    if (!source || typeof source !== 'object') return [];
    const blocks = Array.isArray(source.hk4e) ? source.hk4e
      : source.hk4e && typeof source.hk4e === 'object' ? [source.hk4e] : [];
    const byUid = new Map();
    blocks.forEach(block=>{
      if (!block || typeof block !== 'object' || !Array.isArray(block.list)) return;
      const uid = String(block.uid || '').trim();
      if (!uid) return;
      if (!byUid.has(uid)) byUid.set(uid,{key:uid,uid,rows:[],total:0});
      const account = byUid.get(uid);
      account.rows.push(...block.list);
      account.total += block.list.length;
    });
    return Array.from(byUid.values());
  }

  function showUigfAccountPicker(fileName,accounts) {
    pendingUigfImport = {fileName,accounts};
    const select = $('paimon-account-select');
    const picker = $('paimon-account-picker');
    const info = $('paimon-account-info');
    select.replaceChildren();
    accounts.forEach(account=>{
      const option = document.createElement('option');
      option.value = account.key;
      option.textContent = 'UID ' + account.uid + ' · ' + account.total.toLocaleString('ru-RU') + ' записей';
      select.append(option);
    });
    const currentUid = getSelectedProfileUid() || saved.uid;
    if (accounts.some(account=>account.uid === currentUid)) select.value = currentUid;
    const selected = accounts.find(account=>account.key === select.value) || accounts[0];
    info.textContent = 'В файле найдено аккаунтов: ' + accounts.length +
      '. Сейчас выбран UID ' + selected.uid + ' (' + selected.total.toLocaleString('ru-RU') +
      ' записей). Остальные UID останутся нетронутыми.';
    picker.hidden = false;
    $('paimon-import-selected').disabled = !selected.total;
    showMessage(ui.importMessage,'Найден UIGF-файл с несколькими аккаунтами. Выбери UID для импорта.','success');
  }

  async function importSelectedUigfAccount() {
    if (!pendingUigfImport) return;
    const button = $('paimon-import-selected');
    button.disabled = true;
    try {
      const account = pendingUigfImport.accounts.find(item=>item.key === $('paimon-account-select').value);
      if (!account) throw new Error('Выбери аккаунт из файла.');
      const result = await importRawRows(account.rows,account.uid,pendingUigfImport.fileName + ' · UID ' + account.uid);
      $('paimon-account-picker').hidden = true;
      pendingUigfImport = null;
      showMessage(ui.importMessage,'Импорт UID ' + account.uid + ' завершён. Добавлено записей: ' +
        result.added.toLocaleString('ru-RU') + ' · Всего: ' +
        result.total.toLocaleString('ru-RU') + '. Пропущено: ' +
        result.skipped.toLocaleString('ru-RU') + '.','success');
    } catch (error) {
      showMessage(ui.importMessage,error.message || 'Не удалось импортировать выбранный UID.','error');
    } finally {
      button.disabled = false;
    }
  }

  async function importSelectedWishAccount() {
    if (pendingUigfImport) return importSelectedUigfAccount();
    return importSelectedPaimonAccount();
  }

  function showPaimonAccountPicker(source,fileName,accounts,lookups) {
    pendingPaimonImport = {source,fileName,accounts,lookups};
    const select = $('paimon-account-select');
    const picker = $('paimon-account-picker');
    const info = $('paimon-account-info');
    select.replaceChildren();
    for (const account of accounts) {
      const option = document.createElement('option');
      option.value = account.key;
      option.textContent = 'UID ' + account.uid + ' · ' + account.total.toLocaleString('ru-RU') + ' записей';
      select.append(option);
    }
    const currentAccount = accounts.find(account => account.uid === saved.uid);
    if (currentAccount) select.value = currentAccount.key;
    const selected = accounts.find(account => account.key === select.value) || accounts[0];
    info.textContent = 'В файле найдено аккаунтов: ' + accounts.length +
      '. Сейчас выбран UID ' + selected.uid + ' (' + selected.total.toLocaleString('ru-RU') +
      ' записей). История другого UID не будет объединена с текущей.';
    picker.hidden = false;
    $('paimon-import-selected').disabled = !selected.total;
    showMessage(ui.importMessage,
      'Экспорт распознан. Выбери UID и подтверди импорт. Содержимое файла остаётся в браузере.',
      'success');
  }

  async function preparePaimonImport(source,fileName) {
    const accounts = Core.extractPaimonAccounts(source);
    if (!accounts.length) return false;
    showMessage(ui.importMessage,'Найден файл с несколькими аккаунтами. Загружаем общие справочники названий и ID…');
    const lookups = await loadPaimonLookups();
    showPaimonAccountPicker(source,fileName,accounts,lookups);
    return true;
  }

  async function importSelectedPaimonAccount() {
    if (!pendingPaimonImport) return;
    const button = $('paimon-import-selected');
    button.disabled = true;
    try {
      const selectedKey = $('paimon-account-select').value;
      const account = pendingPaimonImport.accounts.find(item => item.key === selectedKey);
      if (!account) throw new Error('Выбери аккаунт из файла.');
      const converted = Core.normalizePaimonAccount(
        pendingPaimonImport.source, account, pendingPaimonImport.lookups
      );
      if (!converted.rows.length) throw new Error('В выбранном аккаунте не найдено корректных записей о молитвах.');
      const result = await importRawRows(
        converted.rows,
        converted.uid,
        'JSON · UID ' + converted.uid
      );
      $('paimon-account-picker').hidden = true;
      pendingPaimonImport = null;
      showMessage(ui.importMessage,
        'Импорт завершён. Добавлено записей: ' +
        result.added.toLocaleString('ru-RU') + ' · Всего: ' +
        result.total.toLocaleString('ru-RU') + '. Пропущено: ' +
        result.skipped.toLocaleString('ru-RU') + '.',
        'success');
    } catch (error) {
      showMessage(ui.importMessage,error.message || 'Не удалось импортировать выбранный аккаунт.','error');
    } finally {
      button.disabled = false;
    }
  }

  async function createUigfBackupPayload() {
    const zone = SERVER_TIMEZONES[saved.server] ?? 1;
    let itemIdMap = {};
    const hasMissingItemIds = saved.pulls.some(row => {
      const value = String(row.item_id || row.itemId || '');
      return !/^\d+$/.test(value) || value === '0';
    });
    if (hasMissingItemIds) {
      try {
        itemIdMap = await loadUigfItemIdMap();
      } catch {
        // Existing item IDs are preserved; unresolved ones are reported after export.
      }
    }
    return Core.exportUigf(saved.pulls,saved.uid,zone,'ru-ru',itemIdMap);
  }

  async function exportHistory() {
    if (!saved.pulls.length) return;
    const button = $('export-button');
    button.disabled = true;
    try {
      const payload = await createUigfBackupPayload();
      const blob = new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'aurumascend-wish-history-' + (saved.uid || 'backup') + '-uigf-v4.2.json';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
      const unresolved = payload.hk4e[0].list.filter(row => row.item_id === '0').length;
      const note = unresolved
        ? ' Не удалось определить ID предметов для ' + unresolved + ' записей; для максимальной совместимости повтори экспорт при подключённом интернете.'
        : '';
      showMessage(ui.importMessage,'Резервная копия JSON (UIGF 4.2) скачана на устройство.' + note,'success');
    } catch (error) {
      showMessage(ui.importMessage,error.message || 'Не удалось сформировать JSON-файл.','error');
    } finally {
      button.disabled = saved.pulls.length === 0;
    }
  }

  async function exportNativeHistory() {
    if (!saved.pulls.length) return;
    const button = $('export-native-json-button');
    button.disabled = true;
    try {
      const payload = {
        format:'AurumAscend-Wish-History',
        schemaVersion:1,
        exportedAt:new Date().toISOString(),
        uid:saved.uid,
        server:saved.server,
        version:saved.version,
        pulls:Core.mergeRows([],saved.pulls,saved.uid)
      };
      const blob = new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'aurumascend-wish-history-' + (saved.uid || 'backup') + '.json';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
      showMessage(ui.importMessage,'Полная копия AurumAscend JSON скачана. В неё включены все сохранённые поля записей.','success');
    } catch (error) {
      showMessage(ui.importMessage,error.message || 'Не удалось сформировать JSON-файл.','error');
    } finally {
      button.disabled = saved.pulls.length === 0;
    }
  }

  function showDriveMessage(message,kind,fileUrl = '') {
    const node = $('google-drive-message');
    if (!node) return;
    node.textContent = message;
    node.className = 'wish-lab-message' + (kind ? ' is-' + kind : '');
    if (fileUrl) {
      node.append(document.createTextNode(' '));
      const link = document.createElement('a');
      link.href = fileUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = 'Открыть файл на Google Drive';
      node.append(link);
    }
  }

  async function saveToGoogleDrive() {
    if (!saved.pulls.length) {
      showDriveMessage('Сначала импортируй или загрузи историю круток.','error');
      return;
    }
    const button = $('save-google-drive-button');
    button.disabled = true;
    button.textContent = 'Сохранение на Google Drive…';
    showDriveMessage('Подключение к Google и создание резервной копии…');

    try {
      if (!window.AurumWishHistoryDrive?.saveBackup) {
        throw new Error('Модуль Google Drive не загружен. Обнови страницу и повтори попытку.');
      }
      const payload = await createUigfBackupPayload();
      const result = await window.AurumWishHistoryDrive.saveBackup(payload);
      const unresolved = payload.hk4e[0].list.filter(row => row.item_id === '0').length;
      const note = unresolved
        ? ' Не удалось определить ID предметов для ' + unresolved + ' записей.'
        : '';
      showDriveMessage(
        (result.updated
          ? 'Резервная копия UIGF 4.2 обновлена на Google Drive.'
          : 'Резервная копия UIGF 4.2 сохранена на Google Drive.') + note,
        unresolved ? 'error' : 'success',
        result.webViewLink
      );
    } catch (error) {
      showDriveMessage(error?.message || 'Не удалось сохранить резервную копию на Google Drive.','error');
    } finally {
      button.disabled = saved.pulls.length === 0 ||
        !window.AurumWishHistoryDrive?.isConfigured?.();
      button.innerHTML = 'Сохранить в Google Drive <span>↗</span>';
    }
  }

  async function clearHistory() {
    if (!saved.pulls.length) return;
    if (!window.confirm('Удалить историю выбранного UID из этого браузера? Остальные аккаунты останутся нетронутыми.')) return;
    const removedUid = String(saved.uid || '');
    try {
      await idbDelete(removedUid);
      const oldRecords = await idbGetAll();
      if (oldRecords.some(record=>record.profileId === 'active' && String(record.uid || '') === removedUid)) {
        await idbDelete('');
      }
    } catch (error) { console.warn('IndexedDB clear failed.',error); }
    try { localStorage.removeItem(profileStorageKey(removedUid)); } catch {}
    if (removedUid) {
      try {
        const legacy = JSON.parse(localStorage.getItem(LEGACY_KEY) || 'null');
        if (legacy && String(legacy.uid || '') === removedUid) localStorage.removeItem(LEGACY_KEY);
      } catch {}
    }
    setSelectedProfileUid('');
    saved = emptyHistory();
    const remaining = await getSavedAccountRecords();
    if (remaining.length) {
      await switchSavedAccount(remaining[0].uid);
      showMessage(ui.autoMessage,'История UID ' + removedUid + ' удалена. Остальные аккаунты сохранены.','success');
    } else {
      updateResults();
      await renderAccountSelector();
      showMessage(ui.autoMessage,'История UID ' + removedUid + ' удалена из локального хранилища.','success');
    }
  }

  function setupEvents() {
    document.addEventListener('aurum-language-change',()=>renderFiveStarSummary());
    ui.autoButton.addEventListener('click',runAutomaticImport);
    ui.cancelButton.addEventListener('click',()=>importController?.abort());
    $('toggle-wish-url').addEventListener('click',()=>{
      ui.url.type = ui.url.type === 'password' ? 'text' : 'password';
    });
    $('copy-import-command').addEventListener('click',async()=>{
      const command = $('wish-import-command').textContent;
      try {
        await navigator.clipboard.writeText(command);
        showMessage(ui.autoMessage,'Команда скопирована. Перед запуском ознакомься с исходником скрипта.','success');
      } catch {
        showMessage(ui.autoMessage,'Не удалось скопировать автоматически. Выдели команду вручную.','error');
      }
    });

    ui.drop.addEventListener('click',()=>ui.file.click());
    ui.drop.addEventListener('keydown',event=>{
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); ui.file.click(); }
    });
    ui.file.addEventListener('change',()=>loadFile(ui.file.files?.[0]));
    ['dragenter','dragover'].forEach(type=>ui.drop.addEventListener(type,event=>{
      event.preventDefault(); ui.drop.classList.add('is-dragging');
    }));
    ['dragleave','drop'].forEach(type=>ui.drop.addEventListener(type,event=>{
      event.preventDefault(); ui.drop.classList.remove('is-dragging');
    }));
    ui.drop.addEventListener('drop',event=>loadFile(event.dataTransfer?.files?.[0]));
    $('paimon-import-selected').addEventListener('click',importSelectedWishAccount);
    $('paimon-cancel-import').addEventListener('click',()=>{
      pendingPaimonImport = null;
      pendingUigfImport = null;
      $('paimon-account-picker').hidden = true;
      showMessage(ui.importMessage,'Импорт отменён.');
    });
    $('paimon-account-select').addEventListener('change',()=>{
      if (pendingUigfImport) {
        const account = pendingUigfImport.accounts.find(item=>item.key === $('paimon-account-select').value);
        if (!account) return;
        $('paimon-account-info').textContent = 'Выбран UID ' + account.uid +
          ' · ' + account.total.toLocaleString('ru-RU') + ' записей. Остальные UID останутся нетронутыми.';
        $('paimon-import-selected').disabled = !account.total;
        return;
      }
      if (!pendingPaimonImport) return;
      const account = pendingPaimonImport.accounts.find(item => item.key === $('paimon-account-select').value);
      if (!account) return;
      $('paimon-account-info').textContent = 'Выбран UID ' + account.uid +
        ' · ' + account.total.toLocaleString('ru-RU') + ' записей. Другие UID не будут объединены с этой историей.';
      $('paimon-import-selected').disabled = !account.total;
    });
    $('wish-account-select').addEventListener('change',()=>switchSavedAccount($('wish-account-select').value).catch(error=>
      showMessage(ui.importMessage,error.message || 'Не удалось переключить аккаунт.','error')
    ));
    $('wish-add-account').addEventListener('click',()=>switchSavedAccount('__new__').catch(error=>
      showMessage(ui.importMessage,error.message || 'Не удалось создать профиль аккаунта.','error')
    ));
    $('export-button').addEventListener('click',exportHistory);
    $('export-native-json-button').addEventListener('click',exportNativeHistory);
    $('save-google-drive-button').addEventListener('click',saveToGoogleDrive);
    $('clear-history-button').addEventListener('click',clearHistory);
    ui.tabImport.addEventListener('click',()=>activateMainTab('import'));
    ui.tabPulls.addEventListener('click',()=>activateMainTab('pulls'));
    $('wish-empty-import').addEventListener('click',()=>activateMainTab('import'));
    ui.bannerFilter.addEventListener('change',()=>renderTable(true));
    ui.rarityFilter.addEventListener('change',()=>renderTable(true));
    ui.search.addEventListener('input',()=>renderTable(true));
    ui.loadMore.addEventListener('click',()=>{
      visibleRows += PAGE_SIZE;
      renderTable(false);
    });
  }

  async function init() {
    setupEvents();
    try {
      const response = await fetch('data/banner-history.json',{cache:'no-store'});
      if (response.ok) {
        const archive = await response.json();
        archiveRecords = Array.isArray(archive.records) ? archive.records : [];
      }
    } catch (error) {
      console.warn('Banner archive unavailable for wish classification.',error);
    }

    try {
      const response = await fetch('data/wish-item-assets.json',{cache:'force-cache'});
      if (response.ok) {
        const manifest = await response.json();
        wishItemAssets = manifest && manifest.items && typeof manifest.items === 'object' ? manifest.items : {};
        wishAssetsByName = new Map();
        Object.values(wishItemAssets).forEach(asset=>{
          if (!asset?.name) return;
          const key = Core.normalizeName(asset.name);
          if (!wishAssetsByName.has(key)) wishAssetsByName.set(key,[]);
          wishAssetsByName.get(key).push(asset);
        });
      }
    } catch (error) {
      console.warn('Wish item artwork manifest unavailable; cards will use fallback glyphs.',error);
    }

    const itemDictionaryPromise = loadUigfItemIdMap().catch(error=>{
      console.warn('Russian item dictionary unavailable; local asset IDs will still be used.',error);
    });

    saved = await loadSavedHistory();
    let paimonHistoryRepaired = false;
    try {
      paimonHistoryRepaired = await repairStoredPaimonMetadata();
    } catch (error) {
      console.warn('Could not repair legacy Paimon wish metadata.',error);
    }
    await renderAccountSelector();
    if (saved.pulls.length) {
      const summary = updateResults();
      activateMainTab('pulls');
      const knownPaimonFive = saved.pulls.filter(row=>{
        if (row.rarity !== 5 || !String(row.sourceItemKey || row.source_item_key ||
            row.raw?.source_item_key || row.raw?.sourceItemKey || '').trim()) return false;
        const pity = Number(row.pity ?? row.pityCounter ?? row.pity_counter);
        const pool = Core.POOLS[Core.poolType(row.gachaType || row.gacha_type)];
        return Number.isInteger(pity) && pity >= 1 && pity <= Number(pool?.hardPity || 0);
      }).length;
      const unresolvedFive = summary.pulls.filter(row=>row.rarity === 5 && row.pity5 == null).length;
      const baseMessage = paimonHistoryRepaired
        ? 'Старая история Paimon.moe исправлена: редкость и ID восстановлены, совпадающие записи объединены. '
        : 'История восстановлена из локального хранилища. ';
      showMessage(ui.autoMessage,baseMessage +
        summary.total.toLocaleString('ru-RU') + ' записей · UID ' + saved.uid +
        '. Пити Paimon подтверждено для ' + knownPaimonFive + ' из ' +
        summary.five.toLocaleString('ru-RU') + ' выпадений 5★.' +
        (unresolvedFive ? ' Для ' + unresolvedFive +
          ' выпадений интервал неполный — вместо невозможного числа показано «—».' : ''),
        'success');
      showMessage(ui.importMessage,'Сохранённая история восстановлена. Новые записи можно добавить автоимпортом или файлом.');
    } else {
      ui.results.hidden = true;
      ui.empty.hidden = false;
      ui.tabPullsCount.textContent = '0';
      activateMainTab('import');
      showMessage(ui.autoMessage,'Открой историю молитв в игре, получи временный URL и вставь его сюда.');
    }
    void itemDictionaryPromise.then(()=>{
      if (!currentSummary || !saved.pulls.length) return;
      renderFiveStarSummary(currentSummary);
      renderDropCards();
      renderTable(true);
    });
  }

  void init().catch(error=>{
    console.error('Wish history initialization failed:',error);
    showMessage(ui.autoMessage,'Не удалось загрузить локальную историю: ' + error.message,'error');
  });
})();
