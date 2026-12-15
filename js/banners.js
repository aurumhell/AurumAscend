(() => {
  'use strict';
  const client = window.GenshinSupabase;
  if (!client?.getRegisteredAssets) return;
  client.getRegisteredAssets('weapon').then(rows => {
    const byOwner = {};
    (Array.isArray(rows) ? rows : []).forEach(asset => {
      if (!asset.owner_id || !asset.public_url) return;
      (byOwner[asset.owner_id] ||= {})[String(asset.asset_type || '').toLowerCase()] = asset.public_url;
    });
    document.querySelectorAll('[data-weapon-asset]').forEach(image => {
      const assets = byOwner[image.dataset.weaponAsset] || {};
      const url = assets.artwork || assets['transparent-art'] || assets.cutout || assets.icon || '';
      if (url) { image.src = url; image.hidden = false; }
    });
  }).catch(error => console.warn('Banner artwork registry unavailable:', error));
})();
