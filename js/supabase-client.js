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

    async getRegisteredAssets(ownerType = null) {
      if (!this.isConfigured()) return [];
      const base = SUPABASE_CONFIG.url.replace(/\/$/, '');
      const pageSize = 500;
      const allAssets = [];
      const headers = { apikey: SUPABASE_CONFIG.publishableKey, Accept: 'application/json' };
      if (SUPABASE_CONFIG.publishableKey.startsWith('eyJ')) headers.Authorization = `Bearer ${SUPABASE_CONFIG.publishableKey}`;

      // PostgREST caps a single response; page deterministically so assets beyond
      // the first 1,000 rows are not silently omitted from the browser catalog.
      for (let offset = 0; offset < 100000; offset += pageSize) {
        const params = new URLSearchParams({
          select: 'owner_type,owner_id,asset_type,storage_path,public_url,source_url,mime_type',
          order: 'owner_type.asc,owner_id.asc,asset_type.asc',
          limit: String(pageSize),
          offset: String(offset)
        });
        if (typeof ownerType === 'string' && ownerType.trim()) {
          params.set('owner_type', `eq.${ownerType.trim()}`);
        }
        const response = await fetch(`${base}/rest/v1/aa_assets?${params.toString()}`, {
          headers,
          signal: AbortSignal.timeout(15000)
        });
        const payload = await response.json().catch(() => []);
        if (!response.ok) throw new Error(payload.message || `Supabase assets HTTP ${response.status}`);
        if (!Array.isArray(payload)) throw new Error('Supabase assets returned an invalid response.');
        allAssets.push(...payload);
        if (payload.length < pageSize) return allAssets;
      }
      throw new Error('Supabase asset pagination exceeded the safety limit.');
    },

    async getMaterialCatalog() {
      if (!this.isConfigured()) return [];
      const base = SUPABASE_CONFIG.url.replace(/\/$/, '');
      const endpoint = `${base}/rest/v1/aa_materials?select=id,name_en,name_ru,category,rarity&order=category.asc,name_en.asc`;
      const headers = { apikey: SUPABASE_CONFIG.publishableKey, Accept: 'application/json' };
      if (SUPABASE_CONFIG.publishableKey.startsWith('eyJ')) headers.Authorization = `Bearer ${SUPABASE_CONFIG.publishableKey}`;
      const response = await fetch(endpoint, { headers, signal: AbortSignal.timeout(15000) });
      const payload = await response.json().catch(() => []);
      if (!response.ok) throw new Error(payload.message || `Supabase materials HTTP ${response.status}`);
      if (!Array.isArray(payload)) throw new Error('Supabase materials returned an invalid response.');
      return payload;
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
