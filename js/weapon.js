/* Страница подробностей оружия AurumAscend. */
(() => {
  'use strict';

  const API_BASE = 'https://genshin-api.deve.sh';
  const I = window.AurumI18n;
  const $ = (selector) => document.querySelector(selector);
  const el = {
    loading: $('#weapon-detail-loading'),
    error: $('#weapon-detail-error'),
    retry: $('#weapon-detail-retry'),
    content: $('#weapon-detail-content'),
    image: $('#weapon-detail-image'),
    signature: $('#weapon-signature'),
    signatureImage: $('#weapon-signature-image'),
    signatureName: $('#weapon-signature-name'),
    usagePanel: $('#weapon-usage-panel'),
    usageSummary: $('#weapon-usage-summary'),
    usageTips: $('#weapon-usage-tips'),
    name: $('#weapon-detail-name'),
    rarity: $('#weapon-detail-rarity'),
    type: $('#weapon-detail-type'),
    maxLevel: $('#weapon-detail-max-level'),
    description: $('#weapon-detail-description'),
    atk: $('#weapon-detail-atk'),
    subStat: $('#weapon-detail-substat'),
    subStatLabel: $('#weapon-detail-substat-label'),
    passiveName: $('#weapon-detail-passive-name'),
    passiveDescription: $('#weapon-detail-passive-description'),
    refinement: $('#weapon-refinement'),
    lorePanel: $('#weapon-detail-lore-panel'),
    lore: $('#weapon-detail-lore'),
    mora: $('#weapon-detail-mora'),
    materialsLoading: $('#weapon-materials-loading'),
    materialsGrid: $('#weapon-materials-grid'),
    materialsNote: $('#weapon-materials-note'),
    compatibleTitle: $('#weapon-compatible-title'),
    compatibleCount: $('#weapon-compatible-count'),
    compatibleCopy: $('#weapon-compatible-copy'),
    compatibleGrid: $('#weapon-compatible-grid')
  };

  let weapon = null;
  let localizedWeapon = null;
  let plannerResult = null;
  let compatibleCharacters = [];
  let loading = false;
  let materialTranslationToken = 0;
  let weaponAssets = {};
  let materialAssets = {};
  let characterAssets = {};

  const params = new URLSearchParams(window.location.search);
  const weaponKey = (params.get('weapon') || params.get('key') || '').trim();

  const t = (key, vars) => I.t(`ui.${key}`, vars || {});
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const safeImageUrl = (value) => {
    try {
      const url = new URL(String(value || ''), window.location.href);
      return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
    } catch { return ''; }
  };
  const numberFormat = (value) => new Intl.NumberFormat(I.getLanguage() === 'ru' ? 'ru-RU' : 'en-US')
    .format(Math.round(Number(value) || 0));

  function localizedType(type) {
    const key = `weapons.${type}`;
    const value = I.t(key);
    return value === key ? String(type || '') : value;
  }

  function compatibleType(type) {
    const key = `weaponCompatibleTypes.${type}`;
    const value = I.t(key);
    return value === key ? localizedType(type) : value;
  }

  async function fetchJson(url, options = {}) {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(url, {
        ...options,
        headers: { Accept: 'application/json', ...(options.headers || {}) },
        signal: controller.signal
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || `HTTP ${response.status}`);
      return payload;
    } finally {
      window.clearTimeout(timeout);
    }
  }

  function setLoading(isLoading) {
    loading = isLoading;
    el.loading.hidden = !isLoading;
    if (isLoading) {
      el.error.hidden = true;
      el.content.hidden = true;
    }
  }


  function groupRegisteredAssets(rows) {
    const grouped = {};
    (Array.isArray(rows) ? rows : []).forEach((asset) => {
      if (!asset.owner_id || !asset.public_url) return;
      const owner = grouped[asset.owner_id] || (grouped[asset.owner_id] = {});
      owner[String(asset.asset_type || '').toLowerCase()] = asset.public_url;
    });
    return grouped;
  }

  function registeredAssetUrl(group, key, kinds) {
    const assets = group?.[key] || {};
    for (const kind of kinds) if (assets[kind]) return assets[kind];
    return '';
  }

  async function loadRegisteredAssets() {
    const client = window.GenshinSupabase;
    if (!client?.getRegisteredAssets) return;
    const [weapons, materials, characters] = await Promise.all([
      client.getRegisteredAssets('weapon').catch(() => []),
      client.getRegisteredAssets('material').catch(() => []),
      client.getRegisteredAssets('character').catch(() => [])
    ]);
    weaponAssets = groupRegisteredAssets(weapons);
    materialAssets = groupRegisteredAssets(materials);
    characterAssets = groupRegisteredAssets(characters);
    const moraIcon = document.querySelector('[data-material-asset="mora"]');
    const registeredMoraIcon = registeredAssetUrl(materialAssets, 'mora', ['icon','artwork']);
    if (moraIcon && registeredMoraIcon) moraIcon.src = registeredMoraIcon;
  }

  function statForMaxLevel(data) {
    const levels = data?.stats?.levels;
    if (!Array.isArray(levels) || !levels.length) return null;
    const maxLevel = Number(data.stats.max_level || data.growth?.max_level) || 90;
    return [...levels].reverse().find((row) => Number(row.level) === maxLevel) || levels[levels.length - 1];
  }

  const LOCAL_CHARACTER_ICONS = { anastasya:'tsaritsa-icon.png', danica:'danica-icon.webp' };

  function signaturePortraitCandidates(character) {
    if (!character) return [];
    const key = String(character.key || '').toLowerCase();
    const assets = characterAssets[key] || {};
    return [...new Set([
      LOCAL_CHARACTER_ICONS[key], assets.icon, assets.portrait, assets['icon-big'], assets.avatar, assets.head,
      assets['splash-art'], character.img?.icon, character.img?.portrait
    ].map(safeImageUrl).filter(Boolean))];
  }

  function renderSignatureCharacter(data) {
    if (!el.signature || !el.signatureImage || !el.signatureName) return;
    const owner = data?.signatureCharacter;
    el.signature.hidden = !owner;
    if (!owner) {
      el.signatureImage.removeAttribute('src');
      el.signatureName.textContent = '';
      return;
    }
    const portraits = signaturePortraitCandidates(owner);
    el.signatureImage.dataset.fallback = portraits.slice(1).join('|');
    el.signatureImage.onerror = () => {
      if (el.signatureImage.dataset.fallback) {
        const candidates = el.signatureImage.dataset.fallback.split('|');
        el.signatureImage.src = candidates.shift();
        el.signatureImage.dataset.fallback = candidates.join('|');
        return;
      }
      el.signatureImage.hidden = true;
    };
    if (portraits.length) {
      el.signatureImage.src = portraits[0];
      el.signatureImage.hidden = false;
    } else {
      el.signatureImage.removeAttribute('src');
      el.signatureImage.hidden = true;
    }
    el.signatureImage.alt = '';
    const key = String(owner.key || '').toLowerCase();
    el.signatureName.textContent = I.getLanguage() === 'ru' && key === 'anastasya'
      ? 'Анастасия (Царица)' : I.characterName(owner);
  }

  function normalizedCharacterNames(character) {
    const normalize = value => String(value || '').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
    const raw = [character?.key, character?.name, character?.apiName, character?.nameRu];
    if (/^traveler$/i.test(String(character?.name || '')) || /^traveler$/i.test(String(character?.key || ''))) {
      const element = character?.vision || character?.element || '';
      raw.push(`Traveler (${element})`, `Traveler ${element}`);
    }
    const identities = new Set(raw.map(normalize).filter(Boolean));
    const aliasPairs = {
      'kamisato ayaka':['ayaka'],
      'kamisato ayato':['ayato'],
      'raiden shogun':['raiden'],
      'sangonomiya kokomi':['kokomi'],
      'arataki itto':['itto'],
      'kaedehara kazuha':['kazuha'],
      'shikanoin heizou':['heizou']
    };
    Object.entries(aliasPairs).forEach(([full,shorts]) => {
      if (identities.has(normalize(full)) || shorts.some(short => identities.has(normalize(short)))) {
        identities.add(normalize(full));
        shorts.forEach(short => identities.add(normalize(short)));
      }
    });
    return identities;
  }

  function isSignatureOwner(character) {
    const ownerKey = String(weapon?.signatureCharacter?.key || '').toLowerCase();
    return Boolean(ownerKey && String(character?.key || '').toLowerCase() === ownerKey);
  }

  function recommendationSlug(value) {
    return String(value || '').toLowerCase().normalize('NFKD')
      .replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  function weaponRecommendationNames() {
    const source = window.AURUM_WEAPON_RECOMMENDATIONS || {};
    const keys = [weapon?.key, recommendationSlug(weapon?.key), recommendationSlug(weapon?.name)];
    for (const key of keys) {
      if (key && Array.isArray(source[key])) return source[key];
    }
    return [];
  }

  function weaponRecommendationRank(character) {
    const names = weaponRecommendationNames();
    if (!names.length) return -1;
    const identities = normalizedCharacterNames(character);
    return names.findIndex(name => identities.has(String(name).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()));
  }

  function weaponUsageText(data) {
    const language = I.getLanguage() === 'en' ? 'en' : 'ru';
    const custom = data?.usage?.[language] || data?.usage?.ru || null;
    if (custom?.summary) {
      return {
        summary: custom.summary,
        tips: Array.isArray(custom.tips) ? custom.tips : []
      };
    }

    const names = weaponRecommendationNames().slice(0, 3);
    const displayNames = names.map(name => I.characterName({ key: recommendationSlug(name), name }));
    const owners = displayNames.length
      ? displayNames.join(', ')
      : (language === 'ru'
        ? 'персонажам, которым подходят пассивный эффект и дополнительная характеристика'
        : 'characters whose build benefits from its passive and secondary stat');
    const stat = localizedWeapon?.subStat || data?.sub_stat || '';
    const passive = localizedWeapon?.passiveName || data?.passive_name || '';

    if (language === 'ru') {
      return {
        summary: `Подбирай оружие по роли персонажа и условиям пассивного эффекта. В текущих сборках оно в первую очередь рассматривается для: ${owners}.`,
        tips: [
          stat ? `Дополнительная характеристика: ${stat}. Убедись, что она нужна выбранной сборке.` : 'Сверь дополнительную характеристику со статами персонажа.',
          passive ? `Пассивный эффект «${passive}» нужно поддерживать в ротации: проверь условие активации и длительность.` : 'Проверь условие активации пассивного эффекта и поддерживай его в ротации.',
          'Если персонаж носит оружие ради командного бонуса, используй его навык или взрыв стихии до выхода основного бойца.',
          'Сравнивай не только личный урон, но и пользу команде, стоимость энергии и стабильность ротации.'
        ]
      };
    }

    return {
      summary: `Choose this weapon based on the character’s role and passive conditions. Current build recommendations most often list: ${owners}.`,
      tips: [
        stat ? `Secondary stat: ${stat}. Check that it supports the character’s build.` : 'Compare the secondary stat with the character’s build priorities.',
        passive ? `Keep “${passive}” active by meeting its trigger condition during the rotation.` : 'Check the passive trigger and duration, then build your rotation around it.',
        'For team-buff weapons, use the carrier’s Skill or Burst before switching to the main damage dealer.',
        'Compare team damage, Energy needs, and rotation consistency — not just the carrier’s personal damage.'
      ]
    };
  }

  function renderWeaponUsage() {
    if (el.usagePanel) el.usagePanel.hidden = true;
  }

  function renderWeapon(weaponData) {
    const maxRow = statForMaxLevel(weaponData);
    const maxLevel = Number(weaponData.stats?.max_level || weaponData.growth?.max_level) || 90;
    const rarity = Math.max(1, Math.min(5, Number(weaponData.rarity) || 1));
    const images = weaponData.img || {};
    const weaponSlug = value => String(value || '').toLowerCase().normalize('NFKD').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const assetKeys = [...new Set([weaponData.key, weaponSlug(weaponData.name), weaponSlug(weaponData.key)])];
    const registeredImages = assetKeys.flatMap(key => {
      const assets = weaponAssets[key] || {};
      return ['artwork', 'transparent-art', 'cutout', 'full', 'splash-art', 'ascended-icon', 'icon']
        .map(kind => assets[kind] || '');
    });
    const imageCandidates = [...new Set([
      ...registeredImages, images.full, images['icon-awaken'], images.icon
    ].map(safeImageUrl).filter(Boolean))];
    el.image.parentElement.querySelector('.weapon-detail-image-fallback')?.remove();
    el.image.dataset.fallback = imageCandidates.slice(1).join('|');
    el.image.onerror = () => {
      if (el.image.dataset.fallback) {
        const candidates = el.image.dataset.fallback.split('|');
        el.image.src = candidates.shift();
        el.image.dataset.fallback = candidates.join('|');
        return;
      }
      el.image.hidden = true;
      const fallback = document.createElement('span');
      fallback.className = 'weapon-card-fallback weapon-detail-image-fallback';
      fallback.setAttribute('aria-hidden', 'true');
      fallback.textContent = '✦';
      el.image.parentElement.append(fallback);
    };
    if (imageCandidates.length) {
      el.image.src = imageCandidates[0];
      el.image.hidden = false;
    } else {
      el.image.removeAttribute('src');
      el.image.hidden = true;
    }
    el.image.alt = weaponData.name || '';
    renderSignatureCharacter(weaponData);
    renderWeaponUsage(weaponData);
    const refinementLevels = Math.max(1, Math.min(5, Number(weaponData.refinementLevels || weaponData.refinement_levels) || 5));
    if (el.refinement.parentElement) el.refinement.parentElement.hidden = refinementLevels === 1;
    [...el.refinement.options].forEach((option, index) => { option.disabled = index >= refinementLevels; });
    el.refinement.value = '0';
    el.name.textContent = weaponData.name || t('weaponUnknown');
    el.rarity.textContent = '★'.repeat(rarity);
    el.type.textContent = localizedType(weaponData.type);
    el.maxLevel.textContent = `${t('weaponLevelCapLabel')}: ${maxLevel}`;
    el.description.textContent = weaponData.description || '';
    el.atk.textContent = maxRow?.atk ? numberFormat(maxRow.atk) : (weaponData.base_atk ? numberFormat(weaponData.base_atk) : '—');
    const sub = weaponData.stats?.sub_stat;
    const subValue = maxRow?.sub_stat;
    el.subStat.textContent = subValue === null || subValue === undefined
      ? '—'
      : `${new Intl.NumberFormat(I.getLanguage() === 'ru' ? 'ru-RU' : 'en-US', { maximumFractionDigits: 1 }).format(subValue)}${sub?.percent ? '%' : ''}`;
    el.subStatLabel.textContent = localizedWeapon?.subStat || weaponData.sub_stat || '';
    el.passiveName.textContent = localizedWeapon?.passiveName || weaponData.passive_name || '';
    updateRefinementDescription();
    if (localizedWeapon?.story) {
      el.lore.textContent = localizedWeapon.story;
      el.lorePanel.hidden = false;
    } else {
      el.lorePanel.hidden = true;
    }
  }


  function updateRefinementDescription() {
    if (!weapon) return;
    const rank = Number(el.refinement.value) || 0;
    const localizedUpgrades = localizedWeapon?.passiveUpgrades || [];
    const rawUpgrades = weapon.passive_upgrades || [];
    const upgrades = localizedUpgrades.length > 1 ? localizedUpgrades : rawUpgrades;
    const description = localizedUpgrades[rank] || rawUpgrades[rank] ||
      localizedWeapon?.passiveDescription || weapon.passive_desc || weapon.description || '';
    const pattern = /\d+(?:\.\d+)?%?/g;
    const currentMatches = [...String(description).matchAll(pattern)];
    const allMatches = upgrades.map(text => [...String(text || '').matchAll(pattern)].map(match => match[0]));
    const changed = new Set();
    currentMatches.forEach((match,index) => {
      const variants = new Set(allMatches.map(values => values[index]).filter(Boolean));
      if (variants.size > 1) changed.add(index);
    });
    el.passiveDescription.replaceChildren();
    let cursor = 0;
    currentMatches.forEach((match,index) => {
      const start = match.index;
      const token = match[0];
      if (start > cursor) el.passiveDescription.append(document.createTextNode(String(description).slice(cursor,start)));
      if (changed.has(index)) {
        const mark = document.createElement('mark');
        mark.className = 'refinement-changed-value';
        mark.textContent = token;
        el.passiveDescription.append(mark);
      } else {
        el.passiveDescription.append(document.createTextNode(token));
      }
      cursor = start + token.length;
    });
    if (cursor < String(description).length) el.passiveDescription.append(document.createTextNode(String(description).slice(cursor)));
  }

  async function localizeWeapon() {
    if (!weapon) return;
    try {
      localizedWeapon = await I.localizeWeaponInfo(weapon);
      if (!weapon) return;
      renderWeaponUsage(weapon);
      el.name.textContent = localizedWeapon.name || weapon.name;
      el.description.textContent = localizedWeapon.description || weapon.description || '';
      el.type.textContent = localizedWeapon.type || localizedType(weapon.type);
      el.subStatLabel.textContent = localizedWeapon.subStat || weapon.sub_stat || '';
      el.passiveName.textContent = localizedWeapon.passiveName || weapon.passive_name || '';
      updateRefinementDescription();
      if (localizedWeapon.story) {
        el.lore.textContent = localizedWeapon.story;
        el.lorePanel.hidden = false;
      }
      document.title = `${localizedWeapon.name || weapon.name} | AurumAscend`;
    } catch (error) {
      console.warn('Weapon translation unavailable:', error);
    }
  }

  function materialSourceText(item) {
    const source = item?.source;
    if (typeof source === 'string') return source;
    const values = [
      item?.dropped_by,
      source?.region,
      source?.domain,
      source?.type
    ].filter((value) => typeof value === 'string' && value.trim());
    return [...new Set(values)].join(' · ');
  }

  function renderMaterials(items) {
    const token = ++materialTranslationToken;
    const materialMap = new Map();
    (Array.isArray(items) ? items : []).forEach((item) => {
      if (!item || typeof item !== 'object') return;
      const key = String(item.key || item.slug || item.name || '').trim();
      const name = String(item.name || item.key || '').trim();
      const quantity = Number(item.quantity ?? item.amount ?? item.total ?? item.count) || 0;
      if (!key || !name || quantity <= 0 || key.toLowerCase() === 'mora' || name.toLowerCase() === 'mora') return;
      const current = materialMap.get(key);
      if (current) current.quantity += quantity;
      else materialMap.set(key, {...item,key,name,quantity});
    });
    const usable = [...materialMap.values()];

    if (!usable.length) {
      el.materialsGrid.innerHTML = '';
      el.materialsNote.hidden = false;
      el.materialsNote.textContent = t('weaponNoMaterials');
      el.materialsLoading.hidden = true;
      return;
    }
    const includesEnhancementOre = usable.some(item =>
      /enhancement[- ]ore/i.test(`${item.key || ''} ${item.name || ''}`)
    );
    el.materialsNote.hidden = !includesEnhancementOre;
    el.materialsNote.textContent = includesEnhancementOre ? t('weaponEnhancementOreLabel') : '';
    el.materialsGrid.innerHTML = usable.map((item) => {
      const key = escapeHtml(item.key || item.name || '');
      const fallbackKey = String(item.slug || item.name || '').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
      const databaseImage = registeredAssetUrl(materialAssets, item.key, ['icon','artwork']) ||
        registeredAssetUrl(materialAssets, fallbackKey, ['icon','artwork']);
      const image = safeImageUrl(databaseImage || item.image || item.icon || item.img);
      const rarity = Math.max(1, Math.min(5, Number(item.rarity) || 1));
      return `<article class="weapon-material-card" data-material-key="${key}">
        <div class="weapon-material-art rarity-${rarity}">
          ${image ? `<img src="${escapeHtml(image)}" alt="" loading="lazy" decoding="async">` : '<span aria-hidden="true">✦</span>'}
        </div>
        <div class="weapon-material-info">
          <b class="weapon-material-name">${escapeHtml(item.name || t('weaponUnknownMaterial'))}</b>
          <small class="weapon-material-source">${escapeHtml(materialSourceText(item))}</small>
        </div>
        <strong class="weapon-material-quantity">×${numberFormat(item.quantity)}</strong>
      </article>`;
    }).join('');

    el.materialsLoading.hidden = true;
    el.materialsGrid.querySelectorAll('.weapon-material-card img').forEach((image) => {
      image.addEventListener('error', () => {
        const fallback = document.createElement('span');
        fallback.setAttribute('aria-hidden', 'true');
        fallback.textContent = '✦';
        image.replaceWith(fallback);
      }, { once: true });
    });

    const currentLanguage = I.getLanguage();
    Promise.all(usable.map(async (item) => {
      try {
        const localized = await I.localizeMaterialInfo(item);
        return { key: String(item.key || item.name || ''), localized };
      } catch {
        return { key: String(item.key || item.name || ''), localized: null };
      }
    })).then((translations) => {
      if (token !== materialTranslationToken || currentLanguage !== I.getLanguage()) return;
      translations.forEach(({ key, localized }) => {
        if (!localized) return;
        const card = [...el.materialsGrid.querySelectorAll('.weapon-material-card')]
          .find((node) => node.dataset.materialKey === key);
        if (!card) return;
        const name = card.querySelector('.weapon-material-name');
        if (name && localized.name) name.textContent = localized.name;
        const image = safeImageUrl(localized.image);
        const art = card.querySelector('.weapon-material-art');
        if (image && art && !art.querySelector('img')) {
          const img = document.createElement('img');
          img.src = image;
          img.alt = '';
          img.loading = 'lazy';
          img.decoding = 'async';
          img.addEventListener('error', () => img.remove(), { once: true });
          art.prepend(img);
        }
      });
      el.materialsLoading.hidden = true;
    });
  }

  function buildAscensionFallback(weaponData) {
    const phases = Array.isArray(weaponData.ascension_costs) ? weaponData.ascension_costs : [];
    const materials = new Map();
    let mora = 0;
    phases.forEach((phase) => {
      mora += Number(phase.mora) || 0;
      (phase.materials || []).forEach((item) => {
        const key = String(item.slug || item.key || item.name || '');
        if (!key) return;
        const current = materials.get(key) || {
          key,
          name: String(item.name || key.split('-').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ')),
          quantity: 0,
          rarity: Number(item.rarity) || 0
        };
        current.quantity += Number(item.quantity) || 0;
        materials.set(key, current);
      });
    });
    return { mora, materials: [...materials.values()] };
  }

  async function loadUpgradePlan(weaponData) {
    el.materialsLoading.hidden = false;
    el.materialsNote.hidden = true;
    if (Array.isArray(weaponData.materials) && Number.isFinite(Number(weaponData.mora))) {
      const result = {
        materials: weaponData.materials,
        mora: { total: Number(weaponData.mora) },
      };
      plannerResult = result;
      el.mora.textContent = numberFormat(result.mora.total);
      renderMaterials(result.materials);
      return;
    }
    const result = await fetchJson(`${API_BASE}/planner/plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targets: [{
          type: 'weapon',
          name: weaponData.name,
          level: { from: 1, to: Number(weaponData.stats?.max_level || weaponData.growth?.max_level) || 90 }
        }]
      })
    });
    plannerResult = result;
    const moraTotal = Number(result.mora?.total) ||
      (Number(result.mora?.leveling) + Number(result.mora?.ascension) + Number(result.mora?.crafting));
    el.mora.textContent = moraTotal > 0 ? numberFormat(moraTotal) : '—';
    renderMaterials(result.materials || []);
  }


  function characterWeaponFit(character,data) {
    const language=I.getLanguage()==='en'?'en':'ru';
    const key=String(character?.key||'').toLowerCase();
    if(isSignatureOwner(character)) return language==='ru'
      ? 'Сигнатурное оружие: пассивный эффект и ключевые характеристики рассчитаны на механику этого персонажа.'
      : 'Signature weapon: its passive and core stats are tailored to this character’s kit.';
    const weaponKey=String(data?.key||weapon?.key||'').toLowerCase();
    const tailored={
      'the-stringless':{fischl:{ru:'Фишль: один из лучших 4★ луков для карманного Оза в командах Разрастания. Мастерство стихий усиливает её реакции, а пассивный эффект — урон навыка; вне реакций ценность МС ниже.',en:'Fischl: one of her best 4-star options for off-field Oz in Aggravate teams. Elemental Mastery improves reaction damage and the passive boosts Skill damage; EM is less valuable outside reaction teams.'}},
      'polar-star':{fischl:{ru:'Фишль: сильный вариант для личного урона. Крит. шанс помогает балансу статов, а стаки пассивного эффекта усиливают атаку и урон навыка/взрыва; поддерживай стаки перед призывом Оза.',en:'Fischl: a top personal-damage option. CRIT Rate helps stat balance, while passive stacks improve ATK and Skill/Burst damage; build stacks before summoning Oz.'}},
      'elegy-for-the-end':{fischl:{ru:'Фишль: командный вариант для карманной роли. Оз набирает стаки пассивного эффекта вне поля, усиливая атаку и мастерство стихий отряда; личный урон будет ниже, чем с оружием на криты.',en:'Fischl: a team-support option for off-field play. Oz can build passive stacks while Fischl is off-field, granting the team ATK and EM; her personal damage is lower than with a CRIT bow.'}},
      'prototype-crescent':{fischl:{ru:'Фишль: бесплатный крафтовый лук. До призыва Оза попади заряженным выстрелом по слабому месту, чтобы Оз получил бонус атаки; без активации пассивного эффекта оружие заметно слабее.',en:'Fischl: a free craftable bow. Hit a weak point with a charged shot before summoning Oz so he snapshots the ATK buff; without the passive, the weapon is notably weaker.'}},
      'favonius-sword':{xingqiu:{ru:'Син Цю: надёжный командный меч, если не хватает энергии ему или союзникам. Нужен достаточный крит. шанс, чтобы стабильно вызывать частицы; с ним часто требуется больше ВЭ, чем с Церемониальным мечом.',en:'Xingqiu: a reliable team-energy sword when he or his teammates need particles. Build enough CRIT Rate to trigger the passive consistently; his ER needs are often higher than with Sacrificial Sword.'}},
      'sacrificial-sword':{xingqiu:{ru:'Син Цю: один из лучших вариантов для частого применения навыка и генерации энергии. На R3+ сброс отката особенно ценен; после второго навыка дай ему поймать частицы перед переключением.',en:'Xingqiu: one of his best options for a second Skill cast and extra Energy. The cooldown reset is especially valuable at R3+; let him catch the particles before swapping.'}},
      'fleuve-cendre-ferryman':{xingqiu:{ru:'Син Цю: бесплатная альтернатива за рыбалку. Восстановление энергии помогает взрыву стихии, а крит. шанс навыка облегчает активацию его урона; хороший выбор без Церемониального меча.',en:'Xingqiu: a free fishing alternative. Energy Recharge helps Burst uptime and Skill CRIT Rate improves his Skill damage; a good choice when Sacrificial Sword is unavailable.'}},
      'primordial-jade-cutter':{xingqiu:{ru:'Син Цю: оружие для личного урона, а не для решения проблем с энергией. Ставь его, когда команда и артефакты уже обеспечивают взрыв стихии каждый цикл.',en:'Xingqiu: a personal-damage weapon, not an Energy solution. Use it when the team and artifacts already let him Burst every rotation.'}},
      'iron-sting':{'kuki-shinobu':{ru:'Куки Синобу: доступный крафтовый меч на мастерство стихий. В Гиперцветении МС напрямую повышает урон реакции; пробуждать меч ради бонуса урона не требуется.',en:'Kuki Shinobu: an accessible craftable EM sword. In Hyperbloom, EM directly increases reaction damage; refinements for the DMG passive are unnecessary.'}},
      'xiphos-moonlight':{'kuki-shinobu':{ru:'Куки Синобу: даёт мастерство стихий для Гиперцветения и дополнительно конвертирует часть МС в восстановление энергии отряда. Особенно полезен, если союзникам трудно заряжать взрывы стихии.',en:'Kuki Shinobu: provides EM for Hyperbloom and converts some of it into Energy Recharge for the team. Especially useful when teammates struggle to Burst.'}},
      'freedom-sworn':{'kuki-shinobu':{ru:'Куки Синобу: сильное оружие поддержки с большим количеством МС и командным бонусом. Сам урон Гиперцветения не масштабируется от ATK, поэтому ценность пассивного эффекта — именно в усилении союзников.',en:'Kuki Shinobu: a strong support option with high EM and a team buff. Hyperbloom itself does not scale with ATK, so the passive is primarily valuable for teammates.'}},
      'sacrificial-fragments':{sucrose:{ru:'Сахароза: высокий показатель мастерства стихий усиливает её бафф и Рассеивание. Сброс отката даёт дополнительный навык и частицы; полезно, когда команде нужен более частый контроль.',en:'Sucrose: high EM improves her team buff and Swirl damage. The cooldown reset grants another Skill cast and more particles, useful when the team needs extra grouping.'}},
      'hakushin-ring':{sucrose:{ru:'Сахароза: нишевый командный катализатор для Электро-отрядов. Когда она вызывает Электро-реакцию, пассивный эффект повышает бонус урона соответствующих элементов для команды.',en:'Sucrose: a niche team catalyst for Electro compositions. Triggering an Electro-related reaction activates a team damage bonus for the involved elements.'}},
      'thrilling-tales-of-dragon-slayers':{sucrose:{ru:'Сахароза: дешёвый 3★ катализатор для усиления следующего персонажа после переключения. Передавай бафф атакующему союзнику с масштабированием от ATK; он почти бесполезен для урона Гиперцветения.',en:'Sucrose: a cheap 3-star catalyst that buffs the next character you switch to. Pass it to an ATK-scaling carry; it does little for Hyperbloom damage.'}},
      'magic-guide':{sucrose:{ru:'Сахароза: дешёвый катализатор на мастерство стихий. Подходит для ранней игры и реакционных команд, пока нет Жертвенных фрагментов; следи, чтобы на враге сохранялась подходящая аура для пассивного эффекта.',en:'Sucrose: a cheap EM catalyst for early accounts and reaction teams when Sacrificial Fragments are unavailable; maintain the correct enemy aura for its passive.'}}
    };
    const specific=tailored[weaponKey]?.[key];
    if(specific) return language==='ru'?specific.ru:specific.en;
    const stat=String(localizedWeapon?.subStat||data?.sub_stat||'').toLowerCase();
    let statReason=language==='ru'
      ? 'Дополнительная характеристика подходит как гибкий вариант; сравни её с основными статами персонажа.'
      : 'The secondary stat is a flexible option; compare it with the character’s build priorities.';
    if(/energy recharge|восст/.test(stat)) statReason=language==='ru'
      ? 'Восстановление энергии особенно полезно, если персонажу не хватает заряда для взрыва стихии каждый цикл.'
      : 'Energy Recharge is valuable when the character cannot Burst every rotation.';
    else if(/crit|крит/.test(stat)) statReason=language==='ru'
      ? 'Критическая характеристика упрощает баланс статов и хорошо подходит персонажам, наносящим личный урон.'
      : 'The CRIT stat improves build balance for characters dealing meaningful personal damage.';
    else if(/elemental mastery|мастерство/.test(stat)) statReason=language==='ru'
      ? 'Мастерство стихий ценно, если персонаж регулярно запускает усиливаемые им реакции.'
      : 'Elemental Mastery is valuable when the character consistently triggers reaction damage.';
    else if(/hp|здоров/.test(stat)) statReason=language==='ru'
      ? 'HP особенно полезно персонажам, чьи навыки или лечение масштабируются от здоровья.'
      : 'HP is especially useful for characters whose Skills or healing scale with HP.';
    else if(/def|защит/.test(stat)) statReason=language==='ru'
      ? 'Защита подходит персонажам, чьи навыки или урон масштабируются от DEF.'
      : 'DEF benefits characters whose abilities or damage scale with DEF.';
    else if(/atk|атаки/.test(stat)) statReason=language==='ru'
      ? 'Сила атаки полезна атакующим сборкам с масштабированием от ATK.'
      : 'ATK is useful for damage builds that scale with ATK.';
    const offField=['furina','xiangling','fischl','xingqiu','yae-miko','raiden','ororon','columbina'].includes(key);
    const reaction=['nahida','sucrose','kuki-shinobu','cyno','tighnari','alhaitham'].includes(key);
    const role=offField
      ? (language==='ru'?'Роль: урон или поддержка вне поля. ':'Role: off-field damage or support. ')
      : reaction
        ? (language==='ru'?'Роль: реакционная сборка. ':'Role: reaction-focused build. ')
        : (language==='ru'?'Роль: атакующая сборка или гибкая поддержка. ':'Role: on-field damage or flexible support. ');
    const passive=localizedWeapon?.passiveName||data?.passive_name||'';
    const trigger=passive
      ? (language==='ru'?' Учитывай условие активации «'+passive+'» и длительность эффекта.':' Check the trigger and duration of “'+passive+'”.')
      : '';
    return role+statReason+trigger;
  }

  function renderCompatibleCharacters(records) {
    const recommendedNames = weaponRecommendationNames();
    const available = (Array.isArray(records) ? records : [])
      .filter(character => character && (character.key || character.name));
    const list = [];

    // Build the display from the curated recommendation data first. API records
    // enrich cards with portraits and metadata, but are never required for them
    // to appear.
    recommendedNames.forEach(recommendationName => {
      const normalized = String(recommendationName).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      const match = available.find(character => normalizedCharacterNames(character).has(normalized));
      const candidate = match
        ? {...match, img:{...(match.img || {})}}
        : {key:recommendationSlug(recommendationName), name:String(recommendationName), img:{}};
      const identity = normalizedCharacterNames(candidate);
      if (!list.some(existing => {
        const existingIdentity = normalizedCharacterNames(existing);
        return [...identity].some(value => existingIdentity.has(value));
      })) list.push(candidate);
    });

    const signature = weapon?.signatureCharacter;
    if (signature?.key) {
      const signatureIdentity = normalizedCharacterNames(signature);
      const index = list.findIndex(item => {
        const itemIdentity = normalizedCharacterNames(item);
        return [...signatureIdentity].some(value => itemIdentity.has(value));
      });
      const matchedSignature = index >= 0 ? list.splice(index, 1)[0] : null;
      const merged = matchedSignature
        ? {...matchedSignature, ...signature, img:{...(matchedSignature.img || {}), ...(signature.img || {})}}
        : {...signature, img:{...(signature.img || {})}};
      // A signature owner is the first recommendation, regardless of API order.
      list.unshift(merged);
    }

    // Keep the curated recommendations first, then show a small set of additional
    // compatible users returned by the API instead of leaving the section sparse.
    const targetCount = Math.max(8, list.length);
    available.forEach(character => {
      if (list.length >= targetCount) return;
      const identity = normalizedCharacterNames(character);
      const duplicate = list.some(existing => {
        const existingIdentity = normalizedCharacterNames(existing);
        return [...identity].some(value => existingIdentity.has(value));
      });
      if (!duplicate) list.push({ ...character, img: { ...(character.img || {}) } });
    });

    const rank = character => isSignatureOwner(character) ? -1 : weaponRecommendationRank(character);
    list.sort((a,b) => {
      const ra=rank(a), rb=rank(b);
      const pa=ra < 0 && !isSignatureOwner(a) ? Number.MAX_SAFE_INTEGER : ra;
      const pb=rb < 0 && !isSignatureOwner(b) ? Number.MAX_SAFE_INTEGER : rb;
      if (pa !== pb) return pa - pb;
      return I.characterName(a).localeCompare(I.characterName(b),I.getLanguage());
    });

    compatibleCharacters = list;
    const hasCuratedOrder = recommendedNames.length > 0 || Boolean(signature?.key);
    const typeLabel=compatibleType(weapon?.type || '');
    el.compatibleTitle.textContent=t('weaponCompatibleCharactersHeading');
    el.compatibleCount.textContent=t('weaponCompatibleCharactersCount',{count:list.length});
    const sourceUrl=window.AURUM_WEAPON_RECOMMENDATION_SOURCE||'';
    const sourceVersion=window.AURUM_WEAPON_RECOMMENDATION_VERSION||'';
    const checkedAt=window.AURUM_WEAPON_RECOMMENDATION_CHECKED_AT||'';
    const checkedLabel=checkedAt?new Intl.DateTimeFormat(I.getLanguage()==='ru'?'ru-RU':'en-GB').format(new Date(checkedAt+'T12:00:00Z')):'';
    el.compatibleCopy.innerHTML=sourceUrl
      ? (I.getLanguage()==='ru'?'Источник рекомендаций: ':'Recommendation source: ')+'<a href="'+escapeHtml(sourceUrl)+'" target="_blank" rel="noopener noreferrer">GachaFans · '+escapeHtml(sourceVersion||'')+'</a>'+(checkedLabel?' · '+(I.getLanguage()==='ru'?'проверено ':'checked ')+escapeHtml(checkedLabel):'')
      : '';
    if (!list.length) {
      el.compatibleGrid.innerHTML=`<div class="weapon-characters-empty">${escapeHtml(t('weaponNoCharacters'))}</div>`;
      return;
    }
    el.compatibleGrid.innerHTML=list.map(character=>{
      const key=String(character.key||'').toLowerCase();
      const nameSlug=recommendationSlug(character.name || '');
      const registered=registeredAssetUrl(characterAssets,key,['icon','portrait','icon-big','avatar','head']) ||
        registeredAssetUrl(characterAssets,nameSlug,['icon','portrait','icon-big','avatar','head']);
      const img=safeImageUrl(registered || LOCAL_CHARACTER_ICONS[key] || character.img?.icon || character.img?.portrait || character.img?.['icon-big'] || '');
      const elementKey=character.vision||character.element||'';
      const element=elementKey?I.t(`elements.${elementKey}`):'';
      const name=I.getLanguage()==='ru' && key==='anastasya' ? 'Анастасия (Царица)' : I.characterName(character);
      const characterRank=weaponRecommendationRank(character);
      const label=isSignatureOwner(character)
        ? (I.getLanguage()==='ru'?'Сигнатурное оружие':'Signature weapon')
        : characterRank===0
          ? (I.getLanguage()==='ru'?'Лучший вариант':'Best fit')
          : (I.getLanguage()==='ru'?'Подходит':'Compatible');
      const fallback='https://genshin.jmp.blue/characters/'+encodeURIComponent(key)+'/icon-big';
      return `<article class="weapon-character-card" data-character-key="${escapeHtml(key)}">
        <div class="weapon-character-art">${img?`<img src="${escapeHtml(img)}" data-fallback="${escapeHtml(fallback)}" alt="" loading="lazy" decoding="async">`:`<img src="${escapeHtml(fallback)}" alt="" loading="lazy" decoding="async">`}</div>
        <div class="weapon-character-info">
          <b>${escapeHtml(name)}</b>
          <small>${escapeHtml([element||elementKey,label].filter(Boolean).join(' · '))}</small>
        </div>
      </article>`;
    }).join('');
    el.compatibleGrid.querySelectorAll('img').forEach(image=>{
      image.addEventListener('error',()=>{
        if(image.dataset.fallback && image.src!==image.dataset.fallback){
          const next=image.dataset.fallback;image.dataset.fallback='';image.src=next;return;
        }
        const art=image.closest('.weapon-character-art');
        if(art){art.innerHTML='<span aria-hidden="true">✦</span>';art.classList.add('is-placeholder');}
      });
    });
  }
  async function loadCompatibleCharacters(type) {
    // Render curated names immediately; this section remains useful even when
    // the external character endpoint is slow, unavailable, or incomplete.
    renderCompatibleCharacters([]);
    try {
      const payload = await fetchJson(`${API_BASE}/characters?weapon=${encodeURIComponent(type)}&details=true&sort=name&order=asc`);
      const records = Array.isArray(payload) ? payload : payload.characters;
      if (!Array.isArray(records)) throw new Error('Invalid character list');
      renderCompatibleCharacters(records);
    } catch (error) {
      console.warn('AurumAscend character metadata unavailable; using curated recommendations:', error);
      renderCompatibleCharacters([]);
    }
  }

  async function loadWeapon() {
    if (loading) return;
    if (!weaponKey) {
      el.loading.hidden = true;
      el.error.hidden = false;
      el.content.hidden = true;
      el.error.querySelector('p').textContent = t('weaponUnknown');
      return;
    }
    setLoading(true);
    try {
      const extraWeapon = (Array.isArray(window.AURUM_EXTRA_WEAPONS) ? window.AURUM_EXTRA_WEAPONS : [])
        .find((item) => item.key === weaponKey) || null;
      let apiWeapon = null;
      try {
        const payload = await fetchJson(`${API_BASE}/weapons/${encodeURIComponent(weaponKey)}`);
        apiWeapon = payload.weapon || payload;
      } catch (apiError) {
        if (!extraWeapon) throw apiError;
        console.info('Using the verified GachaBase beta weapon record:', weaponKey);
      }
      if (!apiWeapon && !extraWeapon) throw new Error(t('weaponUnknown'));
      weapon = extraWeapon
        ? { ...(apiWeapon || {}), ...extraWeapon, key: weaponKey, img: { ...(apiWeapon?.img || {}), ...(extraWeapon.img || {}) } }
        : apiWeapon;
      if (!weapon?.name) throw new Error(t('weaponUnknown'));
      await loadRegisteredAssets();
      renderWeapon(weapon);
      el.content.hidden = false;
      el.loading.hidden = true;
      el.loading.setAttribute('aria-hidden', 'true');
      setLoading(false);
      void localizeWeapon();

      const [planner, characters] = await Promise.allSettled([
        loadUpgradePlan(weapon),
        loadCompatibleCharacters(weapon.type)
      ]);
      if (planner.status === 'rejected') {
        const fallback = buildAscensionFallback(weapon);
        el.materialsLoading.hidden = true;
        if (fallback.materials.length) {
          el.mora.textContent = fallback.mora > 0 ? numberFormat(fallback.mora) : '—';
          renderMaterials(fallback.materials);
          el.materialsNote.hidden = false;
          el.materialsNote.textContent = t('weaponMaterialsFallbackNote');
        } else {
          el.materialsNote.hidden = false;
          el.materialsNote.textContent = t('weaponLoadError');
        }
        console.error('AurumAscend weapon planner:', planner.reason);
      }
      if (characters.status === 'rejected') {
        renderCompatibleCharacters([]);
        console.error('AurumAscend compatible characters:', characters.reason);
      }
    } catch (error) {
      console.error('AurumAscend weapon detail:', error);
      el.loading.hidden = true;
      el.content.hidden = true;
      el.error.hidden = false;
    } finally {
      loading = false;
    }
  }

  function bind() {
    el.retry.addEventListener('click', loadWeapon);
    el.refinement.addEventListener('change', updateRefinementDescription);
    document.addEventListener('aurum-language-change', () => {
      if (!weapon) return;
      renderWeapon(weapon);
      void localizeWeapon();
      if (plannerResult) renderMaterials(plannerResult.materials || []);
      if (compatibleCharacters.length) renderCompatibleCharacters(compatibleCharacters);
      if (weapon.img?.full || weapon.img?.icon) {
        el.image.alt = localizedWeapon?.name || weapon.name || '';
      }
    });
  }

  I.ready.then(() => {
    I.apply(document);
    bind();
    loadWeapon();
  }).catch((error) => {
    console.error('AurumAscend language initialization:', error);
    bind();
    loadWeapon();
  });
})();
