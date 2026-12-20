import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const [
  coreSource, auth, store, app, account, page, accountPage, cardPage, wishPage, homePage,
  migration, manifest, worker, privacy, setup, styles
] = await Promise.all([
  read('js/my-teyvat-core.js'),
  read('js/supabase-auth.js'),
  read('js/my-teyvat-store.js'),
  read('js/my-teyvat.js'),
  read('js/account.js'),
  read('my-teyvat.html'),
  read('account.html'),
  read('card.html'),
  read('wish-history.html'),
  read('index.html'),
  read('supabase/migrations/003_my_teyvat_state.sql'),
  read('manifest.webmanifest'),
  read('service-worker.js'),
  read('privacy-policy.html'),
  read('AUTH_SETUP.md'),
  read('css/my-teyvat.css')
]);

const sandbox = { window: {}, Date, JSON, Set, Object, String, Number, Boolean, Math };
runInNewContext(coreSource, sandbox);
const core = sandbox.window.AurumMyTeyvatCore;
assert.ok(core, 'Core state utilities must be exported.');

const empty = core.defaultState();
assert.equal(empty.schemaVersion, 1);
assert.equal(empty.profile.server, 'Europe');
assert.deepEqual(JSON.parse(JSON.stringify(empty.roster)), {});

const timestamp = '2026-12-18T10:00:00.000Z';
const entry = core.updateCharacter(empty, 'nahida', {
  owned: true, planned: true, level: 99, targetLevel: 0, constellation: 8
}, timestamp);
assert.equal(entry.roster.nahida.owned, true);
assert.equal(entry.roster.nahida.planned, false, 'Owned characters should not remain in wishlist.');
assert.equal(entry.roster.nahida.level, 90, 'Character level must be clamped to 90.');
assert.equal(entry.roster.nahida.targetLevel, 1, 'Target level must be clamped to 1..90.');
assert.equal(entry.roster.nahida.constellation, 6, 'Constellation must be clamped to 0..6.');

const second = core.updateCharacter(empty, 'furina', { planned: true }, '2026-12-18T10:01:00.000Z');
const merged = core.mergeState(entry, second);
assert.equal(merged.roster.nahida.owned, true, 'Sync merge must preserve independent character entries.');
assert.equal(merged.roster.furina.planned, true, 'Sync merge must preserve new wishlist entries.');

const older = core.updateCharacter(empty, 'nahida', { level: 20 }, '2026-12-18T09:00:00.000Z');
const newer = core.updateCharacter(empty, 'nahida', { level: 80 }, '2026-12-18T11:00:00.000Z');
assert.equal(core.mergeState(older, newer).roster.nahida.level, 80, 'Newer per-record edits must win.');
assert.equal(core.summary(entry).owned, 1);
assert.equal(core.hasUserData(entry), true);
assert.equal(core.hasUserData(empty), false);
assert.equal(core.updateProfile(empty, { nickname: '  Traveler  ', server: 'invalid' }, timestamp).profile.nickname, 'Traveler');
assert.equal(core.updateProfile(empty, { server: 'invalid' }, timestamp).profile.server, 'Europe');

assert.match(auth, /signInWithOtp/);
assert.match(auth, /verifyOtp/);
assert.match(auth, /shouldCreateUser:\s*Boolean\(shouldCreateUser\)/);
assert.match(auth, /persistSession:\s*true/);
assert.match(auth, /publishableKey/);
assert.doesNotMatch(auth, /service_role|sb_secret/i, 'Privileged Supabase keys must never be shipped to the browser.');

assert.match(store, /indexedDB\.open/);
assert.match(store, /localStorage/);
assert.match(app, /\.eq\('user_id', userId\)/);
assert.match(app, /\.eq\('revision', remoteRevision\)/);
assert.match(app, /navigator\.onLine/);
assert.match(app, /AurumMyTeyvatStore/);
assert.match(app, /readRosterZip/);
assert.match(app, /parseCharacterRosterImport/);
assert.match(app, /applyCharacterRosterImport/);
assert.match(app, /user:'\s*\+/);
assert.match(page, /my-character-grid/);
assert.match(page, /my-roster-import-file/);
assert.match(page, /my-roster-import-apply/);
assert.match(page, /my-character-search/);
assert.match(page, /my-export-data/);
assert.match(page, /service-worker|pwa\.js/);
assert.match(account, /auth-email/);
assert.match(account, /otp-code/);
assert.match(account, /sendEmailOtp/);
assert.match(account, /verifyEmailOtp/);
assert.doesNotMatch(account, /auth-password-confirm|PASSWORD_RECOVERY/);
assert.match(account, /sign-out-button/);

assert.match(migration, /references auth\.users \(id\) on delete cascade/i);
assert.match(migration, /enable row level security/i);
for (const action of ['select','insert','update','delete']) {
  assert.match(migration, new RegExp('for ' + action, 'i'), 'Missing user-owned RLS policy: ' + action);
}
assert.match(migration, /auth\.uid\(\).*user_id|user_id.*auth\.uid\(\)/is);
assert.match(migration, /revoke all on public\.my_teyvat_state from anon/i);

const pwa = JSON.parse(manifest);
assert.equal(pwa.start_url, './my-teyvat.html');
assert.equal(pwa.display, 'standalone');
assert.match(worker, /addAll\(SHELL_FILES\)/);
assert.match(worker, /const cacheName = corsRequest \? CORS_IMAGE_CACHE : IMAGE_CACHE/);
assert.match(worker, /cache\.put\(request,response\.clone\(\)\)/);
assert.match(worker, /cached\.type !== 'opaque'/);
assert.match(worker, /my-teyvat\.html/);

assert.match(privacy, /Supabase Auth/);
assert.match(privacy, /my_teyvat_state/);
assert.match(privacy, /Row Level Security/);
assert.match(privacy, /email confirmation/i);
assert.match(privacy, /подтверждения электронной почты/i);
assert.match(privacy, /IndexedDB/);
assert.match(setup, /Redirect URLs/);
assert.match(setup, /my_teyvat_state/);
assert.match(setup, /shouldCreateUser: false/);
assert.match(setup, /\{\{ \.Token \}\}/);
assert.match(styles, /my-char-grid/);
for (const [pageName, html] of [
  ['account.html', accountPage],
  ['my-teyvat.html', page],
  ['card.html', cardPage],
  ['wish-history.html', wishPage],
  ['index.html', homePage]
]) {
  assert.match(html, /href="privacy-policy\.html"/, pageName + ' must link to the privacy policy because it processes or stores user data/preferences.');
}
assert.match(privacy, /Paimon\.moe JSON/);
assert.match(privacy, /UIGF 4\.2 JSON/);
assert.match(privacy, /одноразовый код подтверждения электронной почты/);
assert.match(privacy, /one-time email confirmation\/sign-in code/i);
assert.match(styles, /my-import-box/);
assert.match(worker, /const CACHE_VERSION = 'aurumascend-shell-v\d+'/);


const importCatalog = [
  {key:'nefer', id:10000122, name:'Nefer', nameRu:'Нефер', nameEn:'Nefer'},
  {key:'furina', id:10000089, name:'Furina', nameRu:'Фурина', nameEn:'Furina'},
  {key:'kazuha', id:10000047, name:'Kaedehara Kazuha', nameRu:'Кадзуха', nameEn:'Kaedehara Kazuha'}
];
const goodRoster = core.parseCharacterRosterImport({
  format:'GOOD', version:3,
  characters:[
    {key:'Nefer', level:90, constellation:1, ascension:6},
    {key:'Furina', level:80, constellation:2, ascension:6}
  ]
}, importCatalog);
assert.equal(goodRoster.entries.length, 2, 'GOOD v3 characters must be recognized.');
assert.deepEqual(JSON.parse(JSON.stringify(goodRoster.entries)), [
  {id:'nefer', level:90, constellation:1},
  {id:'furina', level:80, constellation:2}
]);

const extractorRoster = core.parseCharacterRosterImport({
  uid:'865142777',
  characters:[
    {id:10000122, name:'Nefer', level:'90', actived_constellation_num:1},
    {character:{name:'Фурина'}, level:'80/90', constellation:'C2'}
  ]
}, importCatalog);
assert.equal(extractorRoster.entries.length, 2, 'HoYoLAB extractor JSON rows and nested character fields must be recognized.');

const csvRoster = core.parseCharacterRosterCsv(
  'Character,Level,Constellation\nNefer,90,1\nFurina,80,2',
  importCatalog
);
assert.equal(csvRoster.entries.length, 2, 'English extractor CSV must be recognized.');
const localizedCsvRoster = core.parseCharacterRosterCsv(
  '角色名称,等级,命座\nNefer,90,1\nФурина,80,2',
  importCatalog
);
assert.equal(localizedCsvRoster.entries.length, 2, 'Localized extractor CSV headers must be recognized.');

const plannedState = core.updateCharacter(core.defaultState(), 'furina', {
  planned:true, level:40, targetLevel:80, constellation:0
}, '2026-12-18T10:00:00.000Z');
const appliedRoster = core.applyCharacterRosterImport(plannedState, goodRoster.entries, '2026-12-18T12:00:00.000Z');
assert.equal(appliedRoster.changed.length, 2);
assert.equal(appliedRoster.state.roster.nefer.owned, true);
assert.equal(appliedRoster.state.roster.nefer.level, 90);
assert.equal(appliedRoster.state.roster.nefer.constellation, 1);
assert.equal(appliedRoster.state.roster.furina.owned, true);
assert.equal(appliedRoster.state.roster.furina.planned, false);
assert.equal(appliedRoster.state.roster.furina.level, 80);
assert.equal(appliedRoster.state.roster.furina.constellation, 2);
assert.equal(appliedRoster.state.roster.furina.targetLevel, 80, 'Roster import must preserve target levels.');
const repeatedRoster = core.applyCharacterRosterImport(appliedRoster.state, goodRoster.entries, '2026-12-18T13:00:00.000Z');
assert.equal(repeatedRoster.changed.length, 0, 'Repeating an identical roster import must be a no-op.');
assert.equal(repeatedRoster.state.roster.kazuha, undefined, 'Characters absent from the source file must not be changed.');

console.log('My Teyvat state, sync, account, RLS, privacy, and PWA regression checks passed.');
