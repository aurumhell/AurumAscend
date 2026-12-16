/* Первый этап каталога оружия AurumAscend. */
(() => {
  'use strict';

  const API_BASE = 'https://genshin-api.deve.sh';
  const I = window.AurumI18n;
  const $ = (selector) => document.querySelector(selector);
  const el = {
    search: $('#weapon-search'),
    type: $('#weapon-type-filter'),
    rarity: $('#weapon-rarity-filter'),
    count: $('#weapons-count'),
    grid: $('#weapons-grid'),
    error: $('#weapons-error'),
    retry: $('#weapons-retry')
  };
  let weapons = [];
  let loading = false;
  let translationObserver = null;
  let weaponAssets = {};

  const t = (key, vars) => I.t(`ui.${key}`, vars || {});
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);

  function localizedType(type) {
    const key = `weapons.${type}`;
    const value = I.t(key);
    return value === key ? (I.getLanguage() === 'ru' ? I.transliterate(type) : type) : value;
  }

  function showLoading() {
    el.error.hidden = true;
    el.grid.innerHTML = `<div class="weapons-state-card"><span class="weapons-loading-mark">✦</span><b>${escapeHtml(t('weaponsLoading'))}</b></div>`;
    el.count.textContent = t('weaponsLoading');
  }


  function mergeExtraWeapons() {
    const byKey = new Map(weapons.map((item) => [item.key, item]));
    (Array.isArray(window.AURUM_EXTRA_WEAPONS) ? window.AURUM_EXTRA_WEAPONS : []).forEach((extra) => {
      const current = byKey.get(extra.key) || {};
      byKey.set(extra.key, { ...current, ...extra, img: { ...(current.img || {}), ...(extra.img || {}) } });
    });
    weapons = [...byKey.values()].sort((a, b) => a.name.localeCompare(b.name, 'en'));
    if (weapons.length) el.error.hidden = true;
  }

  async function loadWeaponAssets() {
    if (!window.GenshinSupabase?.getRegisteredAssets) return;
    const rows = await window.GenshinSupabase.getRegisteredAssets('weapon');
    weaponAssets = {};
    rows.forEach((asset) => {
      if (asset.owner_type !== 'weapon' || !asset.owner_id || !asset.public_url) return;
      const owner = weaponAssets[asset.owner_id] || (weaponAssets[asset.owner_id] = {});
      owner[String(asset.asset_type || '').toLowerCase()] = asset.public_url;
    });
  }

  function currentWeapons() {
    const needle = (el.search.value || '').trim().toLocaleLowerCase();
    const type = el.type.value;
    const rarity = el.rarity.value;
    return weapons.filter((weapon) => {
      if (type !== 'all' && weapon.type !== type) return false;
      if (rarity !== 'all' && Number(weapon.rarity) !== Number(rarity)) return false;
      if (!needle) return true;
      return `${weapon.name} ${weapon.localizedName || ''} ${weapon.key} ${weapon.type} ${weapon.sub_stat || ''} ${weapon.passive_name || ''}`
        .toLocaleLowerCase().includes(needle);
    });
  }

  function render() {
    if (loading) return;
    const items = currentWeapons();
    el.count.textContent = t('weaponsCount', { count: items.length });
    if (!items.length) {
      el.grid.innerHTML = `<div class="weapons-state-card"><span class="weapons-empty-mark">◇</span><b>${escapeHtml(t('weaponsEmpty'))}</b></div>`;
      return;
    }
    el.grid.innerHTML = items.map((weapon) => {
      const type = localizedType(weapon.type);
      const rarity = Math.max(1, Math.min(5, Number(weapon.rarity) || 1));
      const registered = weaponAssets[weapon.key] || {};
      const slug = value => String(value || '').toLowerCase().normalize('NFKD').replace(/[’']/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
      const asset = weaponAssets[weapon.key] || weaponAssets[slug(weapon.name)] || weaponAssets[slug(weapon.key)] || registered;
      const imageCandidates = [...new Set([
        asset.artwork, asset['transparent-art'], asset.cutout, asset.full, asset['splash-art'],
        asset['ascended-icon'], asset.icon, weapon.img?.full, weapon.img?.['icon-awaken'], weapon.img?.icon
      ].filter(value => typeof value === 'string' && (value.startsWith('https://') || value.startsWith('http://'))))];
      const image = imageCandidates[0] || '';
      const imageMarkup = image
        ? `<img class="weapon-card-image" src="${escapeHtml(image)}" data-fallback="${escapeHtml(imageCandidates.slice(1).join('|'))}" alt="" loading="lazy" decoding="async">`
        : `<span class="weapon-card-fallback" aria-hidden="true">✦</span>`;
      const stars = '★'.repeat(rarity);
      return `<a class="weapon-card weapon-card-link rarity-${rarity}" href="weapon.html?weapon=${encodeURIComponent(weapon.key)}" data-weapon-key="${escapeHtml(weapon.key)}" aria-label="${escapeHtml(t('weaponDetailsOpen'))}: ${escapeHtml(weapon.name || weapon.key)}">
        <div class="weapon-card-art">
          <span class="weapon-rarity" aria-label="${rarity} ${escapeHtml(t('weaponsStarLabel'))}">${stars}</span>
          ${imageMarkup}
        </div>
        <div class="weapon-card-content">
          <h2 class="weapon-card-title">${escapeHtml((I.getLanguage() === 'ru' ? weapon.localizedName : '') || weapon.name || weapon.key)}</h2>
          <p class="weapon-type">${escapeHtml(type)}</p>
          ${weapon.sub_stat ? `<p class="weapon-substat">${escapeHtml(weapon.sub_stat)}</p>` : ''}
          <span class="weapon-card-open-hint" aria-hidden="true">${escapeHtml(t('weaponDetailsOpen'))} ↗</span>
        </div>
      </a>`;
    }).join('');

    el.grid.querySelectorAll('.weapon-card-image').forEach((image) => {
      image.addEventListener('error', () => {
        if (image.dataset.fallback) {
          const candidates = image.dataset.fallback.split('|');
          image.src = candidates.shift();
          image.dataset.fallback = candidates.join('|');
          return;
        }
        const fallback = document.createElement('span');
        fallback.className = 'weapon-card-fallback';
        fallback.setAttribute('aria-hidden', 'true');
        fallback.textContent = '✦';
        image.replaceWith(fallback);
      });
    });
    observeWeaponTranslations();
  }

  function observeWeaponTranslations() {
    if (I.getLanguage() !== 'ru') return;
    if (translationObserver) translationObserver.disconnect();
    const nodes = [...el.grid.querySelectorAll('.weapon-card-title')];
    const translate = async (node) => {
      const key = node.closest('[data-weapon-key]')?.dataset.weaponKey;
      const weapon = weapons.find((item) => item.key === key);
      if (!weapon || weapon.translationRequested) return;
      weapon.translationRequested = true;
      try {
        const localized = await I.localizeWeaponInfo(weapon);
        if (localized?.name && localized.name !== weapon.name) {
          weapon.localizedName = localized.name;
          node.textContent = localized.name;
          const link = node.closest('a[data-weapon-key]');
          if (link) link.setAttribute('aria-label', `${t('weaponDetailsOpen')}: ${localized.name}`);
        }
      } catch (error) {
        console.warn('Weapon name translation unavailable:', weapon.key, error);
      }
    };
    if ('IntersectionObserver' in window) {
      translationObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          translationObserver.unobserve(entry.target);
          void translate(entry.target);
        });
      }, { rootMargin: '260px 0px' });
      nodes.forEach((node) => translationObserver.observe(node));
    } else {
      nodes.slice(0, 16).forEach((node) => { void translate(node); });
    }
  }

  async function loadWeapons() {
    if (loading) return;
    loading = true;
    showLoading();
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 20000);
      let response;
      try {
        response = await fetch(`${API_BASE}/weapons?details=true&sort=name&order=asc`, {
          headers: { Accept: 'application/json' },
          signal: controller.signal
        });
      } finally {
        window.clearTimeout(timeout);
      }
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || `HTTP ${response.status}`);
      const records = Array.isArray(payload) ? payload : payload.weapons;
      if (!Array.isArray(records)) throw new Error('Invalid weapons response');
      weapons = records
        .filter((weapon) => weapon && (weapon.key || weapon.name))
        .map((weapon) => ({
          ...weapon,
          key: String(weapon.key || weapon.name),
          name: String(weapon.name || weapon.key),
          type: String(weapon.type || ''),
          rarity: Number(weapon.rarity) || 0
        }))
        .sort((a, b) => a.name.localeCompare(b.name, 'en'));
      if (!weapons.length) throw new Error('The weapon list is empty');
      el.error.hidden = true;
    } catch (error) {
      weapons = [];
      el.error.hidden = false;
      el.grid.innerHTML = '';
      el.count.textContent = t('weaponsLoadError');
      console.error('AurumAscend weapon catalog:', error);
    } finally {
      loading = false;
    }
    mergeExtraWeapons();
    try {
      await loadWeaponAssets();
    } catch (assetError) {
      console.warn('Weapon artwork registry unavailable:', assetError);
    }
    render();
  }

  function bind() {
    el.search.addEventListener('input', render);
    el.type.addEventListener('change', render);
    el.rarity.addEventListener('change', render);
    el.retry.addEventListener('click', loadWeapons);
    document.addEventListener('aurum-language-change', () => {
      I.apply(document);
      render();
    });
  }

  I.ready.then(() => {
    I.apply(document);
    bind();
    loadWeapons();
  }).catch((error) => {
    console.error('AurumAscend language initialization:', error);
    bind();
    loadWeapons();
  });
})();
