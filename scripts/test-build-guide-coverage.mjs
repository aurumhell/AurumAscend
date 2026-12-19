import { readFile } from 'node:fs/promises';

const readJson = async path => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
const readText = path => readFile(new URL(path, import.meta.url), 'utf8');
const failures = [];
const [tier, roles, index, sourceRegistry, buildsSource, customKitsSource, detailSource, tierSource] = await Promise.all([
  readJson('../data/character-tier-list.json'),
  readJson('../data/character-roles-7.3.json'),
  readJson('../data/character-build-index.json'),
  readJson('../data/build-guide-sources-7.3.json'),
  readText('../js/builds.js'),
  readText('../js/custom-character-kits.js'),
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
const sourceAliases = {
  ...aliases,
  'raiden shogun':'shogun-raiden',
  'traveler (anemo)':'traveler-anemo','traveler (cryo)':'traveler-cryo',
  'traveler (dendro)':'traveler-dendro','traveler (electro)':'traveler-electro',
  'traveler (geo)':'traveler-geo','traveler (hydro)':'traveler-hydro',
  'traveler (pyro)':'traveler-pyro'
};
const sourceKey = name => sourceAliases[String(name).toLowerCase()] || slug(name);
const missingSourceEntries = roster.filter(name => !sourceRegistry.characters?.[sourceKey(name)]);
const malformedSourceEntries = Object.entries(sourceRegistry.characters || {}).filter(([,entry]) =>
  !Array.isArray(entry.sources) ||
  !entry.sources.some(source => source.id === 'hoyobuild' && /^https:\/\/hoyobuild\.com\//i.test(source.url || '')) ||
  entry.reviewStatus !== 'external-guides-mapped'
);
const danicaStart = buildsSource.indexOf('danica: {');
const danicaEnd = buildsSource.indexOf('\n    furina: {',danicaStart);
const danicaSource = danicaStart >= 0 && danicaEnd > danicaStart ? buildsSource.slice(danicaStart,danicaEnd) : '';
const danicaSupportStart = danicaSource.indexOf('support:{');
const danicaDpsStart = danicaSource.indexOf('dps:{');
const danicaSourcesStart = danicaSource.indexOf('sources:[');
const danicaSupport = danicaSupportStart >= 0 && danicaDpsStart > danicaSupportStart ? danicaSource.slice(danicaSupportStart,danicaDpsStart) : '';
const danicaDps = danicaDpsStart >= 0 && danicaSourcesStart > danicaDpsStart ? danicaSource.slice(danicaDpsStart,danicaSourcesStart) : '';
const editorialRoleFields = ['weapons:[','artifacts:[','mainStats:[','substats:[','targets:','teams:[','rotation:[','talent:'];
const incompleteDanicaRoles = ['support','dps'].filter((role,index) =>
  !(index===0?danicaSupport:danicaDps) ||
  editorialRoleFields.some(field => !(index===0?danicaSupport:danicaDps).includes(field))
);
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
if (sourceRegistry.gameVersion !== '7.3' || sourceRegistry.verifiedAt !== '2026-12-19') failures.push('The external 7.3 guide-source registry needs a fresh review.');
if (sourceRegistry.characterCount !== Object.keys(sourceRegistry.characters || {}).length || sourceRegistry.characterCount !== roster.length) failures.push('The guide-source registry does not match the full 7.3 character roster.');
if (missingSourceEntries.length) failures.push('Characters without a curated 7.3 source route: ' + missingSourceEntries.join(', '));
if (malformedSourceEntries.length) failures.push('Malformed or missing HoyoBuild guide entries: ' + malformedSourceEntries.map(([key])=>key).join(', '));
if (sourceRegistry.upstreamBuildBaseline?.version !== '7.2') failures.push('The local build baseline must remain explicitly versioned until a newer import is verified.');
if (!sourceRegistry.versionPolicy?.noteRu?.includes('не означает, что каждая внешняя статья обновлена под 7.3')) failures.push('The guide registry must explain per-page version checks.');
if (incompleteDanicaRoles.length) failures.push('Danica must keep complete support and on-field DPS/Cleaner role guides: ' + incompleteDanicaRoles.join(', '));
if (!danicaSupport.includes('3 000–4 000') || !danicaSupport.includes('140–200%')) failures.push('Danica support targets must reflect the current 7.3 guide (combat ATK and ER).');
if (!sourceRegistry.characters?.danica?.verifiedRoles?.includes('Main DPS') || !sourceRegistry.characters?.danica?.verifiedRoles?.includes('Enabler')) failures.push('Danica guide reference must list all source role tags.');
if (!Array.isArray(sourceRegistry.characters?.danica?.buildModes) || sourceRegistry.characters.danica.buildModes.length !== 2) failures.push('Danica must expose Royal Guard and Cleaner build paths in the source registry.');
if (!detailSource.includes('Separate build paths: ') || !detailSource.includes('Отдельные варианты экипировки: ')) failures.push('The UI must distinguish broad role tags from separate gear builds.');
if (!danicaDps.includes('50–60%') || !danicaDps.includes('180%+')) failures.push('Danica Cleaner targets must reflect the current 7.3 guide (CRIT Rate and CRIT DMG).');
if (!danicaSupport.includes('beacon-of-the-reed-sea') || !danicaSupport.includes('forged-by-the-golden-melody')) failures.push('Danica support guide is missing current weapon alternatives from the 7.3 reference.');
if (!danicaSource.includes('hoyobuild.com/en/genshin/characters/danica') || !danicaSource.includes('icy-veins.com/genshin-impact/danica-guide-best-builds')) failures.push('Danica guide sources are missing.');
if (!detailSource.includes("get('data/build-guide-sources-7.3.json')") || !detailSource.includes('renderGuideReferencePanel()')) failures.push('Character profiles do not load and show the curated guide-source registry.');
if (!detailSource.includes("teamHtml+sourcesHtml+renderGuideReferencePanel()") || !detailSource.includes("buildExtras+'</div>'+renderGuideReferencePanel()")) failures.push('Curated guide references must appear on both editorial and community build profiles.');

for (const key of editorialFallbacks) {
  if (!buildsSource.includes(key + ': {')) failures.push('Missing editorial fallback for ' + key + '.');
}
const anastasyaKitStart = customKitsSource.indexOf('anastasya: {');
const anastasyaKitEnd = customKitsSource.indexOf('danica: {', anastasyaKitStart);
const anastasyaKit = anastasyaKitStart >= 0 && anastasyaKitEnd > anastasyaKitStart
  ? customKitsSource.slice(anastasyaKitStart, anastasyaKitEnd) : '';
if (!anastasyaKit.includes('Звёздного вихря повышается на 10%') || anastasyaKit.includes('Звёздного вихря повышается на 15%')) {
  failures.push('Anastasya passive must use the Version 7.3 Stellar Swirl +10% multiplier.');
}
if (!anastasyaKit.includes('повышается на 50% на 30 сек') || !anastasyaKit.includes('наносят 130% исходного урона')) {
  failures.push('Anastasya C2 must use the Version 7.3 +50% reaction CRIT DMG and 130% Honor damage values.');
}
if (!anastasyaKit.includes('«Триумф», нанося 200% исходного урона') || !anastasyaKit.includes('третьей атаки «Рока», нанося 250% исходного урона')) {
  failures.push('Anastasya C6 Love/Honor follow-up multipliers must be 200%/250%.');
}
if (sourceRegistry.characters?.anastasya?.localBuildBaseline !== '7.3' || !sourceRegistry.characters?.anastasya?.verifiedRoles?.includes('Enabler')) {
  failures.push('Anastasya local build baseline and role coverage must be aligned with Version 7.3.');
}
if (!buildsSource.includes('Митя') || !buildsSource.includes('Весна') || !buildsSource.includes('Водяница')) {
  failures.push('Anastasya support teams must include the current Mitya and Vesna 7.3 team archetypes.');
}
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
  guideSourceEntries: sourceRegistry.characterCount,
  missingSourceEntries,
  malformedSourceEntries: malformedSourceEntries.map(([key])=>key),
  danicaRoles: ['support','dps'].filter((role,index)=>!(index===0?danicaSupport:danicaDps).length),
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
