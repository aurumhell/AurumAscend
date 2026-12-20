(() => {
  'use strict';

  const FILE_NAME = 'AurumAscend-Wish-History-UIGF-v4.2.json';
  const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
  const API_BASE = 'https://www.googleapis.com/drive/v3';
  const UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';
  let identityServicesPromise = null;

  function clientId() {
    return String(window.AURUM_GOOGLE_DRIVE_CONFIG?.clientId || '').trim();
  }

  function isConfigured() {
    return Boolean(clientId());
  }

  function preload() {
    if (!isConfigured()) return Promise.resolve(false);
    if (window.google?.accounts?.oauth2) return Promise.resolve(true);
    if (identityServicesPromise) return identityServicesPromise;

    identityServicesPromise = new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-aurum-google-identity]');
      const script = existing || document.createElement('script');
      const onLoad = () => resolve(Boolean(window.google?.accounts?.oauth2));
      const onError = () => reject(new Error('Не удалось загрузить окно авторизации Google.'));

      script.addEventListener('load', onLoad, { once:true });
      script.addEventListener('error', onError, { once:true });
      if (!existing) {
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.dataset.aurumGoogleIdentity = 'true';
        document.head.appendChild(script);
      }
    });
    return identityServicesPromise;
  }

  function acquireAccessToken() {
    if (!isConfigured()) {
      return Promise.reject(new Error(
        'Google Drive ещё не настроен. Владельцу сайта нужно добавить OAuth Client ID в js/google-drive-config.js.'
      ));
    }

    const oauth = window.google?.accounts?.oauth2;
    if (!oauth) {
      return Promise.reject(new Error(
        'Авторизация Google ещё загружается. Обнови страницу и повтори сохранение.'
      ));
    }

    // Вызов requestAccessToken выполняется непосредственно из пользовательского клика.
    return new Promise((resolve, reject) => {
      try {
        const tokenClient = oauth.initTokenClient({
          client_id: clientId(),
          scope: DRIVE_SCOPE,
          callback: response => {
            if (response?.error) {
              reject(new Error(response.error_description || response.error));
              return;
            }
            if (!response?.access_token) {
              reject(new Error('Google не вернул токен доступа.'));
              return;
            }
            resolve(response.access_token);
          },
          error_callback: error => reject(new Error(error?.message || 'Не удалось открыть авторизацию Google.'))
        });
        tokenClient.requestAccessToken({ prompt:'select_account' });
      } catch (error) {
        reject(error);
      }
    });
  }

  async function readJsonResponse(response) {
    const raw = await response.text();
    let data = {};
    try { data = raw ? JSON.parse(raw) : {}; } catch {}
    if (!response.ok) {
      const reason = data.error?.message || data.message || ('HTTP ' + response.status);
      throw new Error('Google Drive: ' + reason);
    }
    return data;
  }

  async function findBackupFile(token,fileName = FILE_NAME) {
    const params = new URLSearchParams({
      q: "name = '" + fileName.replace(/'/g, "\\'") + "' and 'me' in owners and trashed = false",
      spaces: 'drive',
      corpora: 'user',
      includeItemsFromAllDrives: 'false',
      supportsAllDrives: 'false',
      orderBy: 'modifiedTime desc',
      pageSize: '20',
      fields: 'files(id,name,modifiedTime,webViewLink,owners(emailAddress,displayName))'
    });
    const response = await fetch(API_BASE + '/files?' + params.toString(), {
      headers: { Authorization:'Bearer ' + token, Accept:'application/json' }
    });
    const data = await readJsonResponse(response);
    return Array.isArray(data.files) ? data.files[0] || null : null;
  }

  async function uploadBackup(token, payload, existingFile, fileName = FILE_NAME) {
    const content = JSON.stringify(payload, null, 2);
    const fields = 'id,name,modifiedTime,webViewLink';
    if (existingFile?.id) {
      const response = await fetch(
        UPLOAD_BASE + '/files/' + encodeURIComponent(existingFile.id) +
        '?uploadType=media&fields=' + encodeURIComponent(fields),
        {
          method:'PATCH',
          headers:{
            Authorization:'Bearer ' + token,
            'Content-Type':'application/json; charset=UTF-8'
          },
          body:content
        }
      );
      const data = await readJsonResponse(response);
      return { ...data, updated:true };
    }

    const boundary = 'aurumascend_' + (window.crypto?.randomUUID?.() || String(Date.now()) + Math.random().toString(16).slice(2));
    const metadata = {
      name:fileName,
      mimeType:'application/json',
      description:'Резервная копия истории молитв AurumAscend в формате UIGF 4.2.'
    };
    const multipart = [
      '--' + boundary,
      'Content-Type: application/json; charset=UTF-8',
      '',
      JSON.stringify(metadata),
      '--' + boundary,
      'Content-Type: application/json; charset=UTF-8',
      '',
      content,
      '--' + boundary + '--',
      ''
    ].join('\r\n');

    const response = await fetch(
      UPLOAD_BASE + '/files?uploadType=multipart&fields=' + encodeURIComponent(fields),
      {
        method:'POST',
        headers:{
          Authorization:'Bearer ' + token,
          'Content-Type':'multipart/related; boundary=' + boundary
        },
        body:multipart
      }
    );
    const data = await readJsonResponse(response);
    return { ...data, updated:false };
  }

  async function saveBackup(payload) {
    if (!payload || !Array.isArray(payload.hk4e)) {
      throw new Error('Не удалось сформировать резервную копию UIGF.');
    }
    // Запрашиваем токен до первого await, пока браузер сохраняет контекст клика.
    const tokenPromise = acquireAccessToken();
    const token = await tokenPromise;
    const uid = String(payload.hk4e[0]?.uid || '').trim();
    const fileName = /^\d+$/.test(uid)
      ? 'AurumAscend-Wish-History-' + uid + '-UIGF-v4.2.json'
      : FILE_NAME;
    const existing = await findBackupFile(token,fileName);
    const saved = await uploadBackup(token, payload, existing,fileName);
    return {
      id:saved.id || existing?.id || '',
      name:saved.name || fileName,
      webViewLink:saved.webViewLink || existing?.webViewLink || '',
      updated:Boolean(saved.updated)
    };
  }

  window.AurumWishHistoryDrive = {
    isConfigured,
    preload,
    saveBackup
  };

  if (isConfigured()) preload().catch(error => console.warn('Google Identity Services preload failed.', error));
})();
