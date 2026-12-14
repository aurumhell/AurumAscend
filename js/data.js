/*
 * Пользовательские данные и ссылки.
 * Вставляйте сюда ПРЯМЫЕ URL изображений (png / webp / jpg), а не страницы галерей.
 * Если поле пустое, приложение попробует взять изображение из API или покажет заглушку.
 */

const APP_CONFIG = {
  apiBase: 'https://genshin-api.deve.sh',
  // Измените эту строку, чтобы по умолчанию указывать свой ник на карточках.
  defaultWatermark: '@YOUR_HANDLE',
  // Данные могут отличаться между источниками и обновляться после патчей.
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
  ]
};

/*
 * Поле `portrait` — прозрачный рендер персонажа, `background` — фон постера.
 * Используйте ключ персонажа из API: например, nahida, furina, raiden.
 */
const CHARACTER_OVERRIDES = {
  // nahida: { portrait: 'https://example.com/nahida.webp', background: 'https://example.com/sumeru-bg.jpg' },
  // furina: { portrait: 'https://example.com/furina.webp' }
};

/*
 * Иконки материалов задаются по `key` или `name` из ответа планировщика.
 * Значение — прямой URL изображения. Если ссылки нет, используется буквенная заглушка.
 */
const MATERIAL_IMAGE_OVERRIDES = {
  // 'kalpalata-lotus': 'https://example.com/kalpalata-lotus.png',
  // 'teachings-of-ingenuity': 'https://example.com/teachings-of-ingenuity.png'
};

/*
 * Названия категорий можно менять здесь, не затрагивая алгоритм расчёта.
 * Новые персонажи обычно не требуют изменений этого файла: API подставляет их в список.
 */
const CATEGORY_LABELS = {
  'character-ascension': 'Самоцветы стихии',
  'local-specialty': 'Диковинки региона',
  'boss-material': 'Материалы обычных боссов',
  'common-ascension': 'Материалы обычных врагов',
  'talent-book': 'Книги талантов',
  'talent-boss': 'Материалы еженедельных боссов',
  'character-experience': 'Опыт персонажа',
  'other': 'Прочие ресурсы',
  'mora': 'Мора'
};

const ELEMENT_THEME = {
  Anemo: { accent: '#a7e4c4', rgb: '167, 228, 196', icon: '❋', label: 'АНЕМО' },
  Cryo: { accent: '#a9e3f3', rgb: '169, 227, 243', icon: '❄', label: 'КРИО' },
  Dendro: { accent: '#b7df8b', rgb: '183, 223, 139', icon: '❀', label: 'ДЕНДРО' },
  Electro: { accent: '#c4a8f4', rgb: '196, 168, 244', icon: '✧', label: 'ЭЛЕКТРО' },
  Geo: { accent: '#ebc77f', rgb: '235, 199, 127', icon: '◇', label: 'ГЕО' },
  Hydro: { accent: '#85c9f3', rgb: '133, 201, 243', icon: '✦', label: 'ГИДРО' },
  Pyro: { accent: '#f1a08a', rgb: '241, 160, 138', icon: '✹', label: 'ПИРО' }
};

const WEAPON_LABELS = {
  Sword: 'ОДНОРУЧНОЕ',
  Claymore: 'ДВУРУЧНОЕ',
  Polearm: 'ДРЕВКОВОЕ',
  Bow: 'ЛУК',
  Catalyst: 'КАТАЛИЗАТОР'
};
