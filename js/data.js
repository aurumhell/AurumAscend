/*
 * Данные приложения и пользовательские изображения.
 * Все неподтверждённые характеристики и материалы оставлены null намеренно.
 */
const APP_CONFIG = {
  apiBase: 'https://genshin-api.deve.sh',
  defaultWatermark: '@aurumhell',
  telegramUrl: 'https://t.me/aurumhell',
  requestTimeoutMs: 18000,
  fallbackCharacters: [
    { key: 'nahida', name: 'Nahida', vision: 'Dendro', weapon: 'Catalyst', rarity: 5, nation: 'Sumeru' },
    { key: 'furina', name: 'Furina', vision: 'Hydro', weapon: 'Sword', rarity: 5, nation: 'Fontaine' },
    { key: 'raiden', name: 'Raiden Shogun', vision: 'Electro', weapon: 'Polearm', rarity: 5, nation: 'Inazuma' },
    { key: 'xiao', name: 'Xiao', vision: 'Anemo', weapon: 'Polearm', rarity: 5, nation: 'Liyue' },
    { key: 'tartaglia', name: 'Tartaglia', vision: 'Hydro', weapon: 'Bow', rarity: 5, nation: 'Snezhnaya' },
    { key: 'ganyu', name: 'Ganyu', vision: 'Cryo', weapon: 'Bow', rarity: 5, nation: 'Liyue' },
    { key: 'bennett', name: 'Bennett', vision: 'Pyro', weapon: 'Sword', rarity: 4, nation: 'Mondstadt' },
    { key: 'xiangling', name: 'Xiangling', vision: 'Pyro', weapon: 'Polearm', rarity: 4, nation: 'Liyue' }
  ],
  /*
   * Дополнительные записи каталога.
   * baseStats / ascensionMaterials / talentMaterials не заполняются догадками.
   * Две последние записи предварительные: элемент, оружие и редкость оставлены null.
   */
  additionalCharacters: [
    {
      key: 'anastasya', name: 'Anastasya', apiName: 'Anastasya', nameRu: 'Царица',
      vision: 'Cryo', weapon: 'Bow', rarity: 5, nation: 'Snezhnaya',
      dataStatus: 'official-upcoming', plannerAvailable: false,
      baseStats: null, ascensionMaterials: null, talentMaterials: null,
      dataNoteRu: 'Персонаж официально анонсирован. Базовые характеристики и материалы прокачки пока не внесены в проверенный источник. Расчёт отключён до появления данных в API.',
      dataNoteEn: 'The character has been officially announced. Base stats and upgrade materials are not yet present in the verified source. Planning is disabled until the API publishes the data.',
      sourceUrl: 'https://www.gamespress.com/Genshin-Impact-Version-73-No-Turning-Back-as-Teyvats-Final-Battle-Begi'
    },
    {
      key: 'danica', name: 'Danica', apiName: 'Danica', nameRu: 'Даника',
      vision: 'Electro', weapon: 'Claymore', rarity: 5, nation: 'Snezhnaya',
      dataStatus: 'official-upcoming', plannerAvailable: false,
      baseStats: null, ascensionMaterials: null, talentMaterials: null,
      dataNoteRu: 'Персонаж официально анонсирован. Базовые характеристики и материалы прокачки пока не внесены в проверенный источник. Расчёт отключён до появления данных в API.',
      dataNoteEn: 'The character has been officially announced. Base stats and upgrade materials are not yet present in the verified source. Planning is disabled until the API publishes the data.',
      sourceUrl: 'https://www.gamespress.com/Genshin-Impact-Version-73-No-Turning-Back-as-Teyvats-Final-Battle-Begi'
    },
    {
      key: 'qingping', name: 'Qingping', apiName: 'Qingping', nameRu: 'Цинпин',
      vision: null, weapon: null, rarity: null, nation: null,
      dataStatus: 'unconfirmed-beta', plannerAvailable: false,
      baseStats: null, ascensionMaterials: null, talentMaterials: null,
      dataNoteRu: 'Предварительное имя из публикаций о бета-версии. Элемент, оружие, редкость, регион, характеристики и материалы не подтверждены HoYoverse. Расчёт отключён; значения намеренно оставлены пустыми.',
      dataNoteEn: 'Pre-release beta/leak name. Element, weapon, rarity, region, stats and materials are not confirmed by HoYoverse. Planning is disabled and fields are intentionally empty.',
      sourceUrl: 'https://www.wotpack.ru/en/insaydery-pokazali-geympley-dvuh-novyh-geroin-iz-li-yue-v-genshin-impact-7-4/'
    },
    {
      key: 'pingmo', name: 'Pingmo', apiName: 'Pingmo', nameRu: 'Пинмо',
      vision: null, weapon: null, rarity: null, nation: null,
      dataStatus: 'unconfirmed-beta', plannerAvailable: false,
      baseStats: null, ascensionMaterials: null, talentMaterials: null,
      dataNoteRu: 'Предварительное имя из публикаций о бета-версии. Элемент, оружие, редкость, регион, характеристики и материалы не подтверждены HoYoverse; сведения противоречат друг другу. Расчёт отключён; значения намеренно оставлены пустыми.',
      dataNoteEn: 'Pre-release beta/leak name. Element, weapon, rarity, region, stats and materials are not confirmed by HoYoverse; reports conflict. Planning is disabled and fields are intentionally empty.',
      sourceUrl: 'https://www.gamermir.com/genshin-impact/articles/genshin-impact-madame-ping-release-schedule-leaks'
    }
  ]
};

/* Прямые ссылки на арты персонажей. Ключ — идентификатор из каталога. */
const CHARACTER_OVERRIDES = {
  // furina: { portrait: 'https://example.com/furina.webp', background: 'https://example.com/fontaine.webp' },
  // anastasya: { portrait: 'https://example.com/anastasya.webp' }
};

/* Прямые ссылки на иконки материалов. Если их нет, используется редкостная заглушка. */
const MATERIAL_IMAGE_OVERRIDES = {
  // 'kalpalata-lotus': 'assets/materials/kalpalata-lotus.webp'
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
