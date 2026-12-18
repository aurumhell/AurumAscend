/* Offline-first IndexedDB store. Cloud synchronization is handled separately. */
(() => {
  'use strict';

  const DB_NAME = 'aurumascend-my-teyvat';
  const DB_VERSION = 1;
  let databasePromise;

  function openDatabase() {
    if (!('indexedDB' in window)) return Promise.reject(new Error('IndexedDB is unavailable.'));
    if (databasePromise) return databasePromise;
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains('documents')) db.createObjectStore('documents', { keyPath: 'key' });
        if (!db.objectStoreNames.contains('catalog')) db.createObjectStore('catalog', { keyPath: 'key' });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Could not open local database.'));
      request.onblocked = () => reject(new Error('Local database upgrade is blocked by another tab.'));
    }).catch(error => {
      databasePromise = null;
      throw error;
    });
    return databasePromise;
  }

  async function read(storeName, key) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readonly');
      const request = transaction.objectStore(storeName).get(key);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error || new Error('Local read failed.'));
    });
  }

  async function write(storeName, value) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      transaction.objectStore(storeName).put(value);
      transaction.oncomplete = () => resolve(true);
      transaction.onerror = () => reject(transaction.error || new Error('Local write failed.'));
      transaction.onabort = () => reject(transaction.error || new Error('Local write was aborted.'));
    });
  }

  function fallbackRead(storeName, key) {
    try {
      return JSON.parse(localStorage.getItem(DB_NAME + ':' + storeName + ':' + key) || 'null');
    } catch {
      return null;
    }
  }

  function fallbackWrite(storeName, key, value) {
    try {
      localStorage.setItem(DB_NAME + ':' + storeName + ':' + key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  window.AurumMyTeyvatStore = {
    async getDocument(key) {
      try { return await read('documents', key); }
      catch { return fallbackRead('documents', key); }
    },
    async putDocument(document) {
      try { await write('documents', document); return 'indexeddb'; }
      catch {
        if (fallbackWrite('documents', document.key, document)) return 'localstorage';
        throw new Error('Не удалось сохранить данные на этом устройстве. Проверь свободное место браузера.');
      }
    },
    async getCatalog() {
      try { return await read('catalog', 'characters'); }
      catch { return fallbackRead('catalog', 'characters'); }
    },
    async putCatalog(characters) {
      const record = { key: 'characters', characters, savedAt: new Date().toISOString() };
      try { await write('catalog', record); return 'indexeddb'; }
      catch {
        if (fallbackWrite('catalog', 'characters', record)) return 'localstorage';
        return 'unavailable';
      }
    }
  };
})();
