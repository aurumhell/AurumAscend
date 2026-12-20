/* Переключение языков без перезагрузки. Переводы интерфейса лежат в i18n/*.json. */
(() => {
  'use strict';
  const dictionaries = {};
  const cache = new Map();
  const gameDataCache = new Map();
  const language = {
    current: (() => {
      try {
        const saved = localStorage.getItem('aurumascend-language');
        return saved === 'en' ? 'en' : 'ru';
      } catch {
        return 'ru';
      }
    })()
  };
  const base = 'https://genshin-db-api.vercel.app/api/v5';

  function getPath(object, path) {
    return String(path || '').split('.').reduce((value, key) => value && value[key], object);
  }
  function slug(value) {
    return String(value || '').toLowerCase().trim().replace(/[’']/g, '').replace(/[^a-z0-9а-яё]+/gi, '-').replace(/^-|-$/g, '');
  }
  function normalize(value) { return String(value || '').toLowerCase().replace(/[^a-z0-9а-яё]+/gi, ' ').trim(); }

  function transliterate(value) {
    const source = String(value || '').trim();
    const map = [
      [/sch/g, 'щ'], [/shch/g, 'щ'], [/zh/g, 'ж'], [/kh/g, 'х'], [/ts/g, 'ц'], [/ch/g, 'ч'],
      [/sh/g, 'ш'], [/yo/g, 'ё'], [/yu/g, 'ю'], [/ya/g, 'я'], [/ye/g, 'е'], [/ph/g, 'ф'],
      [/th/g, 'т'], [/w/g, 'в'], [/q/g, 'к'], [/x/g, 'кс'], [/j/g, 'дж'], [/c/g, 'к'],
      [/a/g, 'а'], [/b/g, 'б'], [/d/g, 'д'], [/e/g, 'е'], [/f/g, 'ф'], [/g/g, 'г'],
      [/h/g, 'х'], [/i/g, 'и'], [/k/g, 'к'], [/l/g, 'л'], [/m/g, 'м'], [/n/g, 'н'],
      [/o/g, 'о'], [/p/g, 'п'], [/r/g, 'р'], [/s/g, 'с'], [/t/g, 'т'], [/u/g, 'у'],
      [/v/g, 'в'], [/y/g, 'й'], [/z/g, 'з']
    ];
    let result = source.toLowerCase();
    map.forEach(([pattern, replacement]) => { result = result.replace(pattern, replacement); });
    return result.split(/([\s-]+)/).map((part) => /^[\s-]+$/.test(part) ? part : part.charAt(0).toUpperCase() + part.slice(1)).join('');
  }

  function knownName(folder, rawName, key) {
    const dictionary = dictionaries[language.current] || {};
    const section = dictionary[folder] || {};
    const raw = String(rawName || '');
    const candidates = [key, slug(key), raw, normalize(raw), slug(raw)];
    for (const candidate of candidates) {
      if (candidate && section[candidate]) return section[candidate];
    }
    return '';
  }

  function t(path, variables = {}) {
    const dictionary = dictionaries[language.current] || dictionaries.ru || {};
    let value = getPath(dictionary, path);
    if (value === undefined || value === null) value = getPath(dictionaries.ru || {}, path);
    if (value === undefined || value === null) return path;
    return String(value).replace(/\{(\w+)\}/g, (_, key) => variables[key] ?? '');
  }

  function apply(root = document) {
    const dictionary = dictionaries[language.current] || {};
    root.querySelectorAll('[data-i18n]').forEach((node) => {
      const value = getPath(dictionary, node.dataset.i18n);
      if (value !== undefined) node.textContent = value;
    });
    root.querySelectorAll('[data-i18n-placeholder]').forEach((node) => {
      const value = getPath(dictionary, node.dataset.i18nPlaceholder);
      if (value !== undefined) node.setAttribute('placeholder', value);
    });
    root.querySelectorAll('[data-i18n-title]').forEach((node) => {
      const value = getPath(dictionary, node.dataset.i18nTitle);
      if (value !== undefined) node.setAttribute('title', value);
    });
    root.querySelectorAll('[data-i18n-aria]').forEach((node) => {
      const value = getPath(dictionary, node.dataset.i18nAria);
      if (value !== undefined) node.setAttribute('aria-label', value);
    });
    document.documentElement.lang = language.current;
    const page = document.body?.dataset.page || 'card';
    const titleKey = page === 'home' ? 'ui.homeDocumentTitle'
      : page === 'weapons' ? 'ui.weaponsDocumentTitle'
        : page === 'weapon' ? 'ui.weaponDetailDocumentTitle' : 'ui.documentTitle';
    const descriptionKey = page === 'home' ? 'ui.homeDescription'
      : page === 'weapons' ? 'ui.weaponsDescription'
        : page === 'weapon' ? 'ui.weaponDetailDescription' : 'ui.heroCopy';
    document.title = getPath(dictionary, titleKey) || 'AurumAscend';
    const description = document.querySelector('meta[name="description"]');
    if (description) description.content = getPath(dictionary, descriptionKey) || '';
    root.querySelectorAll('[data-i18n-alt]').forEach((node) => {
      const value = getPath(dictionary, node.dataset.i18nAlt);
      if (value !== undefined) node.setAttribute('alt', value);
    });
  }

  async function remoteGameData(folder, rawName) {
    if (!rawName) return null;
    const cacheKey = `${folder}:${normalize(rawName)}:${language.current}`;
    if (gameDataCache.has(cacheKey)) return gameDataCache.get(cacheKey);
    try {
      const storageKey = `aurumascend-gamedata:${cacheKey}`;
      try {
        const stored = localStorage.getItem(storageKey);
        if (stored) {
          const parsed = JSON.parse(stored);
          gameDataCache.set(cacheKey, parsed);
          return parsed;
        }
      } catch { /* Хранилище не является обязательным. */ }
      const resultLanguage = language.current === 'ru' ? 'Russian' : 'English';
      const url = `${base}/${encodeURIComponent(folder)}?query=${encodeURIComponent(rawName)}&queryLanguages=English&resultLanguage=${resultLanguage}&dumpResult=true`;
      const response = await fetch(url, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(12000)
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = await response.json();
      let result = payload?.result || payload?.data || payload;
      if (Array.isArray(result)) result = result[0];
      if (result && typeof result === 'object' && result.result && typeof result.result === 'object') result = result.result;
      if (result && typeof result === 'object') {
        gameDataCache.set(cacheKey, result);
        try { localStorage.setItem(storageKey, JSON.stringify(result)); } catch { /* Необязательно. */ }
        return result;
      }
    } catch { /* Перевод и иконки из стороннего каталога — необязательное дополнение. */ }
    gameDataCache.set(cacheKey, null);
    return null;
  }

  async function remoteName(folder, rawName) {
    if (!rawName) return rawName;
    const cacheKey = `${folder}:${normalize(rawName)}:${language.current}`;
    if (cache.has(cacheKey)) return cache.get(cacheKey);
    const result = await remoteGameData(folder, rawName);
    const localized = result?.name || result?.Name || result?.title || result?.Title;
    if (localized && normalize(localized) !== normalize(rawName)) {
      cache.set(cacheKey, localized);
      return localized;
    }
    const fallback = language.current === 'ru' ? transliterate(rawName) : rawName;
    cache.set(cacheKey, fallback);
    return fallback;
  }

  async function ready() {
    const languages = ['ru', 'en'];
    await Promise.all(languages.map(async (code) => {
      const response = await fetch(`i18n/${code}.json`);
      if (!response.ok) throw new Error(`Не удалось загрузить перевод ${code}: HTTP ${response.status}`);
      dictionaries[code] = await response.json();
    }));
    try {
      const saved = localStorage.getItem('aurumascend-language');
      if (saved && dictionaries[saved]) language.current = saved;
    } catch { /* Используем русский по умолчанию. */ }
    apply();
  }

  function setLanguage(code) {
    if (!dictionaries[code]) return;
    language.current = code;
    try { localStorage.setItem('aurumascend-language', code); } catch { /* Необязательно. */ }
    apply();
    document.dispatchEvent(new CustomEvent('aurum-language-change', { detail: { language: code } }));
  }

  window.AurumI18n = {
    ready: ready(),
    t,
    apply,
    setLanguage,
    getLanguage: () => language.current,
    getKnownName: knownName,
    characterName(character) {
      if (language.current === 'en') return character?.name || character?.nameRu || t('ui.unknownCharacter');
      const known = knownName('characters', character?.name || '', character?.key || '');
      if (known) return known;
      const display = character?.nameRu || character?.name || t('ui.unknownCharacter');
      return /[А-Яа-яЁё]/.test(display) ? display : transliterate(display);
    },
    async localizeWeaponInfo(weapon) {
      const rawName = weapon?.name || weapon?.key || '';
      const localName = knownName('weapons', rawName, weapon?.key) ||
        (language.current === 'ru' ? weapon?.nameRu || '' : '');
      const localRu = language.current === 'ru' && Boolean(localName &&
        (weapon?.descriptionRu || weapon?.passive_desc_ru || weapon?.passive_name_ru));
      const result = localRu ? null : await remoteGameData('weapons', rawName);
      const refinements = [1, 2, 3, 4, 5]
        .map((rank) => result?.[`r${rank}`]?.description)
        .filter((value) => typeof value === 'string' && value.trim());
      const typeKey = String(weapon?.type || '').trim();
      const translatedType = typeKey ? t(`weapons.${typeKey}`) : '';
      const statKey = String(weapon?.sub_stat || '').trim();
      const translatedStat = statKey ? t(`weaponStats.${statKey}`) : '';
      return {
        name: localName || result?.name || weapon?.name || rawName,
        description: (language.current === 'ru' && weapon?.descriptionRu) || result?.description || weapon?.description || '',
        type: result?.weaponText || (translatedType !== `weapons.${typeKey}` ? translatedType : typeKey),
        subStat: result?.mainStatText || (translatedStat && !translatedStat.startsWith('weaponStats.') ? translatedStat : statKey),
        passiveName: (language.current === 'ru' && weapon?.passive_name_ru) || result?.effectName || weapon?.passive_name || '',
        passiveDescription: (language.current === 'ru' && weapon?.passive_desc_ru) || result?.r1?.description || weapon?.passive_desc || '',
        passiveUpgrades: (language.current === 'ru' && weapon?.passive_upgrades_ru?.length)
          ? weapon.passive_upgrades_ru : (refinements.length ? refinements : (weapon?.passive_upgrades || [])),
        story: result?.story || ''
      };
    },
    async localizeWeaponName(weapon) {
      return (await this.localizeWeaponInfo(weapon)).name;
    },
    async localizeMaterial(item) {
      const known = knownName('materials', item?.name || '', item?.key || '');
      if (known) return known;
      return remoteName('materials', item?.name || item?.key || '');
    },
    async localizeMaterialInfo(item) {
      const rawName = item?.name || item?.key || '';
      const result = await remoteGameData('materials', rawName);
      const images = result?.images || result?.img || {};
      const rawIcon = images.nameicon || images.icon || images.nameIcon || images.nameiconcard || images.iconUrl || result?.icon || result?.image || '';
      let icon = typeof rawIcon === 'string' ? rawIcon : '';
      // Genshin DB часто отдаёт не URL, а внутреннее имя UI_ItemIcon_*.png.
      // Enka предоставляет эти игровые ресурсы как обычные PNG-файлы.
      if (icon && !/^https?:\/\//i.test(icon) && !icon.startsWith('data:image/')) {
        const filename = icon.split('/').pop().replace(/\.(?:png|webp|jpe?g)$/i, '');
        if (/^UI_[A-Za-z0-9_]+$/.test(filename)) icon = `https://enka.network/ui/${encodeURIComponent(filename)}.png`;
        else if (icon.startsWith('/')) icon = `https://gi.yatta.moe/assets${icon}`;
        else icon = '';
      }
      return {
        name: knownName('materials', rawName, item?.key) || result?.name || result?.Name || (language.current === 'ru' ? transliterate(rawName) : rawName),
        image: icon,
        rarity: Number(result?.rarity) || null
      };
    },
    async localizeCharacter(character) {
      const known = knownName('characters', character?.name || '', character?.key || '');
      if (known) return known;
      if (language.current === 'en') return character?.name || '';
      return remoteName('characters', character?.name || character?.key || '');
    },
    transliterate
  };
})();
