(() => {
  'use strict';

  const DATA_URL = 'data/banner-history.json';
  const ITEM_ASSETS_URL = 'data/wish-item-assets.json?v=20261220-wish-icons1';
  const PAGE_SIZE = 36;
  const TYPE_LABELS = {
    ru: { character: 'Молитва события персонажа', weapon: 'Молитва события оружия', chronicled: 'Хроникальное желание', lightrace: 'Lightrace Wish' },
    en: { character: 'Character Event Wish', weapon: 'Weapon Event Wish', chronicled: 'Chronicled Wish', lightrace: 'Lightrace Wish' }
  };
  const COPY = {
    ru: {
      eyebrow:'ПУТЕВОДИТЕЛЬ ПО МОЛИТВАМ · 1.0–7.3', title:'История баннеров',
      intro:'Архив ограниченных молитв: персонажи, оружие и специальные желания с самой первой версии.',
      search:'Найти персонажа, оружие или версию…', versionLabel:'Версия', allVersions:'Все версии',
      all:'Все', character:'Персонажи', weapon:'Оружие', chronicled:'Хроникальное желание', lightrace:'Lightrace',
      loading:'Загружаем историю молитв…', loadError:'Не удалось загрузить архив баннеров. Обнови страницу или проверь подключение.',
      noResults:'Ничего не найдено. Измени запрос или фильтры.',
      resultsNote:'Каждая молитва персонажа и оружия показана отдельной карточкой, даже если баннеры шли одновременно.',
      poolNote:'Для Хроникальных и Lightrace-желаний список 4★ показывает доступный пул периода, а не одновременное повышение шанса для каждого предмета.',
      sourcesTitle:'Источники и сверка', phase:'Фаза', firstRun:'Первое появление',
      rerun:'Повторное появление №{number}', featured:'Лимитированные 5★',
      rateUp:'Повышенный шанс · 4★', eligible:'Доступный пул · 4★',
      showPool:'Показать пул · {count}', hidePool:'Скрыть пул',
      noDate:'Дата не указана', recordCount:'Записей в архиве: {count}', more:'Показать ещё',
      sourceNote:'Данные объединяют опубликованную историю молитв и официальные объявления новых версий. Для старых баннеров даты и состав дополнительно сверялись по архивам сообщества.'
    },
    en: {
      eyebrow:'EVENT WISH ARCHIVE · 1.0–7.3', title:'Banner History',
      intro:'An archive of limited wishes: characters, weapons, and special banners since the first version.',
      search:'Search characters, weapons, or versions…', versionLabel:'Version', allVersions:'All versions',
      all:'All', character:'Characters', weapon:'Weapons', chronicled:'Chronicled Wish', lightrace:'Lightrace',
      loading:'Loading wish history…', loadError:'The banner archive could not be loaded. Refresh the page or check your connection.',
      noResults:'No matching banners. Change your search or filters.',
      resultsNote:'Each character and weapon wish is shown as a separate card, including wishes that ran at the same time.',
      poolNote:'For Chronicled and Lightrace wishes, the 4-star list represents the eligible pool for that period, not simultaneous rate-ups for every item.',
      sourcesTitle:'Sources and cross-checks', phase:'Phase', firstRun:'First appearance',
      rerun:'Rerun #{number}', featured:'Featured 5-star items',
      rateUp:'Rate-up · 4-star', eligible:'Eligible pool · 4-star',
      showPool:'Show pool · {count}', hidePool:'Hide pool',
      noDate:'Date unavailable', recordCount:'Archive records: {count}', more:'Show more',
      sourceNote:'The archive combines published wish history with official notices for newer versions. Older banner dates and lineups are also cross-checked against community archives.'
    }
  };

  const root = document.querySelector('#banner-history');
  if (!root) return;
  const el = {
    total: root.querySelector('#banner-history-total'),
    search: root.querySelector('#banner-history-search'),
    version: root.querySelector('#banner-history-version'),
    filters: Array.from(root.querySelectorAll('[data-history-type]')),
    note: root.querySelector('#banner-history-results-note'),
    results: root.querySelector('#banner-history-results'),
    more: root.querySelector('#banner-history-more'),
    sources: root.querySelector('#banner-history-sources-list')
  };
  let data = null;
  let language = 'ru';
  let activeType = 'all';
  let shown = PAGE_SIZE;
  let assets = { characters: {}, weapons: {}, characterAliases: {}, characterIcons: {} };
  let weaponIconIndex = new Map();
  let characterIconIndex = new Map();
  let receivedEnhancedAssets = false;

  function readLanguage() {
    try { return localStorage.getItem('aurumascend-language') === 'en' ? 'en' : 'ru'; }
    catch { return 'ru'; }
  }

  function text(key, vars) {
    let value = String(COPY[language][key] || key);
    Object.keys(vars || {}).forEach(name => { value = value.replace(new RegExp('\\{' + name + '\\}', 'g'), String(vars[name])); });
    return value;
  }

  function make(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined && value !== null) node.textContent = String(value);
    return node;
  }

  function slug(value) {
    return String(value || '').toLowerCase().normalize('NFKD')
      .replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  const CHARACTER_ALIASES = {
    'raiden-shogun':['shougun','raiden'],
    'kamisato-ayaka':['ayaka'],
    'kamisato-ayato':['ayato'],
    'sangonomiya-kokomi':['kokomi'],
    'kaedehara-kazuha':['kazuha'],
    'arataki-itto':['itto'],
    'hu-tao':['hutao'],
    'yae-miko':['yae'],
    'kujou-sara':['sara'],
    'kuki-shinobu':['shinobu'],
    'shikanoin-heizou':['heizo']
  };

  const CHARACTER_ICON_TOKENS = {
    'raiden-shogun':'Shougun',
    'kamisato-ayaka':'Ayaka',
    'kamisato-ayato':'Ayato',
    'sangonomiya-kokomi':'Kokomi',
    'kaedehara-kazuha':'Kazuha',
    'arataki-itto':'Itto',
    'hu-tao':'Hutao',
    'yae-miko':'Yae',
    'kujou-sara':'Sara',
    'kuki-shinobu':'Shinobu',
    'shikanoin-heizou':'Heizo'
  };

  function staticCharacterIconCandidates(value) {
    const key = slug(value);
    const token = CHARACTER_ICON_TOKENS[key] || key.split('-').filter(Boolean)
      .map(part => part.charAt(0).toUpperCase() + part.slice(1)).join('');
    return token ? ['https://static.nanoka.cc/assets/gi/UI_AvatarIcon_' + token + '.webp'] : [];
  }

  function safeHttpUrl(value) {
    try {
      const url = new URL(String(value || ''), window.location.href);
      return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
    } catch { return ''; }
  }

  function normalizeAssetName(value) {
    return String(value || '').normalize('NFKC').toLocaleLowerCase()
      .replace(/[’‘`]/g, "'")
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim().replace(/\s+/g, ' ');
  }

  const WEAPON_ICON_TOKENS = {
    'torrents-of-spring':'Claymore_Anchor',
    'amos-bow':'Bow_Amos'
  };
  const WEAPON_NAME_ALIASES = {
    'amos-bow':['Лук Амос']
  };

  function buildCharacterIconIndex(catalog) {
    const index = new Map();
    Object.entries(catalog?.items || {}).forEach(([id,item]) => {
      if (item?.kind !== 'character' || !safeHttpUrl(item.image)) return;
      let iconToken = '';
      try {
        iconToken = decodeURIComponent(new URL(item.image).pathname.split('/').pop() || '')
          .replace(/^UI_AvatarIcon_Side_/i,'')
          .replace(/^UI_AvatarIcon_/i,'')
          .replace(/\\.[^.]+$/,'');
      } catch {}
      [item.name,item.nameRu,item.nameEn,item.englishName,id,iconToken].filter(Boolean).forEach(name => {
        const key = normalizeAssetName(name);
        if (key && !index.has(key)) index.set(key,item);
      });
    });
    return index;
  }

  function buildWeaponIconIndex(catalog) {
    const index = new Map();
    Object.entries(catalog?.items || {}).forEach(([id, item]) => {
      if (item?.kind !== 'weapon' || !safeHttpUrl(item.image)) return;
      [item.name, item.nameRu, item.nameEn, item.englishName, id].filter(Boolean).forEach(name => {
        const key = normalizeAssetName(name);
        if (key && !index.has(key)) index.set(key, item);
      });
    });
    return index;
  }

  function weaponIconMirrorCandidates(value) {
    const source = safeHttpUrl(value);
    if (!source) return [];
    try {
      const fileName = decodeURIComponent(new URL(source).pathname.split('/').pop() || '');
      if (!/^UI_EquipIcon_[A-Za-z0-9_]+\.png$/i.test(fileName)) return [source];
      return [
        'https://static.nanoka.cc/assets/gi/' + fileName.replace(/\.png$/i, '.webp'),
        source
      ];
    } catch {
      return [source];
    }
  }

  function weaponIconCandidates(item) {
    const names = [item.nameRu, item.name, item.key, item.apiName].filter(Boolean);
    let entry = names.map(name => weaponIconIndex.get(normalizeAssetName(name))).find(Boolean);
    const aliases = WEAPON_NAME_ALIASES[slug(item.name)] || [];
    if (!entry) entry = aliases.map(name => weaponIconIndex.get(normalizeAssetName(name))).find(Boolean);

    const candidates = [];
    if (entry?.image) candidates.push(...weaponIconMirrorCandidates(entry.image));
    const token = WEAPON_ICON_TOKENS[slug(item.name)];
    if (token) {
      candidates.push('https://static.nanoka.cc/assets/gi/UI_EquipIcon_' + token + '.webp');
      candidates.push('https://enka.network/ui/UI_EquipIcon_' + token + '.png');
    }
    return [...new Set(candidates.map(safeHttpUrl).filter(Boolean))];
  }

  function characterIconMirrorCandidates(value) {
    const source = safeHttpUrl(value);
    if (!source) return [];
    try {
      const fileName = decodeURIComponent(new URL(source).pathname.split('/').pop() || '');
      if (!/^UI_AvatarIcon_(?:Side_)?[A-Za-z0-9_]+\.png$/i.test(fileName)) return [];
      const standardName = fileName.replace(/^UI_AvatarIcon_Side_/i, 'UI_AvatarIcon_');
      const standardToken = standardName.replace(/^UI_AvatarIcon_/i, '').replace(/\.png$/i, '');
      return [
        'https://static.nanoka.cc/assets/gi/UI_AvatarIcon_' + standardToken + '.webp',
        'https://gi.yatta.moe/assets/UI/' + standardName,
        'https://upload-os-bbs.mihoyo.com/game_record/genshin/character_icon/' + standardName,
        'https://gi.yatta.moe/assets/UI/' + fileName
      ];
    } catch {
      return [];
    }
  }

  function findArtworkCandidates(item) {
    const kind = item.kind === 'weapon' ? 'weapons' : 'characters';
    const registry = assets[kind] || {};
    const id = slug(item.key || item.apiName || item.name);
    const catalogId = kind === 'characters' ? assets.characterAliases?.[id] : '';
    const ids = [...new Set([catalogId, id].concat(
      kind === 'characters' ? (CHARACTER_ALIASES[id] || []) : []
    ).filter(Boolean))];
    const candidates = [];
    const mirrorCandidates = [];
    const fullArtFallbacks = [];
    if (kind === 'weapons') candidates.push(...weaponIconCandidates(item));

    if (kind === 'characters') {
      const catalogEntry = [item.nameRu,item.name,item.key,item.apiName]
        .filter(Boolean)
        .map(name => characterIconIndex.get(normalizeAssetName(name)))
        .find(Boolean);
      const catalogIcon = safeHttpUrl(catalogEntry?.image);
      if (catalogIcon) {
        candidates.push(catalogIcon);
        mirrorCandidates.push(...characterIconMirrorCandidates(catalogIcon));
      }
      const iconIds = [...new Set(ids.concat([slug(item.nameRu)]).filter(Boolean))];
      iconIds.forEach(ownerId => {
        const catalogAlias = assets.characterAliases?.[ownerId];
        const aliasIds = [
          ownerId,
          catalogAlias,
          ...(CHARACTER_ALIASES[ownerId] || []),
          ...(CHARACTER_ALIASES[catalogAlias] || [])
        ].filter(Boolean);
        aliasIds.forEach(alias => {
          const iconUrl = safeHttpUrl(assets.characterIcons?.[slug(alias)]);
          if (iconUrl) {
            candidates.push(iconUrl);
            mirrorCandidates.push(...characterIconMirrorCandidates(iconUrl));
          }
          mirrorCandidates.push(...staticCharacterIconCandidates(alias));
        });
      });
      mirrorCandidates.push(...staticCharacterIconCandidates(item.name));
    }

    ids.forEach(ownerId => {
      const found = registry[ownerId] || {};
      const values = kind === 'characters'
        ? [found.icon, found['icon-big'], found.avatar, found.portrait, found.card, found.image]
        : [found.icon, found.artwork, found['ascended-icon'], found['transparent-art'], found.cutout];
      values.map(safeHttpUrl).filter(Boolean).forEach(url => candidates.push(url));
      if (kind === 'characters') {
        [found['splash-art'], found.splashArt].map(safeHttpUrl).filter(Boolean)
          .forEach(url => fullArtFallbacks.push(url));
      }
    });
    if (kind === 'characters') {
      ids.forEach(ownerId => {
        candidates.push('https://genshin.jmp.blue/characters/' + encodeURIComponent(ownerId) + '/icon-big');
        candidates.push('https://genshin.jmp.blue/characters/' + encodeURIComponent(ownerId) + '/icon');
      });
    }
    return [...new Set([...candidates, ...mirrorCandidates, ...fullArtFallbacks])];
  }

  function loadImageCandidates(image, candidates, onExhausted) {
    let index = 0;
    const next = () => {
      if (index >= candidates.length) {
        if (onExhausted) onExhausted();
        return;
      }
      image.src = candidates[index++];
    };
    image.addEventListener('error', next);
    if (candidates.length) next();
    else if (onExhausted) onExhausted();
  }

  function dateLabel(start, end) {
    if (!start || !end) return text('noDate');
    const locale = language === 'ru' ? 'ru-RU' : 'en-US';
    const fmt = value => new Intl.DateTimeFormat(locale, {
      day:'numeric', month:'short', year:'numeric', timeZone:'UTC'
    }).format(new Date(value + 'T00:00:00Z'));
    return fmt(start) + ' — ' + fmt(end);
  }

  function displayName(item) {
    return language === 'ru' ? (item.nameRu || item.name) : item.name;
  }

  function itemInitial(item) {
    const value = displayName(item).trim();
    return value ? value.slice(0, 1).toLocaleUpperCase(language === 'ru' ? 'ru-RU' : 'en-US') : '✦';
  }

  function itemNode(item) {
    const card = make('div', 'banner-history-item');
    const art = make('div', 'banner-history-item-art');
    const candidates = findArtworkCandidates(item);
    const addPlaceholder = () => {
      if (art.querySelector('img')) art.querySelector('img').remove();
      if (!art.querySelector('.banner-history-item-glyph')) {
        art.append(make('span', 'banner-history-item-glyph', itemInitial(item)));
      }
      art.classList.add('is-placeholder');
    };
    if (candidates.length) {
      const image = document.createElement('img');
      image.alt = '';
      image.loading = 'lazy';
      image.decoding = 'async';
      image.dataset.itemKind = item.kind;
      art.append(image);
      loadImageCandidates(image, candidates, addPlaceholder);
    } else {
      addPlaceholder();
    }
    const copy = make('div', 'banner-history-item-copy');
    copy.append(make('b', 'banner-history-item-name', displayName(item)));
    const detail = item.kind === 'weapon'
      ? (language === 'ru' ? 'Оружие' : 'Weapon')
      : (language === 'ru' ? 'Персонаж' : 'Character');
    copy.append(make('small', 'banner-history-item-meta', item.runNumber
      ? detail + ' · ' + (item.isDebut ? text('firstRun') : text('rerun', { number:item.runNumber }))
      : detail));
    card.append(art, copy);
    if (item.runNumber) {
      const mark = item.isDebut ? (language === 'ru' ? 'ДЕБЮТ' : 'DEBUT') : '×' + item.runNumber;
      card.append(make('span', 'banner-history-run' + (item.isDebut ? ' is-debut' : ''), mark));
    }
    return card;
  }

  function featuredSection(record) {
    const section = make('div', 'banner-history-featured');
    section.append(make('h4', 'banner-history-section-label', text('featured')));
    const grid = make('div', 'banner-history-items');
    (record.featured || []).forEach(item => grid.append(itemNode(item)));
    section.append(grid);
    return section;
  }

  function fourStarSection(record) {
    if (!Array.isArray(record.fourStar) || !record.fourStar.length) return null;
    const special = record.type === 'chronicled' || record.type === 'lightrace';
    const section = make('div', 'banner-history-four' + (special ? ' is-special-pool' : ''));
    const heading = make('div', 'banner-history-four-heading');
    heading.append(
      make('h4', 'banner-history-section-label', text(special ? 'eligible' : 'rateUp')),
      make('span', 'banner-history-four-count', '4★ · ' + record.fourStar.length)
    );
    section.append(heading);
    const chips = make('div', 'banner-history-four-list');
    record.fourStar.forEach(item => {
      const chip = make('span', 'banner-history-chip' +
        (item.kind === 'weapon' ? ' is-weapon' : ' is-character'));
      if (item.kind === 'character' || item.kind === 'weapon') {
        const candidates = findArtworkCandidates(item);
        if (candidates.length) {
          const image = document.createElement('img');
          image.className = 'banner-history-chip-icon';
          image.alt = '';
          image.loading = 'lazy';
          image.decoding = 'async';
          image.dataset.itemKind = item.kind;
          chip.append(image);
          loadImageCandidates(image, candidates, () => image.remove());
        }
      }
      chip.append(make('span', '', displayName(item)));
      chips.append(chip);
    });
    if (special && record.fourStar.length > 12) {
      const details = document.createElement('details');
      details.className = 'banner-history-pool-details';
      const summary = document.createElement('summary');
      summary.textContent = text('showPool', { count:record.fourStar.length });
      details.append(summary, chips);
      details.addEventListener('toggle', () => {
        summary.textContent = details.open ? text('hidePool') : text('showPool', { count:record.fourStar.length });
      });
      section.append(details);
    } else {
      section.append(chips);
    }
    return section;
  }

  function recordCard(record) {
    const card = make('article', 'banner-history-card type-' + record.type);
    const head = make('div', 'banner-history-card-head');
    head.append(make('span', 'banner-history-kind kind-' + record.type, TYPE_LABELS[language][record.type] || record.type));
    if (record.title) head.append(make('span', 'banner-history-banner-title', record.title));
    card.append(head);
    if (record.type === 'character' || record.type === 'weapon') {
      const names = (record.featured || []).map(displayName).join(' · ');
      if (names) card.append(make('p', 'banner-history-banner-subtitle', names));
    }
    card.append(featuredSection(record));
    const four = fourStarSection(record);
    if (four) card.append(four);
    return card;
  }

  function groupHeading(group) {
    const heading = make('div', 'banner-history-phase-heading');
    const title = make('div', 'banner-history-phase-title');
    title.append(make('b', '', (language === 'ru' ? 'Версия ' : 'Version ') + group.version));
    title.append(make('span', '', text('phase') + ' ' + group.phase));
    heading.append(title, make('time', 'banner-history-phase-dates',
      group.start && group.end ? dateLabel(group.start, group.end) : text('noDate')));
    return heading;
  }

  function filteredRecords() {
    const query = el.search.value.trim().toLocaleLowerCase(language === 'ru' ? 'ru-RU' : 'en-US');
    const version = el.version.value;
    return data.records.filter(record => {
      if (activeType !== 'all' && record.type !== activeType) return false;
      if (version !== 'all' && record.version !== version) return false;
      if (!query) return true;
      const items = (record.featured || []).concat(record.fourStar || []);
      const searchable = [
        record.version, record.phase, record.title || '',
        TYPE_LABELS.ru[record.type] || '', TYPE_LABELS.en[record.type] || ''
      ].concat(items.flatMap(item => [item.name, item.nameRu || ''])).join(' ').toLocaleLowerCase(language === 'ru' ? 'ru-RU' : 'en-US');
      return searchable.includes(query);
    });
  }

  function groupRecords(records) {
    const groups = new Map();
    records.forEach(record => {
      const key = record.version + '::' + record.phase;
      if (!groups.has(key)) groups.set(key, {
        version:record.version, phase:record.phase, start:record.startDate, end:record.endDate, records:[]
      });
      const group = groups.get(key);
      if (!group.start || record.startDate < group.start) group.start = record.startDate;
      if (!group.end || record.endDate > group.end) group.end = record.endDate;
      group.records.push(record);
    });
    return Array.from(groups.values());
  }

  function updateCopy() {
    root.querySelectorAll('[data-history-i18n]').forEach(node => {
      const key = node.dataset.historyI18n;
      node.textContent = text(key);
    });
    el.search.placeholder = text('search');
    el.search.setAttribute('aria-label', text('search'));
    el.version.setAttribute('aria-label', text('versionLabel'));
    el.filters.forEach(button => { button.textContent = text(button.dataset.historyType); });
    Array.from(el.version.options).forEach(option => {
      if (option.value === 'all') option.textContent = text('allVersions');
    });
    if (data) render();
  }

  function renderSources() {
    if (!el.sources) return;
    el.sources.replaceChildren();
    (data.sources || []).forEach(source => {
      const link = document.createElement('a');
      link.href = safeHttpUrl(source.url);
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = source.name;
      el.sources.append(link);
    });
    el.sources.append(make('p', 'banner-history-source-note', text('sourceNote')));
  }

  function render() {
    if (!data) return;
    const filtered = filteredRecords();
    const visible = filtered.slice(0, shown);
    el.results.replaceChildren();
    if (!filtered.length) {
      el.results.append(make('div', 'banner-history-state', text('noResults')));
    } else {
      groupRecords(visible).forEach(group => {
        const section = make('section', 'banner-history-version-group');
        section.append(groupHeading(group));
        const grid = make('div', 'banner-history-grid');
        group.records.forEach(record => grid.append(recordCard(record)));
        section.append(grid);
        el.results.append(section);
      });
    }
    el.total.textContent = text('recordCount', { count:data.records.length });
    el.more.hidden = visible.length >= filtered.length;
    el.more.textContent = text('more');
    el.results.setAttribute('aria-busy', 'false');
    el.results.dataset.resultCount = String(filtered.length);
  }

  function populateVersions() {
    const versions = Array.from(new Set(data.records.map(record => record.version)))
      .sort((a, b) => b.localeCompare(a, undefined, { numeric:true }));
    el.version.replaceChildren();
    const allOption = document.createElement('option');
    allOption.value = 'all';
    allOption.textContent = text('allVersions');
    el.version.append(allOption);
    versions.forEach(version => {
      const option = document.createElement('option');
      option.value = version;
      option.textContent = version;
      el.version.append(option);
    });
  }

  function bind() {
    el.search.addEventListener('input', () => { shown = PAGE_SIZE; render(); });
    el.version.addEventListener('change', () => { shown = PAGE_SIZE; render(); });
    el.filters.forEach(button => {
      button.addEventListener('click', () => {
        activeType = button.dataset.historyType;
        shown = PAGE_SIZE;
        el.filters.forEach(filter => {
          const active = filter === button;
          filter.classList.toggle('is-active', active);
          filter.setAttribute('aria-pressed', String(active));
        });
        render();
      });
    });
    el.more.addEventListener('click', () => { shown += PAGE_SIZE; render(); });
    document.addEventListener('aurum-language-change', event => {
      language = event.detail?.language === 'en' ? 'en' : 'ru';
      updateCopy();
      renderSources();
    });
  }

  window.addEventListener('aurum-banner-assets-enhanced', event => {
    if (!event.detail) return;
    receivedEnhancedAssets = true;
    assets = event.detail;
    if (data) render();
  });

  async function init() {
    language = readLanguage();
    updateCopy();
    bind();
    el.results.setAttribute('aria-busy', 'true');
    el.results.replaceChildren(make('div', 'banner-history-state', text('loading')));
    try {
      const responsePromise = fetch(DATA_URL, { headers:{ Accept:'application/json' } });
      const itemAssetsPromise = fetch(ITEM_ASSETS_URL, { headers:{ Accept:'application/json' } })
        .then(assetResponse => assetResponse.ok ? assetResponse.json() : null)
        .catch(error => { console.warn('Weapon icon catalogue unavailable:', error); return null; });
      const assetsPromise = window.AurumBannerAssetsReady || Promise.resolve({ characters:{}, weapons:{}, characterAliases:{}, characterIcons:{} });
      const enhancedAssetsPromise = window.AurumBannerAssetsEnhanced || Promise.resolve(null);
      const loaded = await Promise.all([responsePromise, assetsPromise, enhancedAssetsPromise, itemAssetsPromise]);
      const response = loaded[0];
      if (!response.ok) throw new Error('HTTP ' + response.status);
      data = await response.json();
      weaponIconIndex = buildWeaponIconIndex(loaded[3]);
      characterIconIndex = buildCharacterIconIndex(loaded[3]);
      assets = receivedEnhancedAssets ? assets : (loaded[2] || loaded[1] || assets);
      populateVersions();
      renderSources();
      render();
    } catch (error) {
      console.error('Banner history:', error);
      el.results.replaceChildren(make('div', 'banner-history-state is-error', text('loadError')));
      el.results.setAttribute('aria-busy', 'false');
      el.total.textContent = '';
      el.more.hidden = true;
    }
  }

  void init();
})();
