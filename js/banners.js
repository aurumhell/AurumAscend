(() => {
  'use strict';
  const client = window.GenshinSupabase;
  const emptyAssets = { characters: {}, weapons: {} };

  const groupByOwner = rows => {
    const grouped = {};
    (Array.isArray(rows) ? rows : []).forEach(asset => {
      if (!asset?.owner_id || !asset?.public_url) return;
      const owner = String(asset.owner_id).toLowerCase();
      (grouped[owner] ||= {})[String(asset.asset_type || '').toLowerCase()] = asset.public_url;
    });
    return grouped;
  };

  function setFallback(image, url) {
    if (!url) return;
    image.dataset.registryFallback = url;
    if (image.dataset.primaryFailed === 'true' || (image.complete && image.naturalWidth === 0)) applyFallback(image);
  }

  function applyFallback(image) {
    const fallback = image.dataset.registryFallback;
    if (!fallback || image.dataset.registryFallbackUsed === 'true') return;
    image.dataset.registryFallbackUsed = 'true';
    image.src = fallback;
    image.hidden = false;
  }

  function bindCharacterFallback(image) {
    image.addEventListener('error', () => {
      image.dataset.primaryFailed = 'true';
      if (image.dataset.registryFallbackUsed === 'true') {
        image.hidden = true;
        image.closest('.banner-card-art')?.classList.add('image-unavailable');
        return;
      }
      applyFallback(image);
    });
  }

  function renderWeaponFallback(host, weaponAssets) {
    const ids = (host.dataset.weaponBanner || '').split(',').map(value => value.trim()).filter(Boolean);
    const images = ids.map(id => {
      const assets = weaponAssets[id] || {};
      return { id, url: assets.artwork || assets['ascended-icon'] || assets.icon || '' };
    }).filter(item => item.url);
    if (!images.length) {
      host.classList.add('image-unavailable');
      return;
    }
    const fallback = document.createElement('div');
    fallback.className = 'banner-weapon-assets-fallback';
    fallback.setAttribute('role', 'img');
    fallback.setAttribute('aria-label', 'Оружие баннера из каталога AurumAscend');
    images.forEach(({ id, url }) => {
      const image = document.createElement('img');
      image.src = url;
      image.alt = id || 'Оружие';
      image.loading = 'eager';
      image.decoding = 'async';
      image.addEventListener('error', () => image.remove(), { once: true });
      fallback.append(image);
    });
    host.replaceChildren(fallback);
  }

  const assetsReady = client?.getRegisteredAssets
    ? Promise.all([
        client.getRegisteredAssets('character').catch(error => {
          console.warn('Character artwork registry unavailable:', error);
          return [];
        }),
        client.getRegisteredAssets('weapon').catch(error => {
          console.warn('Weapon artwork registry unavailable:', error);
          return [];
        })
      ]).then(([characterRows, weaponRows]) => ({
        characters: groupByOwner(characterRows),
        weapons: groupByOwner(weaponRows)
      }))
    : Promise.resolve(emptyAssets);

  window.AurumBannerAssetsReady = assetsReady;

  assetsReady.then(({ characters, weapons }) => {
    document.querySelectorAll('img[data-character-asset]').forEach(image => {
      bindCharacterFallback(image);
      const assets = characters[image.dataset.characterAsset.toLowerCase()] || {};
      setFallback(image, assets['splash-art'] || assets.portrait || assets.card || assets.icon || '');
    });

    document.querySelectorAll('[data-weapon-banner]').forEach(host => {
      const image = host.querySelector('img');
      if (!image) return;
      image.addEventListener('error', () => renderWeaponFallback(host, weapons), { once: true });
      if (image.complete && image.naturalWidth === 0) renderWeaponFallback(host, weapons);
    });

    document.querySelectorAll('img[data-weapon-asset]').forEach(image => {
      const assets = weapons[image.dataset.weaponAsset.toLowerCase()] || {};
      const url = assets.artwork || assets['ascended-icon'] || assets.icon || '';
      if (url) image.src = url;
    });
  }).catch(error => console.warn('Banner asset registry unavailable:', error));
})();
