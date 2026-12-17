import { readFile } from 'node:fs/promises';

const readJson = async path => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
const [overall, broadRoles, roleTiers, constellationTiers] = await Promise.all([
  readJson('../data/character-tier-list.json'),
  readJson('../data/character-roles-7.3.json'),
  readJson('../data/character-role-tiers-7.3.json'),
  readJson('../data/character-constellation-tiers-7.3.json')
]);

const failures = [];
const normalize = name => {
  const raw = String(name || '').trim();
  const match = raw.match(/^(?:Traveler \\((Anemo|Cryo|Dendro|Electro|Geo|Hydro|Pyro)\\)|(Anemo|Cryo|Dendro|Electro|Geo|Hydro|Pyro) Traveler|Traveler (Anemo|Cryo|Dendro|Electro|Geo|Hydro|Pyro))$/i);
  if (!match) return raw.toLowerCase();
  return 'traveler (' + (match[1] || match[2] || match[3]).toLowerCase() + ')';
};
const roster = [...new Set((overall.tiers || []).flatMap(group => group.characters || []))];
const roleColumns = ['main-dps', 'sub-dps', 'support'];
const constellationColumns = ['on-field-dps', 'damage-support', 'pure-support-sustain'];
const roleEntries = (roleTiers.tiers || []).flatMap(group => roleColumns.flatMap(role => group.roles?.[role] || []));
const constellationEntries = (constellationTiers.tiers || []).flatMap(group => constellationColumns.flatMap(role => group.roles?.[role] || []));
const roleNames = new Set(roleEntries.map(entry => normalize(typeof entry === 'string' ? entry : entry.name)));
const constellationNames = new Set(constellationEntries.map(entry => normalize(entry.name)));
const missingRole = roster.filter(name => !roleNames.has(normalize(name)));
const missingConstellation = roster.filter(name => !constellationNames.has(normalize(name)));
const uniqueConstellationNames = [...constellationNames];

if (overall.version !== '7.3' || roleTiers.gameVersion !== '7.3' || constellationTiers.gameVersion !== '7.3') {
  failures.push('All tier snapshots must explicitly target Version 7.3.');
}
if (!roleTiers.source?.url?.includes('icy-veins.com')) failures.push('Role tier snapshot must cite Icy Veins.');
if (!constellationTiers.source?.url?.includes('prydwen.gg')) failures.push('Constellation snapshot must cite Prydwen.');
if (!overall.sourceUrl?.includes('genshinlab.com')) failures.push('Overall snapshot must cite GenshinLab.');
if (!Array.isArray(broadRoles.roles?.['main-dps']) || !Array.isArray(broadRoles.roles?.['sub-dps']) || !Array.isArray(broadRoles.roles?.support)) {
  failures.push('Broad character role taxonomy is incomplete.');
}
if (missingRole.length) failures.push('Characters missing role-tier placements: ' + missingRole.join(', '));
if (missingConstellation.length) failures.push('Characters missing constellation-aware placements: ' + missingConstellation.join(', '));
if (!roleTiers.tiers.find(group => group.tier === 'D')?.roles?.['main-dps']?.some(entry =>
  (typeof entry === 'string' ? entry : entry.name) === 'Manekin' && entry.tags?.includes('overworld-only'))) {
  failures.push('Manekin must retain the source D-tier placement and overworld-only restriction tag.');
}
if (uniqueConstellationNames.length !== roster.length) failures.push('Prydwen snapshot character coverage must match the 7.3 overall roster.');
if (!constellationTiers.constellationMeaning?.ru?.includes('не означает') || !constellationTiers.constellationMeaning?.en?.includes('does not mean')) {
  failures.push('Constellation copy must explain that source C levels are not mandatory constellations.');
}
if (constellationTiers.tiers?.length !== 8) failures.push('Prydwen Overall snapshot must include all eight T0–T5 tiers.');

const roleFor = (name, role) => {
  const group = roleTiers.tiers.find(item => item.roles?.[role]?.some(entry => normalize(typeof entry === 'string' ? entry : entry.name) === normalize(name)));
  return group?.tier || null;
};
const constellationFor = (name, role) => {
  const group = constellationTiers.tiers.find(item => item.roles?.[role]?.some(entry => normalize(entry.name) === normalize(name)));
  return group?.roles?.[role]?.find(entry => normalize(entry.name) === normalize(name)) || null;
};
if (roleFor('Danica', 'support') !== 'S+') failures.push('Icy Veins must show Danica as S+ Support.');
if (roleFor('Anastasya', 'main-dps') !== 'S+' || roleFor('Anastasya', 'support') !== 'S+') failures.push('Anastasya must have the two source-listed S+ role placements.');
if (roleFor('Raiden Shogun', 'main-dps') !== 'B' || roleFor('Raiden Shogun', 'sub-dps') !== 'A') failures.push('Raiden role placements must match the Icy Veins 7.3 table.');
const danicaDps = constellationFor('Danica', 'on-field-dps');
const danicaSupport = constellationFor('Danica', 'pure-support-sustain');
if (danicaDps?.constellation !== 0 || danicaSupport?.constellation !== 0) failures.push('Danica must preserve separate C0 Cleaner and C0 support placements.');
const anastasyaDps = constellationFor('Anastasya', 'on-field-dps');
const anastasyaSupport = constellationFor('Anastasya', 'damage-support');
if (anastasyaDps?.constellation !== 0 || anastasyaSupport?.constellation !== 0) failures.push('Anastasya must preserve separate C0 DPS and Damage Support placements.');

const invalidConstellation = constellationEntries.filter(entry =>
  !Number.isInteger(entry.constellation) || entry.constellation < 0 || entry.constellation > 6
);
if (invalidConstellation.length) failures.push('Every Prydwen entry must use a valid C0–C6 baseline.');
for (const [label, snapshot] of [['Icy Veins', roleTiers], ['Prydwen', constellationTiers]]) {
  if (!snapshot.updatedAt || !snapshot.checkedAt || snapshot.checkedAt !== '2026-12-17') failures.push(label + ' source timestamps are missing or stale.');
}
for (const tier of roleTiers.tiers || []) {
  for (const role of roleColumns) if (!Array.isArray(tier.roles?.[role])) failures.push('Missing ' + role + ' list in Icy Veins tier ' + tier.tier + '.');
}
for (const tier of constellationTiers.tiers || []) {
  for (const role of constellationColumns) if (!Array.isArray(tier.roles?.[role])) failures.push('Missing ' + role + ' list in Prydwen tier ' + tier.tier + '.');
}

console.log(JSON.stringify({
  version: overall.version,
  rosterCharacters: roster.length,
  rolePlacements: roleEntries.length,
  roleCharactersCovered: roleNames.size,
  constellationPlacements: constellationEntries.length,
  constellationCharactersCovered: uniqueConstellationNames.length,
  roleTierNames: (roleTiers.tiers || []).map(group => group.tier),
  constellationTierNames: (constellationTiers.tiers || []).map(group => group.tier),
  danica: {icySupportTier: roleFor('Danica', 'support'), prydwenDpsC: danicaDps?.constellation, prydwenSupportC: danicaSupport?.constellation},
  anastasya: {icyDpsTier: roleFor('Anastasya', 'main-dps'), icySupportTier: roleFor('Anastasya', 'support'), prydwenDpsC: anastasyaDps?.constellation, prydwenSupportC: anastasyaSupport?.constellation},
  missingRole,
  missingConstellation,
  failures
}, null, 2));

if (failures.length) {
  console.error(failures.join('\\n'));
  process.exitCode = 1;
} else {
  console.log('Version 7.3 tier data coverage and source checks passed.');
}
