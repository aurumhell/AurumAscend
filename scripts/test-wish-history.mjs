import assert from 'node:assert/strict';
import Core from '../js/wish-history-core.js';

const archive = [
  {
    type:'character', version:'7.3', phase:1,
    startDate:'2026-12-16', endDate:'2027-01-05',
    featured:[{kind:'character',name:'Anastasya',nameRu:'Анастасия'}]
  },
  {
    type:'character', version:'7.3', phase:1,
    startDate:'2026-12-16', endDate:'2027-01-05',
    featured:[{kind:'character',name:'Danica',nameRu:'Даника'}]
  },
  {
    type:'weapon', version:'7.3', phase:1,
    startDate:'2026-12-16', endDate:'2027-01-05',
    featured:[{kind:'weapon',name:'Silverdawn',nameRu:'Серебряный рассвет'}]
  }
];

const rows = [
  {id:'100',uid:'700000001',gacha_type:'301',time:'2026-12-16 10:00:00',name:'Anastasya',item_type:'Character',rank_type:'5',item_id:'10001'},
  {id:'101',uid:'700000001',gacha_type:'301',time:'2026-12-16 10:01:00',name:'Layla',item_type:'Character',rank_type:'4',item_id:'10002'},
  {id:'102',uid:'700000001',gacha_type:'400',time:'2026-12-16 10:02:00',name:'Danica',item_type:'Character',rank_type:'5',item_id:'10003'},
  {id:'103',uid:'700000001',gacha_type:'302',time:'2026-12-16 10:03:00',name:'Silverdawn',item_type:'Weapon',rank_type:'5',item_id:'20001'},
  {id:'104',uid:'700000001',gacha_type:'200',time:'2026-12-16 10:04:00',name:'Debate Club',item_type:'Weapon',rank_type:'3',item_id:'30001'},
  {id:'105',uid:'700000001',gacha_type:'100',time:'2026-12-16 10:05:00',name:'Cool Steel',item_type:'Weapon',rank_type:'3',item_id:'30002'}
];

const extracted = Core.extractRows({
  info:{uid:'700000001',timezone:1},
  hk4e:[{uid:'700000001',timezone:1,lang:'ru-ru',list:rows}]
});
assert.equal(extracted.uid,'700000001');
assert.equal(extracted.rows.length,6);

const normalized = Core.normalizeRows(extracted.rows,extracted.uid);
assert.equal(normalized.pulls.length,6);
assert.equal(normalized.pulls[0].time,'2026-12-16 10:00:00','Wish timestamp must be preserved verbatim');
assert.equal(Core.poolType('400'),'character','The second character event code shares the character pity pool');
assert.equal(Core.gachaType({gachaType:'400',gacha_type:'301'}),'400',
  'The canonical normalized camelCase banner code must override a stale imported snake_case alias.');
assert.equal(Core.poolType('302'),'weapon');

const legacyDanicaSlot = Core.normalizeRows([{
  id:'777001',uid:'700000001',gacha_type:'301',time:'2026-12-16 10:02:00',
  name:'Danica',item_type:'Character',rank_type:'5',item_id:'10000147'
}],'700000001').pulls;
Core.reclassifyFeaturedEventCharacters(legacyDanicaSlot,archive);
assert.equal(legacyDanicaSlot[0].gachaType,'400',
  'The dated banner archive must restore Danica to the second simultaneous character banner.');
assert.equal(legacyDanicaSlot[0].gacha_type,'400',
  'Archive-based slot repair must synchronize canonical and snake_case banner fields.');

const summary = Core.summarize(rows,archive);
assert.equal(summary.total,6);
assert.equal(summary.five,3);
assert.equal(summary.four,1);
assert.equal(summary.pools.character.pulls,3,'Codes 301 and 400 must be one combined pity pool');
assert.equal(summary.pools.character.five,2);
assert.equal(summary.pools.character.current5Pity,0);
assert.equal(summary.pools.character.current4Pity,0,'A 5-star also resets the 4-star pity counter');
assert.equal(summary.pools.character.current5PityPartial,false);
assert.equal(summary.pools.character.featured,2);
assert.equal(summary.featured,3);
assert.equal(summary.pools.weapon.five,1);
assert.equal(summary.pools.standard.pulls,1);
assert.equal(summary.pools.beginner.pulls,1);

// A 5-star limited character can occasionally arrive with the standard pool code.
// The dated event lineup must override that incorrect source pool for pity and UP status.
const wronglyClassifiedEventPulls = Core.summarize([
  {id:'201',uid:'700000001',gacha_type:'200',time:'2026-12-20 12:00:00',
    name:'Danica',item_type:'Character',rank_type:'5',item_id:'10000147'},
  {id:'202',uid:'700000001',gacha_type:'200',time:'2026-12-20 12:01:00',
    name:'Anastasya',item_type:'Character',rank_type:'5',item_id:'10000149'},
  {id:'203',uid:'700000001',gacha_type:'200',time:'2026-12-20 12:02:00',
    name:'Qiqi',item_type:'Character',rank_type:'5',item_id:'10000035'}
],archive);
assert.equal(wronglyClassifiedEventPulls.pools.character.pulls,2,
  'Danica and Anastasya must be corrected to the active character event pool by their banner lineup.');
assert.equal(wronglyClassifiedEventPulls.pools.standard.pulls,1,
  'A real standard character outside the event lineup must remain in the standard pool.');
assert.equal(wronglyClassifiedEventPulls.pulls.find(p=>p.name==='Danica').gachaType,'400',
  'Danica belongs to the second simultaneous character event banner.');
assert.equal(wronglyClassifiedEventPulls.pulls.find(p=>p.name==='Danica').featuredStatus,'featured',
  'Danica must be recognised as the featured character rather than a standard 5-star.');
assert.equal(wronglyClassifiedEventPulls.pulls.find(p=>p.name==='Anastasya').gachaType,'301');
assert.equal(wronglyClassifiedEventPulls.pulls.find(p=>p.name==='Anastasya').featuredStatus,'featured');

// The 50/50 check must accept either of the simultaneous limited characters even
// when the API reports the opposite event wish code for that record.
const crossBannerStatus = Core.summarize([
  {id:'301',uid:'700000001',gacha_type:'301',time:'2026-12-20 12:00:00',
    name:'Danica',item_type:'Character',rank_type:'5',item_id:'10000147'},
  {id:'302',uid:'700000001',gacha_type:'400',time:'2026-12-20 12:01:00',
    name:'Anastasya',item_type:'Character',rank_type:'5',item_id:'10000149'},
  {id:'303',uid:'700000001',gacha_type:'301',time:'2026-12-20 12:02:00',
    name:'Qiqi',item_type:'Character',rank_type:'5',item_id:'10000035'}
],archive);
assert.deepEqual(crossBannerStatus.pulls.map(p=>p.featuredStatus),
  ['featured','featured','off-banner'],
  'Both simultaneous event characters are UP regardless of 301/400 code; standard characters remain off-banner.');

// An event 5-star with a name the archive cannot match (for example, an
// untranslated/alternate-language name) must not be mistaken for a standard loss.
const unrecognisedLimitedName = Core.summarize([
  {id:'304',uid:'700000001',gacha_type:'301',time:'2026-12-20 12:05:00',
    name:'未知角色',item_type:'Character',rank_type:'5',item_id:'10000999'}
],archive);
assert.equal(unrecognisedLimitedName.pulls[0].featuredStatus,'featured',
  'An unrecognised non-standard 5-star character on an event wish must not be counted as a 50/50 loss.');

const unknownNonCharacter = Core.summarize([
  {id:'305',uid:'700000001',gacha_type:'301',time:'2026-12-20 12:06:00',
    name:'Unknown item',item_type:'Weapon',rank_type:'5',item_id:'20000999'}
],archive);
assert.equal(unknownNonCharacter.pulls[0].featuredStatus,'unknown',
  'An incorrectly typed non-character item must not be assigned a character 50/50 result.');

 // Historical limited 5-stars in a character-event record cannot be off-banner.
 // This fallback covers one-day timestamp shifts and date gaps in the banner archive.
 const fallbackArchive = archive.concat([
   {
     type:'character', version:'5.3', phase:1,
     startDate:'2025-01-01', endDate:'2025-01-21',
     featured:[{kind:'character',name:'Mavuika',nameRu:'Мавуика'}]
   },
   {
     type:'character', version:'5.3', phase:1,
     startDate:'2025-01-01', endDate:'2025-01-21',
     featured:[{kind:'character',name:'Citlali',nameRu:'Ситлали'}]
   },
   {
     type:'character', version:'5.4', phase:1,
     startDate:'2025-02-12', endDate:'2025-03-04',
     featured:[{kind:'character',name:'Yumemizuki Mizuki',nameRu:'Мидзуки'}]
   },
   {
     type:'character', version:'1.3', phase:2,
     startDate:'2021-02-17', endDate:'2021-03-02',
     featured:[{kind:'character',name:'Keqing',nameRu:'Кэ Цин'}]
   }
 ]);
 const legacyLimitedStatus = Core.summarize([
   // Keqing's own historical limited banner is still a win.
   {id:'407',uid:'700000001',gacha_type:'301',time:'2021-02-20 12:00:00',
     name:'Keqing',item_type:'Character',rank_type:'5',item_id:'10000042'},
   {id:'401',uid:'700000001',gacha_type:'301',time:'2026-12-20 12:00:00',
     name:'Mavuika',item_type:'Character',rank_type:'5',item_id:'10000106'},
   {id:'402',uid:'700000001',gacha_type:'400',time:'2026-12-20 12:01:00',
     name:'Citlali',item_type:'Character',rank_type:'5',item_id:'10000107'},
   {id:'403',uid:'700000001',gacha_type:'301',time:'2026-12-20 12:02:00',
     name:'Yumemizuki Mizuki',item_type:'Character',rank_type:'5',item_id:'10000109'},
   {id:'404',uid:'700000001',gacha_type:'301',time:'2026-12-15 23:59:00',
     name:'Danica',item_type:'Character',rank_type:'5',item_id:'10000147'},
   {id:'405',uid:'700000001',gacha_type:'301',time:'2026-12-20 12:03:00',
     name:'Keqing',item_type:'Character',rank_type:'5',item_id:'10000042'},
   {id:'406',uid:'700000001',gacha_type:'301',time:'2026-12-20 12:04:00',
     name:'Qiqi',item_type:'Character',rank_type:'5',item_id:'10000035'}
 ],fallbackArchive);
 assert.deepEqual(legacyLimitedStatus.pulls.map(p=>p.featuredStatus),
   ['featured','featured','featured','featured','off-banner','off-banner','off-banner'],
   'Limited event characters must not be shown as losses; standard 5-stars remain losses except during their own active banner.');
 
 // Mizuki was limited on her own Version 5.4 banner, then entered the standard pool
 // from Version 5.5 onward. The active 5.4 banner takes priority over her standard ID.
 const mizukiDebutBanner = Core.summarize([
   {id:'408',uid:'700000001',gacha_type:'301',time:'2025-02-20 12:00:00',
     name:'Yumemizuki Mizuki',item_type:'Character',rank_type:'5',item_id:'10000109'}
 ],fallbackArchive);
 assert.equal(mizukiDebutBanner.pulls[0].featuredStatus,'featured',
   'Mizuki is featured on her own Version 5.4 character banner.');

 const mizukiAfter54 = Core.summarize([
   {id:'409',uid:'700000001',gacha_type:'301',time:'2026-12-20 12:00:00',
     name:'Yumemizuki Mizuki',item_type:'Character',rank_type:'5',item_id:'10000109'}
 ],fallbackArchive);
 assert.equal(mizukiAfter54.pulls[0].featuredStatus,'off-banner',
   'Mizuki must be treated as a standard character on character-event wishes after Version 5.4.');

 // Lightrace Wish shares the Chronicled Wish pity pool; Mizuki remains an eligible
 // Lightrace item rather than being pulled into the ordinary character-event group.
 const mizukiLightrace = Core.summarize([
   {id:'410',uid:'700000001',gacha_type:'500',time:'2026-07-10 12:00:00',
     name:'Yumemizuki Mizuki',item_type:'Character',rank_type:'5',item_id:'10000109'}
 ],fallbackArchive);
 assert.equal(mizukiLightrace.pulls[0].poolType,'chronicled',
   'Mizuki on Lightrace Wish must use the shared Chronicled/Lightrace pity pool.');
 assert.equal(mizukiLightrace.pulls[0].featuredStatus,'unknown',
   'Lightrace Wish must not be interpreted as a character-event 50/50.');
 assert.equal(mizukiLightrace.fiveStarDrops.chronicled.length,1);




const normalizedSummary = summary.pulls;
const firstCharacterFive = normalizedSummary.find(p=>p.id==='100');
const secondCharacterFive = normalizedSummary.find(p=>p.id==='102');
assert.equal(firstCharacterFive.pity5,1);
assert.equal(firstCharacterFive.pity5Partial,true,'The first 5-star in a truncated history must be marked approximate');
assert.equal(secondCharacterFive.pity5,2,'Pity carries between gacha_type 301 and 400');
assert.equal(secondCharacterFive.pity5Partial,false,'Pity after a known 5-star anchor is exact');
assert.equal(secondCharacterFive.featuredStatus,'featured');

const deduped = Core.mergeRows(rows,rows,'700000001');
assert.equal(deduped.length,rows.length,'Merging the same API page twice must not duplicate wishes');
assert.equal(Core.recordKey(rows[0],'700000001'),Core.recordKey(rows[0],'700000001'));

const exportData = Core.exportUigf(rows,'700000001',1,'ru-ru');
assert.equal(exportData.info.version,'v4.2');
assert.equal(exportData.hk4e[0].uid,'700000001');
assert.equal(exportData.hk4e[0].list[2].gacha_type,'400');
assert.equal(exportData.hk4e[0].list[2].uigf_gacha_type,'301','400 must map to the shared character-pool UIGF type');
assert.equal(exportData.hk4e[0].list[2].time,'2026-12-16 10:02:00');


const paimonExport = {
  'main-wish-uid':'700000001',
  'main-wish-counter-character-event': {
    pulls:[
      {id:'furina',time:'2026-12-16 10:00:00',type:'character',pity:75},
      {id:'furina',time:'2026-12-16 10:00:00',type:'character',pity:74},
      {id:'neuvillette',time:'2026-12-16 10:01:00',type:'character',pity:12,code:'400'}
    ]
  },
  'main-wish-counter-weapon-event': {
    pulls:[{id:'wolfs_gravestone',time:'2026-12-16 10:02:00',type:'weapon',pity:55}]
  },
  'alt-wish-uid':'800000002',
  'alt-wish-counter-standard': {
    pulls:[{id:'lost_prayer_to_the_sacred_winds',time:'2026-12-16 11:00:00',type:'weapon',pity:20}]
  }
};
const paimonAccounts = Core.extractPaimonAccounts(paimonExport);
assert.equal(paimonAccounts.length,2,'A Paimon export with multiple UIDs must expose both accounts.');
assert.equal(paimonAccounts[0].uid,'700000001');
assert.equal(paimonAccounts[0].total,4);
assert.equal(paimonAccounts[1].uid,'800000002');
assert.equal(paimonAccounts[1].total,1);

const paimonCharacterCatalog = Core.parsePaimonCatalog(`export const characters = {
  furina: {
    id: 'furina',
    name: 'Furina',
    rarity: 5,
    weapon: weapons.sword,
  },
  mavuika: {
    id: 'mavuika',
    name: 'Mavuika',
    rarity: 5,
    weapon: weapons.claymore,
  },
  anastasya: {
    id: 'anastasya',
    name: 'Anastasya',
    rarity: 5,
    weapon: weapons.sword,
  },
};`,'characters');
const paimonWeaponCatalog = Core.parsePaimonCatalog(`export const weaponList = {
  wolfs_gravestone: {
    name: "Wolf's Gravestone",
    id: 'wolfs_gravestone',
    rarity: 5,
    atk: 46,
  },
};`,'weapons');
assert.equal(paimonCharacterCatalog.mavuika.rarity,5,
  'The Paimon character catalog parser must read rarity from the actual characters.js module.');
assert.equal(paimonWeaponCatalog.wolfs_gravestone.rarity,5,
  'The Paimon weapon catalog parser must read rarity from the actual weaponList.js module.');
const paimonLookups = {
  characters:paimonCharacterCatalog,
  weapons:{
    ...paimonWeaponCatalog,
    lost_prayer_to_the_sacred_winds:{id:'lost_prayer_to_the_sacred_winds',name:'Lost Prayer to the Sacred Winds',rarity:5}
  },
  itemIds:{
    furina:'10000089',
    wolfsgravestone:'12502',
    neuvillette:'10000087',
    lostprayertothesacredwinds:'14502'
  },
  itemAssets:{
    '10000089':{kind:'character',rarity:5,name:'Фурина'},
    '10000087':{kind:'character',rarity:5,name:'Нёвиллет'},
    '12502':{kind:'weapon',rarity:5,name:'Волчья погибель'},
    '14502':{kind:'weapon',rarity:5,name:'Молитва святым ветрам'}
  }
};
const paimonAccount = Core.normalizePaimonAccount(paimonExport,paimonAccounts[0],paimonLookups);
assert.equal(paimonAccount.uid,'700000001');
assert.equal(paimonAccount.rows.length,4);
assert.equal(paimonAccount.rows[0].gacha_type,'301');
assert.equal(paimonAccount.rows[0].name,'Furina');
assert.equal(paimonAccount.rows[0].rank_type,'5');
assert.equal(paimonAccount.rows[0].item_id,'10000089');
assert.equal(paimonAccount.rows[2].gacha_type,'400',
  'Paimon imports must preserve per-pull code 400 even though its shared character wish counter is stored in the 301 group.');
assert.equal(paimonAccount.rows[2].name,'Нёвиллет','The local wish asset catalog should resolve a Paimon slug even when the Paimon dictionary lacks the character.');
assert.equal(paimonAccount.rows[2].rank_type,'5','The local wish asset catalog should supply the character rarity.');
assert.equal(paimonAccount.rows[2].item_id,'10000087');

// A character that is absent from the UIGF item-ID dictionary must still be
// marked 5-star from Paimon's real characters.js catalog, otherwise the pity
// counter can drift above the game's 90-pull hard limit.
const paimonWithNoUigfItemId = Core.normalizePaimonAccount({
  'main-wish-uid':'700000001',
  'main-wish-counter-character-event':{
    pulls:[
      {id:'mavuika',time:'2026-12-16 10:03:00',type:'character',code:'400',pity:67},
      {id:'anastasya',time:'2026-12-16 10:04:00',type:'character',code:'400',pity:1}
    ]
  }
},paimonAccounts[0],{
  characters:paimonCharacterCatalog,weapons:{},itemIds:{},
  itemAssets:{
    '10000106':{kind:'character',rarity:5,name:'Мавуика',image:'https://enka.network/ui/UI_AvatarIcon_Mavuika.png'},
    '10000149':{kind:'character',rarity:5,name:'Анастасия',image:'https://enka.network/ui/UI_AvatarIcon_Anastasya.png'}
  }
});
assert.deepEqual(paimonWithNoUigfItemId.rows.map(row=>row.rank_type),['5','5'],
  'Missing item-ID translations must not remove rarity when Paimon metadata already knows the character.');
assert.deepEqual(paimonWithNoUigfItemId.rows.map(row=>row.gacha_type),['400','400']);
assert.deepEqual(paimonWithNoUigfItemId.rows.map(row=>row.item_id),['10000106','10000149'],
  'Paimon item keys must resolve to current game IDs through local avatar icon assets even without UIGF dictionary entries.');
// If an incomplete local import contains over 90 rows between two known
// five-stars, use the stored authoritative Paimon pity rather than display an
// impossible reconstructed number.
const partialHistoryWithPaimonPity = Core.summarize([
  {uid:'700000001',gacha_type:'301',time:'2026-12-16 10:00:00',
    name:'Keqing',item_type:'Character',rank_type:'5',item_id:'10000042'},
  ...Array.from({length:128},(_,index)=>({
    uid:'700000001',gacha_type:'301',
    time:new Date(Date.UTC(2026,11,16,10,1,index)).toISOString().replace('T',' ').slice(0,19),
    name:'Оружие '+index,item_type:'Weapon',rank_type:'3'
  })),
  {uid:'700000001',gacha_type:'400',time:'2026-12-16 10:04:00',
    name:'Mavuika',item_type:'Character',rank_type:'5',item_id:'10000106',
    source_item_key:'mavuika',pity:'67'}
]);
assert.equal(partialHistoryWithPaimonPity.pulls.at(-1).pity5,67,
  'Paimon-provided pity must override an impossible reconstructed interval in incomplete merged history.');
assert.equal(partialHistoryWithPaimonPity.pulls.at(-1).pity5Partial,false,
  'A valid source pity is an exact interval even when the local history is partial.');
assert.ok(partialHistoryWithPaimonPity.pulls.at(-1).pity5<=90,
  'The five-star summary must not display an impossible Paimon pity above hard pity.');

const historyWithoutPaimonAnchor = Core.summarize([
  ...Array.from({length:104},(_,index)=>({
    uid:'700000001',gacha_type:'301',
    time:new Date(Date.UTC(2026,11,16,10,0,index)).toISOString().replace('T',' ').slice(0,19),
    name:'Обычное оружие '+index,item_type:'Weapon',rank_type:'3'
  })),
  {uid:'700000001',gacha_type:'301',time:'2026-12-16 10:02:00',
    name:'Mavuika',item_type:'Character',rank_type:'5',item_id:'10000106'}
]);
assert.equal(historyWithoutPaimonAnchor.pulls.at(-1).pity5,null,
  'When history is incomplete and no authoritative Paimon pity is available, never display an impossible number above hard pity.');
assert.equal(historyWithoutPaimonAnchor.pulls.at(-1).pity5Partial,true,
  'An interval beyond hard pity without source data must be marked partial/unreliable.');

const hardPityRegression = Core.summarize([
  paimonWithNoUigfItemId.rows[0],
  ...Array.from({length:89},(_,index)=>({
    uid:'700000001',gacha_type:'400',
    time:new Date(Date.UTC(2026,11,16,10,3,1+index)).toISOString().replace('T',' ').slice(0,19),
    name:'Тестовое оружие '+index,item_type:'Weapon',rank_type:'3'
  })),
  {...paimonWithNoUigfItemId.rows[1],time:'2026-12-16 10:05:00'}
]);
assert.equal(hardPityRegression.five,2,
  'Paimon catalog rarity must ensure both 5-star pulls reset the character pity counter.');
assert.equal(hardPityRegression.pulls.at(-1).pity5,90,
  'Correct Paimon rarity metadata must prevent a false 91+ pity interval.');
assert.ok(hardPityRegression.pulls.every(pull=>pull.pity5 == null || pull.pity5 <= 90),
  'No correctly imported limited character-pool pity value may exceed the 90-pull hard pity.');
assert.equal(paimonAccount.rows[3].gacha_type,'302');
assert.equal(paimonAccount.rows[3].name,"Wolf's Gravestone");
assert.equal(paimonAccount.rows[3].item_id,'12502');

const existingPaimonMatch = [{
  id:'900001', uid:'700000001', gacha_type:'301',
  time:'2026-12-16 10:00:00', name:'Furina',
  item_type:'Character', rank_type:'5', item_id:'10000089'
}];

const normalizedPaimonRows = Core.normalizeRows(paimonAccount.rows,'700000001');
assert.equal(normalizedPaimonRows.pulls.length,4);
assert.equal(normalizedPaimonRows.pulls[0].pity,'75',
  'The normalizer must retain Paimon pity metadata because it distinguishes two same-second pulls.');
const mergedAfterRealImportPath = Core.mergeRows(existingPaimonMatch,normalizedPaimonRows.pulls,'700000001');
assert.equal(mergedAfterRealImportPath.length,4,
  'The actual import pipeline (Paimon conversion followed by row normalization) must retain distinct same-second pulls.');
assert.deepEqual(
  mergedAfterRealImportPath.filter(row=>row.name==='Furina').map(row=>row.pity).sort(),
  ['74','75'],
  'Both same-second Furina pulls must preserve their distinct pity positions.'
);
const paimonPitySummary = Core.summarize(mergedAfterRealImportPath);
assert.deepEqual(
  paimonPitySummary.pulls.filter(row=>row.name==='Furina').map(row=>row.pity5).sort((a,b)=>a-b),
  [74,75],
  'The five-star summary must display each authoritative Paimon pity value, including two distinct same-second wishes.'
);
const enrichedThenApiRefresh = Core.mergeRows(mergedAfterRealImportPath,[
  {id:'900001',uid:'700000001',gacha_type:'301',time:'2026-12-16 10:00:00',
   name:'Furina',item_type:'Character',rank_type:'5',item_id:'10000089',pity:''}
],'700000001');
assert.deepEqual(
  enrichedThenApiRefresh.filter(row=>row.name==='Furina').map(row=>row.pity).sort(),
  ['74','75'],
  'A later source without pity metadata must not erase the existing pity positions.'
);
const noUidImport = Core.mergeRows([],[
  {gacha_type:'301',time:'2026-12-16 10:00:00',name:'Furina',rank_type:'5'},
  {gacha_type:'301',time:'2026-12-16 10:00:00',name:'Furina',rank_type:'5'}
],'');
assert.equal(noUidImport.length,1,
  'Re-importing the same UID-less CSV/Excel row must be idempotent inside the unscoped profile.');

const mergedPaimon = Core.mergeRows(existingPaimonMatch,paimonAccount.rows,'700000001');
assert.equal(mergedPaimon.length,4,'Paimon entries without record IDs should deduplicate against an existing API wish with the same UID, type, time and name.');
assert.equal(mergedPaimon.find(row=>row.name==='Furina').id,'900001','The existing API record ID should be retained when merging a Paimon record.');
assert.equal(mergedPaimon.filter(row=>row.name==='Furina').length,2,'Distinct Paimon pulls at the same timestamp must not be collapsed when their pity values differ.');

// A pre-fix Paimon import could store banner-II pulls as 301 even though
// the original Paimon pull.code was 400. A matching HoYoverse row must repair it.
const legacyPaimonBannerTwo = Core.normalizeRows([{
  id:'',uid:'700000001',gacha_type:'301',time:'2026-12-16 10:09:00',
  name:'Neuvillette',item_type:'Character',rank_type:'5',item_id:'10000087',
  source_item_key:'neuvillette',pity:'12'
}],'700000001').pulls;
const hoyoBannerTwo = Core.normalizeRows([{
  id:'555000',uid:'700000001',gacha_type:'400',time:'2026-12-16 10:09:00',
  name:'Нёвиллет',item_type:'Character',rank_type:'5',item_id:'10000087'
}],'700000001').pulls;
const repairedLegacyBannerTwo = Core.mergeRows(legacyPaimonBannerTwo,hoyoBannerTwo,'700000001');
assert.equal(repairedLegacyBannerTwo.length,1,
  'An old Paimon 301 row with source_item_key must deduplicate against the matching HoYoverse 400 row.');
assert.equal(repairedLegacyBannerTwo[0].gachaType,'400',
  'When repairing an old Paimon row, preserve the authoritative HoYoverse banner code.');
assert.equal(repairedLegacyBannerTwo[0].id,'555000',
  'The repaired merged wish must retain its HoYoverse record ID.');

// A legacy Paimon row may retain a helper wish_id while the real HoYoverse id
// is still blank. HoYoverse has no pity field, so the Paimon pity must enrich it.
const legacyHelperIdRow = {
  id:'',wish_id:'legacy-paimon-row',uid:'700000001',
  gachaType:'301',time:'2026-12-16 10:12:00',name:'Мавуика',
  itemType:'character',rarity:5,itemId:'10000106',sourceItemKey:'mavuika',pity:'67'
};
const hoyoNoPityRow = {
  id:'555200',uid:'700000001',gacha_type:'400',time:'2026-12-16 10:12:00',
  name:'Мавуика',item_type:'Character',rank_type:'5',item_id:'10000106'
};
const helperIdRepair = Core.mergeRows([hoyoNoPityRow],[legacyHelperIdRow],'700000001');
assert.equal(helperIdRepair.length,1,
  'A Paimon helper ID must not prevent a same-time cross-banner duplicate from being merged when HoYoverse omits pity.');
assert.equal(helperIdRepair[0].id,'555200',
  'The official numeric HoYoverse ID must take precedence over a helper wish_id.');
assert.equal(helperIdRepair[0].gachaType,'400',
  'The official HoYoverse banner slot must remain authoritative after merging.');
assert.equal(helperIdRepair[0].pity,'67',
  'The Paimon pity position must be retained when HoYoverse omits pity.');
const stalePaimonSnapshot = {
  id:'legacy-paimon-row',wish_id:'legacy-paimon-row',uid:'700000001',
  gachaType:'301',time:'2026-12-16 10:12:00',name:'Mavuika',
  itemType:'character',pity:'67'
};
const repairedPaimonSnapshot = {
  ...stalePaimonSnapshot,gachaType:'400',gacha_type:'400',
  sourceItemKey:'mavuika',itemId:'10000106',rarity:5
};
const mergedSnapshots = Core.mergeRows([stalePaimonSnapshot],[repairedPaimonSnapshot],'700000001');
assert.equal(mergedSnapshots.length,1,
  'The original and repaired IndexedDB snapshots with the same wish ID must consolidate.');
assert.equal(mergedSnapshots[0].gachaType,'400',
  'The repaired banner code must replace the stale code on the same wish ID.');
assert.equal(mergedSnapshots[0].itemId,'10000106');
assert.equal(mergedSnapshots[0].id,'',
  'A helper wish_id must not be promoted into the official HoYoverse id field.');
assert.equal(mergedSnapshots[0].wish_id,'legacy-paimon-row',
  'The Paimon helper ID must remain available for idempotent imports.');
const formerlyPromotedHelper = {
  id:'legacy-paimon-row',wish_id:'legacy-paimon-row',uid:'700000001',
  gachaType:'301',time:'2026-12-16 10:12:00',name:'Mavuika',
  sourceItemKey:'mavuika',itemId:'10000106',rarity:5,pity:'67',
  raw:{uid:'700000001',gacha_type:'301',time:'2026-12-16 10:12:00',
    name:'Mavuika',rank_type:'5',item_id:'10000106',pity:'67',source_item_key:'mavuika'}
};
assert.equal(Core.officialRecordId(formerlyPromotedHelper),'',
  'A non-numeric Paimon helper key already copied into id must still be recognized as non-official.');
assert.equal(Core.officialRecordId({...formerlyPromotedHelper,id:'555300',raw:{...formerlyPromotedHelper.raw,id:'555300'}}),'555300',
  'A real numeric HoYoverse record ID must remain official even when Paimon metadata is present.');

const stalePaimonWithoutItemId = {
  id:'legacy-paimon-row',wish_id:'legacy-paimon-row',uid:'700000001',
  gachaType:'301',time:'2026-12-16 10:02:00',name:'Danica',
  itemType:'character',pity:'15'
};
const officialHoyoWithHelperAlias = {
  id:'100003',wish_id:'legacy-paimon-row',uid:'700000001',
  gacha_type:'400',time:'2026-12-16 10:02:00',name:'Danica',
  item_type:'Character',rank_type:'5',item_id:'10000147'
};
const mergedThroughHelperId = Core.mergeRows(
  [stalePaimonWithoutItemId],[officialHoyoWithHelperAlias],'700000001'
);
assert.equal(mergedThroughHelperId.length,1,
  'A stale Paimon snapshot without item_id must merge with its official Hoyo row through the shared wish_id.');
assert.equal(mergedThroughHelperId[0].id,'100003',
  'The shared helper ID must never replace the official HoYoverse ID.');
assert.equal(mergedThroughHelperId[0].itemId || mergedThroughHelperId[0].item_id,'10000147');
assert.equal(mergedThroughHelperId[0].gachaType || mergedThroughHelperId[0].gacha_type,'400');
assert.equal(mergedThroughHelperId[0].pity,'15');


const legacyWithoutPaimonMarker = Core.normalizeRows([{
  uid:'700000001',gacha_type:'301',time:'2026-12-16 10:12:00',
  name:'Mavuika',item_type:'Character',rank_type:'',item_id:'10000106',pity:'67'
}],'700000001').pulls;
const hoyo400ForLegacy = Core.normalizeRows([{
  id:'555200',uid:'700000001',gacha_type:'400',time:'2026-12-16 10:12:00',
  name:'Мавуика',item_type:'Character',rank_type:'5',item_id:'10000106'
}],'700000001').pulls;
const migratedNoMarker = Core.mergeRows(legacyWithoutPaimonMarker,hoyo400ForLegacy,'700000001');
assert.equal(migratedNoMarker.length,1,
  'Legacy Paimon rows without source_item_key must still reconcile using their empty HoYoverse ID, pity marker and item ID.');
assert.equal(migratedNoMarker[0].id,'555200');
assert.equal(migratedNoMarker[0].gachaType,'400');

// IndexedDB performs a merge against the old stored snapshot as well. If the
// old Paimon row has no item ID, a second merge pass must now reconcile it via
// the shared Paimon source key copied onto the enriched HoYoverse row.
const oldPaimonWithoutItemId = Core.normalizeRows([{
  uid:'700000001',gacha_type:'301',time:'2026-12-16 10:09:00',
  name:'Neuvillette',item_type:'Character',rank_type:'',item_id:'',
  source_item_key:'neuvillette',pity:'12'
}],'700000001').pulls;
const enrichedHoyoRecord = {
  ...hoyoBannerTwo[0],
  sourceItemKey:'neuvillette'
};
const firstIndexedDbMerge = Core.mergeRows(
  hoyoBannerTwo.concat(oldPaimonWithoutItemId),
  [enrichedHoyoRecord],
  '700000001'
);
assert.equal(firstIndexedDbMerge.length,2,
  'The first atomic database merge keeps the old ID-less Paimon row until its metadata has been enriched.');
const secondIndexedDbMerge = Core.mergeRows([],firstIndexedDbMerge,'700000001');
assert.equal(secondIndexedDbMerge.length,1,
  'The second merge pass must reconcile the old row once its shared Paimon source key is available.');
assert.equal(secondIndexedDbMerge[0].id,'555000');
assert.equal(secondIndexedDbMerge[0].pity,'12');

const legacySameSecondPaimon = Core.normalizeRows([
  {uid:'700000001',gacha_type:'301',time:'2026-12-16 10:11:00',
   name:'Mavuika',item_type:'Character',rank_type:'5',item_id:'10000106',
   source_item_key:'mavuika',pity:'67'},
  {uid:'700000001',gacha_type:'301',time:'2026-12-16 10:11:00',
   name:'Mavuika',item_type:'Character',rank_type:'5',item_id:'10000106',
   source_item_key:'mavuika',pity:'66'}
],'700000001').pulls;
const hoyoSameSecondBannerTwo = Core.normalizeRows([
  {id:'555101',uid:'700000001',gacha_type:'400',time:'2026-12-16 10:11:00',
   name:'Мавуика',item_type:'Character',rank_type:'5',item_id:'10000106'},
  {id:'555102',uid:'700000001',gacha_type:'400',time:'2026-12-16 10:11:00',
   name:'Мавуика',item_type:'Character',rank_type:'5',item_id:'10000106'}
],'700000001').pulls;
const mergedSameSecondBannerTwo = Core.mergeRows(
  legacySameSecondPaimon,hoyoSameSecondBannerTwo,'700000001'
);
assert.equal(mergedSameSecondBannerTwo.length,2,
  'Reconciling an old Paimon banner-code mismatch must keep two legitimate same-second copies of the same 5-star.');
assert.deepEqual(
  mergedSameSecondBannerTwo.map(row=>row.id).sort(),
  ['555101','555102'],
  'Both same-second HoYoverse record IDs must be preserved while repairing Paimon banner codes.'
);

const crossLanguageApi = [{
  id:'555001',uid:'700000001',gacha_type:'301',time:'2026-12-16 10:10:00',
  name:'Мидзуки',item_type:'Character',rank_type:'5',item_id:'10000109'
}];
const crossLanguagePaimon = [{
  id:'',uid:'700000001',gacha_type:'301',time:'2026-12-16 10:10:00',
  name:'Yumemizuki Mizuki',item_type:'Character',rank_type:'5',item_id:'10000109',pity:'70'
}];
const crossLanguageMerged = Core.mergeRows(crossLanguageApi,crossLanguagePaimon,'700000001');
assert.equal(crossLanguageMerged.length,1,'Russian HoYoverse and English Paimon names must merge by shared item_id.');
assert.equal(crossLanguageMerged[0].id,'555001','Merging an ID-less Paimon pull must preserve the HoYoverse record ID.');

const distinctItemAtSameTime = Core.mergeRows(crossLanguageApi,[{
  uid:'700000001',gacha_type:'301',time:'2026-12-16 10:10:00',
  name:'Мидзуки',item_type:'Character',rank_type:'5',item_id:'10000110',pity:'70'
}],'700000001');
assert.equal(distinctItemAtSameTime.length,2,'Different item IDs must never be merged just because the timestamp and banner match.');

const distinctPityAtSameTime = Core.mergeRows([],[
  {...crossLanguagePaimon[0],pity:'70'},
  {...crossLanguagePaimon[0],pity:'69'}
],'700000001');
assert.equal(distinctPityAtSameTime.length,2,'Two same-item pulls at one timestamp with different pity positions are distinct wishes.');

const dedupedCrossLanguageExport = Core.exportUigf(
  crossLanguageApi.concat(crossLanguagePaimon),'700000001',1,'ru-ru'
);
assert.equal(dedupedCrossLanguageExport.hk4e[0].list.length,1,
  'UIGF export must remove cross-source duplicates before generating record IDs.');

const paimonExportUigf = Core.exportUigf(paimonAccount.rows,'700000001',1,'en-us',paimonLookups.itemIds);
assert.equal(paimonExportUigf.info.version,'v4.2');
assert.equal(paimonExportUigf.hk4e[0].list.length,4);
assert.ok(paimonExportUigf.hk4e[0].list.every(row=>/^\d{1,19}$/.test(row.id)),'Exported UIGF record IDs must be numeric strings.');
assert.equal(new Set(paimonExportUigf.hk4e[0].list.map(row=>row.id)).size,4,'Every generated UIGF record ID must be unique.');
assert.equal(paimonExportUigf.hk4e[0].list[0].item_id,'10000089');
assert.equal(paimonExportUigf.hk4e[0].list[3].gacha_type,'302');

const duplicateIdExport = Core.exportUigf([
  {id:'12345',gacha_type:'301',time:'2026-12-16 10:00:00',name:'Furina',rank_type:'5',item_id:'10000089'},
  {id:'12345',gacha_type:'302',time:'2026-12-16 10:01:00',name:"Wolf's Gravestone",rank_type:'5',item_id:'11501'}
],'700000001');
assert.equal(new Set(duplicateIdExport.hk4e[0].list.map(row=>row.id)).size,2,'Duplicate source record IDs must be replaced with unique UIGF IDs.');

const nativeBackup = {
  format:'AurumAscend-Wish-History',
  schemaVersion:1,
  uid:'700000001',
  pulls:rows
};
const nativeExtracted = Core.extractRows(nativeBackup);
assert.equal(nativeExtracted.uid,'700000001');
assert.equal(nativeExtracted.rows.length,rows.length,'The full AurumAscend JSON backup must be re-importable.');

const importedChineseOrLegacy = Core.normalizeRows([
  {id:'1',gacha_type:'301',time:'2026-12-16 10:00:00',name:'Furina',rank_type:'5'},
  {id:'2',gacha_type:'400',time:'2026-12-16 10:01:00',name:'Danica',rank_type:'5'}
]);
const charSummary = Core.summarize(importedChineseOrLegacy.pulls,archive);
assert.equal(charSummary.pools.character.five,2);
assert.equal(charSummary.pools.character.pulls,2);

const malformed = Core.normalizeRows([
  {id:'x',gacha_type:'301',time:'not a date',name:'Invalid'},
  {id:'y',gacha_type:'301',time:'2026-12-16 10:00:00',name:''}
]);
assert.equal(malformed.pulls.length,0);
assert.equal(malformed.skipped,2);

console.log('Wish history core tests passed: UIGF import/export, shared character pity, reset rules, deduplication, featured matching and partial-window accuracy.');

