import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const file = new URL('../data/banner-history.json', import.meta.url);
const data = JSON.parse(await readFile(file, 'utf8'));
const records = data.records;
const iconCatalog = JSON.parse(await readFile(new URL('../data/wish-item-assets.json', import.meta.url), 'utf8'));
const bannersHtml = await readFile(new URL('../banners.html', import.meta.url), 'utf8');
const bannerHistorySource = await readFile(new URL('../js/banner-history.js', import.meta.url), 'utf8');
const normalizeIconKey = value => String(value || '').toLowerCase()
  .normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/_/g, '-')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const iconKeys = new Set(Object.values(iconCatalog.items || {})
  .filter(item => item.kind === 'character' && item.image)
  .map(item => {
    const filename = new URL(item.image).pathname.split('/').pop()
      .replace(/^UI_AvatarIcon_(?:Side_)?/i, '').replace(/\.[^.]+$/, '');
    return normalizeIconKey(filename);
  }));
const currentBannerCharacterKeys = [
  ...Array.from(bannersHtml.matchAll(/data-banner-character-icon="([^"]+)"/g), match => match[1]),
  ...Array.from(bannersHtml.matchAll(/data-banner-character-icons="([^"]+)"/g), match => match[1].split(',').map(value => value.trim())).flat()
];
for (const key of currentBannerCharacterKeys) {
  assert.ok(iconKeys.has(normalizeIconKey(key)), 'Missing canonical character icon for current banner character: ' + key);
}

assert.equal(data.coverage.from, '1.0');
assert.equal(data.coverage.through, '7.3');
assert.equal(data.coverage.includesPermanentWishes, false);
assert.equal(records.length, 311, 'Expected historical event wishes through Version 7.3');
assert.deepEqual(data.counts, { character:194, weapon:109, chronicled:7, lightrace:1 });
assert.equal(new Set(records.map(record => record.id)).size, records.length, 'Banner record IDs must be unique');

const allowedTypes = new Set(['character','weapon','chronicled','lightrace']);
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
for (const record of records) {
  assert.ok(record.id && record.version && Number.isInteger(record.phase), 'Every record needs an ID, version, and phase');
  assert.ok(allowedTypes.has(record.type), 'Unknown wish type: ' + record.type);
  assert.ok(datePattern.test(record.startDate) && datePattern.test(record.endDate), 'Invalid dates in ' + record.id);
  assert.ok(record.startDate <= record.endDate, 'Reversed date range in ' + record.id);
  assert.ok(Array.isArray(record.featured) && record.featured.length, 'Missing featured items in ' + record.id);
  assert.ok(Array.isArray(record.fourStar), 'Missing 4-star list in ' + record.id);
  for (const item of record.featured.concat(record.fourStar)) {
    assert.ok(item.name && item.nameRu, 'Missing localized item name in ' + record.id);
    assert.ok(['character','weapon'].includes(item.kind), 'Invalid item kind in ' + record.id);
    assert.ok([4,5].includes(item.rarity), 'Invalid rarity in ' + record.id);
  }
  if (record.type === 'character') assert.ok(record.featured.every(item => item.kind === 'character'), 'Character wish contains non-character pick: ' + record.id);
  if (record.type === 'weapon') assert.ok(record.featured.every(item => item.kind === 'weapon'), 'Weapon wish contains non-weapon pick: ' + record.id);
  if (record.type === 'chronicled' || record.type === 'lightrace') {
    assert.ok(record.featured.some(item => item.kind === 'character'), 'Special wish needs character picks: ' + record.id);
    assert.ok(record.featured.some(item => item.kind === 'weapon'), 'Special wish needs weapon picks: ' + record.id);
  }
}
const typeCounts = records.reduce((counts, record) => {
  counts[record.type] = (counts[record.type] || 0) + 1;
  return counts;
}, {});
assert.deepEqual(typeCounts, data.counts);

const version73 = records.filter(record => record.version === '7.3');
assert.equal(version73.length, 3, 'Version 7.3 needs two character wishes and one weapon wish');
assert.equal(version73.filter(record => record.type === 'character').length, 2);
assert.equal(version73.filter(record => record.type === 'weapon').length, 1);
const chronicled72 = records.find(record => record.version === '7.2' && record.type === 'chronicled');
assert.ok(chronicled72, 'Version 7.2 Chronicled Wish should be included');
assert.equal(chronicled72.featured.filter(item => item.kind === 'character').length, 5);
assert.equal(chronicled72.featured.filter(item => item.kind === 'weapon').length, 5);
assert.ok(records.some(record => record.version === '6.7' && record.type === 'lightrace'), 'Lightrace Wish should be included');

const requestedBannerCharacters = [
  {name:'Yumemizuki Mizuki',nameRu:'Мидзуки',token:'Mizuki',key:'yumemizuki-mizuki',rarity:5},
  {name:'Lan Yan',nameRu:'Лань Янь',token:'Lanyan',key:'lan-yan',rarity:4},
  {name:'Ororon',nameRu:'Оророн',token:'Olorun',key:'ororon',rarity:4},
  {name:'Lynette',nameRu:'Линетт',token:'Linette',key:'lynette',rarity:4},
  {name:'Yun Jin',nameRu:'Юнь Цзинь',token:'Yunjin',key:'yun-jin',rarity:4},
  {name:'Kirara',nameRu:'Кирара',token:'Momoka',key:'kirara',rarity:4},
  {name:'Thoma',nameRu:'Тома',token:'Tohma',key:'thoma',rarity:4},
  {name:'Yanfei',nameRu:'Янь Фэй',token:'Feiyan',key:'yanfei',rarity:4},
  {name:'Noelle',nameRu:'Ноэлль',token:'Noel',key:'noelle',rarity:4},
  {name:'Amber',nameRu:'Эмбер',token:'Ambor',key:'amber',rarity:4}
];
for (const character of requestedBannerCharacters) {
  const appears = records.some(record => {
    const list = character.rarity === 5 ? record.featured : record.fourStar;
    return list.some(item => item.name === character.name && item.nameRu === character.nameRu &&
      item.kind === 'character' && item.rarity === character.rarity);
  });
  assert.ok(appears, 'Missing requested banner lineup entry: ' + character.name);
  const asset = Object.values(iconCatalog.items || {}).find(item =>
    item.kind === 'character' && item.name === character.nameRu
  );
  assert.ok(asset?.image?.includes('UI_AvatarIcon_' + character.token + '.png') && !asset.image.includes('UI_AvatarIcon_Side_'),
    'Missing canonical image asset for ' + character.name);
  assert.ok(bannerHistorySource.includes("'" + character.key + "':'" + character.token + "'"),
    'Missing historical banner icon token mapping for ' + character.name);
}
assert.ok(records.some(record => record.version === '5.4' && record.type === 'character' &&
  record.featured.some(item => item.name === 'Yumemizuki Mizuki' && item.rarity === 5)),
  'Yumemizuki Mizuki must appear as a limited 5-star in the Version 5.4 character wish.');
assert.equal(records.find(record => record.version === '1.0' && record.phase === 1 && record.type === 'character')?.startDate, '2020-09-28');
assert.ok(records.some(record => record.version === '1.3' && record.phase === 3), 'Version 1.3 third banner phase should be retained');
for (const source of data.sources) assert.ok(source.name && /^https:\/\//.test(source.url), 'Every source needs an HTTPS link');

console.log('Banner history data and current character icons OK: ' + records.length + ' records (' +
  Object.entries(typeCounts).map(([type,count]) => type + ' ' + count).join(', ') + ').');
