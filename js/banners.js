(() => {
  'use strict';
  const client = window.GenshinSupabase;
  const emptyAssets = { characters: {}, weapons: {}, characterAliases: {}, characterIcons: {} };

  const normalizeId = value => String(value || '').toLowerCase().normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '').replace(/_/g, '-')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  function groupByOwner(rows, initial = {}, expectedType = '') {
    const grouped = {};
    Object.entries(initial || {}).forEach(([id, assets]) => {
      if (assets && typeof assets === 'object') grouped[normalizeId(id)] = { ...assets };
    });
    (Array.isArray(rows) ? rows : []).forEach(asset => {
      if (!asset?.owner_id || !asset?.public_url || !asset?.asset_type) return;
      if (expectedType && asset.owner_type && asset.owner_type !== expectedType) return;
      const owner = normalizeId(asset.owner_id);
      if (!owner) return;
      const type = String(asset.asset_type).toLowerCase();
      const record = grouped[owner] || (grouped[owner] = {});
      record[type] = asset.public_url;
      if (type === 'splash-art') record.splashArt = asset.public_url;
    });
    return grouped;
  }

  function buildCharacterAliases(snapshot) {
    const aliases = {};
    (Array.isArray(snapshot?.characters) ? snapshot.characters : []).forEach(character => {
      const key = normalizeId(character?.key || character?.apiName || character?.name);
      if (!key) return;
      [
        character.key, character.name, character.nameRu, character.apiName,
        character.displayName, character.slug, character.id
      ].forEach(value => {
        const alias = normalizeId(value);
        if (alias) aliases[alias] = key;
      });
      aliases[key] = key;
    });
    return aliases;
  }

  const CHARACTER_ALIASES = {
    'raiden-shogun':'shogun-raiden',
    'kamisato-ayaka':'ayaka',
    'kamisato-ayato':'ayato',
    'sangonomiya-kokomi':'kokomi',
    'kaedehara-kazuha':'kazuha',
    'arataki-itto':'itto',
    'hu-tao':'hutao',
    'yae-miko':'yaemiko'
  };

  function safeHttpUrl(value) {
    try {
      const url = new URL(String(value || ''), window.location.href);
      return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
    } catch { return ''; }
  }

  function characterIconMirrorCandidates(value) {
    const source = safeHttpUrl(value);
    if (!source) return [];
    try {
      const fileName = decodeURIComponent(new URL(source).pathname.split('/').pop() || '');
      if (!/^UI_AvatarIcon_(?:Side_)?[A-Za-z0-9_]+\\.png$/i.test(fileName)) return [];
      const standardName = fileName.replace(/^UI_AvatarIcon_Side_/i, 'UI_AvatarIcon_');
      const standardStem = standardName.replace(/\\.png$/i, '');
      const sideStem = fileName.replace(/\\.png$/i, '');
      return [
        'https://gi.yatta.moe/assets/UI/' + fileName,
        'https://static.nanoka.cc/gi/UI/' + sideStem + '.webp',
        'https://gi.yatta.moe/assets/UI/' + standardName,
        'https://static.nanoka.cc/gi/UI/' + standardStem + '.webp',
        'https://upload-os-bbs.mihoyo.com/game_record/genshin/character_icon/' + standardName
      ];
    } catch {
      return [];
    }
  }

  function buildCharacterIconIndex(catalog, characterAliases) {
    const index = Object.create(null);
    const ambiguous = new Set();
    const register = (alias, url) => {
      const key = normalizeId(alias);
      if (!key || !url || ambiguous.has(key)) return;
      if (index[key] && index[key] !== url) {
        delete index[key];
        ambiguous.add(key);
        return;
      }
      index[key] = url;
    };

    Object.values(catalog?.items || {}).forEach(item => {
      if (item?.kind !== 'character') return;
      const imageUrl = safeHttpUrl(item.image);
      if (!imageUrl) return;
      register(item.name, imageUrl);
      try {
        const fileName = decodeURIComponent(new URL(imageUrl).pathname.split('/').pop() || '');
        register(fileName.replace(/^UI_AvatarIcon_Side_/i, '').replace(/\.[^.]+$/, ''), imageUrl);
      } catch {
        // Ignore malformed catalog URLs; the remaining aliases are still usable.
      }
    });

    Object.entries(characterAliases || {}).forEach(([alias, canonical]) => {
      const canonicalId = normalizeId(canonical);
      const candidates = [
        canonicalId,
        CHARACTER_ALIASES[canonicalId],
        CHARACTER_ALIASES[normalizeId(alias)]
      ].filter(Boolean);
      const url = candidates.map(candidate => index[normalizeId(candidate)]).find(Boolean);
      if (url) register(alias, url);
    });

    Object.entries(CHARACTER_ALIASES).forEach(([alias, canonical]) => {
      const url = index[normalizeId(canonical)] || index[normalizeId(alias)];
      if (url) register(alias, url);
    });
    return index;
  }

  function characterImageCandidates(key, assets) {
    const normalized = normalizeId(key);
    const canonical = assets.characterAliases?.[normalized] || CHARACTER_ALIASES[normalized] || normalized;
    const ids = [...new Set([canonical, normalized, CHARACTER_ALIASES[canonical]].filter(Boolean))];
    const candidates = [];
    const mirrorCandidates = [];
    ids.forEach(id => {
      const iconAliases = [
        id,
        assets.characterAliases?.[id],
        CHARACTER_ALIASES[id],
        CHARACTER_ALIASES[assets.characterAliases?.[id]]
      ].filter(Boolean);
      iconAliases.forEach(alias => {
        const iconUrl = safeHttpUrl(assets.characterIcons?.[normalizeId(alias)]);
        if (iconUrl) {
          candidates.push(iconUrl);
          mirrorCandidates.push(...characterIconMirrorCandidates(iconUrl));
        }
      });

      const found = assets.characters?.[id] || {};
      [
        found.icon, found['icon-big'], found.avatar, found.portrait, found.card,
        found.image, found['splash-art'], found.splashArt
      ].forEach(value => {
        const url = safeHttpUrl(value);
        if (url) candidates.push(url);
      });
    });

    const apiFallbacks = [];
    ids.forEach(id => {
      apiFallbacks.push('https://genshin.jmp.blue/characters/' + encodeURIComponent(id) + '/icon-big');
      apiFallbacks.push('https://genshin.jmp.blue/characters/' + encodeURIComponent(id) + '/icon');
    });
    return [...new Set([...candidates, ...mirrorCandidates, ...apiFallbacks])];
  }

  function loadImageCandidates(image, candidates) {
    let index = 0;
    const next = () => {
      if (index >= candidates.length) {
        image.hidden = true;
        image.classList.add('is-unavailable');
        return;
      }
      image.hidden = false;
      image.src = candidates[index++];
    };
    image.addEventListener('error', next);
    if (candidates.length) next();
    else image.hidden = true;
  }

  function renderCurrentCharacterIcons(assets) {
    document.querySelectorAll('[data-banner-character-icon]').forEach(image => {
      loadImageCandidates(image, characterImageCandidates(image.dataset.bannerCharacterIcon, assets));
    });

    document.querySelectorAll('.banner-four-star-icons[data-banner-character-icons]').forEach(host => {
      const ids = host.dataset.bannerCharacterIcons.split(',').map(value => value.trim()).filter(Boolean);
      host.replaceChildren();
      ids.forEach(id => {
        const image = document.createElement('img');
        image.alt = '';
        image.setAttribute('aria-hidden', 'true');
        image.loading = 'lazy';
        image.decoding = 'async';
        image.dataset.characterKey = id;
        host.append(image);
        loadImageCandidates(image, characterImageCandidates(id, assets));
      });
    });
  }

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
    const ids = (host.dataset.weaponBanner || '').split(',').map(value => normalizeId(value)).filter(Boolean);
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

  const characterIconsReady = fetch('data/wish-item-assets.json?v=20261218-icons2', {
    headers: { Accept: 'application/json' }
  }).then(response => {
    if (!response.ok) throw new Error('Character icon catalog HTTP ' + response.status);
    return response.json();
  }).catch(error => {
    console.warn('Character icon catalog unavailable:', error);
    return null;
  });

  // Render the local icon catalog immediately. Supabase artwork is an enhancement,
  // not a dependency that can prevent every banner portrait from appearing.
  const baseAssetsReady = characterIconsReady.then(iconCatalog => ({
    characters: {},
    weapons: {},
    characterAliases: {},
    characterIcons: buildCharacterIconIndex(iconCatalog, {})
  }));

  const characterRowsReady = client?.getRegisteredAssets
    ? client.getRegisteredAssets('character').catch(error => {
        console.warn('Character artwork registry unavailable:', error);
        return [];
      })
    : Promise.resolve([]);
  const weaponRowsReady = client?.getRegisteredAssets
    ? client.getRegisteredAssets('weapon').catch(error => {
        console.warn('Weapon artwork registry unavailable:', error);
        return [];
      })
    : Promise.resolve([]);
  const characterCatalogReady = client?.getCharacterCatalog
    ? client.getCharacterCatalog().catch(error => {
        console.warn('Character catalogue unavailable for banner icons:', error);
        return null;
      })
    : Promise.resolve(null);

  const registryAssetsReady = Promise.all([
    characterRowsReady, weaponRowsReady, characterCatalogReady
  ]).then(([characterRows, weaponRows, snapshot]) => {
    const characterAliases = buildCharacterAliases(snapshot);
    return {
      characters: groupByOwner(characterRows, snapshot?.asset_catalog?.characters, 'character'),
      weapons: groupByOwner(weaponRows, {}, 'weapon'),
      characterAliases
    };
  });

  const assetsReady = baseAssetsReady.then(assets => {
    renderCurrentCharacterIcons(assets);
    return assets;
  });
  const enhancedAssetsReady = Promise.all([baseAssetsReady, registryAssetsReady]).then(([base, registry]) => {
    const enhanced = {
      ...base,
      ...registry,
      characterIcons: base.characterIcons
    };
    renderCurrentCharacterIcons(enhanced);
    document.dispatchEvent(new CustomEvent('aurum-banner-assets-enhanced', { detail: enhanced }));

    const characters = enhanced.characters || {};
    const weapons = enhanced.weapons || {};
    document.querySelectorAll('img[data-character-asset]').forEach(image => {
      bindCharacterFallback(image);
      const characterAssets = characters[normalizeId(image.dataset.characterAsset)] || {};
      setFallback(image, characterAssets['splash-art'] || characterAssets.splashArt ||
        characterAssets.portrait || characterAssets.card || characterAssets.icon || '');
    });

    document.querySelectorAll('[data-weapon-banner]').forEach(host => {
      const image = host.querySelector('img');
      if (!image) return;
      image.addEventListener('error', () => renderWeaponFallback(host, weapons), { once: true });
      if (image.complete && image.naturalWidth === 0) renderWeaponFallback(host, weapons);
    });

    document.querySelectorAll('img[data-weapon-asset]').forEach(image => {
      const weaponAssets = weapons[normalizeId(image.dataset.weaponAsset)] || {};
      const url = weaponAssets.artwork || weaponAssets['ascended-icon'] || weaponAssets.icon || '';
      if (url) image.src = url;
    });
    return enhanced;
  });

  window.AurumBannerAssetsReady = assetsReady;
  window.AurumBannerAssetsEnhanced = enhancedAssetsReady;

  window.AurumBannerAssetsReady = assetsReady;

  assetsReady.then(assets => {
    const characters = assets.characters || {};
    const weapons = assets.weapons || {};
    renderCurrentCharacterIcons(assets);

    document.querySelectorAll('img[data-character-asset]').forEach(image => {
      bindCharacterFallback(image);
      const characterAssets = characters[normalizeId(image.dataset.characterAsset)] || {};
      setFallback(image, characterAssets['splash-art'] || characterAssets.splashArt ||
        characterAssets.portrait || characterAssets.card || characterAssets.icon || '');
    });

    document.querySelectorAll('[data-weapon-banner]').forEach(host => {
      const image = host.querySelector('img');
      if (!image) return;
      image.addEventListener('error', () => renderWeaponFallback(host, weapons), { once: true });
      if (image.complete && image.naturalWidth === 0) renderWeaponFallback(host, weapons);
    });

    document.querySelectorAll('img[data-weapon-asset]').forEach(image => {
      const weaponAssets = weapons[normalizeId(image.dataset.weaponAsset)] || {};
      const url = weaponAssets.artwork || weaponAssets['ascended-icon'] || weaponAssets.icon || '';
      if (url) image.src = url;
    });
  }).catch(error => console.warn('Banner asset registry unavailable:', error));
})();