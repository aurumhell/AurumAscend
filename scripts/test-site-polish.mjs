import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const [
  drive, wishPage, extractor, workflow, ruText, manifestText, characters,
  characterDetail, builds, weapon, weaponsPage, characterPage, card, banners, tierList, css, experienceCss, dataConfig
] = await Promise.all([
  read('js/wish-history-drive.js'),
  read('wish-history.html'),
  read('scripts/get-genshin-wish-url.ps1'),
  read('.github/workflows/deploy-pages.yml'),
  read('i18n/ru.json'),
  read('data/character-build-index.json'),
  read('js/characters.js'),
  read('js/character-detail.js'),
  read('js/builds.js'),
  read('js/weapon.js'),
  read('weapons.html'),
  read('characters.html'),
  read('card.html'),
  read('banners.html'),
  read('tier-list.html'),
  read('css/style.css'),
  read('css/aurum-experience.css'),
  read('js/data.js')
]);

const ru = JSON.parse(ruText);
const manifest = JSON.parse(manifestText);
const fallbackBlock = characters.match(/const fallbackRu = \{([\s\S]*?)\n  \};/)?.[1] || '';
const fallbackKeys = new Set(
  [...fallbackBlock.matchAll(/(?:'([^']+)'|([A-Za-z0-9_-]+))\s*:\s*'[^']+'/g)]
    .map(match => match[1] || match[2])
);
const customKeys = new Set(
  [...characters.matchAll(/\{key:'([^']+)',name:'[^']+',nameRu:'[^']+'/g)].map(match => match[1])
);
const missingNames = Object.keys(manifest.characters || {}).filter(key =>
  !ru.characters?.[key] && !fallbackKeys.has(key) && !customKeys.has(key)
);
assert.deepEqual(missingNames, [], 'Every build-profile character needs a Russian display name.');

assert(dataConfig.includes("apiBase: 'https://api.traveler.moe'"),
  'Card calculations must call the current Genshin API host directly instead of the redirecting genshin-api.deve.sh domain.');
assert(!dataConfig.includes("apiBase: 'https://genshin-api.deve.sh'"),
  'The old Genshin API host redirects cross-origin and can fail browser POST requests due to CORS.');

assert.equal(ru.characters.odette, 'Одетта');
assert.equal(ru.characters.lohen, 'Лоэн');
assert.equal(ru.characters.pingmo, 'Пин Мо');
assert(!/Одэтта|Лохен/.test(builds), 'Old Odette/Lohen spellings remain in editorial builds.');
assert(characters.includes("lohen:'Лоэн'"));
assert(characters.includes("registered['namecard-background']"),
  'Character cards must use the registered namecard background when available.');
assert(characters.includes('directory-character-atmosphere') &&
  characters.includes('directory-character-background') &&
  characters.includes('directory-character-splash'),
  'Character cards must layer a blurred splash atmosphere, a namecard backdrop, and the sharp splash artwork.');
assert(experienceCss.includes('.directory-character-art .directory-character-background') &&
  experienceCss.includes('.directory-character-art .directory-character-atmosphere'),
  'Character splash layers must retain their individual background and atmosphere layers.');
assert(characters.includes('function inspectCharacterArtwork(source)') &&
  characters.includes('function fitDirectoryCharacterImage(image)') &&
  characters.includes('visibleArtworkBounds'),
  'The character gallery must detect transparent artwork margins and scale the visible figure to its card.');
assert(experienceCss.includes('max-width:none') && experienceCss.includes('max-height:none'),
  'Fitted foreground artwork must be allowed to exceed the source canvas box when transparent margins are removed.');

assert(drive.includes("prompt:'select_account'"), 'Google account selection must be explicit.');
assert(drive.includes("'me' in owners"), 'Existing Drive copies must belong to the selected account.');
assert(drive.includes("corpora: 'user'"), 'Drive lookup must be scoped to the current user.');
assert(drive.includes("https://www.googleapis.com/auth/drive.file"));
assert(!drive.includes('drive.readonly'));

assert(wishPage.includes('/scripts/get-genshin-wish-url.ps1'));
assert(wishPage.includes('ServicePointManager]::SecurityProtocol'), 'PowerShell auto-import command must enable TLS 1.2 for older Windows PowerShell.');
assert(!wishPage.includes('gist.github.com/MadeBaruna'));
assert(!/DownloadString|Invoke-Expression|\biex\b/i.test(wishPage));
assert(extractor.includes('Set-Clipboard'));
assert(extractor.includes('output_log.txt'));
assert(extractor.includes('/gacha_info/api/getGachaLog'));
assert(!/Start-Process|runAs|Invoke-Expression|\biex\b|DownloadString/i.test(extractor),
  'The wish import script must not elevate privileges or execute a remote Gist.');
assert(workflow.includes('cp scripts/get-genshin-wish-url.ps1 _site/scripts/'));
assert(workflow.includes('test -s _site/scripts/get-genshin-wish-url.ps1'));
assert(workflow.includes('node scripts/test-site-polish.mjs'));

assert(!characterPage.includes('directory-footnote'));
assert(!card.includes('source-link'));
assert(!banners.includes('banner-history-sources'));
assert(!banners.includes('class="banner-source"'));
assert(!weapon.includes('Источник рекомендаций:'));
assert(!characterDetail.includes('Публичные источники сборки'));
assert(!characterDetail.includes('Источник гайдов для версии'));
assert(tierList.includes('Источники и рамки оценки'),
  'The tier-list source/methodology panel must remain visible.');

assert(characterDetail.includes('relativeDamagePercent'));
assert(characterDetail.includes('weaponComparisonNote'));
assert(characterDetail.includes('relativeDamageReference'));
assert(characterDetail.includes('referenceRefinement'));
assert(characterDetail.includes('оба оружия и оба уровня пробуждения'),
  'Weapon comparisons must name both weapons and both refinement levels.');

assert(css.includes('@media (max-width: 560px)'));
assert(css.includes('body[data-page="weapons"] .weapons-shell'));
assert(css.includes('.weapons-grid'));


/* Exercise the Drive save flow with two selected Google accounts in the same browser. */
const driveCalls = [];
const prompts = [];
let selectedAccount = 'account-a';
const mockWindow = {
  AURUM_GOOGLE_DRIVE_CONFIG: { clientId: 'test-client-id.apps.googleusercontent.com' },
  google: {
    accounts: {
      oauth2: {
        initTokenClient(config) {
          return {
            requestAccessToken(options) {
              prompts.push(options.prompt);
              config.callback({ access_token: selectedAccount + '-access-token' });
            }
          };
        }
      }
    }
  }
};
const mockFetch = async (url, options = {}) => {
  driveCalls.push({ url: String(url), options });
  const auth = options.headers?.Authorization || '';
  if (String(url).includes('/files?') && (!options.method || options.method === 'GET')) {
    return { ok: true, text: async () => JSON.stringify({ files: [] }) };
  }
  return {
    ok: true,
    text: async () => JSON.stringify({
      id: auth.includes('account-a') ? 'account-a-backup' : 'account-b-backup',
      name: 'AurumAscend-Wish-History-UIGF-v4.2.json',
      webViewLink: ''
    })
  };
};
runInNewContext(drive, {
  window: mockWindow,
  document: {},
  fetch: mockFetch,
  URLSearchParams,
  console
});
const savedA = await mockWindow.AurumWishHistoryDrive.saveBackup({ hk4e: [] });
selectedAccount = 'account-b';
const savedB = await mockWindow.AurumWishHistoryDrive.saveBackup({ hk4e: [] });
assert.deepEqual(prompts, ['select_account', 'select_account']);
assert.equal(savedA.id, 'account-a-backup');
assert.equal(savedB.id, 'account-b-backup');
assert.notEqual(savedA.id, savedB.id);
assert.equal(driveCalls.length, 4);
for (let index = 0; index < driveCalls.length; index += 2) {
  const lookup = new URL(driveCalls[index].url);
  assert.equal(lookup.searchParams.get('corpora'), 'user');
  assert.equal(lookup.searchParams.get('includeItemsFromAllDrives'), 'false');
  assert(lookup.searchParams.get('q').includes("'me' in owners"));
  assert.equal(driveCalls[index].options.headers.Authorization, 'Bearer ' + (index === 0 ? 'account-a-access-token' : 'account-b-access-token'));
  assert.equal(driveCalls[index + 1].options.headers.Authorization, driveCalls[index].options.headers.Authorization);
}

console.log('Site polish checks passed: per-user Drive, first-party wish import, character names, source-label cleanup, weapon layout and comparison safeguards.');
