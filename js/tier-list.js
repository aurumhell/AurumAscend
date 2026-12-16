(() => {
  'use strict';
  const DATA_URL='data/character-tier-list.json';
  const NAMES_URL='https://raw.githubusercontent.com/Genshin-Impact-Helper-Team/genshin-builds/main/src/i18n';
  const $=selector=>document.querySelector(selector);
  const content=$('#tier-content'),search=$('#tier-search'),filters=$('#tier-filters');
  let language='ru',data=null,dictionary={},activeTier='all',query='',characterAssets={};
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
  const slug=value=>String(value||'').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const travelerElement=name=>{const match=String(name).match(/Traveler \(([^)]+)\)/i);return match?.[1]||'';};
  function keyFor(name){const raw=String(name||'').trim();return aliases[raw.toLowerCase()]||slug(raw);}
  function localizedName(name){
    if(language==='en')return name;
    const element=travelerElement(name);
    if(element){
      const labels={Anemo:'Анемо',Cryo:'Крио',Dendro:'Дендро',Electro:'Электро',Geo:'Гео',Hydro:'Гидро',Pyro:'Пиро'};
      return 'Путешественник ('+(labels[element]||element)+')';
    }
    const key=keyFor(name);
    return dictionary[key]||extraRu[key]||name;
  }
  function linkFor(name){
    const element=travelerElement(name);
    return 'character.html?name=traveler-aether'+(element?'&element='+encodeURIComponent(element.toLowerCase()):'');
  }
  function imageCandidates(name){
    const key=keyFor(name);
    const element=travelerElement(name).toLowerCase();
    const ids=element?['aether-'+slug(element),key]:[key];
    const urls=[];
    ids.forEach(id=>{
      const asset=characterAssets[id]||{};
      urls.push(asset['splash-art'],asset.splashArt,asset.image,asset.portrait,asset.card,asset.icon);
    });
    if(key==='anastasya')urls.push('https://i.gachabase.net/clKrrBG_qfDv9jHuUE_GnqVlloP79lxQG9ay6m_lNAA/q%3A50/f%3Awebp/plain/gi/assets/7d45a97221f1bab0b57a641ff1a25710.png');
    else if(key==='danica')urls.push('danica-icon.webp');
    else if(key==='traveler-aether')urls.push('https://enka.network/ui/UI_AvatarIcon_PlayerBoy.png');
    else {
      urls.push('https://genshin.jmp.blue/characters/'+encodeURIComponent(key)+'/icon-big');
      urls.push('https://genshin.jmp.blue/characters/'+encodeURIComponent(key)+'/icon');
    }
    return [...new Set(urls.filter(url=>typeof url==='string'&&(url.startsWith('http')||['.png','.webp','.jpg','.jpeg'].some(ext=>url.toLowerCase().endsWith(ext)))))];
  }
  function imageTag(name){
    const urls=imageCandidates(name);
    const first=urls.shift()||'';
    return `<img src="${esc(first)}" data-fallback="${esc(urls.join('|'))}" alt="" loading="lazy" decoding="async" onerror="if(this.dataset.fallback){const next=this.dataset.fallback.split('|');this.src=next.shift();this.dataset.fallback=next.join('|')}else{this.replaceWith(Object.assign(document.createElement('span'),{textContent:'✦'}))}">`;
  }
  async function loadCharacterAssets(){
    const client=window.GenshinSupabase;
    if(!client?.getRegisteredAssets)return;
    const rows=await client.getRegisteredAssets('character');
    characterAssets={};
    (Array.isArray(rows)?rows:[]).forEach(asset=>{
      if(asset.owner_type!=='character'||!asset.owner_id||!asset.asset_type||!asset.public_url)return;
      const owner=slug(asset.owner_id);
      const record=characterAssets[owner]||(characterAssets[owner]={});
      record[String(asset.asset_type).toLowerCase()]=asset.public_url;
    });
  }
  function syncCopy(){
    const en=language==='en';
    const strings={
      eyebrow:en?'META · VERSION 7.3':'МЕТА · ВЕРСИЯ 7.3',
      title:en?'Character tier list':'Тир-лист персонажей',
      intro:en?'A comparative snapshot of character performance in the current game version.':'Сравнение персонажей по общей эффективности в текущей версии игры.',
      back:en?'← Character directory':'← К каталогу персонажей',
      sourceLabel:en?'Source:':'Источник:',
      disclaimer:en?'This is a third-party, subjective ranking. Placement depends on team composition, investment and content.':'Рейтинг сторонний и субъективный; положение персонажа зависит от состава отряда, инвестиций и игрового контента.'
    };
    document.querySelectorAll('[data-tier-i18n]').forEach(node=>{const k=node.dataset.tierI18n;if(strings[k])node.textContent=strings[k];});
    search.placeholder=en?'Search characters…':'Поиск персонажа…';
    const all=filters.querySelector('[data-tier="all"]');if(all)all.textContent=en?'All tiers':'Все уровни';
    document.documentElement.lang=language;
    $('#tier-updated').textContent=(en?'Updated: ':'Обновлено: ')+new Intl.DateTimeFormat(en?'en-US':'ru-RU').format(new Date(data.updatedAt+'T12:00:00Z'));
    const method=en?(data.methodologyEn||data.methodology):(data.methodology||'');
    $('#tier-methodology').textContent=en?'Methodology: '+method:'Методология: '+method;
    $('#tier-source').textContent=en?'GenshinLab · Version 7.3 Tier List':'GenshinLab · тир-лист версии 7.3';
    document.title=en?'AurumAscend — Character Tier List':'AurumAscend — Тир-лист персонажей';
  }
  function render(){
    if(!data)return;
    const needle=query.trim().toLowerCase();
    const groups=data.tiers.filter(group=>activeTier==='all'||group.tier===activeTier).map(group=>{
      const members=group.characters.filter(name=>!needle||name.toLowerCase().includes(needle)||localizedName(name).toLowerCase().includes(needle));
      return {...group,characters:members};
    }).filter(group=>group.characters.length);
    content.innerHTML=groups.map(group=>'<section class="tier-group tier-'+group.tier.toLowerCase()+'"><div class="tier-group-heading"><span>'+esc(group.tier)+'</span><div><h2>'+esc(language==='en'?'Tier '+group.tier:'Уровень '+group.tier)+'</h2><small>'+group.characters.length+' '+(language==='en'?'characters':'персонажей')+'</small></div></div><div class="tier-character-grid">'+group.characters.map(name=>'<a class="tier-character-card" href="'+esc(linkFor(name))+'"><div class="tier-character-art">'+imageTag(name)+'</div><span class="tier-character-name">'+esc(localizedName(name))+'</span><span class="tier-character-element">'+esc(travelerElement(name)||'')+'</span></a>').join('')+'</div></section>').join('')||'<div class="directory-empty-state"><b>'+(language==='en'?'No characters found':'Персонажи не найдены')+'</b><p>'+(language==='en'?'Try a different search or tier.':'Измени запрос или выбери другой уровень.')+'</p></div>';
  }
  async function init(){
    try{
      const response=await fetch(DATA_URL,{headers:{Accept:'application/json'},cache:'no-cache'});
      if(!response.ok)throw new Error('HTTP '+response.status);
      data=await response.json();
      $('#tier-version').textContent='Genshin Impact '+data.version;
      $('#tier-source').href=data.sourceUrl;
      await Promise.all([
        loadCharacterAssets().catch(error=>console.warn('Supabase tier-list artwork unavailable:',error)),
        (async()=>{try{const names=await fetch(NAMES_URL+'/'+language+'/characters.json');if(names.ok)dictionary=await names.json();}catch{}})()
      ]);
      syncCopy();render();
    }catch(error){content.innerHTML='<div class="directory-loading-card"><b>'+(language==='en'?'Tier list unavailable':'Не удалось загрузить тир-лист')+'</b><small>'+esc(error.message)+'</small></div>';}
  }
  search.addEventListener('input',()=>{query=search.value;render();});
  filters.addEventListener('click',event=>{const button=event.target.closest('[data-tier]');if(!button)return;activeTier=button.dataset.tier;filters.querySelectorAll('[data-tier]').forEach(node=>node.classList.toggle('is-active',node===button));render();});
  document.addEventListener('aurum-language-change',async event=>{language=event.detail?.language==='en'?'en':'ru';if(!data)return;try{const names=await fetch(NAMES_URL+'/'+language+'/characters.json');dictionary=names.ok?await names.json():{};}catch{dictionary={};}syncCopy();render();});
  init();
})();