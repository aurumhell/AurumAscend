/*
 * Основные настройки AurumAscend.
 * Дополнительные персонажи и ссылки на GachaBase синхронизируются с каталогом ресурсов.
 * Материалы и иконки дополняются синхронизацией из GachaBase в Supabase.
 */
const APP_CONFIG = {
  apiBase: 'https://api.traveler.moe',
  gachaBaseBase: 'https://gi.gachabase.net',
  defaultWatermark: '@aurumhell',
  telegramUrl: 'https://t.me/aurumhell',
  requestTimeoutMs: 18000,
  fallbackCharacters: [
    { key: 'nahida', name: 'Nahida', nameRu: 'Нахида', vision: 'Dendro', weapon: 'Catalyst', rarity: 5, nation: 'Sumeru' },
    { key: 'furina', name: 'Furina', nameRu: 'Фурина', vision: 'Hydro', weapon: 'Sword', rarity: 5, nation: 'Fontaine' },
    { key: 'raiden', name: 'Raiden Shogun', nameRu: 'Райдэн', vision: 'Electro', weapon: 'Polearm', rarity: 5, nation: 'Inazuma' },
    { key: 'xiao', name: 'Xiao', nameRu: 'Сяо', vision: 'Anemo', weapon: 'Polearm', rarity: 5, nation: 'Liyue' },
    { key: 'tartaglia', name: 'Tartaglia', nameRu: 'Тарталья', vision: 'Hydro', weapon: 'Bow', rarity: 5, nation: 'Snezhnaya' },
    { key: 'ganyu', name: 'Ganyu', nameRu: 'Гань Юй', vision: 'Cryo', weapon: 'Bow', rarity: 5, nation: 'Liyue' },
    { key: 'bennett', name: 'Bennett', nameRu: 'Беннет', vision: 'Pyro', weapon: 'Sword', rarity: 4, nation: 'Mondstadt' },
    { key: 'xiangling', name: 'Xiangling', nameRu: 'Сян Лин', vision: 'Pyro', weapon: 'Polearm', rarity: 4, nation: 'Liyue' }
  ],
  /* Поля взяты из GachaBase 7.3.50. Неизвестные данные не выдумываются. */
  additionalCharacters: [
    {
      key: 'anastasya', name: 'Anastasya', apiName: 'Anastasya', nameRu: 'Анастасия', aliasRu: 'Царица; Настасья',
      title: 'Frostcrown Revival', titleRu: 'Возрождение морозного венца', vision: 'Cryo', weapon: 'Bow', rarity: 5, nation: 'Snezhnaya',
      gachabaseId: 10000149, gachabaseRevision: '7.3.50',
      gachabaseUrl: 'https://gi.gachabase.net/characters/10000149/anastasya/release?lang=ru',
      dataStatus: 'gachabase', plannerAvailable: false,
      baseStats: { hp: 12736, atk: 356, def: 779, ascensionStat: 'Крит. урон', ascensionValue: '38,4%' },
      talents: { normal: 'Рассвет после вечной зимы', skill: 'Священный суд Полярной звезды', burst: 'За новый мир' },
      materialTotals: [5377500, 168, 1, 9, 9, 6, 3, 9, 63, 114, 36, 96, 129, 46, 18],
      sourceUrl: 'https://gi.gachabase.net/characters/10000149/anastasya/release?lang=ru', img: {}
    },
    {
      key: 'danica', name: 'Danica', apiName: 'Danica', nameRu: 'Даника',
      title: "Тень Зимнего дворца", vision: 'Electro', weapon: 'Claymore', rarity: 5, nation: 'Snezhnaya',
      gachabaseId: 10000147, gachabaseRevision: '7.3.50',
      gachabaseUrl: 'https://gi.gachabase.net/characters/10000147/danica?lang=ru',
      dataStatus: 'gachabase', plannerAvailable: false,
      baseStats: { hp: 13042, atk: 337, def: 776, ascensionStat: 'Сила атаки', ascensionValue: '28,8%' },
      talents: { normal: 'Канон чистоты', skill: 'Якорь очищения', burst: 'Ритуал очищения мира' },
      materialTotals: [5377500, 168, 1, 9, 9, 6, 3, 9, 63, 114, 36, 96, 129, 18, 46],
      sourceUrl: 'https://gi.gachabase.net/characters/10000147/danica?lang=ru', img: {}
    },
    {
      key: 'qingping', name: 'Qingping', apiName: 'Qingping', nameRu: 'Цинпин',
      title: null, vision: 'Cryo', weapon: 'Catalyst', rarity: 4, nation: 'Liyue',
      gachabaseId: 10000144, gachabaseRevision: '7.3.50',
      gachabaseUrl: 'https://gi.gachabase.net/characters/10000144/qingping/beta?lang=ru',
      dataStatus: 'gachabase', plannerAvailable: false,
      baseStats: { hp: 9081, atk: 268, def: 570, ascensionStat: 'Сила атаки', ascensionValue: '24,0%' },
      talents: { normal: 'Перехваченная инициатива', skill: 'Битва за трон', burst: 'Формация крыла феникса' },
      materialTotals: [5377500, 168, 1, 9, 9, 6, 9, 63, 114, 3, 36, 96, 129, 18, 46],
      sourceUrl: 'https://gi.gachabase.net/characters/10000144/qingping/beta?lang=ru', img: {}
    },
    {
      key: 'pingmo', name: 'Pingmo', apiName: 'Pingmo', nameRu: 'Пин Мо', aliasRu: 'Пинмо',
      title: null, vision: 'Hydro', weapon: 'Polearm', rarity: 5, nation: 'Liyue',
      gachabaseId: 10000142, gachabaseRevision: '7.3.50',
      gachabaseUrl: 'https://gi.gachabase.net/characters/10000142/pingmo?lang=ru',
      dataStatus: 'gachabase', plannerAvailable: false,
      baseStats: { hp: 12368, atk: 359, def: 811, ascensionStat: 'Крит. урон', ascensionValue: '38,4%' },
      talents: { normal: 'Шёпот очищения', skill: 'Освящающие напевы', burst: 'Тройные струны сердца' },
      materialTotals: [5377500, 168, 1, 9, 9, 6, 9, 63, 114, 3, 36, 96, 129, 18, 46],
      sourceUrl: 'https://gi.gachabase.net/characters/10000142/pingmo?lang=ru', img: {}
    }
  ]
};

/* Ручные переопределения имеют приоритет над автоматическими изображениями GachaBase. */
const CHARACTER_OVERRIDES = {
  // Резервные арты новых персонажей не зависят от загрузки общего реестра Supabase.
  qingping: {
    portrait: 'https://wbovmojglwjwfabejpxg.supabase.co/storage/v1/object/public/aurum-assets/characters/qingping-splash.webp',
    background: 'https://wbovmojglwjwfabejpxg.supabase.co/storage/v1/object/public/aurum-assets/characters/qingping-namecard.webp'
  },
  pingmo: {
    portrait: 'https://wbovmojglwjwfabejpxg.supabase.co/storage/v1/object/public/aurum-assets/characters/pingmo-splash.webp',
    background: 'https://wbovmojglwjwfabejpxg.supabase.co/storage/v1/object/public/aurum-assets/characters/pingmo-namecard.webp'
  }
};

/* Ключи — ID/slug или нормализованное английское название материала. */
const MATERIAL_IMAGE_OVERRIDES = {
  // 'frost-emperors-farewell': 'assets/materials/frost-emperors-farewell.webp'
};

const CATEGORY_LABELS = {
  'character-ascension': 'Самоцветы стихии',
  'local-specialty': 'Местные диковинки',
  'boss-material': 'Материалы боссов',
  'common-ascension': 'Материалы обычных врагов',
  'talent-book': 'Книги талантов',
  'talent-boss': 'Материалы еженедельных боссов',
  'character-experience': 'Опыт персонажа',
  'other': 'Прочие ресурсы',
  'mora': 'Мора'
};

const ELEMENT_THEME = {
  Anemo: { accent: '#a7e4c4', rgb: '167, 228, 196', icon: '❋' },
  Cryo: { accent: '#a9e3f3', rgb: '169, 227, 243', icon: '❄' },
  Dendro: { accent: '#b7df8b', rgb: '183, 223, 139', icon: '❀' },
  Electro: { accent: '#c4a8f4', rgb: '196, 168, 244', icon: '✧' },
  Geo: { accent: '#ebc77f', rgb: '235, 199, 127', icon: '◇' },
  Hydro: { accent: '#85c9f3', rgb: '133, 201, 243', icon: '✦' },
  Pyro: { accent: '#f1a08a', rgb: '241, 160, 138', icon: '✹' }
};
