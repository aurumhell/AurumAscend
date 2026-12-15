import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import {
  GACHABASE_EXTRA_MEDIA,
  GACHABASE_EXTRA_PLANS,
  GACHABASE_EXTRA_MATERIALS,
  GACHABASE_EXTRA_MATERIAL_MEDIA,
  GACHABASE_EXTRA_CHARACTER_PAGES
} from './gachabase-extra-data.mjs';

const expected = {
  anastasya: [7050030,168,1,9,9,6,3,9,63,114,36,96,129,46,18,415,11,12],
  danica:    [7050030,168,1,9,9,6,3,9,63,114,36,96,129,18,46,415,11,12],
  qingping:  [7050030,168,1,9,9,6,9,63,114,3,36,96,129,18,46,415,11,12],
  pingmo:    [7050030,168,1,9,9,6,9,63,114,3,36,96,129,18,46,415,11,12]
};

assert.deepEqual(Object.keys(GACHABASE_EXTRA_PLANS).sort(), Object.keys(expected).sort());
assert.deepEqual(Object.keys(GACHABASE_EXTRA_MEDIA).sort(), Object.keys(expected).sort());
const syncCatalogSource = await readFile(new URL('./sync-catalog.mjs', import.meta.url), 'utf8');
assert.ok(
  syncCatalogSource.includes('plan.materials.length !== expectedPlan.materials.length'),
  'sync validation must follow the actual full-plan manifest length rather than a stale hard-coded count'
);

for (const [key, quantities] of Object.entries(expected)) {
  const plan = GACHABASE_EXTRA_PLANS[key];
  assert.equal(plan.mora, 7050030, `${key}: total Mora`);
  assert.deepEqual(plan.moraBreakdown, { leveling:1672530, ascension:420000, talents:4957500, crafting:0, total:7050030 }, `${key}: Mora breakdown`);
  if (key === 'anastasya') {
    assert.equal(plan.materials.find((item) => item.key === 'effulgent-illusion-s-crown')?.quantity, 18, 'anastasya: correct weekly boss drop');
    assert.equal(plan.materials.find((item) => item.key === 'effulgent-illusion-s-crown')?.nameRu, 'Корона сияющей иллюзии', 'anastasya: Russian weekly boss item name');
  }
  assert.equal(plan.level.from, 1, `${key}: plan start`);
  assert.equal(plan.level.to, 90, `${key}: plan target`);
  assert.deepEqual(plan.talents, { normal:10, skill:10, burst:10 }, `${key}: triple crown`);
  assert.equal(plan.materials.length, 18, `${key}: named material count`);
  assert.equal(plan.characterExp, 8362650, `${key}: level 1→90 character EXP`);
  assert.deepEqual(plan.materials.slice(-3).map(item => [item.key, item.quantity]), [
    ['heros-wit',415], ['adventurers-experience',11], ['wanderers-advice',12]
  ], `${key}: level 1→90 EXP books`);
  assert.deepEqual(plan.materials.map(item => item.quantity), quantities, `${key}: GachaBase totals/order`);
  assert.equal(new Set(plan.materials.map(item => item.key)).size, plan.materials.length, `${key}: duplicate material keys`);
  for (const material of plan.materials) {
    assert.ok(material.key && material.name && material.nameRu && material.category, `${key}: missing material identity or Russian translation`);
    assert.ok(Number.isInteger(material.quantity) && material.quantity > 0, `${key}: invalid quantity for ${material.key}`);
    assert.ok(Number.isInteger(material.rarity) && material.rarity >= 1 && material.rarity <= 5, `${key}: invalid rarity for ${material.key}`);
  }
  for (const [kind, url] of Object.entries(GACHABASE_EXTRA_MEDIA[key])) {
    const parsed = new URL(url);
    assert.equal(parsed.hostname, 'i.gachabase.net', `${key}: ${kind} must use GachaBase CDN`);
    assert.ok(parsed.pathname.includes('/f:webp/'), `${key}: ${kind} must be WebP`);
  }
  assert.notEqual(GACHABASE_EXTRA_MEDIA[key].portrait, GACHABASE_EXTRA_MEDIA[key].namecard);
}

assert.deepEqual(
  Object.keys(GACHABASE_EXTRA_CHARACTER_PAGES).sort(),
  ['anastasya','danica','pingmo','qingping'].sort(),
  'all four user-supplied beta character pages must be scanned'
);
for (const [key, url] of Object.entries(GACHABASE_EXTRA_CHARACTER_PAGES)) {
  const page = new URL(url);
  assert.equal(page.hostname, 'gi.gachabase.net', `${key}: must use GachaBase character page`);
  assert.ok(page.pathname.includes('/characters/'), `${key}: must be a character page, not an inventory detail page`);
}
for (const [key, media] of Object.entries(GACHABASE_EXTRA_MATERIAL_MEDIA)) {
  assert.ok(GACHABASE_EXTRA_MATERIALS[key], `${key}: material must exist in the catalog`);
  if (media.imageUrl) {
    const image = new URL(media.imageUrl);
    if (key === 'effulgent-illusion-s-crown') {
      assert.equal(image.href, 'https://kaption.one/img/characters/genshin/material/UI_ItemIcon_113095.webp', 'Crown of Effulgent Illusion must use its verified item icon');
    } else {
      assert.equal(image.hostname, 'i.gachabase.net', `${key}: image must come from GachaBase CDN`);
      assert.ok(image.pathname.includes('/plain/gi/assets/'), `${key}: image must be a GachaBase asset`);
    }
  }
  if (media.characterKey) {
    assert.ok(GACHABASE_EXTRA_CHARACTER_PAGES[media.characterKey], `${key}: its character page must be configured`);
  }
}
assert.deepEqual(
  Object.keys(GACHABASE_EXTRA_MATERIAL_MEDIA).sort(),
  ['damaged-flint','effulgent-illusion-s-crown','effulgent-illusion-s-essence','ravager-s-broken-horn','shattered-stability-anchor'].sort(),
  'all missing named materials must have an explicit approved icon source'
);

for (const [key, material] of Object.entries(GACHABASE_EXTRA_MATERIALS)) {
  assert.ok(material.nameRu, `${key}: Russian name is required`);
  assert.ok(Number.isInteger(material.rarity) && material.rarity >= 1 && material.rarity <= 5, `${key}: rarity is required`);
}
for (const [key, plan] of Object.entries(GACHABASE_EXTRA_PLANS)) {
  const moraRows = plan.materials.filter(item => item.key === 'mora');
  assert.equal(moraRows.length, 1, `${key}: Mora must remain exactly once in source data`);
  assert.equal(moraRows[0].quantity, plan.mora, `${key}: Mora row must equal total Mora`);
}
const appSource = await readFile(new URL('../js/app.js', import.meta.url), 'utf8');
const cardSource = await readFile(new URL('../card.html', import.meta.url), 'utf8');
const printCssSource = await readFile(new URL('../css/style.css', import.meta.url), 'utf8');
const extraWeaponSource = await readFile(new URL('../js/extra-weapons.js', import.meta.url), 'utf8');
const extraWeaponContext = { window: {} };
vm.runInNewContext(extraWeaponSource, extraWeaponContext);
const extraWeapons = JSON.parse(JSON.stringify(extraWeaponContext.window.AURUM_EXTRA_WEAPONS || []));
assert.deepEqual(extraWeapons.map((weapon) => weapon.key).sort(), ['silverdawn', 'torrents-of-spring']);
assert.equal(extraWeapons.find((weapon) => weapon.key === 'silverdawn')?.base_atk, 674);
assert.equal(extraWeapons.find((weapon) => weapon.key === 'torrents-of-spring')?.base_atk, 741);
const silverdawn = extraWeapons.find(weapon => weapon.key === 'silverdawn');
const torrents = extraWeapons.find(weapon => weapon.key === 'torrents-of-spring');
assert.equal(silverdawn.nameRu, 'Серебряный рассвет');
assert.equal(torrents.nameRu, 'Весенние потоки');
assert.equal(silverdawn.signatureCharacter?.key, 'anastasya');
assert.equal(silverdawn.signatureCharacter?.img?.icon, 'tsaritsa-icon.png');
assert.equal(torrents.signatureCharacter?.key, 'danica');
assert.equal(torrents.signatureCharacter?.img?.icon, 'danica-icon.webp');
assert.notDeepEqual(silverdawn.materials.map(item => item.key), torrents.materials.map(item => item.key),
  'the two signature weapons must not share their ascension material list');
for (const weapon of extraWeapons) {
  assert.equal(weapon.rarity, 5, `${weapon.key}: beta weapon rarity`);
  assert.equal(weapon.mora, 1131445, `${weapon.key}: full level 1→90 Mora total`);
  assert.equal(weapon.weaponExp, 9064450, `${weapon.key}: full level 1→90 weapon EXP`);
  assert.equal(weapon.materials.length, 11, `${weapon.key}: 10 ascension drops plus enhancement ore`);
  const ascension = weapon.materials.filter(item => item.category === 'weapon-ascension');
  const ore = weapon.materials.find(item => item.key === 'mystic-enhancement-ore');
  assert.equal(ascension.length, 10, `${weapon.key}: ascension material rows`);
  assert.equal(ascension.reduce((sum,item) => sum + item.quantity,0),195,`${weapon.key}: ascension quantities`);
  assert.equal(ore?.quantity,907,`${weapon.key}: Mystic Enhancement Ore`);
  assert.equal(weapon.refinementLevels, 1, `${weapon.key}: only source-published R1 data must be shown`);
  assert.equal(new URL(weapon.sourceUrl).hostname, 'gi.gachabase.net');
}
assert.ok(!cardSource.includes('print-button'), 'character card must not expose the print/PDF action');
assert.ok(!appSource.includes('el.print') && !appSource.includes('window.print'), 'character card must not wire a print/PDF handler');
assert.ok(printCssSource.includes('.poster-stage { display: none !important; }'), 'character poster must stay hidden in print mode');
assert.ok(appSource.includes('if (isMoraMaterial(item)) continue;'), 'Mora must not be duplicated as a material tile');
assert.ok(appSource.includes('snapshotMoraBreakdown.talents'), 'GachaBase snapshots must show their Mora breakdown');
assert.ok(appSource.includes('state.artworkImageToken'), 'character artwork updates must ignore stale image requests');
assert.ok(appSource.includes('isCanvasSafeImageUrl(item)'), 'artwork candidates must be safe for Canvas PNG export');
assert.ok(appSource.includes("character?.key === 'anastasya' ? 1.16 : 1"), 'only Anastasya may receive a splash-art zoom');
assert.ok(!appSource.includes('el.name.value'), 'removed character-name settings input must not be referenced');
assert.ok(extraWeaponSource.includes('https://gi.gachabase.net/weapons/15517/silverdawn/beta?lang=en'));
assert.ok(extraWeaponSource.includes('https://gi.gachabase.net/weapons/12517/torrents-of-spring/beta?lang=en'));

console.log('GachaBase manifests verified: 4 character plans, 2 beta weapons, 11 weapon materials each, and PDF removal.');
