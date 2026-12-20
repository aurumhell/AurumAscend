import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = async path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const readJson = async path => JSON.parse(await read(path));
const [ru, en, siteI18n, serviceWorker, languageLoader, siteNav] = await Promise.all([
  readJson('i18n/ru.json'),
  readJson('i18n/en.json'),
  read('js/site-i18n.js'),
  read('service-worker.js'),
  read('js/i18n.js'),
  read('js/site-nav.js')
]);

function flatten(value, prefix = '', target = []) {
  if (!value || typeof value !== 'object') return target;
  for (const [key, child] of Object.entries(value)) {
    const path = prefix ? prefix + '.' + key : key;
    if (typeof child === 'string') target.push(path);
    else if (child && typeof child === 'object' && !Array.isArray(child)) flatten(child, path, target);
  }
  return target;
}
function getPath(object, path) {
  return path.split('.').reduce((value, key) => value?.[key], object);
}

const paritySections = Object.keys(ru).filter(section => Object.prototype.hasOwnProperty.call(en,section));
let translationKeys = 0;
for (const section of paritySections) {
  const ruKeys = new Set(flatten(ru[section]));
  const enKeys = new Set(flatten(en[section]));
  assert.deepEqual([...ruKeys].filter(key => !enKeys.has(key)), [], 'Missing English ' + section + ' translation keys.');
  assert.deepEqual([...enKeys].filter(key => !ruKeys.has(key)), [], 'Missing Russian ' + section + ' translation keys.');
  translationKeys += ruKeys.size;
}

const pages = [
  'index.html','card.html','account.html','my-teyvat.html','banners.html',
  'character.html','characters.html','tier-list.html','weapon.html','weapons.html',
  'wish-history.html','privacy-policy.html','offline.html'
];
for (const path of pages) {
  const html = await read(path);
  assert.match(html, /<script src="js\/site-i18n\.js"><\/script>/, path + ' must load the shared site translator.');
  assert.match(html, /<script src="js\/site-nav\.js"><\/script>/, path + ' must expose the same language switcher.');
}
const privacy = await read('privacy-policy.html');
assert.match(privacy, /id="russian" lang="ru"/);
assert.match(privacy, /id="english" lang="en"/);

assert.match(serviceWorker, /aurumascend-shell-v14/);
assert.match(serviceWorker, /'js\/site-i18n\.js'/);
assert.match(siteI18n, /new MutationObserver/);
assert.match(siteI18n, /aurum-language-change/);
assert.match(siteI18n, /AurumSiteI18n/);
assert.match(siteI18n, /translate:translateText/);
assert.ok(languageLoader.includes("localStorage.getItem('aurumascend-language')"),
  'The shared language module must read the saved preference synchronously before page modules render.');
assert.ok(siteNav.includes("if (saved === 'en' || saved === 'ru') return saved"),
  'Navigation must prefer the saved language over an asynchronously initialized language module.');
assert.equal(flatten(en.characters).length, flatten(ru.characters).length,
  'English and Russian character-name dictionaries must cover the same characters.');

for (const phrase of [
  'Импорт остановлен.',
  'Мы отправили шестизначный код на ',
  'Очистить локальную историю',
  'Загружаем локальный профиль…',
  'Похоже, Тейват подождёт'
]) assert.ok(siteI18n.includes(phrase), 'Missing global translation for: ' + phrase);

const kits = await read('js/custom-character-kits.js');
const buildGuide = await readJson('data/build-guide-sources-7.3.json');
const anastasyaStart = kits.indexOf('anastasya: {');
const anastasyaEnd = kits.indexOf('danica: {', anastasyaStart);
const anastasya = kits.slice(anastasyaStart, anastasyaEnd);
assert.ok(anastasya.includes('Звёздного вихря повышается на 10%'));
assert.ok(anastasya.includes('Stellar Swirl’s base reaction multiplier increases by 10%'));
assert.ok(anastasya.includes('повышается на 50% на 30 сек'));
assert.ok(anastasya.includes('deal 130% of their original DMG'));
assert.ok(anastasya.includes('«Триумф», нанося 200% исходного урона'));
assert.ok(anastasya.includes('Palestar Edict: Doom, dealing 250% of its original DMG'));
assert.equal(buildGuide.characters.anastasya.localBuildBaseline, '7.3');
assert.equal(buildGuide.characters.anastasya.localBuildReviewedAt, '2026-12-19');

console.log(JSON.stringify({
  status:'passed',
  pagesChecked:pages.length,
  translationKeys,
  dynamicTranslationStrings:siteI18n.includes('MutationObserver'),
  privacyLanguages:['ru','en'],
  cacheVersion:'aurumascend-shell-v14',
  anastasyaGuideBaseline:buildGuide.characters.anastasya.localBuildBaseline,
  guideReviewDate:buildGuide.characters.anastasya.localBuildReviewedAt
}, null, 2));
