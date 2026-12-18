import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const [
  drive, wishPage, extractor, workflow, ruText, manifestText, characters,
  characterDetail, builds, weapon, weaponsPage, characterPage, card, banners, tierList, css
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
  read('css/style.css')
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

assert.equal(ru.characters.odette, 'Одетта');
assert.equal(ru.characters.lohen, 'Лоэн');
assert.equal(ru.characters.pingmo, 'Пин Мо');
assert(!/Одэтта|Лохен/.test(builds), 'Old Odette/Lohen spellings remain in editorial builds.');
assert(characters.includes("lohen:'Лоэн'"));

assert(drive.includes("prompt:'select_account'"), 'Google account selection must be explicit.');
assert(drive.includes("'me' in owners"), 'Existing Drive copies must belong to the selected account.');
assert(drive.includes("corpora: 'user'"), 'Drive lookup must be scoped to the current user.');
assert(drive.includes("https://www.googleapis.com/auth/drive.file"));
assert(!drive.includes('drive.readonly'));

assert(wishPage.includes('/scripts/get-genshin-wish-url.ps1'));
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
assert(characterDetail.includes('refinement'),
  'Weapon comparison metadata must include refinement.');
assert(characterDetail.includes('неподтверждённые проценты не подставляются'));

assert(css.includes('@media (max-width: 560px)'));
assert(css.includes('body[data-page="weapons"] .weapons-shell'));
assert(css.includes('.weapons-grid'));


/* Exercise the Drive save flow with a mocked selected Google account. */
const driveCalls = [];
let requestedPrompt = '';
const mockWindow = {
  AURUM_GOOGLE_DRIVE_CONFIG: { clientId: 'test-client-id.apps.googleusercontent.com' },
  google: {
    accounts: {
      oauth2: {
        initTokenClient(config) {
          return {
            requestAccessToken(options) {
              requestedPrompt = options.prompt;
              config.callback({ access_token: 'selected-user-access-token' });
            }
          };
        }
      }
    }
  }
};
const mockFetch = async (url, options = {}) => {
  driveCalls.push({ url: String(url), options });
  if (String(url).includes('/files?')) {
    return { ok: true, text: async () => JSON.stringify({ files: [] }) };
  }
  return {
    ok: true,
    text: async () => JSON.stringify({
      id: 'per-user-backup-id',
      name: 'AurumAscend-Wish-History-UIGF-v4.2.json',
      webViewLink: 'https://drive.google.com/file/d/per-user-backup-id/view'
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
const saved = await mockWindow.AurumWishHistoryDrive.saveBackup({ hk4e: [] });
assert.equal(requestedPrompt, 'select_account');
assert.equal(saved.id, 'per-user-backup-id');
assert.equal(driveCalls.length, 2);
const driveLookup = new URL(driveCalls[0].url);
assert.equal(driveLookup.searchParams.get('corpora'), 'user');
assert.equal(driveLookup.searchParams.get('includeItemsFromAllDrives'), 'false');
assert(driveLookup.searchParams.get('q').includes("'me' in owners"));
assert.equal(driveCalls[0].options.headers.Authorization, 'Bearer selected-user-access-token');
assert.equal(driveCalls[1].options.headers.Authorization, 'Bearer selected-user-access-token');

console.log('Site polish checks passed: per-user Drive, first-party wish import, character names, source-label cleanup, weapon layout and comparison safeguards.');
