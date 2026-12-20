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

const paritySections = ['ui','elements','weapons','nations','categories','characters','materials','weaponStats','weaponCompatibleTypes'];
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
  'wish-history.html','privacy-policy.html','offline.html','banner-studio.html'
];
for (const path of pages) {
  const html = await read(path);
  assert.match(html, /<script src="js\/site-i18n\.js"><\/script>/, path + ' must load the shared site translator.');
  assert.match(html, /<script src="js\/site-nav\.js"><\/script>/, path + ' must expose the same language switcher.');
}
const privacy = await read('privacy-policy.html');
assert.match(privacy, /id="russian" lang="ru"/);
assert.match(privacy, /id="english" lang="en"/);

const wishHistory = await read('wish-history.html');
const homePage = await read('index.html');
const bannerHistory = await read('js/banner-history.js');
const bannerStudio = await read('banner-studio.html');
const bannerStudioJs = await read('js/banner-studio.js');
assert.ok(wishHistory.indexOf('wish-history-analytics') < wishHistory.indexOf('wish-lab-table-panel'),
  'Wish History analytics must appear above the full pull log.');
assert.match(wishHistory, /id="wish-history-analytics"[^>]*aria-label="Статистика по истории молитв"/);
assert.equal((bannerStudio.match(/data-slot="[0-3]"/g) || []).length, 4,
  'Banner Studio must contain exactly four banner frames.');
assert.ok(bannerStudio.indexOf('ui.bannerStudioFirstHalf') < bannerStudio.indexOf('data-slot="0"'));
assert.ok(bannerStudio.indexOf('ui.bannerStudioSecondHalf') < bannerStudio.indexOf('data-slot="2"'));
assert.ok(bannerStudioJs.includes('GenshinSupabase.getCharacterCatalog') || bannerStudioJs.includes('client.getCharacterCatalog'));
assert.ok(bannerStudioJs.includes("getRegisteredAssets('character')"));
assert.ok(bannerStudioJs.includes("canvas.toBlob"));
assert.ok(bannerStudioJs.includes("mode:'cors'"));
assert.ok(bannerStudioJs.includes("credentials:'omit'"));
assert.ok(bannerStudioJs.includes("cache:'no-store'"));
assert.ok(bannerStudioJs.includes('createImageBitmap(blob)'));
assert.ok(!homePage.includes('class="home-drive-info-en"'),
  'The home page must not render both Russian and English backup paragraphs at once.');
assert.equal(ru.ui.lightraceWishName, 'Молитва света');
assert.equal(en.ui.lightraceWishName, 'Lightrace');
const russianBannerLabels = bannerHistory.slice(
  bannerHistory.indexOf('ru: {'), bannerHistory.indexOf('en: {')
);
assert.ok(russianBannerLabels.includes("lightrace: 'Молитва света'"),
  'The Russian banner filter must use the localized Lightrace Wish name.');
assert.ok(!russianBannerLabels.includes("lightrace: 'Lightrace'"),
  'The Russian banner labels must not use the English Lightrace name.');
for (const key of [
  'bannerStudioTitle','bannerStudioIntro','bannerStudioFirstHalf','bannerStudioSecondHalf',
  'bannerStudioChooseCharacter','bannerStudioExport','bannerStudioSourceSupabase','bannerStudioExportSuccess',
  'bannerStudioCta','homeDriveInfoEyebrow','homeDriveInfoTitle','accountEyebrow','emailLabel','accountConnected',
  'myTeyvatEyebrow','characterRosterEyebrow','myNextStepsEyebrow','eventWishesEyebrow',
  'teyvatDatabaseEyebrow','teyvatArchiveEyebrow','featuredTeyvatEyebrow','yourTeyvatEyebrow',
  'characterDatabaseEyebrow','wishImportEyebrow','wishBackupEyebrow','wishAnalyticsEyebrow',
  'wishCharacterFeaturedEyebrow','privacyEyebrow','offlineEyebrow','analyticsRegionLabel'
]) {
  assert.ok(ru.ui[key] && en.ui[key], 'Missing paired page translation: ui.' + key);
}

assert.match(serviceWorker, /const CACHE_VERSION = 'aurumascend-shell-v\d+'/);
assert.match(serviceWorker, /'js\/site-i18n\.js'/);
assert.match(serviceWorker, /'banner-studio\.html'/);
assert.match(serviceWorker, /'css\/banner-studio\.css'/);
assert.match(serviceWorker, /'js\/banner-studio\.js'/);
assert.match(siteI18n, /new MutationObserver/);
assert.match(siteI18n, /aurum-language-change/);
assert.match(siteI18n, /AurumSiteI18n/);
assert.match(siteI18n, /translate:translateText/);
assert.match(siteI18n, /'characters'/, 'Character names must participate in global RU/EN translation lookup.');
for (const phrase of [
  'Импорт остановлен.',
  'Мы отправили шестизначный код на ',
  'Очистить локальную историю',
  'Загружаем локальный профиль…',
  'Похоже, Тейват подождёт',
  'Легендарные выпадения по типам баннеров',
  'Сводная история 5★: оба ивентовых баннера объединены; оружейный и стандартный считаются отдельно.'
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
  cacheVersion:(serviceWorker.match(/CACHE_VERSION = '([^']+)'/) || [])[1],
  anastasyaGuideBaseline:buildGuide.characters.anastasya.localBuildBaseline,
  guideReviewDate:buildGuide.characters.anastasya.localBuildReviewedAt
}, null, 2));
