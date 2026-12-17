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
    'yumemizuki-mizuki':'Юмэмидзуки Мидзуки'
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
  function roleTitle(role){
    const titles=language==='en'
      ?{'main-dps':'Main DPS','sub-dps':'Sub-DPS','support':'Support'}
      :{'main-dps':'Основной ДД','sub-dps':'Саб-ДД','support':'Поддержка'};
    return titles[role]||role;
  }
  function roleDescription(role){
    const definition=roleData?.roleDefinitions?.[role];
    return definition?.[language]||'';
  }
  function syncCopy(){
    const en=language==='en';
    const version=data?.version||'—';
    const roleVersion=roleData?.version||version;
    const strings={
      eyebrow:en?'META · VERSION '+version:'МЕТА · ВЕРСИЯ '+version,
      title:en?'Character tier list':'Тир-лист персонажей',
      intro:en?'A comparative snapshot of character performance in the current game version. Browse the roster by combat role; characters may appear in more than one role.':'Сравнение персонажей по общей эффективности в текущей версии игры. Переключайся между боевыми ролями: персонаж может подходить сразу для нескольких.',
      back:en?'← Character directory':'← К каталогу персонажей',
      sourceLabel:en?'Overall tier source:':'Источник общего рейтинга:',
      disclaimer:en?'This is a third-party, subjective ranking. Placement depends on team composition, investment and content.':'Рейтинг сторонний и субъективный; положение персонажа зависит от состава отряда, инвестиций и игрового контента.',
      rolesTitle:en?'Browse by combat role':'Роли персонажей',
      roleNote:en?'Role labels follow the Version '+roleVersion+' role guide. SS–D remains GenshinLab’s overall ranking, not a role-specific ranking.':'Роли сверены с гайдом версии '+roleVersion+'. Ранг SS–D остаётся общим рейтингом GenshinLab, а не оценкой персонажа внутри конкретной роли.',
      roleSourceLabel:en?'Roles:':'Роли:',
      roleOverlap:en?'A character may appear in more than one role.':'Один герой может встречаться в нескольких ролях.',
      freshnessLabel:en?'Freshness cross-check:':'Сверка свежести:',
      freshnessNote:en?'Prydwen is a newer independent snapshot; rankings from different publishers are not merged.':'Prydwen — более свежий независимый срез; рейтинги разных редакций не объединяются.'
    };
    document.querySelectorAll('[data-tier-i18n]').forEach(node=>{const k=node.dataset.tierI18n;if(strings[k])node.textContent=strings[k];});
    search.placeholder=en?'Search characters…':'Поиск персонажа…';
    const all=filters.querySelector('[data-tier="all"]');if(all)all.textContent=en?'All tiers':'Все уровни';
    roleFilters.querySelectorAll('[data-role]').forEach(button=>{
      button.textContent=button.dataset.role==='all'
        ?(en?'All roles':'Все роли')
        :roleTitle(button.dataset.role);
    });
    const roleTitleNode=$('#tier-role-title');if(roleTitleNode)roleTitleNode.textContent=strings.rolesTitle;
    const roleNoteNode=$('#tier-role-note');if(roleNoteNode)roleNoteNode.textContent=strings.roleNote;
    document.documentElement.lang=language;
    $('#tier-updated').textContent=(en?'Updated: ':'Обновлено: ')+new Intl.DateTimeFormat(en?'en-US':'ru-RU').format(new Date(data.updatedAt+'T12:00:00Z'));
    const method=en?(data.methodologyEn||data.methodology):(data.methodology||'');
    $('#tier-methodology').textContent=en?'Methodology: '+method:'Методология: '+method;
    $('#tier-source').textContent=en?'GenshinLab · Version '+version+' Tier List':'GenshinLab · тир-лист версии '+version;
    const roleSource=$('#tier-role-source');
    if(roleSource)roleSource.textContent=en?'Icy Veins · Version '+roleVersion+' character roles':'Icy Veins · роли персонажей версии '+roleVersion;
    const verified=$('#tier-role-verified');
    if(verified){
      const checked=roleData?.verifiedAt?new Intl.DateTimeFormat(en?'en-GB':'ru-RU').format(new Date(roleData.verifiedAt+'T12:00:00Z')):'';
      verified.textContent=checked?(en?'Verified: '+checked+'.':'Проверено: '+checked+'.'):'';
    }
    document.title=en?'AurumAscend — Character Tier List':'AurumAscend — Тир-лист персонажей';
  }
  function renderTierGroup(group,characters){
    if(!characters.length)return '';
    return '<section class="tier-group tier-'+esc(group.tier.toLowerCase())+'"><header class="tier-group-heading"><span>'+esc(group.tier)+'</span><div><h2>'+esc(language==='en'?'Tier '+group.tier:'Уровень '+group.tier)+'</h2><small>'+characters.length+' '+(language==='en'?'characters':'персонажей')+'</small></div></header><div class="tier-character-grid">'+characters.map(name=>'<a class="tier-character-card" href="'+esc(linkFor(name))+'" data-character-key="'+esc(assetKeyFor(name))+'"><div class="tier-character-art">'+imageTag(name)+'</div><span class="tier-character-copy"><b class="tier-character-name">'+esc(localizedName(name))+'</b><small class="tier-character-element">'+esc(travelerElement(name)||'')+'</small></span><span class="tier-card-arrow" aria-hidden="true">↗</span></a>').join('')+'</div></section>';
  }
  function render(){
    if(!data||!roleData)return;
    const needle=query.trim().toLowerCase();
    const selectedRoles=activeRole==='all'?ROLE_ORDER:[activeRole];
    const roleSections=selectedRoles.map(role=>{
      const eligible=new Set(roleData.roles[role].map(name=>name.toLowerCase()));
      const visibleTiers=data.tiers.filter(group=>activeTier==='all'||group.tier===activeTier);
      const tiers=visibleTiers.map(group=>{
        const members=group.characters.filter(name=>{
          const roleName=roleLookupName(name).toLowerCase();
          const matchesRole=eligible.has(roleName);
          const matchesSearch=!needle||name.toLowerCase().includes(needle)||localizedName(name).toLowerCase().includes(needle);
          return matchesRole&&matchesSearch;
        });
        return {group,members};
      }).filter(item=>item.members.length);
      const count=tiers.reduce((total,item)=>total+item.members.length,0);
      if(!count)return '';
      return '<section class="tier-role-section" data-role="'+esc(role)+'"><header class="tier-role-heading"><div><p class="eyebrow">'+esc(language==='en'?'COMBAT ROLE':'БОЕВАЯ РОЛЬ')+'</p><h2>'+esc(roleTitle(role))+'</h2><p>'+esc(roleDescription(role))+'</p></div><span class="tier-role-count">'+count+' '+(language==='en'?'placements':'позиций')+'</span></header><div class="tier-role-tier-stack" aria-label="'+esc(roleTitle(role))+' '+(language==='en'?'tier lanes':'тиры')+'">'+tiers.map(item=>renderTierGroup(item.group,item.members)).join('')+'</div></section>';
    }).filter(Boolean);
    content.innerHTML=roleSections.join('')||'<div class="directory-empty-state"><b>'+(language==='en'?'No characters found':'Персонажи не найдены')+'</b><p>'+(language==='en'?'Try a different search, tier or role.':'Измени запрос, тир или роль.')+'</p></div>';
  }
  async function init(){
    try{
      const [tierResponse,rolesResponse]=await Promise.all([
        fetch(DATA_URL,{headers:{Accept:'application/json'},cache:'no-cache'}),
        fetch(ROLES_URL,{headers:{Accept:'application/json'},cache:'no-cache'})
      ]);
      if(!tierResponse.ok)throw new Error('Tier list HTTP '+tierResponse.status);
      if(!rolesResponse.ok)throw new Error('Character roles HTTP '+rolesResponse.status);
      data=await tierResponse.json();
      roleData=await rolesResponse.json();
      if(!ROLE_ORDER.every(role=>Array.isArray(roleData.roles?.[role])))throw new Error('Character role data is incomplete.');
      $('#tier-version').textContent='Genshin Impact '+data.version;
      $('#tier-source').href=data.sourceUrl;
      $('#tier-role-source').href=roleData.source.url;
      await Promise.allSettled([
        loadCharacterAssets(),
        loadApiCharacterIcons(),
        (async()=>{try{const names=await fetch(NAMES_URL+'/'+language+'/characters.json');if(names.ok)dictionary=await names.json();}catch{}})()
      ]);
      syncCopy();render();
    }catch(error){
      content.innerHTML='<div class="directory-loading-card"><b>'+(language==='en'?'Tier list unavailable':'Не удалось загрузить тир-лист')+'</b><small>'+esc(error.message)+'</small></div>';
    }
  }
  search.addEventListener('input',()=>{query=search.value;render();});
  filters.addEventListener('click',event=>{
    const button=event.target.closest('[data-tier]');
    if(!button)return;
    activeTier=button.dataset.tier;
    filters.querySelectorAll('[data-tier]').forEach(node=>node.classList.toggle('is-active',node===button));
    render();
  });
  roleFilters.addEventListener('click',event=>{
    const button=event.target.closest('[data-role]');
    if(!button)return;
    activeRole=button.dataset.role;
    roleFilters.querySelectorAll('[data-role]').forEach(node=>node.classList.toggle('is-active',node===button));
    render();
  });
  document.addEventListener('aurum-language-change',async event=>{
    language=event.detail?.language==='en'?'en':'ru';
    if(!data)return;
    try{const names=await fetch(NAMES_URL+'/'+language+'/characters.json');dictionary=names.ok?await names.json():{};}catch{dictionary={};}
    syncCopy();render();
  });
  init();
})();
