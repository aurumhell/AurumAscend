(() => {
  'use strict';
  const DATA_URL='data/character-tier-list.json';
  const ROLE_TIERS_URL='data/character-role-tiers-7.3.json';
  const CONSTELLATION_URL='data/character-constellation-tiers-7.3.json';
  const API='https://genshin-api.deve.sh';
  const ALT_API='https://genshin.jmp.blue';
  const NAMES_URL='https://raw.githubusercontent.com/Genshin-Impact-Helper-Team/genshin-builds/main/src/i18n';
  const GUIDE_ASSET_BASE='https://raw.githubusercontent.com/Genshin-Impact-Helper-Team/genshin-builds/main/src/assets/character-assets/';
  const $=selector=>document.querySelector(selector);
  const content=$('#tier-content'),search=$('#tier-search'),filters=$('#tier-filters');
  const viewButtons=$('#tier-view-modes'),constellationControls=$('#tier-constellation-controls');
  const constellationFilters=$('#tier-constellation-filters');
  let language='ru',data=null,roleTierData=null,constellationData=null,dictionary={};
  let activeView='roles',activeTier='all',activeConstellation='all',query='';
  let characterAssets={},apiCharacterIcons={},apiCharacterRecords={};
  try{language=localStorage.getItem('aurumascend-language')==='en'?'en':'ru';}catch{}

  const extraRu={
    anastasya:'Анастасия',danica:'Даника',vodyanitsa:'Водяница',mitya:'Митя',vesna:'Весна',odette:'Одетта',sandrone:'Сандроне',nicole:'Николь',
    columbina:'Коломбина',lauma:'Лаума',xilonen:'Шилонен',citlali:'Ситлали',furina:'Фурина',skirk:'Скирк',flins:'Флинс',ineffa:'Инеффа',zibai:'Цзы Бай',nefer:'Нефер',
    lohen:'Лохен',durin:'Дурин',linnea:'Линнея',varka:'Варка',mavuika:'Мавуика',varesa:'Вареса',iansan:'Иансан',chasca:'Часка',escoffier:'Эскофье',
    valeriy:'Валерий',mualani:'Муалани',alyosha:'Алёша',kinich:'Кинич',wriothesley:'Ризли',prune:'Прун',illuga:'Иллуга',aino:'Айно',
    'yumemizuki-mizuki':'Юмэмидзуки Мидзуки',manekin:'Манекен'
  };
  const aliases={
    'raiden shogun':'shogun-raiden','raiden':'shogun-raiden','kazuha':'kaedehara-kazuha','ayaka':'kamisato-ayaka','ayato':'kamisato-ayato',
    'kokomi':'sangonomiya-kokomi','itto':'arataki-itto','heizou':'shikanoin-heizou','mizuki':'yumemizuki-mizuki','kuki':'kuki-shinobu',
    'traveler (anemo)':'traveler-aether','traveler (geo)':'traveler-aether','traveler (electro)':'traveler-aether',
    'traveler (dendro)':'traveler-aether','traveler (hydro)':'traveler-aether','traveler (pyro)':'traveler-aether','traveler (cryo)':'traveler-aether'
  };
  const ASSET_ALIASES={
    'raiden shogun':'raiden','kazuha':'kazuha','kaedehara kazuha':'kazuha',
    'kamisato ayaka':'ayaka','ayaka':'ayaka','kamisato ayato':'ayato','ayato':'ayato',
    'sangonomiya kokomi':'kokomi','kokomi':'kokomi','arataki itto':'itto','itto':'itto',
    'shikanoin heizou':'heizou','heizou':'heizou','kuki shinobu':'kuki','kuki':'kuki',
    'yae miko':'yae','kujou sara':'sara','yun jin':'yun-jin',
    'traveler (anemo)':'aether-anemo','traveler (geo)':'aether-geo','traveler (electro)':'aether-electro',
    'traveler (dendro)':'aether-dendro','traveler (hydro)':'aether-hydro','traveler (pyro)':'aether-pyro','traveler (cryo)':'aether-cryo'
  };
  const GUIDE_ASSET_ALIASES={
    raiden:'shogun-raiden',ayaka:'kamisato-ayaka',ayato:'kamisato-ayato',kokomi:'sangonomiya-kokomi',
    itto:'arataki-itto',heizou:'shikanoin-heizou',kazuha:'kaedehara-kazuha',yae:'yae-miko',sara:'kujou-sara',
    'yun-jin':'yun-jin','aether-anemo':'traveler','aether-geo':'traveler','aether-electro':'traveler',
    'aether-dendro':'traveler','aether-hydro':'traveler','aether-pyro':'traveler','aether-cryo':'traveler'
  };
  const ALT_API_ALIASES={
    raiden:'raiden-shogun',ayaka:'kamisato-ayaka',ayato:'kamisato-ayato',kazuha:'kaedehara-kazuha',
    kokomi:'sangonomiya-kokomi',itto:'arataki-itto',heizou:'shikanoin-heizou',kuki:'kuki-shinobu',
    yae:'yae-miko',sara:'kujou-sara',
    'aether-anemo':'traveler-anemo','aether-geo':'traveler-geo','aether-electro':'traveler-electro',
    'aether-dendro':'traveler-dendro','aether-hydro':'traveler-hydro','aether-pyro':'traveler-pyro','aether-cryo':'traveler-cryo'
  };
  const LOCAL_ICON_OVERRIDES={
    anastasya:'tsaritsa-icon.png',
    danica:'danica-icon.webp',
    'aether-anemo':'https://enka.network/ui/UI_AvatarIcon_PlayerBoy.png',
    'aether-geo':'https://enka.network/ui/UI_AvatarIcon_PlayerBoy.png',
    'aether-electro':'https://enka.network/ui/UI_AvatarIcon_PlayerBoy.png',
    'aether-dendro':'https://enka.network/ui/UI_AvatarIcon_PlayerBoy.png',
    'aether-hydro':'https://enka.network/ui/UI_AvatarIcon_PlayerBoy.png',
    'aether-pyro':'https://enka.network/ui/UI_AvatarIcon_PlayerBoy.png',
    'aether-cryo':'https://enka.network/ui/UI_AvatarIcon_PlayerBoy.png'
  };
  const slug=value=>String(value||'').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  function canonicalName(name){
    const raw=String(name||'').trim();
    const match=raw.match(/^(?:Traveler\s*\((Anemo|Cryo|Dendro|Electro|Geo|Hydro|Pyro)\)|(Anemo|Cryo|Dendro|Electro|Geo|Hydro|Pyro) Traveler|Traveler (Anemo|Cryo|Dendro|Electro|Geo|Hydro|Pyro))$/i);
    if(!match)return raw;
    const element=(match[1]||match[2]||match[3]).toLowerCase();
    return 'Traveler ('+element[0].toUpperCase()+element.slice(1)+')';
  }
  const travelerElement=name=>{const match=canonicalName(name).match(/Traveler \(([^)]+)\)/i);return match?.[1]||'';};
  function keyFor(name){const raw=canonicalName(name).trim();return aliases[raw.toLowerCase()]||slug(raw);}
  function assetKeyFor(name){
    const raw=canonicalName(name).trim();
    return ASSET_ALIASES[raw.toLowerCase()]||slug(raw);
  }
  function altApiKeyFor(name){
    const key=assetKeyFor(name);
    return ALT_API_ALIASES[key]||key;
  }
  function localizedName(name){
    const canonical=canonicalName(name);
    const element=travelerElement(canonical);
    if(element){
      if(language==='en')return element+' Traveler';
      const labels={Anemo:'Анемо',Cryo:'Крио',Dendro:'Дендро',Electro:'Электро',Geo:'Гео',Hydro:'Гидро',Pyro:'Пиро'};
      return 'Путешественник ('+(labels[element]||element)+')';
    }
    if(language==='en')return canonical;
    const key=keyFor(canonical);
    return dictionary[key]||extraRu[key]||canonical;
  }
  function linkFor(name){
    const element=travelerElement(name);
    if(element)return 'character.html?name=traveler-aether&element='+encodeURIComponent(element.toLowerCase());
    return 'character.html?name='+encodeURIComponent(keyFor(name));
  }
  function safeImageUrl(value){
    if(typeof value!=='string'||!value.trim()||value.includes('..'))return false;
    return /^https:\/\//i.test(value)||/^[a-z0-9_./-]+\.(?:png|webp|jpe?g)$/i.test(value);
  }
  function guidePortrait(name){
    const key=assetKeyFor(name);
    const alias=GUIDE_ASSET_ALIASES[key]||key;
    const record=apiCharacterRecords[key]||apiCharacterRecords[slug(name)]||{};
    const traveler=travelerElement(name);
    const element=String(traveler||record.vision||record.element||record.weapon_data?.element||'').toLowerCase();
    const rarity=Number(record.rarity||record.stars||record.rarity_stars||(traveler?5:0));
    if(!/^(anemo|cryo|dendro|electro|geo|hydro|pyro)$/.test(element)||![4,5].includes(rarity))return '';
    return GUIDE_ASSET_BASE+element+'/'+rarity+'/'+alias+'/portrait.webp';
  }
  function imageCandidates(name){
    const key=assetKeyFor(name);
    const registered=characterAssets[key]||{};
    const api=apiCharacterIcons[key]||[];
    const altKey=altApiKeyFor(name);
    const urls=[
      registered.icon,registered['icon-big'],registered.avatar,registered.head,registered['character-icon'],
      ...api,LOCAL_ICON_OVERRIDES[key],guidePortrait(name),
      ALT_API+'/characters/'+encodeURIComponent(altKey)+'/icon',
      ALT_API+'/characters/'+encodeURIComponent(altKey)+'/icon-big'
    ];
    return [...new Set(urls.filter(safeImageUrl))];
  }
  function imageTag(name){
    const urls=imageCandidates(name);
    const first=urls.shift();
    const placeholder='<span class="tier-character-icon-placeholder" aria-hidden="true">✦</span>';
    if(!first)return placeholder;
    return '<img class="tier-character-icon" src="'+esc(first)+'" data-fallback="'+esc(urls.join('|'))+'" data-placeholder="✦" alt="" loading="lazy" decoding="async" onerror="if(this.dataset.fallback){const candidates=this.dataset.fallback.split(\'|\');const next=candidates.shift();this.dataset.fallback=candidates.join(\'|\');if(next){this.src=next;return;}}const fallback=document.createElement(\'span\');fallback.className=\'tier-character-icon-placeholder\';fallback.setAttribute(\'aria-hidden\',\'true\');fallback.textContent=this.dataset.placeholder||\'✦\';this.replaceWith(fallback);">';
  }
  async function loadCharacterAssets(){
    const client=window.GenshinSupabase;
    if(!client?.getRegisteredAssets)return;
    const rows=await client.getRegisteredAssets('character');
    characterAssets={};
    const iconTypes=new Set(['icon','icon-big','avatar','head','character-icon']);
    (Array.isArray(rows)?rows:[]).forEach(asset=>{
      if(asset.owner_type!=='character'||!asset.owner_id||!asset.asset_type||!asset.public_url)return;
      const type=String(asset.asset_type).toLowerCase();
      if(!iconTypes.has(type))return;
      const owner=slug(asset.owner_id);
      const record=characterAssets[owner]||(characterAssets[owner]={});
      record[type]=asset.public_url;
    });
  }
  async function loadApiCharacterIcons(){
    const response=await fetch(API+'/characters?details=true&sort=name&order=asc',{headers:{Accept:'application/json'},cache:'no-cache'});
    if(!response.ok)throw new Error('Genshin character API HTTP '+response.status);
    const payload=await response.json();
    if(!Array.isArray(payload.characters))throw new Error('Genshin character API returned an invalid roster.');
    apiCharacterIcons={};
    apiCharacterRecords={};
    payload.characters.forEach(character=>{
      const images=character.img||{};
      const candidates=[images.icon,images['icon-big']].filter(safeImageUrl);
      const aliases=new Set([
        slug(character.key||''),slug(character.name||''),
        assetKeyFor(character.name||character.key),
        assetKeyFor(character.key||character.name),
        altApiKeyFor(character.name||character.key)
      ].filter(Boolean));
      aliases.forEach(key=>{
        apiCharacterRecords[key]=character;
        if(candidates.length)apiCharacterIcons[key]=[...new Set([...(apiCharacterIcons[key]||[]),...candidates])];
      });
    });
  }
  const ROLE_COLUMNS=[
    {key:'main-dps',label:{ru:'Основной ДД',en:'Main DPS'},note:{ru:'Урон на поле',en:'On-field damage'}},
    {key:'sub-dps',label:{ru:'Саб-ДД',en:'Sub-DPS'},note:{ru:'Урон и реакции вне поля',en:'Off-field damage and reactions'}},
    {key:'support',label:{ru:'Поддержка',en:'Support'},note:{ru:'Баффы, дебаффы и выживаемость',en:'Buffs, debuffs and sustain'}}
  ];
  const CONSTELLATION_COLUMNS=[
    {key:'on-field-dps',label:{ru:'Основной ДД',en:'On-Field DPS'},note:{ru:'Персонаж на поле',en:'On-field carry'}},
    {key:'damage-support',label:{ru:'Саб-ДД',en:'Damage Support'},note:{ru:'Урон из кармана',en:'Off-field damage'}},
    {key:'pure-support-sustain',label:{ru:'Саппорт / Sustain',en:'Pure Support / Sustain'},note:{ru:'Баффы, лечение и щиты',en:'Buffs, healing and shields'}}
  ];
  function sourceForView(){
    if(activeView==='roles')return roleTierData;
    if(activeView==='constellations')return constellationData;
    return data;
  }
  function columnsForView(){
    if(activeView==='roles')return ROLE_COLUMNS;
    if(activeView==='constellations')return CONSTELLATION_COLUMNS;
    return [{key:'overall',label:{ru:'Общая оценка',en:'Overall'},note:{ru:'Все роли вместе',en:'All roles combined'}}];
  }
  function tierGroupsForView(){
    if(activeView==='roles')return roleTierData?.tiers||[];
    if(activeView==='constellations')return constellationData?.tiers||[];
    return data?.tiers||[];
  }
  function tierListForGroup(group,column){
    if(activeView==='roles')return group.roles?.[column]||[];
    if(activeView==='constellations')return group.roles?.[column]||[];
    return group.characters||[];
  }
  const DISPLAY_TIERS = ['S', 'A', 'B', 'C', 'D'];
  // Preserve the publisher's original rank on each card when grouping its scale.
  const DISPLAY_RANK = {SS:'S', 'S+':'S', T0:'S', 'T0.5':'S', T1:'A', 'T1.5':'A', T2:'B', T3:'B', T4:'C', T5:'D'};
  function sourceLabel(){
    const meta=sourceForView();
    return meta.source?.name||meta.source;
  }
  function syncCopy(){
    const en=language==='en';
    const strings={
      title:en?'Character tier list':'Тир-лист персонажей',
      back:en?'← Character directory':'← К каталогу персонажей',
      methodTitle:en?'How to read this tier list':'Как читать этот тир-лист',
      methodFactors:en?'Compare characters within the same source and role. Cards show the publisher’s original tier. For the S–D board, Icy Veins S+ and GenshinLab SS are grouped with S. Prydwen T0–T0.5 → S, T1–T1.5 → A, T2–T3 → B, T4 → C, T5 → D.':'Сравнивайте персонажей внутри одного источника и одной роли. На карточках указан исходный тир. В сетке S–D уровни S+ от Icy Veins и SS от GenshinLab входят в S. Шкала Prydwen: T0–T0.5 → S, T1–T1.5 → A, T2–T3 → B, T4 → C, T5 → D.',
      rolesMode:en?'By combat role':'По позициям',
      constellationMode:en?'Constellation-aware':'С учётом созвездий',
      overallMode:en?'Overall ranking':'Общий рейтинг',
      sourcesTitle:en?'Sources and scope':'Источники и рамки оценки',
      patchNotes:en?'Official Version 7.3 patch notes':'Официальные изменения версии 7.3',
      roleSourceNote:en?'Role-specific assessment. A character can have different placements in different roles.':'Рейтинг внутри отдельных позиций. Один персонаж может иметь разные тиры в разных ролях.',
      constellationSourceNote:en?'The source still lists Stygian Onslaught as Version 7.2, so only its Version 7.3 Overall snapshot is used here.':'Режим Stygian Onslaught у источника всё ещё относится к 7.2, поэтому здесь используется только срез Overall 7.3.',
      overallSourceNote:en?'A global character ranking, not a separate assessment of each Main DPS / Sub-DPS / Support role.':'Это общий рейтинг персонажа, а не отдельная оценка его Main DPS / Sub DPS / Support роли.',
      noPlacementNote:en?'If a character is absent from a column, the selected source has no placement for that character in that role in this snapshot. This is not proof that the character is unusable.':'Если персонаж отсутствует в конкретной колонке, это означает отсутствие оценки у выбранного источника в этом срезе, а не доказательство его непригодности.',
      constellationFilterTitle:en?'Constellation baseline in source':'Базовое созвездие в источнике'
    };
    document.querySelectorAll('[data-tier-i18n]').forEach(node=>{
      const key=node.dataset.tierI18n;
      if(strings[key])node.textContent=strings[key];
    });
    search.placeholder=en?'Search characters…':'Поиск персонажа…';
    search.setAttribute('aria-label',en?'Search characters':'Поиск персонажа');
    document.documentElement.lang=language;
    document.title=en?'AurumAscend — Character Tier List':'AurumAscend — Тир-лист персонажей';
    const roleSource=$('#tier-role-source');
    if(roleSource)roleSource.textContent=en?'Icy Veins · Version 7.3 role rankings':'Icy Veins · ролевые рейтинги версии 7.3';
    const constSource=$('#tier-constellation-source');
    if(constSource)constSource.textContent=en?'Prydwen · Version 7.3 Overall and constellation baselines':'Prydwen · Overall 7.3 и базовые созвездия';
    const globalSource=$('#tier-source');
    if(globalSource)globalSource.textContent=en?'GenshinLab · Version 7.3 overall tier list':'GenshinLab · общий тир-лист версии 7.3';
    const constNote=$('#tier-constellation-note');
    if(constNote)constNote.textContent=en
      ?'C on a card is the constellation at which the source evaluated that character in that specific role. It is not a required constellation.'
      :'C на карточке — созвездие, на котором источник оценивал позицию персонажа в конкретной роли. Это не обязательное условие для игры.';
    const roleVerified=$('#tier-role-verified');
    if(roleVerified)roleVerified.textContent=(en?'Updated: ':'Обновлено: ')+new Intl.DateTimeFormat(en?'en-GB':'ru-RU').format(new Date((roleTierData?.updatedAt||'2026-12-15')+'T12:00:00Z'))+'.';
    const constVerified=$('#tier-constellation-verified');
    if(constVerified)constVerified.textContent=(en?'Updated: ':'Обновлено: ')+new Intl.DateTimeFormat(en?'en-GB':'ru-RU').format(new Date((constellationData?.updatedAt||'2026-12-16')+'T12:00:00Z'))+'.';
  }
  function syncModeCopy(){
    const en=language==='en';
    const meta=sourceForView();
    const updated=meta?.checkedAt||meta?.updatedAt||data?.updatedAt;
    $('#tier-version').textContent='Genshin Impact '+(meta?.gameVersion||data?.version||'7.3');
    $('#tier-updated').textContent=(en?'Checked: ':'Сверено: ')+new Intl.DateTimeFormat(en?'en-US':'ru-RU').format(new Date(updated+'T12:00:00Z'));
    const note=$('#tier-view-note'),method=$('#tier-methodology');
    if(activeView==='roles'){
      note.textContent=en
        ?'Icy Veins ranks Main DPS, Sub-DPS and Support separately. Compare characters within the same column: the same tier across different roles is not a direct power comparison.'
        :'Icy Veins отдельно оценивает Main DPS, Sub-DPS и Support. Сравнивай персонажей внутри одной колонки: одинаковый тир в разных ролях не означает одинаковую силу.';
      method.textContent=en
        ?'Method: Icy Veins evaluates role performance using damage, ease of play, elemental application, team buffs and usage. Characters within one tier are not strictly ordered; the placement is a broad estimate.'
        :'Методика: Icy Veins оценивает персонажей внутри роли по урону, удобству игры, наложению элементов, усилению команды и востребованности. Персонажи внутри одного тира не ранжируются строго по местам — это общая оценка.';
    }else if(activeView==='constellations'){
      note.textContent=en
        ?'Prydwen Overall 7.3 is split into On-Field DPS, Damage Support and Pure Support / Sustain. The C badge records the constellation assumption for that exact placement. A character may have different C baselines in different roles.'
        :'Prydwen Overall 7.3 разделён на On-Field DPS, Damage Support и Pure Support / Sustain. Значок C показывает созвездие, на котором выставлена именно эта позиция. У одного персонажа базовое созвездие может различаться по ролям.';
      method.textContent=constellationData?.constellationMeaning?.[language]||'';
    }else{
      note.textContent=en
        ?'GenshinLab overall ranking places each character once. It is useful for a broad snapshot, but it does not separate their performance as Main DPS, Sub-DPS or Support.'
        :'GenshinLab даёт одну общую оценку на персонажа. Это удобно для общего обзора, но рейтинг не разделяет эффективность в ролях Основного ДД, Саб-ДД и Поддержки.';
      method.textContent=en?(data?.methodologyEn||data?.methodology||''):(data?.methodology||'');
    }
    constellationControls.hidden=activeView!=='constellations';
  }
  function tagLabel(tag){
    const labels=language==='en'
      ?{"NEW":"NEW","comfort":"Comfort","flexible":"Flexible","CC":"Crowd control","high app":"High application","driver":"Driver","reaction":"Reaction","expert -1":"High execution (-1)","expert -2":"High execution (-2)","restricted-endgame":"Not eligible for some endgame modes"}
      :{"NEW":"НОВИНКА","comfort":"Комфорт","flexible":"Гибкий","CC":"Контроль","high app":"Частое наложение","driver":"Драйвер","reaction":"Реакция","expert -1":"Сложная механика (−1)","expert -2":"Сложная механика (−2)","restricted-endgame":"Не участвует в некоторых эндгейм-режимах"};
    if(String(tag).startsWith('partner:'))return (language==='en'?'Partner: ':'Партнёр: ')+String(tag).slice(8).trim();
    return labels[tag]||tag;
  }
  function renderCharacterCard(value, originalTier){
    const record=typeof value==='string'?{name:value}:value;
    const name=canonicalName(record.name);
    const c=Number.isInteger(record.constellation)?record.constellation:null;
    const tags=Array.isArray(record.tags)?record.tags:[];
    const element=travelerElement(name);
    const publisher=sourceLabel();
    const sourceUrl=sourceForView().source?.url||data.sourceUrl;
    const sourceText=publisher+' · '+originalTier;
    const sourceTitle=(language==='en'?'Original rating for ':'Исходная оценка для ')+localizedName(name)+': '+sourceText;
    return '<article class="tier-character-card" data-character-key="'+esc(assetKeyFor(name))+'" data-character-name="'+esc(name)+'"'+(c!==null?' data-constellation="'+c+'"':'')+'>'+
      '<a class="tier-character-profile" href="'+esc(linkFor(name))+'">'+
      '<span class="tier-character-art">'+imageTag(name)+'</span>'+
      '<span class="tier-character-copy"><b class="tier-character-name">'+esc(localizedName(name))+'</b>'+
      (element?'<small class="tier-character-element">'+esc(element)+'</small>':'')+
      (tags.length?'<small class="tier-character-tags">'+tags.map(tag=>esc(tagLabel(tag))).join(' · ')+'</small>':'')+
      '</span>'+
      (c!==null?'<span class="tier-constellation-badge" title="'+esc(language==='en'?'Source constellation baseline':'Созвездие в оценке источника')+'">C'+c+'</span>':'')+
      '</a><a class="tier-character-source" href="'+esc(sourceUrl)+'" aria-label="'+esc(sourceTitle)+'" target="_blank" rel="noopener noreferrer">'+esc(sourceText)+'</a></article>';
  }
  function syncTierFilters(){
    const en=language==='en';
    const options=[['all',en?'All tiers':'Все тиры'],...DISPLAY_TIERS.map(tier=>[tier,tier])];
    filters.innerHTML=options.map(([tier,label])=>{
      const active=activeTier===tier;
      return '<button type="button" class="directory-chip '+(active?'is-active':'')+'" data-tier="'+tier+'" aria-pressed="'+active+'">'+label+'</button>';
    }).join('');
  }
  function matchesSearch(name,needle,tags=[]){
    if(!needle)return true;
    return canonicalName(name).toLowerCase().includes(needle)||
      localizedName(name).toLowerCase().includes(needle)||
      tags.some(tag=>String(tag).toLowerCase().includes(needle)||tagLabel(tag).toLowerCase().includes(needle));
  }
  function render(){
    if(!data||!roleTierData||!constellationData)return;
    const columns=columnsForView();
    const needle=query.trim().toLowerCase();
    const groups=tierGroupsForView();
    const header='<div class="tier-board-header"><div class="tier-board-corner">'+(language==='en'?'Tier':'Тир')+'</div>'+
      columns.map(column=>'<div class="tier-board-column-head"><b>'+esc(column.label[language])+'</b><small>'+esc(column.note[language])+'</small></div>').join('')+'</div>';
    let hasResults=false;
    const rows=DISPLAY_TIERS.filter(tier=>activeTier==='all'||tier===activeTier).map(tier=>{
      const matchingGroups=groups.filter(group=>(DISPLAY_RANK[group.tier]||group.tier)===tier);
      let hasEntries=false;
      const cells=columns.map(column=>{
        const cards=matchingGroups.flatMap(group=>tierListForGroup(group,column.key)
          .filter(item=>activeView!=='constellations'||activeConstellation==='all'||item.constellation===Number(activeConstellation))
          .filter(item=>matchesSearch(typeof item==='string'?item:item.name,needle,item.tags||[]))
          .map(item=>renderCharacterCard(item,group.tier)));
        if(cards.length)hasEntries=true;
        return '<div class="tier-board-cell" data-role="'+esc(column.key)+'"'+(cards.length?'':' data-empty="true"')+'>'+
          (columns.length>1?'<h3 class="tier-board-cell-mobile-head">'+esc(column.label[language])+'</h3>':'')+
          (cards.length?'<div class="tier-board-cards">'+cards.join('')+'</div>':'')+
          '</div>';
      }).join('');
      if(!hasEntries)return '';
      hasResults=true;
      return '<section class="tier-board-row" data-tier="'+tier+'" aria-label="'+esc((language==='en'?'Tier ':'Тир ')+tier)+'">'+
        '<h2 class="tier-board-rank tier-rank-'+tier.toLowerCase()+'"><b>'+tier+'</b></h2>'+cells+'</section>';
    }).join('');
    content.innerHTML=hasResults
      ? '<div class="tier-board-viewport"><div class="tier-board" style="--tier-board-columns:'+columns.length+'">'+header+rows+'</div></div>'
      : '<div class="directory-empty-state"><b>'+(language==='en'?'No characters found':'Персонажи не найдены')+'</b><p>'+(language==='en'?'Try a different search, tier or constellation.':'Измени поиск, тир или созвездие.')+'</p></div>';
  }
  function setView(view){
    if(!['roles','constellations','overall'].includes(view))return;
    activeView=view;activeTier='all';activeConstellation='all';
    viewButtons.querySelectorAll('[data-view]').forEach(button=>{
      const active=button.dataset.view===view;
      button.classList.toggle('is-active',active);button.setAttribute('aria-pressed',String(active));
    });
    constellationFilters.querySelectorAll('[data-constellation]').forEach(button=>button.classList.toggle('is-active',button.dataset.constellation==='all'));
    syncTierFilters();syncModeCopy();render();
  }
  async function init(){
    try{
      const [tierResponse,rolesResponse,constellationResponse]=await Promise.all([
        fetch(DATA_URL,{headers:{Accept:'application/json'},cache:'no-cache'}),
        fetch(ROLE_TIERS_URL,{headers:{Accept:'application/json'},cache:'no-cache'}),
        fetch(CONSTELLATION_URL,{headers:{Accept:'application/json'},cache:'no-cache'})
      ]);
      if(!tierResponse.ok)throw new Error('Overall tier list HTTP '+tierResponse.status);
      if(!rolesResponse.ok)throw new Error('Role tier list HTTP '+rolesResponse.status);
      if(!constellationResponse.ok)throw new Error('Constellation tier list HTTP '+constellationResponse.status);
      data=await tierResponse.json();
      roleTierData=await rolesResponse.json();
      constellationData=await constellationResponse.json();
      if(!roleTierData.tiers?.length||!constellationData.tiers?.length)throw new Error('A tier view is empty.');
      if(!ROLE_COLUMNS.every(role=>roleTierData.tiers.some(group=>Array.isArray(group.roles?.[role.key]))))throw new Error('Role tier columns are incomplete.');
      if(!CONSTELLATION_COLUMNS.every(role=>constellationData.tiers.some(group=>Array.isArray(group.roles?.[role.key]))))throw new Error('Constellation tier columns are incomplete.');
      $('#tier-source').href=data.sourceUrl;
      $('#tier-role-source').href=roleTierData.source.url;
      $('#tier-constellation-source').href=constellationData.source.url;
      syncCopy();setView('roles');
      const refreshPortraits=()=>content.querySelectorAll('.tier-character-card').forEach(card=>{
        const art=card.querySelector('.tier-character-art');
        art.innerHTML=imageTag(card.dataset.characterName);
      });
      const namesLanguage=language;
      await Promise.allSettled([
        loadCharacterAssets().then(refreshPortraits),
        loadApiCharacterIcons().then(refreshPortraits),
        (async()=>{try{
          const names=await fetch(NAMES_URL+'/'+namesLanguage+'/characters.json');
          if(!names.ok)return;
          const translated=await names.json();
          if(language===namesLanguage){dictionary=translated;render();}
        }catch{}})()
      ]);

    }catch(error){
      content.innerHTML='<div class="directory-loading-card"><b>'+(language==='en'?'Tier list unavailable':'Не удалось загрузить тир-лист')+'</b><small>'+esc(error.message)+'</small></div>';
    }
  }
  search.addEventListener('input',()=>{query=search.value;render();});
  viewButtons.addEventListener('click',event=>{
    const button=event.target.closest('[data-view]');
    if(button)setView(button.dataset.view);
  });
  filters.addEventListener('click',event=>{
    const button=event.target.closest('[data-tier]');
    if(!button)return;
    activeTier=button.dataset.tier;syncTierFilters();
    filters.querySelector('[aria-pressed="true"]')?.focus();
    render();
  });
  constellationFilters.addEventListener('click',event=>{
    const button=event.target.closest('[data-constellation]');
    if(!button)return;
    activeConstellation=button.dataset.constellation;
    constellationFilters.querySelectorAll('[data-constellation]').forEach(node=>node.classList.toggle('is-active',node===button));
    render();
  });
  document.addEventListener('aurum-language-change',async event=>{
    language=event.detail?.language==='en'?'en':'ru';
    if(!data)return;
    try{const names=await fetch(NAMES_URL+'/'+language+'/characters.json');dictionary=names.ok?await names.json():{};}catch{dictionary={};}
    syncCopy();syncModeCopy();syncTierFilters();render();
  });
  init();
})();
