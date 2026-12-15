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

  function currentWeapons() {
    const needle = (el.search.value || '').trim().toLocaleLowerCase();
    const type = el.type.value;
    const rarity = el.rarity.value;
    return weapons.filter((weapon) => {
      if (type !== 'all' && weapon.type !== type) return false;
      if (rarity !== 'all' && Number(weapon.rarity) !== Number(rarity)) return false;
      if (!needle) return true;
      return `${weapon.name} ${weapon.key} ${weapon.type} ${weapon.sub_stat || ''} ${weapon.passive_name || ''}`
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
      const image = weapon.img?.icon || weapon.img?.['icon-awaken'] || '';
      const imageMarkup = image
        ? `<img class="weapon-card-image" src="${escapeHtml(image)}" alt="" loading="lazy" decoding="async">`
        : `<span class="weapon-card-fallback" aria-hidden="true">✦</span>`;
      const stars = '★'.repeat(rarity);
      return `<article class="weapon-card rarity-${rarity}">
        <div class="weapon-card-art">
          <span class="weapon-rarity" aria-label="${rarity} ${escapeHtml(t('weaponsStarLabel'))}">${stars}</span>
          ${imageMarkup}
        </div>
        <div class="weapon-card-content">
          <h2>${escapeHtml(weapon.name || weapon.key)}</h2>
          <p class="weapon-type">${escapeHtml(type)}</p>
          ${weapon.sub_stat ? `<p class="weapon-substat">${escapeHtml(weapon.sub_stat)}</p>` : ''}
        </div>
      </article>`;
    }).join('');

    el.grid.querySelectorAll('.weapon-card-image').forEach((image) => {
      image.addEventListener('error', () => {
        const fallback = document.createElement('span');
        fallback.className = 'weapon-card-fallback';
        fallback.setAttribute('aria-hidden', 'true');
        fallback.textContent = '✦';
        image.replaceWith(fallback);
      }, { once: true });
    });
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
