(() => {
'use strict';
const API='https://genshin-api.deve.sh';
const ALT='https://genshin.jmp.blue';
const GAME_DATA='https://raw.githubusercontent.com/theBowja/genshin-db/main/src/data/';
const RAW='https://raw.githubusercontent.com/Genshin-Impact-Helper-Team/genshin-builds/main/';
const GUIDE_REPOSITORY='https://github.com/Genshin-Impact-Helper-Team/genshin-builds';
const params=new URLSearchParams(location.search);
const key=(params.get('name')||'').toLowerCase();
const TRAVELER_ELEMENTS=['Anemo','Cryo','Dendro','Electro','Geo','Hydro','Pyro'];
let selectedTravelerElement=(params.get('element')||(key==='dendro-traveler'?'dendro':key.startsWith('traveler-')&&!['traveler-aether','traveler-lumine'].includes(key)?key.slice(9):'anemo')).toLowerCase();
if(!TRAVELER_ELEMENTS.some(value=>value.toLowerCase()===selectedTravelerElement))selectedTravelerElement='anemo';
let baseCharacter=null,detailAssetCatalog={characters:{},materials:{},weapons:{},characterPlans:{}},detailAssetPromise=null,materialsRequestToken=0,materialsPlanCache=null;
const isTravelerProfile=()=>['traveler','traveler-aether','traveler-lumine','traveler-anemo','traveler-geo','traveler-electro','traveler-dendro','traveler-hydro','traveler-pyro','traveler-cryo','dendro-traveler'].includes(key);
const travelerSide=()=>/lumine|girl|sister/i.test(key)?'lumine':'aether';
function recordRecentCharacterView(){
 const recentKey='aurumascend-character-recent';
 const recentId=isTravelerProfile()?'traveler-'+travelerSide():key;
 if(!recentId)return;
 try{
  const previous=JSON.parse(localStorage.getItem(recentKey)||'[]');
  const rows=Array.isArray(previous)?previous:[];
  const next=[{key:recentId,viewedAt:new Date().toISOString()},...rows.filter(item=>(typeof item==='string'?item:item?.key)!==recentId)].slice(0,8);
  localStorage.setItem(recentKey,JSON.stringify(next));
 }catch{}
}
const travelerDataKey=()=> 'traveler-'+selectedTravelerElement;
const $=s=>document.querySelector(s);
const hero=$('#character-detail-hero'),content=$('#character-detail-content');
const ui={
 ru:{
  back:'Все персонажи',database:'БАЗА ТЕЙВАТА',overview:'Навыки',build:'Сборка',teams:'Отряды',teamCommunityNote:'Проверенные составы есть не для всех персонажей. Ниже — внешние каталоги командных сборок.',teamCommunityGenshinLab:'Каталог отрядов GenshinLab',teamCommunityGameWith:'Командные сборки GameWith',materials:'Материалы',travelerElement:'Стихия Путешественника',materialsTitle:'Материалы для прокачки',materialsCopy:'Расчёт для возвышения с 1 до 90 уровня и прокачки всех трёх талантов до 10 уровня.',materialsLoading:'Рассчитываем материалы…',materialsRetry:'Повторить расчёт',materialsError:'Не удалось получить материалы для этого персонажа.',materialsPartial:'Показана доступная часть расчёта: один или несколько этапов не удалось загрузить.',materialsLevel:'Возвышение и опыт персонажа',materialsTalents:'Прокачка талантов',materialsCommon:'Общие материалы',materialsMora:'Мора',materialsCount:'Видов материалов',materialsTarget:'Цель: уровень 90 · таланты 10/10/10',materialsNoData:'Для этого варианта пока нет подтверждённого расчёта материалов.',
  openBuild:'Перейти к сборке ↓',profile:'ДОСЬЕ ПЕРСОНАЖА',rarity:'Редкость',element:'Стихия',weaponType:'Оружие',region:'Регион',
  overviewEyebrow:'НАБОР СПОСОБНОСТЕЙ',overviewTitle:'Навыки и механики',overviewCopy:'Способности, пассивные таланты и созвездия персонажа.',
  skills:'Боевые навыки',passives:'Пассивные таланты',constellations:'Созвездия',tips:'Практические ориентиры',
  role:'Роль',energy:'Энергия',reactions:'Реакции',roleTip:'Определи, где персонаж наносит основной урон: на поле, из кармана или через усиление команды.',
  energyTip:'Следи за восстановлением энергии: комфортная ротация важнее небольшой прибавки к урону на бумаге.',
  reactionsTip:'Подбирай союзников по элементальным взаимодействиям и длительности навыков.',
  skill:'Навык',skillMissing:'Подробные описания навыков пока не доступны.',passiveEmpty:'Пассивные таланты не указаны в открытой базе.',
  constellationEmpty:'Описание созвездий пока не найдено.',buildEyebrow:'СБОРКА ПЕРСОНАЖА',buildTitle:'Экипировка и характеристики',
  buildCopy:'Варианты оружия, артефакты, параметры и приоритет талантов для выбранной роли.',
  weapon:'Оружие',artifacts:'Артефакты',mainStats:'Главные характеристики',substats:'Приоритет дополнительных характеристик',
  talents:'Приоритет талантов',rotation:'Ротация и стиль игры',teamsTitle:'Рекомендуемые отряды',
  noBuild:'Для этого персонажа пока нет опубликованной проверенной сборки.',
  noBuildCopy:'В профиле доступны игровые характеристики и способности. Сборка появится после публикации проверенных рекомендаций в открытой базе.',
  noTeams:'Подтверждённые составы пока не добавлены.',
  noTeamsCopy:'Собирай команду вокруг роли персонажа: основной источник урона, реакция, усиление и выживаемость.',
  noList:'Для этой роли пока нет отдельного списка.',noStat:'Не указано',team:'ОТРЯД',budget:'ДОСТУПНЫЙ СОСТАВ',
  buildData:'Открытая база сборок',updated:'Обновление данных',backCatalog:'← К каталогу',loadError:'Не удалось загрузить досье персонажа',
  retry:'Вернись в каталог и попробуй открыть страницу ещё раз.',noCharacter:'Персонаж не выбран. Вернись в каталог.',
  characters:'Персонажей',weaponSword:'Одноручный меч',weaponClaymore:'Двуручный меч',weaponPolearm:'Копьё',weaponBow:'Лук',weaponCatalyst:'Катализатор',
  elementPyro:'Пиро',elementHydro:'Гидро',elementElectro:'Электро',elementCryo:'Крио',elementAnemo:'Анемо',elementGeo:'Гео',elementDendro:'Дендро',
  sands:'Часы',goblet:'Кубок',circlet:'Корона',other:'Другое',fourPiece:'4 предмета',piece:'предмета',
  unknown:'Неизвестно',support:'Поддержка',dps:'Основной боец',offfield:'Урон вне поля',loading:'Загружаем данные…',birthday:'День рождения',affiliation:'Организация',ascension:'Характеристика возвышения',constellationName:'Созвездие',chooseOne:'Выбрать один',chooseTwo:'Выбрать два',gameplayTips:'Советы по игре',buildNotes:'Пояснения к сборке',rotationTitle:'Ротация',roleGuideTitle:'Доступные роли персонажа',roleGuideCopy:'Для этого персонажа есть несколько вариантов сборки. Выбери подходящую роль во вкладке «Сборка», а затем подбери союзников под реакцию, усиление и выживаемость.'
 },
 en:{
  back:'All characters',database:'TEYVAT DATABASE',overview:'Abilities',build:'Build',teams:'Teams',teamCommunityNote:'Reviewed team compositions are not available for every character. These external team-build catalogues are provided as a reference.',teamCommunityGenshinLab:'GenshinLab team database',teamCommunityGameWith:'GameWith team builds',materials:'Materials',travelerElement:'Traveler element',materialsTitle:'Upgrade materials',materialsCopy:'Plan for ascending from level 1 to 90 and upgrading all three talents to level 10.',materialsLoading:'Calculating materials…',materialsRetry:'Try again',materialsError:'Could not retrieve upgrade materials for this character.',materialsPartial:'This is a partial calculation: one or more stages could not be loaded.',materialsLevel:'Ascension and character EXP',materialsTalents:'Talent upgrades',materialsCommon:'Other materials',materialsMora:'Mora',materialsCount:'Material types',materialsTarget:'Target: level 90 · talents 10/10/10',materialsNoData:'No verified material plan is available for this variant yet.',
  openBuild:'Open build ↓',profile:'CHARACTER PROFILE',rarity:'Rarity',element:'Element',weaponType:'Weapon',region:'Region',
  overviewEyebrow:'KIT OVERVIEW',overviewTitle:'Abilities and mechanics',overviewCopy:'Combat abilities, passive talents and constellations.',
  skills:'Combat abilities',passives:'Passive talents',constellations:'Constellations',tips:'Gameplay essentials',
  role:'Role',energy:'Energy',reactions:'Reactions',roleTip:'Identify where the character deals most of their damage: on-field, off-field, or through team buffs.',
  energyTip:'Meet Energy Recharge needs first. A reliable rotation is worth more than a small theoretical damage increase.',
  reactionsTip:'Choose teammates based on elemental interactions and ability uptime.',
  skill:'Ability',skillMissing:'Detailed ability descriptions are not available yet.',passiveEmpty:'No passive talents were listed in the public database.',
  constellationEmpty:'Constellation descriptions are not available yet.',buildEyebrow:'CHARACTER BUILD',buildTitle:'Gear and stats',
  buildCopy:'Weapon options, artifact sets, stat priorities and talent investment for each role.',
  weapon:'Weapons',artifacts:'Artifacts',mainStats:'Main stats',substats:'Substat priority',talents:'Talent priority',
  rotation:'Rotation and playstyle',teamsTitle:'Recommended teams',noBuild:'No reviewed build has been published for this character yet.',
  noBuildCopy:'Character stats and abilities are available here. Build recommendations will appear when reviewed data is published to the public database.',
  noTeams:'No verified team compositions have been added yet.',
  noTeamsCopy:'Build around the character’s role: damage source, reaction enabler, team buffer and sustain.',
  noList:'No separate ranking is available for this role.',noStat:'Not specified',team:'TEAM',budget:'BUDGET TEAM',
  buildData:'Public build database',updated:'Data updated',backCatalog:'← Character catalogue',loadError:'Could not load the character profile',
  retry:'Return to the catalogue and try opening this profile again.',noCharacter:'No character selected. Return to the catalogue.',
  characters:'Characters',weaponSword:'Sword',weaponClaymore:'Claymore',weaponPolearm:'Polearm',weaponBow:'Bow',weaponCatalyst:'Catalyst',
  elementPyro:'Pyro',elementHydro:'Hydro',elementElectro:'Electro',elementCryo:'Cryo',elementAnemo:'Anemo',elementGeo:'Geo',elementDendro:'Dendro',
  sands:'Sands',goblet:'Goblet',circlet:'Circlet',other:'Other',fourPiece:'4-piece',piece:'pieces',
  unknown:'Unknown',support:'Support',dps:'On-field DPS',offfield:'Off-field DPS',loading:'Loading data…',birthday:'Birthday',affiliation:'Affiliation',ascension:'Ascension stat',constellationName:'Constellation',chooseOne:'Choose one',chooseTwo:'Choose two',gameplayTips:'Gameplay tips',buildNotes:'Build notes',rotationTitle:'Rotation',roleGuideTitle:'Available character roles',roleGuideCopy:'Build data is available for the roles below. Choose a role in the Build tab, then fill the remaining team slots with reaction enablers, buffers and sustain.'
 }
};
let lang='ru';
try{lang=localStorage.getItem('aurumascend-language')==='en'?'en':'ru';}catch{}
let character=null,activeTab='overview',buildRoles=[],dict={},editorialRole='',communityRole='',buildLibrary='community';
let catalogPromise=null,buildLoadToken=0,travelerRequestToken=0;
const loadCatalog=()=>catalogPromise??=(window.GenshinSupabase?.getCharacterCatalog()||Promise.resolve(null)).catch(()=>null);

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const t=k=>ui[lang][k]||ui.ru[k]||k;
async function get(url){
 const r=await fetch(url,{headers:{Accept:'application/json'},cache:'force-cache',signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error('HTTP '+r.status);
 return r.json();
}
const titleCase=s=>String(s||'').replace(/[-_]/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
const local=(id,category)=>{
 const value=dict[category]?.[id];
 if(typeof value==='string')return value;
 if(value&&typeof value==='object')return value[lang]||value.en||value.ru||titleCase(id);
 return titleCase(id);
};
const locale=(data,field)=>lang==='en'?(data?.[field+'En']||data?.[field]||''):(data?.[field]||data?.[field+'En']||'');
const noteValue=note=>typeof note==='string'?note:(!note?'':note[lang]||note.en||note.ru||'');
function cleanNote(note){
 let value=noteValue(note);
 const categories={character:'characters',ability:'abilities',weapon:'weapons',set:'artifact-sets',element:'elements',stat:'stats',note:'notes'};
 const token=/\[\[(character|ability|weapon|set|element|stat|note):([^\]|]+)(?:\|([^\]]+))?\]\]/g;
 const expand=source=>source.replace(token,(_,kind,id,label)=>{
  if(label)return label;
  const category=categories[kind];
  const translated=category==='notes'?noteValue(dict.notes?.[id]):local(id,category);
  return typeof translated==='string'&&translated!==id?translated:titleCase(id);
 });
 value=expand(value);
 value=expand(value);
 value=resolveLocalizedTokens(value);
 value=value.replace(/\{rot:([^}]+)\}/g,(_,combo)=>String.fromCharCode(96)+combo+String.fromCharCode(96));
 const tick=String.fromCharCode(96);
 return esc(value)
  .replace(/\*\*(.+?)\*\*/gs,'<strong>$1</strong>')
  .replace(/\*(.+?)\*/gs,'<em>$1</em>')
  .replace(new RegExp(tick+'([^'+tick+']+)'+tick,'g'),'<code class="detail-rotation-code">$1</code>')
  .replace(/\n/g,'<br>');
}
const elementMap={Pyro:'elementPyro',Hydro:'elementHydro',Electro:'elementElectro',Cryo:'elementCryo',Anemo:'elementAnemo',Geo:'elementGeo',Dendro:'elementDendro'};
const weaponMap={Sword:'weaponSword',Claymore:'weaponClaymore',Polearm:'weaponPolearm',Bow:'weaponBow',Catalyst:'weaponCatalyst'};
function imageTag(urls,alt='',className=''){
 const list=[...new Set((Array.isArray(urls)?urls:[urls]).filter(x=>typeof x==='string'&&x.trim()))];
 if(!list.length)return '<span class="detail-icon-fallback" aria-hidden="true">✦</span>';
 const first=list.shift();
 return '<img class="'+esc(className)+'" src="'+esc(first)+'" data-fallback="'+esc(list.join('|'))+'" alt="'+esc(alt)+'" loading="lazy" decoding="async" onerror="if(this.dataset.fallback){const next=this.dataset.fallback.split(\'|\');this.src=next.shift();this.dataset.fallback=next.join(\'|\')}else{this.replaceWith(Object.assign(document.createElement(\'span\'),{className:\'detail-icon-fallback\',textContent:\'✦\'}))}">';
}
const CHARACTER_IMAGE_ALIASES={
 kazuha:'kaedehara-kazuha','kaedehara-kazuha':'kazuha',
 'raiden':'raiden-shogun','shogun-raiden':'raiden-shogun','raiden-shogun':'raiden',
 kokomi:'sangonomiya-kokomi','sangonomiya-kokomi':'kokomi',
 ayaka:'kamisato-ayaka','kamisato-ayaka':'ayaka','ayato':'kamisato-ayato','kamisato-ayato':'ayato',
 itto:'arataki-itto','arataki-itto':'itto','heizou':'shikanoin-heizou','shikanoin-heizou':'heizou',
 kuki:'kuki-shinobu','kuki-shinobu':'kuki',
 'dendro-traveler':'traveler-dendro','traveler-dendro':'travelerdendro',
 'traveler-anemo':'traveleranemo','traveler-geo':'travelergeo','traveler-electro':'travelerelectro',
 'traveler-hydro':'travelerhydro','traveler-pyro':'travelerpyro','traveler-cryo':'travelercryo',
 'yae-miko':'yaemiko','yaemiko':'yae-miko','hu-tao':'hutao','hutao':'hu-tao',
 'kuki-shinobu':'kukishinobu','kukishinobu':'kuki-shinobu',
 'kujou-sara':'kujou-sara','yun-jin':'yunjin','yunjin':'yun-jin',
 'xianyun':'cloud-retainer','cloud-retainer':'xianyun',
 'sangonomiya-kokomi':'kokomi','kamisato-ayaka':'ayaka','kamisato-ayato':'ayato'
};
function imageListForCharacter(data,id=key){
 const img=data?.img||{};
 if(id===key&&isTravelerProfile()){
  const icon=travelerSide()==='lumine'?'https://enka.network/ui/UI_AvatarIcon_PlayerGirl.png':'https://enka.network/ui/UI_AvatarIcon_PlayerBoy.png';
  const variant=travelerDataKey();
  const registered=detailAssetCatalog.characters?.[travelerSide()+'-'+selectedTravelerElement]||{};
  return [registered.splashArt,registered['splash-art'],registered.image,registered.portrait,icon,img.banner,img.card,img.portrait,img.icon,ALT+'/characters/'+variant+'/icon-big',ALT+'/characters/'+variant+'/icon'];
 }
 const aliases=[id,CHARACTER_IMAGE_ALIASES[id]].filter(Boolean);
 const remote=aliases.flatMap(candidate=>[
  ALT+'/characters/'+encodeURIComponent(candidate)+'/icon-big',
  ALT+'/characters/'+encodeURIComponent(candidate)+'/icon',
  ALT+'/characters/'+encodeURIComponent(candidate)+'/card',
  ALT+'/characters/'+encodeURIComponent(candidate)+'/gacha-splash'
 ]);
 const registered=detailAssetCatalog.characters?.[id]||detailAssetCatalog.characters?.[aliases[1]]||{};
 return [registered.splashArt,registered['splash-art'],registered.image,registered.portrait,registered.banner,registered.card,registered.icon,img.banner,img.card,img.portrait,img['icon-big'],img.icon,img.full,...remote];
}
function syncStaticLabels(){
 document.documentElement.lang=lang;
 document.title=lang==='en'?'AurumAscend — Character profile':'AurumAscend — Досье персонажа';
 const footer=document.querySelector('.site-footer');
 if(footer){const spans=footer.querySelectorAll('span');if(spans[0])spans[0].textContent=lang==='en'?'AurumAscend — an independent fan project.':'AurumAscend — независимый фанатский проект.';if(spans[1])spans[1].textContent=lang==='en'?'Not affiliated with HoYoverse.':'Не связан с HoYoverse.';}
 const back=$('.character-detail-back a');
 if(back)back.textContent='← '+t('back');
 const version=$('#detail-version');
 if(version)version.textContent=t('database');
 document.querySelectorAll('[data-tab]').forEach(button=>{
  button.textContent=t(button.dataset.tab);
 });
}
function switchTab(tab){
 activeTab=tab;
 document.querySelectorAll('[data-tab]').forEach(b=>{
  const on=b.dataset.tab===tab;
  b.classList.toggle('is-active',on);
  b.setAttribute('aria-selected',String(on));
 });
 syncStaticLabels();
 renderTab();
}
function gameDataCandidates(requestedKey=key){
 const aliases={
  'shogun-raiden':'raidenshogun','raiden-shogun':'raidenshogun','raiden':'raidenshogun','hu-tao':'hutao',
  'kuki-shinobu':'kukishinobu','kamisato-ayaka':'kamisatoayaka','kamisato-ayato':'kamisatoayato',
  'kaedehara-kazuha':'kaedeharakazuha','sangonomiya-kokomi':'sangonomiyakokomi',
  'shikanoin-heizou':'shikanoinheizou','yae-miko':'yaemiko','arataki-itto':'aratakiitto',
  'kujou-sara':'kujousara','yun-jin':'yunjin','yumemizuki-mizuki':'yumemizukimizuki',
  'traveler':'traveler'+selectedTravelerElement,'dendro-traveler':'travelerdendro','traveler-aether':'traveler'+selectedTravelerElement,'traveler-lumine':'traveler'+selectedTravelerElement
 };
 const baseNames=[baseCharacter?.name,baseCharacter?.apiName].map(value=>String(value||'').toLowerCase().replace(/[^a-z0-9]/g,''));
 const values=[aliases[requestedKey],...baseNames,requestedKey.replace(/-/g,''),requestedKey];
 if(requestedKey.startsWith('traveler-'))values.unshift('traveler'+requestedKey.slice('traveler-'.length));
 if(requestedKey==='traveler')values.unshift('traveler'+selectedTravelerElement);
 return [...new Set(values.filter(Boolean))];
}
async function loadLocalizedGameData(base,requestedKey=key){
 const customKit=window.AURUM_CUSTOM_CHARACTER_KITS?.[requestedKey]?.[lang]||window.AURUM_CUSTOM_CHARACTER_KITS?.[key]?.[lang];
 if(customKit)return {...base,...customKit,gameTextLocale:lang};
 const locale=lang==='ru'?'Russian':'English';
 for(const slug of gameDataCandidates(requestedKey)){
  const paths=['characters','talents','constellations'].map(folder=>GAME_DATA+locale+'/'+folder+'/'+slug+'.json');
  const results=await Promise.allSettled(paths.map(url=>get(url)));
  const [metaResult,talentResult,constellationResult]=results;
  const meta=metaResult.status==='fulfilled'?metaResult.value:null;
  const talentData=talentResult.status==='fulfilled'?talentResult.value:null;
  const constellationData=constellationResult.status==='fulfilled'?constellationResult.value:null;
  let alternate=null;
  if(lang==='ru'&&(!meta||!talentData||!constellationData)){
   try{alternate=await get(ALT+'/characters/'+encodeURIComponent(slug)+'?lang=ru');}catch{}
  }
  if(!meta&&!talentData&&!constellationData&&!alternate)continue;
  const localized={...base};
  if(meta||alternate){
   Object.assign(localized,{
    name:meta?.name||alternate?.name||base.name,
    title:meta?.title||alternate?.title||(lang==='ru'?'':base.title),
    description:meta?.description||alternate?.description||(lang==='ru'?'Описание персонажа пока не переведено.':base.description),
    visionLabel:meta?.elementText||alternate?.vision||(lang==='ru'?(ui.ru[elementMap[base.vision]]||base.vision):base.vision),
    weaponLabel:meta?.weaponText||alternate?.weapon||(lang==='ru'?(ui.ru[weaponMap[base.weapon]]||base.weapon):base.weapon),
    nation:meta?.region||alternate?.nation||base.nation,birthday:meta?.birthday||alternate?.birthday||base.birthday,
    affiliation:meta?.affiliation||alternate?.affiliation||(lang==='ru'?'':base.affiliation),
    constellation:meta?.constellation||alternate?.constellation||(lang==='ru'?'':base.constellation),
    substatText:meta?.substatText||(lang==='ru'?'':base.substatText),gender:meta?.gender||base.gender
   });
  }
  if(lang==='ru'){
   const entry=dict.characters?.[requestedKey]||dict.characters?.[key];
   const dictionaryName=typeof entry==='string'?entry:(entry?.ru||'');
   if(!meta?.name&&!alternate?.name&&dictionaryName&&!/[A-Za-z]/.test(dictionaryName))localized.name=dictionaryName;
   if(!meta?.title&&!alternate?.title)localized.title='';
   if(!meta?.description&&!alternate?.description)localized.description='Описание персонажа пока не переведено.';
   if(!meta?.elementText&&!alternate?.vision)localized.visionLabel=ui.ru[elementMap[base.vision]]||base.vision;
   if(!meta?.weaponText&&!alternate?.weapon)localized.weaponLabel=ui.ru[weaponMap[base.weapon]]||base.weapon;
   if(!meta?.affiliation&&!alternate?.affiliation)localized.affiliation='';
   if(!meta?.constellation&&!alternate?.constellation)localized.constellation='';
   if(!meta?.substatText)localized.substatText='';
  }
  if(talentData){
   const unlocks=lang==='ru'?['Обычная атака','Элементальный навык','Взрыв стихии']:['Normal Attack','Elemental Skill','Elemental Burst'];
   localized.skillTalents=['combat1','combat2','combat3'].map((field,index)=>{
    const row=talentData[field];return row?{name:row.name,unlock:unlocks[index],description:row.description||row.descriptionRaw||''}:null;
   }).filter(Boolean);
   localized.passiveTalents=['passive1','passive2','passive3'].map(field=>{
    const row=talentData[field];return row?{name:row.name,description:row.description||row.descriptionRaw||''}:null;
   }).filter(Boolean);
  }else if(alternate?.skillTalents?.length){
   localized.skillTalents=alternate.skillTalents;
   localized.passiveTalents=alternate.passiveTalents||[];
  }
  if(constellationData){
   localized.constellations=['c1','c2','c3','c4','c5','c6'].map((field,index)=>{
    const row=constellationData[field];return row?{name:row.name,description:row.description||row.descriptionRaw||'',level:index+1}:null;
   }).filter(Boolean);
  }else if(alternate?.constellations?.length){
   localized.constellations=alternate.constellations;
  }else if(lang==='ru'){
   localized.constellations=[];
  }
  if(lang==='ru'&&!talentData&&!alternate?.skillTalents?.length){
   localized.skillTalents=[];localized.passiveTalents=[];
  }
  localized.gameTextLocale=lang;
  return localized;
 }
 if(lang!=='ru')return base;
 const entry=dict.characters?.[requestedKey]||dict.characters?.[key];
 const dictionaryName=typeof entry==='string'?entry:(entry?.ru||'');
 return {
  ...base,
  name:dictionaryName&&!/[A-Za-z]/.test(dictionaryName)?dictionaryName:(base.name||requestedKey),
  title:'',
  description:'Описание персонажа пока не переведено.',
  visionLabel:ui.ru[elementMap[base.vision]]||base.vision,
  weaponLabel:ui.ru[weaponMap[base.weapon]]||base.weapon,
  affiliation:'',constellation:'',substatText:'',
  skillTalents:[],passiveTalents:[],constellations:[],gameTextLocale:'ru'
 };
}
function applyTravelerIdentity(){
 if(!isTravelerProfile()||!character)return;
 const side=travelerSide(),element=selectedTravelerElement[0].toUpperCase()+selectedTravelerElement.slice(1);
 const names=lang==='ru'?{aether:'Путешественник (брат)',lumine:'Путешественник (сестра)'}:{aether:'Traveler (Aether)',lumine:'Traveler (Lumine)'};
 const elements=ui[lang][elementMap[element]]||element;
 character.name=names[side];
 character.title=lang==='ru'?'Избранный близнец Тейвата':'The chosen twin of Teyvat';
 character.vision=element;character.visionLabel=elements;
 character.weapon='Sword';character.weaponLabel=ui[lang].weaponSword;
 character.rarity=5;character.nation=lang==='ru'?'Тейват':'Teyvat';
 character.description=lang==='ru'?'Путешественник может менять стихию у статуи Архонта. Выбранная стихия определяет доступные навыки и сборку.':'The Traveler can change elements at a Statue of The Seven. The selected element determines available abilities and builds.';
}
function renderHero(){
 const img=imageListForCharacter(character,key);
 const element=character.visionLabel||ui[lang][elementMap[character.vision]]||character.vision||'';
 const weapon=character.weaponLabel||ui[lang][weaponMap[character.weapon]]||character.weapon||'';
 const rarity='★'.repeat(Number(character.rarity)||4);
 const nation=character.nation||'Teyvat';
 const travelerControl=isTravelerProfile()?'<label class="traveler-element-picker"><span>'+t('travelerElement')+'</span><select id="traveler-element">'+TRAVELER_ELEMENTS.map(value=>'<option value="'+value.toLowerCase()+'" '+(selectedTravelerElement===value.toLowerCase()?'selected':'')+'>'+ui[lang][elementMap[value]]+'</option>').join('')+'</select></label>':'';
 hero.innerHTML=
  '<div class="character-detail-art">'+imageTag(img,character.name,'character-detail-main-image')+'</div>'+
  '<div class="character-detail-copy"><p class="eyebrow">'+t('profile')+' · '+esc(nation)+'</p>'+
  '<div class="detail-stars">'+rarity+'</div><h1>'+esc(character.name)+'</h1>'+
  (character.title?'<p class="character-detail-subtitle">'+esc(character.title)+'</p>':'')+travelerControl+
  '<div class="character-detail-tags"><span>'+esc(element)+'</span><span>'+esc(weapon)+'</span><span>'+esc(nation)+'</span><span>'+esc(character.rarity||4)+'★</span></div>'+
  '<p>'+esc(character.description||'')+'</p>'+
  '<div class="character-detail-hero-actions"><a class="directory-primary-link" href="#character-detail-content">'+t('openBuild')+'</a></div></div>';
 const selector=$('#traveler-element');
 if(selector)selector.addEventListener('change',()=>changeTravelerElement(selector.value));
}
function renderOverview(){
 const skills=character.skillTalents||[],passives=character.passiveTalents||[],cons=character.constellations||[];
 const facts=[
  [t('birthday'),character.birthday],
  [t('affiliation'),character.affiliation],
  [t('constellationName'),character.constellation],
  [t('ascension'),character.substatText]
 ].filter(item=>item[1]);
 const factHtml=facts.length?'<div class="detail-fact-grid">'+facts.map(([label,value])=>'<article><small>'+esc(label)+'</small><b>'+esc(value)+'</b></article>').join('')+'</div>':'';
 const cards=skills.map((x,i)=>
  '<article class="detail-skill-card"><span class="detail-skill-index">0'+(i+1)+'</span><small>'+esc(x.unlock||x.type||t('skill'))+'</small><h3>'+esc(x.name||'')+'</h3><p>'+esc(x.description||x.info?.description||'')+'</p></article>'
 ).join('');
 const passive=passives.map(x=>'<article class="detail-mini-card"><b>'+esc(x.name||'')+'</b><p>'+esc(x.description||'')+'</p></article>').join('');
 const constellation=cons.map((x,i)=>'<article class="detail-mini-card"><small>C'+(i+1)+'</small><b>'+esc(x.name||'')+'</b><p>'+esc(x.description||'')+'</p></article>').join('');
 content.innerHTML=
  '<div class="detail-section-heading"><div><p class="eyebrow">'+t('overviewEyebrow')+'</p><h2>'+t('overviewTitle')+'</h2><p>'+t('overviewCopy')+'</p></div></div>'+
  factHtml+'<div class="detail-subsection"><h2>'+t('skills')+'</h2><div class="detail-skill-grid">'+(cards||'<p class="detail-muted">'+t('skillMissing')+'</p>')+'</div></div>'+
  '<div class="detail-subsection"><h2>'+t('passives')+'</h2><div class="detail-mini-grid">'+(passive||'<p class="detail-muted">'+t('passiveEmpty')+'</p>')+'</div></div>'+
  '<div class="detail-subsection"><h2>'+t('constellations')+'</h2><div class="detail-mini-grid">'+(constellation||'<p class="detail-muted">'+t('constellationEmpty')+'</p>')+'</div></div>'+
  '<div class="detail-subsection"><h2>'+t('tips')+'</h2><div class="detail-tip-grid">'+
   '<article><b>'+t('role')+'</b><p>'+t('roleTip')+'</p></article>'+
   '<article><b>'+t('energy')+'</b><p>'+t('energyTip')+'</p></article>'+
   '<article><b>'+t('reactions')+'</b><p>'+t('reactionsTip')+'</p></article>'+
  '</div></div>';
}
function resolveLocalizedTokens(value){
 return String(value??'').replace(/\[\[element:([^\]]+)\]\]/gi,(_,raw)=>{
  const element=String(raw||'').trim().toLowerCase();
  const key=element.charAt(0).toUpperCase()+element.slice(1);
  return ui[lang][elementMap[key]]||titleCase(element);
 });
}
function roleTitle(role){
 const known={
  dps:{ru:'Основной урон',en:'On-field DPS'},
  'on-field-dps':{ru:'Урон на поле',en:'On-field DPS'},
  'off-field-dps':{ru:'Урон вне поля',en:'Off-field DPS'},
  'buff-support':{ru:'Поддержка и усиление',en:'Buff support'},
  'heal-support':{ru:'Лечение',en:'Healing support'},
  'shield-support':{ru:'Защита щитом',en:'Shield support'},
  support:{ru:'Поддержка',en:'Support'},
  hyperbloom:{ru:'Вегетация',en:'Hyperbloom'},
  'reaction-dps':{ru:'Урон через реакции',en:'Reaction DPS'},
  'burst-nuke':{ru:'Взрывной урон',en:'Burst damage'},
  'physical-dps':{ru:'Физический урон',en:'Physical DPS'},
  'plunge-dps':{ru:'Атаки в падении',en:'Plunge DPS'}
 };
 return resolveLocalizedTokens(role.name?.[lang]||known[role.slug]?.[lang]||role.name?.en||role.name?.ru||titleCase(role.slug));
}
const WEAPON_ASSET_ALIASES={pjws:'primordial-jade-winged-spear',pjc:'primordial-jade-cutter',homa:'staff-of-homa',ttds:'thrilling-tales-of-dragon-slayers','lost-prayer':'lost-prayer-to-the-sacred-winds',widsith:'the-widsith',pamber:'prototype-amber'};
const ARTIFACT_ASSET_ALIASES={vv:'viridescent-venerer',noblesse:'noblesse-oblige',scroll:'scroll-of-the-hero-of-cinder-city',shimenawa:'shimenawas-reminiscence',gladiator:'gladiators-finale',emblem:'emblem-of-severed-fate',mh:'marechaussee-hunter',sms:'silken-moons-serenade',millelith:'tenacity-of-the-millelith',deepwood:'deepwood-memories',notsu:'night-of-the-skys-unveiling','deep-shadow':'disenchantment-in-deep-shadow',aubade:'aubade-of-morningstar-and-moon','rising-winds':'a-day-carved-from-rising-winds',hotf:'heart-of-the-furnace',codex:'obsidian-codex'};
const PSEUDO_ARTIFACTS=new Set(['anemo-set','cryo-set','dendro-set','electro-set','geo-set','hydro-dmg-set','pyro-set','physical-dmg-set','atk-set','em-set','hp-set','def-set','er-set','healing-bonus-set']);
function itemAssetUrl(kind,id){
 const raw=String(id||'').trim();
 const key=normalizeAssetKey(raw);
 if(!key||kind==='artifacts'&&PSEUDO_ARTIFACTS.has(key))return '';
 if(kind==='artifacts'){
  const assetKey=ARTIFACT_ASSET_ALIASES[key]||key;
  return RAW+'src/assets/item-assets/artifacts/'+encodeURIComponent(assetKey)+'.webp';
 }
 if(kind==='weapons'){
  const assetKey=WEAPON_ASSET_ALIASES[key]||key;
  const weaponType=String(character?.weapon||baseCharacter?.weapon||'').toLowerCase();
  const typeMap={sword:'sword',claymore:'claymore',polearm:'polearm',bow:'bow',catalyst:'catalyst'};
  const type=typeMap[weaponType]||typeMap[weaponType.replace(/[^a-z]/g,'')];
  return type?RAW+'src/assets/item-assets/weapons/'+type+'/'+encodeURIComponent(assetKey)+'.webp':'';
 }
 return '';
}
async function itemImage(kind,id){
 const key=normalizeAssetKey(id);
 if(kind==='artifacts'&&PSEUDO_ARTIFACTS.has(key))return {images:[],rarity:0};
 const assetKey=(kind==='weapons'?WEAPON_ASSET_ALIASES[key]:ARTIFACT_ASSET_ALIASES[key])||key;
 const artifactFallback=kind==='artifacts'?ALT+'/artifacts/'+encodeURIComponent(assetKey)+'/flower':'';
 const weaponKey=key;
 const registeredWeapon=kind==='weapons'?(detailAssetCatalog.weapons?.[id]?.icon||detailAssetCatalog.weapons?.[id]?.['ascended-icon']||detailAssetCatalog.weapons?.[id]?.artwork||detailAssetCatalog.weapons?.[weaponKey]?.icon||detailAssetCatalog.weapons?.[weaponKey]?.['ascended-icon']||detailAssetCatalog.weapons?.[weaponKey]?.artwork||''):'';
 const guideImage=itemAssetUrl(kind,id);
 try{
  const path=kind==='artifacts'?'artifacts':kind;
  const data=await get(API+'/'+path+'/'+encodeURIComponent(assetKey));
  const image=typeof data.img==='string'?data.img:(data.img?.icon||data.img?.icon_big||data.img?.['icon-big']||data.img?.icon_url||data.img?.image||data.img?.card||data.img?.portrait||data.flower||data.images?.flower||data.pieces?.flower?.img||data.pieces?.flower?.image||'');
  return {images:[registeredWeapon,guideImage,image,artifactFallback].filter(Boolean),rarity:Number(data.rarity||data.stars||data.rarity_stars||data.max_rarity)||0};
 }catch{return {images:[registeredWeapon,guideImage,artifactFallback].filter(Boolean),rarity:0};}
}
function weaponRarity(item,id){
 const extra=(window.AURUM_EXTRA_WEAPONS||[]).find(weapon=>[weapon.key,weapon.name,weapon.nameRu].some(value=>String(value||'').toLowerCase()===String(id||'').toLowerCase()));
 const value=typeof item==='object'?(item.rarity||item.stars||item.rarity_stars):0;
 return Math.max(0,Math.min(5,Number(value)||Number(extra?.rarity)||0));
}
function weaponStars(rarity){
 const value=Math.max(0,Math.min(5,Number(rarity)||0));
 return value?'<small class="detail-weapon-stars" aria-label="'+value+'★">'+('★'.repeat(value))+'</small>':'';
}
// relativeDamagePercent is the signed damage delta versus relativeDamageReference.
// Both the recommended weapon refinement and referenceRefinement must be explicit (R1-R5).
function weaponComparisonMarkup(item){
 const value=Number(item?.relativeDamagePercent);
 const refinement=Number(item?.refinement);
 const referenceRefinement=Number(item?.referenceRefinement);
 const referenceId=String(item?.relativeDamageReference||'').trim();
 if(!Number.isFinite(value)||value < -100||value>300||
    !Number.isInteger(refinement)||refinement<1||refinement>5||
    !Number.isInteger(referenceRefinement)||referenceRefinement<1||referenceRefinement>5||
    !referenceId)return '';
 const amount=Math.abs(value);
 const formatted=new Intl.NumberFormat(lang==='en'?'en-US':'ru-RU',{minimumFractionDigits:amount%1?1:0,maximumFractionDigits:1}).format(amount);
 const referenceName=local(referenceId,'weapons')||referenceId;
 const referenceLabel=referenceName+' (R'+referenceRefinement+')';
 let result;
 if(Math.abs(value)<0.05)result=lang==='en'?'Equal to '+referenceLabel:'на уровне '+referenceLabel;
 else if(value>0)result=lang==='en'?'+'+formatted+'% vs '+referenceLabel:'на '+formatted+'% сильнее, чем '+referenceLabel;
 else result=lang==='en'?'−'+formatted+'% vs '+referenceLabel:'на '+formatted+'% слабее, чем '+referenceLabel;
 return '<small class="detail-weapon-comparison">'+result+'</small>';
}
function weaponComparisonNote(items){
 const has=items.some(item=>item&&typeof item==='object'&&
  Number.isFinite(Number(item.relativeDamagePercent))&&Number(item.relativeDamagePercent)>=-100&&Number(item.relativeDamagePercent)<=300&&
  Number.isInteger(Number(item.refinement))&&Number(item.refinement)>=1&&Number(item.refinement)<=5&&
  Number.isInteger(Number(item.referenceRefinement))&&Number(item.referenceRefinement)>=1&&Number(item.referenceRefinement)<=5&&
  String(item.relativeDamageReference||'').trim());
 if(has)return '';
 return '<p class="detail-weapon-comparison-note">'+(lang==='en'?'No verified weapon DPS comparison is available for this role yet. A comparison is shown only when the build data names both weapons and both refinement levels (R1–R5).':'Для этой роли пока нет подтверждённых сравнительных DPS-расчётов. Процент появится только когда указаны оба оружия и оба уровня пробуждения (R1–R5).')+'</p>';
}
function renderRankedItems(groups,kind){
 if(!groups?.length)return '<p class="detail-muted">'+t('noList')+'</p>';
 const weaponItems=kind==='weapons'?groups.flatMap(group=>(Array.isArray(group.groups)?group.groups:[group]).flatMap(sub=>sub.items||[])):[];
 const comparisonNote=kind==='weapons'?weaponComparisonNote(weaponItems):'';
 return comparisonNote+'<div class="detail-ranked-list">'+groups.map((group,i)=>{
  const subGroups=Array.isArray(group.groups)?group.groups:[group];
  return '<div class="detail-rank-group"><span class="detail-rank-number">'+(i+1)+'</span><div class="detail-rank-items">'+subGroups.map(sub=>{
   const items=sub.items||[];
   const chooser=sub.choose?'<small class="detail-choice-label">'+t('chooseOne')+'</small>':'';
   return chooser+items.map(item=>{
    const id=typeof item==='string'?item:(item.name||item.key||'');
    const note=typeof item==='object'?cleanNote(item.note):'';
    const pieces=typeof item==='object'&&item.pieces?'<small>'+esc(String(item.pieces))+' '+t('piece')+'</small>':'';
    const refinement=typeof item==='object'&&item.refinement?'<small>R'+esc(String(item.refinement))+'</small>':'';
    const comparison=kind==='weapons'&&typeof item==='object'?weaponComparisonMarkup(item):'';
    const stars=kind==='weapons'?weaponStars(weaponRarity(item,id)):'';
    return '<article class="detail-ranked-item"><div class="detail-item-image" data-item-kind="'+kind+'" data-item-id="'+esc(id)+'">'+imageTag('','')+'</div><div><b>'+esc(local(id,kind==='weapons'?'weapons':'artifact-sets'))+'</b>'+stars+pieces+refinement+comparison+(note?'<p>'+note+'</p>':'')+'</div></article>';
   }).join('');
  }).join('')+'</div></div>';
 }).join('')+'</div>';
}
async function hydrateItemImages(root=content){
 const nodes=[...root.querySelectorAll('[data-item-kind]')];
 await Promise.all(nodes.map(async node=>{
  const localImage=node.dataset.localImage||'';
  const details=await itemImage(node.dataset.itemKind,node.dataset.itemId);
  if(!node.isConnected)return;
  const candidates=[localImage,...(details.images||[details.image||''])].filter(Boolean);
  if(candidates.length)node.innerHTML=imageTag(candidates,'');
  if(node.dataset.itemKind==='weapons'){
   const rarity=details.rarity||Number(node.dataset.rarity)||0;
   if(rarity){
    const row=node.closest('.detail-ranked-item,.detail-editorial-item');
    const copy=row?.querySelector('.detail-ranked-copy,.detail-editorial-copy,div:last-child');
    if(copy&&!copy.querySelector('.detail-weapon-stars'))copy.insertAdjacentHTML('beforeend',weaponStars(rarity));
   }
  }
 }));
}
function normalizeAssetKey(value){
 return String(value||'').toLowerCase().normalize('NFKD').replace(/[’']/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
}
function dictionaryAssetKey(category,raw){
 const normalize=value=>String(value||'').toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]+/gi,' ').trim();
 const target=normalize(raw);
 if(!target)return '';
 const hit=Object.entries(dict[category]||{}).find(([,value])=>{
  const label=typeof value==='string'?value:(value?.[lang]||value?.en||value?.ru||'');
  return normalize(label)===target;
 });
 return hit?.[0]||'';
}
function editorialAssetKey(item,kind){
 const raw=String(item.key||item.nameEn||item.name||'').replace(/\s*[·•-]\s*4[- ]?(?:piece|pieces|предмета|предмета?)/ig,'').trim();
 const category=kind==='artifacts'?'artifact-sets':'weapons';
 const extras=kind==='weapons'?(window.AURUM_EXTRA_WEAPONS||[]):[];
 const extra=extras.find(weapon=>[weapon.key,weapon.name,weapon.nameRu].some(value=>String(value||'').toLowerCase()===raw.toLowerCase()));
 return item.key||extra?.key||dictionaryAssetKey(category,raw)||normalizeAssetKey(raw);
}
function rankNames(items,kind='weapons'){
 const list=items||[];
 if(!list.length)return '<p class="detail-muted">'+t('noList')+'</p>';
 const comparisonNote=kind==='weapons'?weaponComparisonNote(list):'';
 return comparisonNote+'<div class="detail-ranked-list">'+list.map(item=>{
  const name=locale(item,'name')||item.name||item.nameEn||'';
  const note=locale(item,'note')||item.note||item.noteEn||'';
  const rank=locale(item,'rank')||item.rank||item.rankEn||'';
  const id=editorialAssetKey(item,kind);
  const extra=(window.AURUM_EXTRA_WEAPONS||[]).find(weapon=>weapon.key===id);
  const localImage=extra?.icon||'';
  const rarity=kind==='weapons'?weaponRarity(item,id):0;
  const refinement=kind==='weapons'&&item?.refinement?'<small>R'+esc(String(item.refinement))+'</small>':'';
  const comparison=kind==='weapons'?weaponComparisonMarkup(item):'';
  return '<article class="detail-editorial-item"><div class="detail-item-image" data-item-kind="'+kind+'" data-item-id="'+esc(id)+'" data-local-image="'+esc(localImage)+'">'+imageTag(localImage,'')+'</div>'+
   '<div class="detail-editorial-copy"><b>'+esc(name)+'</b>'+weaponStars(rarity)+refinement+comparison+(rank?'<small>'+esc(rank)+'</small>':'')+(note?'<p>'+esc(note)+'</p>':'')+'</div></article>';
 }).join('')+'</div>';
}
function editorialRoles(){
 const person=window.AURUM_EDITORIAL_BUILDS?.[key];
 return person?Object.entries(person.roles||{}).map(([slug,role])=>({slug,role})): [];
}
function translatedEditorialRole(slug,role){
 const translated=lang==='en'?window.AURUM_EDITORIAL_BUILDS_EN?.[key]?.roles?.[slug]:null;
 if(!translated)return role;
 const result={...role,...translated};
 if(Array.isArray(translated.teams)&&Array.isArray(role.teams)){
  result.teams=role.teams.map((team,index)=>({...team,...(translated.teams[index]||{}),members:team.members,budget:team.budget}));
 }
 return result;
}
function renderGuideReferencePanel(role=null){
 const modes=character?.buildGuideReferences?.buildModes||[];
 const labels=modes.map(mode=>lang==='en'?(mode.en||mode.id):(mode.ru||mode.id)).filter(Boolean);
 const isEn=lang==='en';
 const checkedAt=character?.buildSourceCheckedAt||'';
 const details=[];
 if(labels.length)details.push('<p class="detail-build-note"><b>'+(isEn?'Separate build paths: ':'Отдельные варианты экипировки: ')+'</b>'+labels.map(esc).join(' · ')+'</p>');
 if(role && checkedAt){
  const checkedLabel=new Intl.DateTimeFormat(isEn?'en-GB':'ru-RU').format(new Date(checkedAt+'T12:00:00Z'));
  details.push('<p class="detail-build-note">'+(isEn?'Source catalogue checked: ':'Каталог источника проверен: ')+esc(checkedLabel)+'</p>');
 }
 const external=character?.buildGuideReferences?.sources||[];
 const selectedSource=role
  ? [{name:'Genshin Impact Helper Team',url:GUIDE_REPOSITORY+'/tree/'+role.revision+'/'+role.path,noteRu:'Файлы выбранной сборки',noteEn:'Files for this build'}]
  : (window.AURUM_EDITORIAL_BUILDS?.[key]?.sources||[]);
 const seen=new Set();
 const sources=[...selectedSource,...external].filter(source=>{
  if(!/^https:\/\//i.test(source.url||''))return false;
  const page=source.url.split('#')[0];
  if(seen.has(page))return false;
  seen.add(page);
  return true;
 });
 const links=sources.map(source=>{
  const label=(isEn?source.nameEn:source.nameRu)||source.name;
  const note=(isEn?source.noteEn:source.noteRu)||
   (source.versionPolicy?(isEn?'Check the version in the guide':'Сверьте версию на странице гайда'):'');
  return '<a href="'+esc(source.url)+'" target="_blank" rel="noopener noreferrer"><b>'+esc(label)+'</b>'+
   (note?'<small>'+esc(note)+'</small>':'')+'</a>';
 }).join('');
 if(!links&&!details.length)return '';
 return '<section class="detail-build-sources detail-build-panel-wide detail-guide-reference-panel"><h3>'+
  (isEn?'Build sources':'Источники сборок')+'</h3>'+details.join('')+(links?'<div>'+links+'</div>':'')+'</section>';
}
function renderBuildLibrarySwitch(){
 if(!buildRoles.length||!editorialRoles().length)return '';
 const options=lang==='en'?{community:'Community guides',editorial:'AurumAscend guides'}:{community:'Гайды сообщества',editorial:'Гайды AurumAscend'};
 return '<div class="detail-role-tabs detail-build-libraries" role="group" aria-label="'+
  (lang==='en'?'Build source':'Источник сборки')+'">'+
  Object.entries(options).map(([id,label])=>'<button type="button" class="detail-role-tab '+(buildLibrary===id?'is-active':'')+
   '" data-build-library="'+id+'" aria-pressed="'+(buildLibrary===id)+'">'+label+'</button>').join('')+'</div>';
}
function versionText(version){
 return version ? 'v'+version : (lang==='en'?'Version unconfirmed':'Версия не подтверждена');
}
function versionNotice(version){
 if(version==='7.3')return '';
 return '<p class="detail-build-note">'+(lang==='en'
  ? 'Applicability to Version 7.3 is unconfirmed.'
  : 'Актуальность для версии 7.3 не подтверждена.')+'</p>';
}
function renderEditorialBuild(){
 const roles=editorialRoles();
 if(!roles.length){content.innerHTML='<div class="detail-empty-build"><h2>'+t('noBuild')+'</h2><p>'+t('noBuildCopy')+'</p></div>'+renderGuideReferencePanel();return;}
 if(!roles.some(x=>x.slug===editorialRole))editorialRole=roles[0].slug;
 const selected=roles.find(x=>x.slug===editorialRole);
 const role=translatedEditorialRole(selected.slug,selected.role);
 const editorialVersion=['anastasya','danica'].includes(key)?'7.3':null;
 const roleButtons=roles.map(x=>{const translated=lang==='en'?window.AURUM_EDITORIAL_BUILDS_EN?.[key]?.roles?.[x.slug]:null;return '<button class="detail-role-tab '+(x.slug===editorialRole?'is-active':'')+'" data-editorial-role="'+esc(x.slug)+'">'+esc(translated?.label||locale(x.role,'label')||x.role.label||titleCase(x.slug))+'</button>';}).join('');
 const statRows=(locale(role,'mainStats')||role.mainStats||[]).map(s=>'<div class="detail-stat-row"><b>'+esc(String(s).split(':')[0])+'</b><span>'+esc(String(s).includes(':')?String(s).slice(String(s).indexOf(':')+1).trim():s)+'</span></div>').join('');
 const subs=(locale(role,'substats')||role.substats||[]).map((s,i)=>'<li><b>'+(i+1)+'.</b> '+esc(s)+'</li>').join('');
 const weapons=role.weapons||[],artifacts=role.artifacts||[];
 const rotation=(locale(role,'rotation')||role.rotation||[]).map((s,i)=>'<li><b>'+(i+1)+'.</b> '+esc(s)+'</li>').join('');
 const teams=role.teams||[];
 const teamHtml=teams.length?'<section class="detail-build-panel detail-build-panel-wide detail-build-team-panel"><h3>'+t('teamsTitle')+'</h3>'+renderTeamCards(teams)+'</section>':'';
 content.innerHTML=
  '<div class="detail-section-heading"><div><p class="eyebrow">'+t('buildEyebrow')+'</p><h2>'+t('buildTitle')+'</h2><p>'+t('buildCopy')+'</p></div></div>'+
  renderBuildLibrarySwitch()+'<div class="detail-role-tabs">'+roleButtons+'</div>'+
  '<div class="detail-build-summary"><span class="detail-version-tag">'+esc(versionText(editorialVersion))+'</span><h3>'+esc(locale(role,'subtitle')||role.subtitle||'')+'</h3><p class="detail-build-note">'+esc(locale(role,'intro')||role.intro||'')+'</p>'+versionNotice(editorialVersion)+'</div>'+
  '<div class="detail-build-columns">'+
   '<section class="detail-build-panel"><h3>'+t('weapon')+'</h3>'+rankNames(weapons,'weapons')+'</section>'+
   '<section class="detail-build-panel"><h3>'+t('artifacts')+'</h3>'+rankNames(artifacts,'artifacts')+'</section>'+
   '<section class="detail-build-panel"><h3>'+t('mainStats')+'</h3>'+(statRows||'<p class="detail-muted">'+t('noStat')+'</p>')+'</section>'+
   '<section class="detail-build-panel"><h3>'+t('substats')+'</h3><ol class="detail-substat-list">'+(subs||'<li>'+t('noStat')+'</li>')+'</ol><p class="detail-build-note detail-build-targets">'+esc(locale(role,'targets')||role.targets||'')+'</p></section>'+
   '<section class="detail-build-panel"><h3>'+t('talents')+'</h3><p class="detail-build-note">'+esc(locale(role,'talent')||role.talent||'')+'</p></section>'+
   '<section class="detail-build-panel"><h3>'+t('rotation')+'</h3><p class="detail-build-note">'+esc(locale(role,'usage')||role.usage||'')+'</p><ol class="detail-substat-list">'+rotation+'</ol></section>'+
  '</div>'+teamHtml+renderGuideReferencePanel();
 content.querySelectorAll('[data-editorial-role]').forEach(button=>button.addEventListener('click',()=>{
  editorialRole=button.dataset.editorialRole;renderEditorialBuild();
 }));
 hydrateItemImages(content);
 if(teams.length)hydrateTeamImages();
}
function renderRemoteBuild(){
 if(!buildRoles.length){content.innerHTML='<div class="detail-empty-build"><h2>'+t('noBuild')+'</h2><p>'+t('noBuildCopy')+'</p></div>'+renderGuideReferencePanel();return;}
 const first=Math.max(0,buildRoles.findIndex(role=>role.path===communityRole));
 content.innerHTML='<div class="detail-section-heading"><div><p class="eyebrow">'+t('buildEyebrow')+'</p><h2>'+t('buildTitle')+'</h2><p>'+t('buildCopy')+'</p></div></div>'+
  renderBuildLibrarySwitch()+
  '<div class="detail-role-tabs">'+buildRoles.map((r,i)=>'<button type="button" class="detail-role-tab '+(i===first?'is-active':'')+'" aria-pressed="'+(i===first)+'" data-role-index="'+i+'"><span>'+esc(roleTitle(r))+'</span><small>'+esc(versionText(r.updated))+'</small></button>').join('')+'</div><div id="detail-build-role"></div>';
 const renderRole=async idx=>{
  const role=buildRoles[idx],host=$('#detail-build-role');
  communityRole=role.path;
  host.innerHTML='<p class="detail-muted">'+t('loading')+'</p>'+renderGuideReferencePanel(role);
  const responses=await Promise.allSettled(['weapons','artifacts-sets','artifacts-mainstats','artifacts-substats','talents'].map(file=>{
   const directory=role.sharedSections.includes(file)?role.variantPath:role.path;
   return get(role.base+directory+file+'.json');
  }));
  if(!host.isConnected||communityRole!==role.path)return;
  const [weapons,sets,main,subs,talents]=responses.map(result=>result.status==='fulfilled'?result.value:{});
  const notes=role.notes;
  const allUnavailable=responses.every(result=>result.status==='rejected');
  if(allUnavailable&&!notes.notes?.length&&!notes.tips?.length){
   host.innerHTML='<p class="detail-muted">'+(lang==='en'?'Could not load this build. The source guide is available below.':'Не удалось загрузить сборку. Гайд доступен по ссылке ниже.')+'</p>'+renderGuideReferencePanel(role);
   return;
  }
  const weaponGroups=weapons.weapons||[],artifactGroups=sets.artifact_sets||[];
  const stat=main.main_stats||{};
  const statHtml=Object.entries(stat).map(([slot,items])=>{
   const values=(items||[]).map(item=>{
    const id=typeof item==='string'?item:item.name;
    return esc(local(id,'stats'))+(typeof item==='object'&&item.note?'<small>'+cleanNote(item.note)+'</small>':'');
   }).join(' / ');
   return '<div class="detail-stat-row"><b>'+esc(t(({sands:'sands',goblet:'goblet',circlet:'circlet'})[slot]||'other'))+'</b><span>'+values+'</span></div>';
  }).join('');
  const subHtml=(subs.substats_priority||[]).map((item,i)=>{
   const id=typeof item==='string'?item:item.name;
   const note=typeof item==='object'&&item.note?'<p>'+cleanNote(item.note)+'</p>':'';
   return '<li><b>'+(i+1)+'.</b> '+esc(local(id,'stats'))+note+'</li>';
  }).join('');
  const noteHtml=(notes.notes||[]).filter(n=>noteValue(n)).map(n=>'<p class="detail-build-note">'+cleanNote(n)+'</p>').join('');
  const rankingNotes=[...(weapons.notes||[]),...(sets.notes||[])].filter(n=>noteValue(n)).map(n=>'<p class="detail-build-note">'+cleanNote(n)+'</p>').join('');
  const talentHtml=(talents.talents||[]).map((group,i)=>'<span class="detail-talent-pill">'+(i+1)+'. '+(group.items||[]).map(item=>esc(local(item.name,'abilities'))).join(' / ')+'</span>').join('');
  const talentNotes=(talents.notes||[]).filter(n=>noteValue(n)).map(n=>'<p class="detail-build-note">'+cleanNote(n)+'</p>').join('');
  const tipsHtml=(notes.tips||[]).map(tip=>{
   const title=cleanNote(tip.title),body=cleanNote(tip.content);
   return '<article class="detail-tip-card"><h4>'+title+'</h4><p>'+body+'</p></article>';
  }).join('');
  const buildExtras=(rankingNotes?'<section class="detail-build-panel detail-build-panel-wide"><h3>'+t('buildNotes')+'</h3>'+rankingNotes+'</section>':'')+
   (tipsHtml?'<section class="detail-build-panel detail-build-panel-wide"><h3>'+t('gameplayTips')+'</h3><div class="detail-tip-grid">'+tipsHtml+'</div></section>':'');
  host.innerHTML='<div class="detail-build-summary"><span class="detail-version-tag">'+esc(versionText(role.updated))+'</span><h3>'+esc(roleTitle(role))+'</h3>'+versionNotice(role.updated)+(noteHtml?'<div class="detail-build-notes">'+noteHtml+'</div>':'')+'</div>'+
   '<div class="detail-build-columns"><section class="detail-build-panel"><h3>'+t('weapon')+'</h3>'+renderRankedItems(weaponGroups,'weapons')+'</section>'+
   '<section class="detail-build-panel"><h3>'+t('artifacts')+'</h3>'+renderRankedItems(artifactGroups,'artifacts')+'</section>'+
   '<section class="detail-build-panel"><h3>'+t('mainStats')+'</h3>'+(statHtml||'<p class="detail-muted">'+t('noStat')+'</p>')+'</section>'+
   '<section class="detail-build-panel"><h3>'+t('substats')+'</h3><ol class="detail-substat-list">'+(subHtml||'<li>'+t('noStat')+'</li>')+'</ol></section>'+
   '<section class="detail-build-panel"><h3>'+t('talents')+'</h3><div class="detail-talent-list">'+(talentHtml||'<span class="detail-muted">'+t('noStat')+'</span>')+'</div>'+talentNotes+'</section>'+
   buildExtras+'</div>'+renderGuideReferencePanel(role);
  hydrateItemImages(host);
 };
 content.querySelectorAll('[data-role-index]').forEach(button=>button.addEventListener('click',()=>{
  content.querySelectorAll('[data-role-index]').forEach(item=>{
   item.classList.toggle('is-active',item===button);
   item.setAttribute('aria-pressed',String(item===button));
  });
  renderRole(Number(button.dataset.roleIndex));
 }));
 renderRole(first);
}
function renderBuild(){
 const hasEditorial=editorialRoles().length>0;
 if(hasEditorial&&(buildLibrary==='editorial'||!buildRoles.length))renderEditorialBuild();
 else renderRemoteBuild();
 content.querySelectorAll('[data-build-library]').forEach(button=>button.addEventListener('click',()=>{
  buildLibrary=button.dataset.buildLibrary;
  renderBuild();
  content.querySelector('[data-build-library][aria-pressed="true"]')?.focus();
 }));
}
function titleForMember(member){
 if(typeof member==='object')return locale(member,'name')||member.name||member.nameEn||member.key||'';
 const names={
  ru:{'kuki-shinobu':'Куки Синобу','xingqiu':'Син Цю','dendro-traveler':'Путешественник (Дендро)','yae-miko':'Яэ Мико','aether-anemo':'Путешественник (Анемо)','aether-geo':'Путешественник (Гео)','aether-electro':'Путешественник (Электро)','aether-dendro':'Путешественник (Дендро)','aether-hydro':'Путешественник (Гидро)','aether-pyro':'Путешественник (Пиро)','aether-cryo':'Путешественник (Крио)'},
  en:{'kuki-shinobu':'Kuki Shinobu','xingqiu':'Xingqiu','dendro-traveler':'Dendro Traveler','yae-miko':'Yae Miko','aether-anemo':'Anemo Traveler','aether-geo':'Geo Traveler','aether-electro':'Electro Traveler','aether-dendro':'Dendro Traveler','aether-hydro':'Hydro Traveler','aether-pyro':'Pyro Traveler','aether-cryo':'Cryo Traveler'}
 };
 const id=memberKey(member);
 const fromDictionary=local(id,'characters');
 const special={
  ru:{anastasya:'Анастасия',danica:'Даника',odette:'Одетта',sandrone:'Сандроне',alyosha:'Алёша','yae-miko':'Яэ Мико'},
  en:{anastasya:'Anastasya',danica:'Danica',odette:'Odette',sandrone:'Sandrone',alyosha:'Alyosha','yae-miko':'Yae Miko'}
 };
 return names[lang][id]||special[lang][id]||((fromDictionary!==titleCase(id))?fromDictionary:titleCase(id));
}
function memberKey(member){
 if(typeof member==='object')member=member.key||member.nameEn||member.name||'';
 const raw=String(member||'').trim();
 const aliases={
  'Анастасия':'anastasya','Anastasya':'anastasya','Даника':'danica','Danica':'danica',
  'Одетта':'odette','Odette':'odette','Сандроне':'sandrone','Sandrone':'sandrone',
  'Алёша':'alyosha','Алюша C6':'alyosha','Alyosha C6':'alyosha','Яэ Мико':'yae-miko',
  'Син Цю':'xingqiu','Куки Синобу':'kuki-shinobu','Путешественник (Анемо)':'aether-anemo','Путешественник (Гео)':'aether-geo','Путешественник (Электро)':'aether-electro','Путешественник (Дендро)':'aether-dendro','Путешественник (Гидро)':'aether-hydro','Путешественник (Пиро)':'aether-pyro','Путешественник (Крио)':'aether-cryo','Cryo Traveler':'aether-cryo','Dendro Traveler':'aether-dendro','Hydro Traveler':'aether-hydro','Pyro Traveler':'aether-pyro','Anemo Traveler':'aether-anemo','Geo Traveler':'aether-geo','Electro Traveler':'aether-electro',
  'Kazuha':'kaedehara-kazuha','Кадзуха':'kaedehara-kazuha','Raiden':'shogun-raiden','Райдэн':'shogun-raiden',
  'Kokomi':'sangonomiya-kokomi','Кокоми':'sangonomiya-kokomi','Ayaka':'kamisato-ayaka','Аяка':'kamisato-ayaka',
  'Ayato':'kamisato-ayato','Аято':'kamisato-ayato','Itto':'arataki-itto','Итто':'arataki-itto',
  'Heizou':'shikanoin-heizou','Хэйдзо':'shikanoin-heizou'
 };
 return aliases[raw]||raw.toLowerCase().normalize('NFKD').replace(/[’']/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
}
function renderTeamCards(teams){
 if(!teams?.length)return '<div class="detail-empty-build"><h3>'+t('noTeams')+'</h3><p>'+t('noTeamsCopy')+'</p><div class="detail-team-slots"><span>01 · '+t('role')+'</span><span>02 · '+t('reactions')+'</span><span>03 · '+t('support')+'</span><span>04 · '+t('energy')+'</span></div><p class="detail-material-note">'+t('teamCommunityNote')+'</p><div class="detail-team-links"><a href="https://genshinlab.com/team/" target="_blank" rel="noopener noreferrer">'+t('teamCommunityGenshinLab')+' ↗</a><a href="https://gamewith.net/genshin-impact/article/show/22362" target="_blank" rel="noopener noreferrer">'+t('teamCommunityGameWith')+' ↗</a></div></div>';
 return '<div class="detail-team-card-list">'+teams.map((team,i)=>{
  const name=locale(team,'name')||team.name||((lang==='en'?'Team ':'Отряд ')+(i+1));
  const note=locale(team,'note')||team.note||team.noteEn||'';
  return '<article class="detail-team-card '+(team.budget?'is-budget':'')+'"><div class="detail-team-card-head"><span>'+(team.budget?t('budget'):t('team')+' '+(i+1))+'</span><h3>'+esc(name)+'</h3></div>'+
   '<div class="detail-team-roster">'+(team.members||[]).map(member=>{
    const id=memberKey(member);
    return '<div class="detail-team-unit" data-team-member="'+esc(id)+'"><span class="detail-team-unit-art">✦</span><b>'+esc(titleForMember(member))+'</b></div>';
   }).join('')+'</div><p>'+cleanNote(note)+'</p></article>';
 }).join('')+'</div>';
}
const curatedTeams={
 fischl:[
  {name:'Аггравация',nameEn:'Aggravate',members:['fischl','nahida','kazuha','zhongli'],note:'Нахида поддерживает Дендро-ауру, Фишль стабильно вызывает Обострение, Кадзуха усиливает Электро-урон, Чжун Ли даёт защиту и снижает сопротивление.',noteEn:'Nahida maintains Dendro, Fischl triggers Aggravate, Kazuha buffs Electro damage and groups enemies, while Zhongli adds protection and resistance shred.'},
  {name:'Тизер',nameEn:'Taser',budget:true,members:['fischl','beidou','xingqiu','sucrose'],note:'Двойной Электро снижает требования к энергии; Сахароза выступает драйвером, Син Цю и Бэй Доу наносят урон вне поля.',noteEn:'Double Electro lowers Energy needs. Sucrose drives on-field while Xingqiu and Beidou deal off-field damage.'},
 ],
 xingqiu:[
  {name:'Национальная команда',nameEn:'National team',budget:true,members:['xingqiu','xiangling','bennett','sucrose'],note:'Син Цю обеспечивает Гидро для Паров, Сян Лин наносит урон из кармана, Беннет усиливает атаку и лечит, Сахароза помогает с реакциями.',noteEn:'Xingqiu enables Vaporize for Xiangling, Bennett buffs and heals, and Sucrose supports elemental reactions.'},
  {name:'Гиперцветение',nameEn:'Hyperbloom',members:['xingqiu','nahida','kuki-shinobu','dendro-traveler'],note:'Син Цю создаёт Дендро-ядра, Куки активирует Гиперцветение и лечит, Дендро-персонажи поддерживают реакцию.',noteEn:'Xingqiu creates Dendro Cores, Kuki triggers Hyperbloom and heals, while Dendro teammates maintain the reaction.'},
 ],
 'kuki-shinobu':[
  {name:'Гиперцветение',nameEn:'Hyperbloom',members:['kuki-shinobu','nahida','xingqiu','alhaitham'],note:'Куки — Электро-триггер: собирай ей мастерство стихий и прокачивай уровень до 90. Нахида и Аль-Хайтам поддерживают Дендро, Син Цю создаёт ядра.',noteEn:'Kuki is the Electro trigger: build Elemental Mastery and level her to 90. Nahida and Alhaitham provide Dendro; Xingqiu creates cores.'},
  {name:'Двойное Гидро',nameEn:'Double Hydro',members:['kuki-shinobu','nahida','xingqiu','furina'],note:'Два Гидро ускоряют создание ядер; лечение Куки поддерживает отряд, но следи за её HP.',noteEn:'Double Hydro creates Dendro Cores quickly. Kuki provides healing; keep an eye on her HP.'},
  {name:'Бюджетное гиперцветение',nameEn:'Budget Hyperbloom',budget:true,members:['kuki-shinobu','dendro-traveler','xingqiu','collei'],note:'Доступный состав из 4★ и бесплатного Путешественника. Куки собирает мастерство стихий, Син Цю даёт Гидро, два Дендро поддерживают реакцию.',noteEn:'A low-cost team built from 4-star units and the free Traveler. Kuki stacks EM, Xingqiu applies Hydro, and double Dendro supports the reaction.'}
 ],
 sucrose:[
  {name:'Национальная команда',nameEn:'National team',members:['sucrose','xingqiu','xiangling','bennett'],note:'Сахароза играет на поле, рассеивает Гидро и Пиро, передаёт мастерство стихий и помогает Сян Лин активировать Пар.',noteEn:'Sucrose drives on-field, Swirls Hydro and Pyro, shares Elemental Mastery and helps Xiangling trigger Vaporize.'},
  {name:'Тизер',nameEn:'Taser',budget:true,members:['sucrose','xingqiu','fischl','beidou'],note:'Сахароза — драйвер атак Син Цю и Электро-урона; двойной Электро делает ротацию Бэй Доу комфортнее.',noteEn:'Sucrose drives Xingqiu’s coordinated attacks and Electro damage; double Electro improves Beidou’s Energy.'},
 ]
};
function renderTeams(){
 let teams=[];
 const editorial=window.AURUM_EDITORIAL_BUILDS?.[key];
 if(editorial){
  const slug=editorial.roles?.[editorialRole]?editorialRole:Object.keys(editorial.roles||{})[0];
  const role=translatedEditorialRole(slug,editorial.roles?.[slug]||Object.values(editorial.roles||{})[0]);
  teams=role?.teams||[];
 }else teams=curatedTeams[key]||[];
 const roleGuide=!teams.length&&buildRoles.length?'<section class="detail-team-role-guide"><h3>'+t('roleGuideTitle')+'</h3><p>'+t('roleGuideCopy')+'</p><div>'+buildRoles.map(role=>'<span>'+esc(roleTitle(role))+'</span>').join('')+'</div></section>':'';
 content.innerHTML='<div class="detail-section-heading"><div><p class="eyebrow">'+t('teams')+'</p><h2>'+t('teamsTitle')+'</h2><p>'+t('noTeamsCopy')+'</p></div></div>'+roleGuide+renderTeamCards(teams);
 hydrateTeamImages();
}
function characterIconCandidates(data,id){
 const img=data?.img||{};
 const aliases=[id,CHARACTER_IMAGE_ALIASES[id]].filter(Boolean);
 const registered=detailAssetCatalog.characters?.[id]||detailAssetCatalog.characters?.[aliases[1]]||{};
 const urls=[];
 urls.push(registered.icon,registered['character-icon'],registered.avatar,registered.head,registered['icon-big']);
 urls.push(img.icon,img.icon_big,img['icon-big'],img.icon_url);
 const guideAliases={raiden:'shogun-raiden','raiden-shogun':'shogun-raiden',ayaka:'kamisato-ayaka','kamisato-ayaka':'kamisato-ayaka',ayato:'kamisato-ayato',kokomi:'sangonomiya-kokomi',itto:'arataki-itto',heizou:'shikanoin-heizou',kazuha:'kaedehara-kazuha',yae:'yae-miko','yae-miko':'yae-miko','kuki-shinobu':'kuki-shinobu','hu-tao':'hu-tao',traveler:'traveler','traveler-anemo':'traveler','traveler-cryo':'traveler','traveler-dendro':'traveler','traveler-electro':'traveler','traveler-geo':'traveler','traveler-hydro':'traveler','traveler-pyro':'traveler','aether-anemo':'traveler','aether-cryo':'traveler','aether-dendro':'traveler','aether-electro':'traveler','aether-geo':'traveler','aether-hydro':'traveler','aether-pyro':'traveler'};
 const travelerElement=String(id).match(/(?:traveler|aether)[- ](anemo|cryo|dendro|electro|geo|hydro|pyro)/i)?.[1]||'';
 const element=String(data?.vision||data?.element||travelerElement).toLowerCase();
 const rarity=Number(data?.rarity||data?.stars||(travelerElement?5:0));
 const guideKey=guideAliases[id]||guideAliases[aliases[1]]||id;
 if(/^(anemo|cryo|dendro|electro|geo|hydro|pyro)$/.test(element)&&[4,5].includes(rarity)){
  urls.push(RAW+'src/assets/character-assets/'+element+'/'+rarity+'/'+encodeURIComponent(guideKey)+'/portrait.webp');
 }
 for(const candidate of aliases){
  urls.push(ALT+'/characters/'+encodeURIComponent(candidate)+'/icon',ALT+'/characters/'+encodeURIComponent(candidate)+'/icon-big');
 }
 if(id.includes('traveler')||id.startsWith('aether-')){
  urls.unshift(travelerSide()==='lumine'?'https://enka.network/ui/UI_AvatarIcon_PlayerGirl.png':'https://enka.network/ui/UI_AvatarIcon_PlayerBoy.png');
 }
 return [...new Set(urls.filter(url=>typeof url==='string'&&/^https:\/\//i.test(url)))];
}
async function hydrateTeamImages(){
 await loadSupabaseAssetCatalog().catch(()=>null);
 const nodes=[...content.querySelectorAll('[data-team-member]')];
 await Promise.all(nodes.map(async node=>{
  const id=node.dataset.teamMember;
  const art=node.querySelector('.detail-team-unit-art');
  if(!id||!art)return;
  const aliases=[id,CHARACTER_IMAGE_ALIASES[id]].filter(Boolean);
  const localIcons={anastasya:'tsaritsa-icon.png',danica:'danica-icon.webp'};
  let urls=localIcons[id]?[localIcons[id]]:[];
  for(const candidate of aliases){
   try{
    const data=await get(API+'/characters/'+encodeURIComponent(candidate));
    urls.push(...characterIconCandidates(data,candidate));
    break;
   }catch{}
  }
  urls.push(...characterIconCandidates({},id));
  art.innerHTML=imageTag(urls,titleForMember(id));
 }));
}
async function loadSupabaseAssetCatalog(){
 if(detailAssetPromise)return detailAssetPromise;
 detailAssetPromise=(async()=>{
  if(!window.GenshinSupabase?.isConfigured?.())return detailAssetCatalog;
  const row=await loadCatalog();
  if(!row)return detailAssetCatalog;
  detailAssetCatalog={characters:{},materials:{},weapons:{},characterPlans:{},...(row.asset_catalog||{})};
  const assets=await window.GenshinSupabase.getRegisteredAssets().catch(()=>[]);
  assets.forEach(asset=>{
   const owner=String(asset.owner_id||''),type=String(asset.asset_type||'').toLowerCase();
   const url=asset.public_url||asset.publicUrl||asset.image||asset.portrait||'';
   if(!owner||!url)return;
   if(asset.owner_type==='character'){
    const record=detailAssetCatalog.characters[owner]||{};
    record[type]=url;
    if(type==='splash-art')record.splashArt=url;
    detailAssetCatalog.characters[owner]=record;
   }else if(asset.owner_type==='material'&&type==='icon'){
    const record=detailAssetCatalog.materials[owner]||{};
    record.image=url;detailAssetCatalog.materials[owner]=record;
   }else if(asset.owner_type==='weapon'){
    const record=detailAssetCatalog.weapons[owner]||{};
    record[type]=url;detailAssetCatalog.weapons[owner]=record;
   }
  });
  return detailAssetCatalog;
 })();
 try{return await detailAssetPromise;}catch(error){detailAssetPromise=null;throw error;}
}
function materialSlug(value){
 return String(value||'').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9а-яё]+/gi,'-').replace(/^-|-$/g,'');
}
function materialCategoryLabel(category){
 const labels=lang==='en'?{
  'character-ascension':'Character ascension','local-specialty':'Local specialty','boss-material':'Boss materials',
  'common-ascension':'Common materials','talent-book':'Talent books','talent-boss':'Weekly boss materials',
  'character-experience':'Character EXP','mora':'Mora','other':'Other'
 }:{
  'character-ascension':'Камни возвышения','local-specialty':'Диковинки региона','boss-material':'Материалы боссов',
  'common-ascension':'Обычные материалы','talent-book':'Книги талантов','talent-boss':'Материалы еженедельных боссов',
  'character-experience':'Опыт персонажа','mora':'Мора','other':'Другие материалы'
 };
 return labels[category]||labels.other;
}
function materialDisplayName(item){
 if(lang==='en')return item.name||item.key||'';
 if(item.nameRu)return item.nameRu;
 const known=dict.materials?.[item.key]||dict.materials?.[item.name];
 if(typeof known==='string')return known;
 if(known&&typeof known==='object')return known.ru||known.en||item.name;
 return item.name||item.key||'';
}
function materialAssetImage(item){
 const key=materialSlug(item.key||item.name),record=detailAssetCatalog.materials?.[key]||detailAssetCatalog.materials?.[item.key]||{};
 return item.image||item.icon||item.img||record.image||record.icon||record.public_url||'';
}
function moraFromPlan(plan){
 const value=plan?.mora??plan?.mora_total??0;
 if(typeof value==='number')return value;
 return Number(value.total)||Number(value.leveling)||0;
}
async function requestMaterialPlan(target){
 const response=await fetch(API+'/planner/plan',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({targets:[target]}),signal:AbortSignal.timeout(25000)});
 const payload=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(payload.message||payload.error||('Planner HTTP '+response.status));
 return payload.result||payload.data||payload;
}
async function loadCharacterMaterials(){
 await loadSupabaseAssetCatalog().catch(()=>null);
 const planKey=isTravelerProfile()?'traveler':key;
 const snapshot=detailAssetCatalog.characterPlans?.[key]||detailAssetCatalog.characterPlans?.[planKey];
 if(snapshot?.materials?.length){
  return {materials:snapshot.materials.map(item=>({...item,key:item.key||materialSlug(item.name),quantity:Number(item.quantity)||0})).filter(item=>item.quantity>0&&item.key!=='mora'&&item.category!=='mora'),
   mora:Number(snapshot.mora)||0,source:snapshot.source||'GachaBase',partial:false};
 }
 const cacheKey='aurumascend-detail-materials-v1:'+key+(isTravelerProfile()?':'+selectedTravelerElement:'');
 try{
  const saved=JSON.parse(localStorage.getItem(cacheKey)||'null');
  if(saved&&saved.savedAt>Date.now()-6*60*60*1000&&Array.isArray(saved.materials))return saved;
 }catch{}
 const names=isTravelerProfile()
  ?[travelerDataKey(),'Traveler', 'Aether']
  :[character.plannerKey,character.apiName,baseCharacter?.name,character.name,key,key.replace(/-/g,' ')];
 const candidates=[...new Set(names.map(value=>String(value||'').trim()).filter(Boolean))];
 const targetsFor=name=>[
  {type:'character',name,level:{from:1,to:90}},
  {type:'character',name,talents:{normal_attack:{from:1,to:10}}},
  {type:'character',name,talents:{elemental_skill:{from:1,to:10}}},
  {type:'character',name,talents:{elemental_burst:{from:1,to:10}}}
 ];
 let plan=null,lastError=null;
 for(const name of candidates){
  const responses=await Promise.allSettled(targetsFor(name).map(requestMaterialPlan));
  const map=new Map();let mora=0,completed=0;
  responses.forEach((result,index)=>{
   if(result.status!=='fulfilled'){lastError=result.reason;return;}
   completed++;
   const response=result.value;
   mora+=moraFromPlan(response);
   (response.materials||[]).forEach(item=>{
    const itemKey=materialSlug(item.key||item.name);
    if(!itemKey||!item.name||itemKey==='mora'||item.category==='mora')return;
    const previous=map.get(itemKey)||{key:itemKey,name:item.name,nameRu:item.nameRu||'',category:item.category||'other',rarity:Number(item.rarity)||null,quantity:0,image:item.image||item.icon||item.img||'',source:item.source||'',steps:{}};
    previous.quantity+=Number(item.quantity)||0;
    previous.nameRu=previous.nameRu||item.nameRu||'';
    previous.image=previous.image||item.image||item.icon||item.img||'';
    previous.steps[index]=Number(item.quantity)||0;
    map.set(itemKey,previous);
   });
  });
  if(completed&&map.size){
   const candidate={materials:[...map.values()].filter(item=>item.quantity>0),mora,source:'Genshin API planner',partial:completed<4,savedAt:Date.now()};
   if(!plan||candidate.materials.length>plan.materials.length||(!candidate.partial&&plan.partial))plan=candidate;
   if(!candidate.partial)break;
  }
 }
 if(!plan){
  throw new Error(lastError?.message||t('materialsError'));
 }
 if(!plan.partial){try{localStorage.setItem(cacheKey,JSON.stringify(plan));}catch{}}
 return plan;
}
function renderMaterialSections(materials){
 const order=['character-ascension','local-specialty','boss-material','common-ascension','talent-book','talent-boss','character-experience','other','mora'];
 const grouped=new Map();
 materials.forEach(item=>{
  const category=item.category||'other';
  if(!grouped.has(category))grouped.set(category,[]);
  grouped.get(category).push(item);
 });
 return [...grouped.entries()].sort((a,b)=>{
  const left=order.indexOf(a[0]),right=order.indexOf(b[0]);
  return (left<0?order.length:left)-(right<0?order.length:right);
 }).map(([category,items])=>'<section class="detail-material-section"><h3>'+esc(materialCategoryLabel(category))+'</h3><div class="detail-material-grid">'+items.map(item=>{
  const image=materialAssetImage(item),name=materialDisplayName(item);
  const art=image?imageTag(image,name):'<span class="detail-material-placeholder">✦</span>';
  return '<article class="detail-material-item"><div class="detail-item-image">'+art+'</div><div class="detail-material-copy"><b>'+esc(name)+'</b><small>'+esc(materialCategoryLabel(category))+(item.rarity?' · '+('★'.repeat(Math.max(1,Math.min(5,Number(item.rarity))))):'')+'</small></div><strong class="detail-material-quantity">×'+Number(item.quantity).toLocaleString(lang==='ru'?'ru-RU':'en-US')+'</strong></article>';
 }).join('')+'</div></section>').join('');
}
async function renderMaterials(){
 const token=++materialsRequestToken;
 content.innerHTML='<div class="detail-section-heading"><div><p class="eyebrow">'+t('materialsTitle').toUpperCase()+'</p><h2>'+t('materialsTitle')+'</h2><p>'+t('materialsCopy')+'</p></div></div><p class="detail-muted">'+t('materialsLoading')+'</p>';
 try{
  const plan=await loadCharacterMaterials();
  if(token!==materialsRequestToken||activeTab!=='materials')return;
  if(!plan.materials?.length)throw new Error(t('materialsNoData'));
  const count=plan.materials.length;
  content.innerHTML='<div class="detail-section-heading"><div><p class="eyebrow">'+t('materialsTitle').toUpperCase()+'</p><h2>'+t('materialsTitle')+'</h2><p>'+t('materialsCopy')+'</p></div></div>'+
   '<div class="detail-material-summary"><div><small>'+t('materialsCount')+'</small><b>'+count+'</b></div><div><small>'+t('materialsMora')+'</small><b>'+Number(plan.mora||0).toLocaleString(lang==='ru'?'ru-RU':'en-US')+'</b></div><div><small>'+t('materialsTarget')+'</small><b>90 · 10/10/10</b></div></div>'+
   (plan.partial?'<p class="detail-material-note">'+t('materialsPartial')+'</p>':'')+
   renderMaterialSections(plan.materials)+
   '<p class="detail-material-note">'+(lang==='ru'?'Количество зависит от выбранной цели прокачки; расчёт не включает случайные затраты на улучшение артефактов.':'Quantities follow the selected upgrade target and do not include random artifact enhancement costs.')+'</p>';
  content.querySelectorAll('.detail-material-item img').forEach(image=>image.addEventListener('error',()=>{const fallback=document.createElement('span');fallback.className='detail-material-placeholder';fallback.textContent='✦';image.replaceWith(fallback);},{once:true}));
 }catch(error){
  if(token!==materialsRequestToken||activeTab!=='materials')return;
  content.innerHTML='<div class="detail-empty-build"><h2>'+t('materialsError')+'</h2><p>'+esc(error.message||t('materialsNoData'))+'</p><button type="button" class="detail-material-retry" id="retry-character-materials">'+t('materialsRetry')+'</button></div>';
  $('#retry-character-materials')?.addEventListener('click',renderMaterials);
 }
}
function renderTab(){
 if(!character)return;
 if(activeTab==='overview')renderOverview();
 if(activeTab==='build')renderBuild();
 if(activeTab==='teams')renderTeams();
 if(activeTab==='materials')renderMaterials();
}
async function changeTravelerElement(value){
 const next=String(value||'').toLowerCase();
 if(!TRAVELER_ELEMENTS.some(element=>element.toLowerCase()===next)||next===selectedTravelerElement)return;
 selectedTravelerElement=next;
 const token=++travelerRequestToken;
 params.set('element',next);
 history.replaceState(null,'',location.pathname+'?'+params.toString());
 const requestKey=travelerDataKey();
 const localized=await loadLocalizedGameData(baseCharacter,requestKey);
 if(token!==travelerRequestToken)return;
 character=localized;
 character.apiName=requestKey;
 applyTravelerIdentity();
 await loadBuildIndex();
 if(token!==travelerRequestToken)return;
 renderHero();
 renderTab();
}
async function loadBuildIndex(){
 const token=++buildLoadToken;
 const profile=character;
 const traveler=isTravelerProfile();
 const element=selectedTravelerElement;
 buildRoles=[];
 try{
  const [manifest,guideRegistry]=await Promise.all([
   get('data/character-build-index.json'),
   get('data/build-guide-sources-7.3.json').catch(()=>null)
  ]);
  if(token!==buildLoadToken||profile!==character)return;
  const registry=guideRegistry?.characters||{};
  const guideKey=traveler?'traveler-'+element
   : (registry[key]?key:Object.keys(registry).find(id=>registry[id].aliases?.includes(key))||key);
  profile.buildSourceCheckedAt=manifest.sourceCheckedAt||'';
  profile.buildGuideReferences=registry[guideKey]||null;
  const entry=manifest.characters?.[traveler?'traveler':guideKey]||manifest.characters?.[key];
  if(!entry)return;
  const revision=/^[a-f0-9]{40}$/.test(manifest.sourceRevision||'')?manifest.sourceRevision:'main';
  const base=RAW.replace(/main\/$/,revision+'/');
  const variants=entry.variants
   ? entry.variants.filter(variant=>String(variant.element||'').toLowerCase()===element)
   : [entry];
  const variantRoles=await Promise.all(variants.map(async variant=>{
   const meta=await get(base+variant.path+'metadata.json').catch(()=>null);
   return await Promise.all((variant.roles||[]).map(async slug=>{
    const path=variant.path+slug+'/';
    const notes=await get(base+path+'build-notes.json').catch(()=>({}));
    const updated=String(notes.last_updated||meta?.last_updated||'').trim();
    const sharedSections=manifest.sharedSections?.[path]||[];
    return {slug,path,notes,updated,base,revision,variantPath:variant.path,sharedSections,name:notes.name||null};
   }));
  }));
  if(token===buildLoadToken&&profile===character)buildRoles=variantRoles.flat()
   .filter(role=>role.updated.toUpperCase()!=='WIP');
 }catch{
  if(token===buildLoadToken)buildRoles=[];
 }
}
async function loadDictionaries(){
 const files=['characters','elements','weapons','artifact-sets','stats','abilities','notes'];
 const tasks=files.map(async file=>{
  try{dict[file]=await get(RAW+'src/i18n/'+lang+'/'+file+'.json');}
  catch{try{dict[file]=await get(RAW+'src/i18n/en/'+file+'.json');}catch{dict[file]={};}}
 });
 tasks.push(get('i18n/'+lang+'.json').then(data=>{dict.materials=data.materials||{};}));
 await Promise.allSettled(tasks);
}
async function load(){
 if(!key){hero.innerHTML='<div class="detail-empty-build"><p>'+t('noCharacter')+'</p><a href="characters.html">'+t('backCatalog')+'</a></div>';return;}
 hero.innerHTML='<div class="directory-loading-card"><span class="loader-orbit"></span><b>'+t('loading')+'</b></div>';
 try{
  const custom={
   anastasya:{name:lang==='en'?'Anastasya':'Анастасия',title:lang==='en'?'Heir of Snezhnaya':'Наследница Снежной',vision:'Cryo',weapon:'Bow',nation:'Snezhnaya',rarity:5,description:lang==='en'?'A Cryo character whose kit changes between on-field damage and off-field support.':'Крио-персонаж с атакующим режимом и отдельной ролью поддержки вне поля.',img:{card:'https://hoyobuild.com/assets/img/games/genshin/splash/anastasya.webp',banner:'https://hoyobuild.com/assets/img/games/genshin/splash/anastasya.webp',portrait:'tsaritsa-icon.png'}},
   danica:{name:lang==='en'?'Danica':'Даника',title:lang==='en'?'Maid of the Winter Palace':'Служанка Зимнего дворца',vision:'Electro',weapon:'Claymore',nation:'Snezhnaya',rarity:5,description:lang==='en'?'An Electro support who provides shielding, resistance reduction and team buffs.':'Электро-поддержка со щитом, снижением сопротивления и усилением команды.',img:{card:'https://hoyobuild.com/assets/img/games/genshin/splash/danica.webp',banner:'https://hoyobuild.com/assets/img/games/genshin/splash/danica.webp',portrait:'danica-icon.webp'}},
   qingping:{name:lang==='en'?'Qingping':'Цинпин',vision:'Cryo',weapon:'Catalyst',nation:'Liyue',rarity:4,gachabaseId:10000144,gachabaseUrl:'https://gi.gachabase.net/characters/10000144/qingping/beta?lang=en',apiName:'Qingping',img:{card:'https://i.gachabase.net/h9eG2-WpAq1aGhf_oVgaYzXzXDlAhVEBV93tKuYdQF4/q%3A50/f%3Awebp/plain/gi/assets/fea1f8188e5a5deac14720af6384df91.png'}},
   pingmo:{name:lang==='en'?'Pingmo':'Пинмо',vision:'Hydro',weapon:'Polearm',nation:'Liyue',rarity:5,gachabaseId:10000142,gachabaseUrl:'https://gi.gachabase.net/characters/10000142/pingmo/beta?lang=en',apiName:'Pingmo',img:{card:'https://i.gachabase.net/tpCsBmx2ne9t7A0CMLIFCCOuz0Omyd5HQy3_xSL__Qs/q%3A50/f%3Awebp/plain/gi/assets/90edd6c17ee3bd0289e76e51c64f5fcf.png'}}
  };
  const requestKey=isTravelerProfile()?travelerDataKey():key;
  try{character=await get(API+'/characters/'+encodeURIComponent(requestKey));}
  catch(error){
   if(custom[key])character=custom[key];
   else if(isTravelerProfile()){
    try{character=await get(API+'/characters/traveler');}
    catch{character={name:'Traveler',vision:selectedTravelerElement,weapon:'Sword',rarity:5,nation:'Teyvat',apiName:requestKey};}
   }else{
    const snapshot=await loadCatalog();
    const records=snapshot?.characters||[];
    const alias=CHARACTER_IMAGE_ALIASES[key];
    character=records.find(row=>row.key===requestKey||row.key===alias||
     normalizeAssetKey(row.name)===requestKey||normalizeAssetKey(row.nameEn)===requestKey||
     normalizeAssetKey(row.apiName)===requestKey);
    if(!character){
     for(const slug of gameDataCandidates(requestKey)){
      try{
       const row=await get(GAME_DATA+'English/characters/'+slug+'.json');
       character={name:row.name,vision:row.elementText,weapon:row.weaponText,rarity:row.rarity,nation:row.region,description:row.description};
       break;
      }catch{}
     }
    }
    if(!character)throw error;
   }
  }
  if(custom[key])character={...custom[key],...character,img:{...(character.img||{}),...custom[key].img}};
  character.apiName=isTravelerProfile()?requestKey:(character.apiName||character.name||requestKey);
  baseCharacter={...character};
  await Promise.all([
   loadDictionaries(),
   loadSupabaseAssetCatalog().catch(error=>{console.warn('Supabase character artwork unavailable:',error);return null;})
  ]);
  character=await loadLocalizedGameData(baseCharacter,requestKey);
  if(isTravelerProfile())applyTravelerIdentity();
  recordRecentCharacterView();
  renderHero();
  await loadBuildIndex();
  syncStaticLabels();
  renderTab();
 }catch(error){
  console.warn('Character profile could not be loaded:',error);
  hero.innerHTML='<div class="detail-empty-build"><h2>'+t('loadError')+'</h2><p>'+t('retry')+'</p><a href="characters.html">'+t('backCatalog')+'</a></div>';
 }
}
document.querySelectorAll('[data-tab]').forEach(button=>button.addEventListener('click',()=>switchTab(button.dataset.tab)));
document.addEventListener('click',event=>{
 const link=event.target.closest('a[href="#character-detail-content"]');
 if(link){event.preventDefault();switchTab('build');content.scrollIntoView({behavior:'smooth'});}
});
document.addEventListener('aurum-language-change',event=>{
 const next=event.detail?.language==='en'?'en':'ru';
 if(next!==lang){lang=next;load();}
});
load();
})();