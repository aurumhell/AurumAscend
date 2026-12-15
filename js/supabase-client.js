/* Клиентский read-only доступ к публичному каталогу Supabase через REST API. */
(() => {
  'use strict';

  window.GenshinSupabase = {
    isConfigured() {
      return Boolean(
        typeof SUPABASE_CONFIG !== 'undefined' &&
        SUPABASE_CONFIG.url &&
        SUPABASE_CONFIG.publishableKey
      );
    },

    async getRegisteredAssets() {
      if (!this.isConfigured()) return [];
      const base = SUPABASE_CONFIG.url.replace(/\/$/, '');
      const endpoint = `${base}/rest/v1/aa_assets?select=owner_type,owner_id,asset_type,storage_path,public_url,source_url,mime_type`;
      const headers = { apikey: SUPABASE_CONFIG.publishableKey, Accept: 'application/json' };
      if (SUPABASE_CONFIG.publishableKey.startsWith('eyJ')) headers.Authorization = `Bearer ${SUPABASE_CONFIG.publishableKey}`;
      const response = await fetch(endpoint, { headers, signal: AbortSignal.timeout(15000) });
      const payload = await response.json().catch(() => []);
      if (!response.ok) throw new Error(payload.message || `Supabase assets HTTP ${response.status}`);
      return Array.isArray(payload) ? payload : [];
    },

    async getCharacterCatalog() {
      if (!this.isConfigured()) {
        throw new Error(window.AurumI18n?.t('ui.supabaseNotConfigured') || 'Supabase is not configured.');
      }

      const base = SUPABASE_CONFIG.url.replace(/\/$/, '');
      const endpoint = `${base}/rest/v1/character_catalog?select=characters,asset_catalog,synced_at,source_updated_at,character_count&id=eq.1`;
      const headers = {
        // Для новых sb_publishable_* ключей достаточно apikey.
        apikey: SUPABASE_CONFIG.publishableKey,
        Accept: 'application/json'
      };
      // Старый anon key — JWT. Для совместимости добавляем Authorization только ему.
      if (SUPABASE_CONFIG.publishableKey.startsWith('eyJ')) {
        headers.Authorization = `Bearer ${SUPABASE_CONFIG.publishableKey}`;
      }

      const response = await fetch(endpoint, {
        headers,
        signal: AbortSignal.timeout(15000)
      });

      const payload = await response.json().catch(() => []);
      if (!response.ok) {
        const reason = payload.message || payload.error || `HTTP ${response.status}`;
        throw new Error(`Supabase: ${reason}`);
      }

      const row = Array.isArray(payload) ? payload[0] : null;
      if (!row || !Array.isArray(row.characters) || !row.characters.length) {
        throw new Error('В Supabase пока нет каталога. Запустите GitHub Actions → Sync Genshin character catalog.');
      }
      return row;
    }
  };
})();
