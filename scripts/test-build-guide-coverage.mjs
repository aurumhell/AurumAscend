import { readFile } from 'node:fs/promises';

const readJson = async path => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
const readText = path => readFile(new URL(path, import.meta.url), 'utf8');
const failures = [];
const [tier, roles, index, buildsSource, detailSource, tierSource] = await Promise.all([
  readJson('../data/character-tier-list.json'),
  readJson('../data/character-roles-7.3.json'),
  readJson('../data/character-build-index.json'),
  readText('../js/builds.js'),
  readText('../js/character-detail.js'),
  readText('../js/tier-list.js')
]);

const slug = value => String(value || '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const aliases = {
  'raiden shogun':'shogun-raiden', kazuha:'kaedehara-kazuha', ayaka:'kamisato-ayaka',
  ayato:'kamisato-ayato', kokomi:'sangonomiya-kokomi', itto:'arataki-itto',
  heizou:'shikanoin-heizou', kuki:'kuki-shinobu', 'yae miko':'yae-miko',
  'hu tao':'hu-tao', 'yumemizuki mizuki':'yumemizuki-mizuki'
};
const roster = [...new Set((tier.tiers || []).flatMap(group => group.characters || []))];
const profileKeys = new Set(Object.keys(index.characters || {}));
const editorialFallbacks = new Set(['anastasya', 'danica']);
const travelerElements = new Set(['anemo','cryo','dendro','electro','geo','hydro','pyro']);
const missing = roster.map(name => {
  const match=String(name).match(/^Traveler \(([^)]+)\)$/i);
  if(match){
    const element=match[1].toLowerCase();
    return {name,key:'traveler',element};
  }
  return {name,key:aliases[name.toLowerCase()]||slug(name)};
}).filter(character => {
  if(editorialFallbacks.has(character.key))return false;
  if(character.key==='traveler'){
    const variants=index.characters?.traveler?.variants||[];
    return !travelerElements.has(character.element)||
      !variants.some(variant=>String(variant.element||'').toLowerCase()===character.element&&
        Boolean(variant.path)&&Array.isArray(variant.roles)&&variant.roles.length>0);
  }
  return !profileKeys.has(character.key);
});
const roleCount = Object.values(index.characters || {}).reduce((total, entry) => {
  if (Array.isArray(entry.variants)) return total + entry.variants.reduce((count, variant) => count + (variant.roles || []).length, 0);
  return total + (entry.roles || []).length;
}, 0);

if (missing.length) failures.push('Characters without a community guide or editorial fallback: ' + missing.map(x => x.name).join(', '));
if (index.profiles !== profileKeys.size) failures.push('Build index profile count does not match the character map.');
if (index.buildProfiles < index.profiles || index.buildProfiles > roleCount) failures.push('Build index buildProfiles count is outside the profile-to-role-path range.');
if (index.version !== '7.2') failures.push('The external guide repository version changed; review guide metadata before updating this expected value.');
if (index.sourceCheckedAt !== '2026-12-17' || index.sourceLatestChangelogDate !== '2026-12-13') failures.push('Build-source audit dates must be refreshed from the upstream changelog.');
if (tier.version !== '7.3' || tier.updatedAt !== '2026-12-14') failures.push('Tier-list source version/date changed; review the data and source before updating the snapshot.');
if (roles.version !== '7.3' || roles.verifiedAt !== '2026-12-17') failures.push('Role guide version/verification date changed; review the role data.');
for (const key of editorialFallbacks) {
  if (!buildsSource.includes(key + ': {')) failures.push('Missing editorial fallback for ' + key + '.');
}
if (!buildsSource.includes('обновлён 16.12.2026') || !buildsSource.includes('предрелизный справочник')) failures.push('The Anastasya/Danica fallback sources must show their checked dates and pre-release status.');
if (!detailSource.includes('notes.last_updated||meta.last_updated') || !detailSource.includes("toUpperCase()!=='WIP'")) failures.push('Build pages must use per-role update versions and hide unfinished WIP roles.');
if (!detailSource.includes('src/assets/item-assets/weapons/') || !detailSource.includes('src/assets/item-assets/artifacts/')) failures.push('Character builds must use canonical weapon and artifact artwork.');
if (!tierSource.includes('src/assets/character-assets/') || !tierSource.includes('portrait.webp')) failures.push('Tier cards must have a canonical character portrait fallback.');

console.log(JSON.stringify({
  tierVersion: tier.version,
  tierUpdatedAt: tier.updatedAt,
  roleVersion: roles.version,
  rolesVerifiedAt: roles.verifiedAt,
  externalGuideVersion: index.version,
  sourceCheckedAt: index.sourceCheckedAt,
  profiles: index.profiles,
  roleGuides: index.buildProfiles,
  tierRoster: roster.length,
  editorialFallbacks: [...editorialFallbacks],
  missing,
  failures
}, null, 2));

if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
} else {
  console.log('Build-guide coverage and source-version checks passed.');
}
