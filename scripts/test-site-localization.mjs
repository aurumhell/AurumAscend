import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = async path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const readJson = async path => JSON.parse(await read(path));
const [ru, en, siteI18n, serviceWorker] = await Promise.all([
  readJson('i18n/ru.json'),
  readJson('i18n/en.json'),
  read('js/site-i18n.js'),
  read('service-worker.js')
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

const ruKeys = new Set(flatten(ru));
const enKeys = new Set(flatten(en));
const missingEnglish = [...ruKeys].filter(key => !enKeys.has(key));
const missingRussian = [...enKeys].filter(key => !ruKeys.has(key));
assert.deepEqual(missingEnglish, [], 'English dictionary must contain every Russian translation key.');
assert.deepEqual(missingRussian, [], 'Russian dictionary must contain every English translation key.');

for (const key of flatten(ru.ui)) {
  const uiPath = key.replace(/^ui\./, '');
  assert.equal(typeof getPath(en.ui, uiPath), 'string', 'Missing English UI translation: ' + key);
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

assert.match(serviceWorker, /aurumascend-shell-v13/);
assert.match(serviceWorker, /'js\/site-i18n\.js'/);
assert.match(siteI18n, /new MutationObserver/);
assert.match(siteI18n, /aurum-language-change/);
assert.match(siteI18n, /AurumSiteI18n/);
assert.match(siteI18n, /translate:translateText/);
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
  translationKeys:ruKeys.size,
  dynamicTranslationStrings:siteI18n.includes('MutationObserver'),
  privacyLanguages:['ru','en'],
  cacheVersion:'aurumascend-shell-v13',
  anastasyaGuideBaseline:buildGuide.characters.anastasya.localBuildBaseline,
  guideReviewDate:buildGuide.characters.anastasya.localBuildReviewedAt
}, null, 2));
