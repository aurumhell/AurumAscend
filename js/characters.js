(() => {
  'use strict';
  const API = 'https://genshin-api.deve.sh';
  const ALT_API = 'https://genshin.jmp.blue';
  const GH_RAW = 'https://raw.githubusercontent.com/Genshin-Impact-Helper-Team/genshin-builds/main/src/i18n';
  const $ = selector => document.querySelector(selector);
  const grid = $('#characters-grid');
  const empty = $('#characters-empty');
  const search = $('#characters-search');
  const sort = $('#characters-sort');
  const count = $('#characters-result-count');
  const total = $('#characters-total');
  const guided = $('#characters-guided');
  const languageSelect = $('#language-select');
  let language = 'ru';
  let characters = [];
  let dictionaries = {characters:{},elements:{},weapons:{}};
  let filter = {element:'all',weapon:'all',rarity:'all',favorites:false};
  let searchTerm = '';
  let loadError = false;

  const elementNames = {Pyro:{ru:'Пиро',en:'Pyro'},Hydro:{ru:'Гидро',en:'Hydro'},Electro:{ru:'Электро',en:'Electro'},Cryo:{ru:'Крио',en:'Cryo'},Anemo:{ru:'Анемо',en:'Anemo'},Geo:{ru:'Гео',en:'Geo'},Dendro:{ru:'Дендро',en:'Dendro'}};
  const weaponNames = {Sword:{ru:'Одноручный меч',en:'Sword'},Claymore:{ru:'Двуручный меч',en:'Claymore'},Polearm:{ru:'Копьё',en:'Polearm'},Bow:{ru:'Лук',en:'Bow'},Catalyst:{ru:'Катализатор',en:'Catalyst'}};
  const fallbackRu = {
    anastasya:'Анастасия',danica:'Даника',furina:'Фурина',nahida:'Нахида',fischl:'Фишль',xingqiu:'Син Цю',
    'kuki-shinobu':'Куки Синобу',sucrose:'Сахароза','shogun-raiden':'Райдэн',raiden:'Райдэн',xiangling:'Сян Лин',
    bennett:'Беннет',columbina:'Коломбина',alyosha:'Алёша',odette:'Одетта',sandrone:'Сандроне',mitya:'Митя',vesna:'Весна',valeriy:'Валерий'
  };
  const customCharacters = [
    {key:'anastasya',name:'Anastasya',nameRu:'Анастасия',title:'Tsaritsa',vision:'Cryo',weapon:'Bow',nation:'Snezhnaya',rarity:5,
      img:{banner:'https://hoyobuild.com/assets/img/games/genshin/splash/anastasya.webp',card:'https://hoyobuild.com/assets/img/games/genshin/splash/anastasya.webp',icon:'tsaritsa-icon.png',portrait:'tsaritsa-icon.png'}},
    {key:'danica',name:'Danica',nameRu:'Даника',title:'The Maid of the Winter Palace',vision:'Electro',weapon:'Claymore',nation:'Snezhnaya',rarity:5,
      img:{banner:'https://hoyobuild.com/assets/img/games/genshin/splash/danica.webp',card:'https://hoyobuild.com/assets/img/games/genshin/splash/danica.webp',icon:'danica-icon.webp',portrait:'danica-icon.webp'}}
  ];
  const favoritesKey='aurumascend-character-favorites';
  const readFavorites=()=>{try{return new Set(JSON.parse(localStorage.getItem(favoritesKey)||'[]'));}catch{return new Set();}};
  const saveFavorites=set=>{try{localStorage.setItem(favoritesKey,JSON.stringify([...set]));}catch{}};
  let favorites=readFavorites();
  const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const label=(row)=>language==='ru'?(row.nameRu||dictionaries.characters[row.key]||fallbackRu[row.key]||row.name):row.name;
  const slugKey=key=>String(key||'').toLowerCase().replace(/_/g,'-');
  function imageSources(row){
    if(row.key==='anastasya'||row.key==='danica') return [row.img?.banner,row.img?.card,row.img?.portrait,row.img?.icon].filter(Boolean);
    const img=row.img||{};
    return [img.card,img.portrait,img['icon-big'],img.icon,img.banner,img.full].filter(value=>typeof value==='string'&&value.startsWith('http'));
  }
  function cardImage(row){
    const srcs=imageSources(row);
    const image=srcs[0]||'';
    const fallback=srcs.slice(1).join('|');
    const glyph={Pyro:'♨',Hydro:'◇',Electro:'ϟ',Cryo:'❄',Anemo:'〰',Geo:'⬟',Dendro:'❧'}[row.vision]||'✦';
    return '<div class="directory-character-art" data-fallback="' + esc(fallback) + '" data-glyph="' + glyph + '">' +
      (image?'<img src="'+esc(image)+'" alt="" loading="lazy" decoding="async">':'<span class="directory-art-glyph">'+glyph+'</span>')+
      '<span class="directory-art-shade"></span><span class="directory-rarity">'+('★'.repeat(Number(row.rarity)||4))+'</span></div>';
  }
  function bindImageFallbacks(root=grid){
    root.querySelectorAll('.directory-character-art img').forEach(img=>{
      img.addEventListener('error',()=>{
        const host=img.closest('.directory-character-art');
        const next=(host.dataset.fallback||'').split('|').filter(Boolean);
        if(next.length){img.src=next.shift();host.dataset.fallback=next.join('|');}
        else {img.remove();host.classList.add('no-art');host.insertAdjacentHTML('afterbegin','<span class="directory-art-glyph">'+esc(host.dataset.glyph||'✦')+'</span>');}
      });
    });
  }
  function match(row){
    const name=label(row);
    const en=row.name||'';
    const needle=searchTerm.toLowerCase().trim();
    if(needle&&!name.toLowerCase().includes(needle)&&!en.toLowerCase().includes(needle)&&!row.key.includes(needle)) return false;
    if(filter.element!=='all'&&row.vision!==filter.element) return false;
    if(filter.weapon!=='all'&&row.weapon!==filter.weapon) return false;
    if(filter.rarity!=='all'&&String(row.rarity)!==filter.rarity) return false;
    if(filter.favorites&&!favorites.has(row.key)) return false;
    return true;
  }
  function render(){
    let list=characters.filter(match);
    const mode=sort.value||'name';
    if(mode==='rarity') list.sort((a,b)=>(b.rarity||0)-(a.rarity||0)||label(a).localeCompare(label(b),language));
    else if(mode==='recent') list.sort((a,b)=>(b.id||0)-(a.id||0));
    else list.sort((a,b)=>label(a).localeCompare(label(b),language));
    count.textContent=language==='ru'?('Найдено: '+list.length):('Found: '+list.length);
    grid.innerHTML=list.map(row=>{
      const key=slugKey(row.key);
      const el=elementNames[row.vision]?.[language]||row.vision||'—';
      const weap=weaponNames[row.weapon]?.[language]||row.weapon||'—';
      return '<a class="directory-character-card element-'+esc(String(row.vision||'').toLowerCase())+'" href="character.html?name='+encodeURIComponent(key)+'">'+
        cardImage(row)+
        '<div class="directory-character-copy"><div class="directory-character-tags"><span>'+esc(el)+'</span><span>'+esc(weap)+'</span></div>'+
        '<h3>'+esc(label(row))+'</h3><span class="directory-character-title">'+esc(language==='ru'?'Путеводитель по сборке':'Build guide')+'</span></div>'+
        '<button class="directory-favorite" type="button" data-favorite="'+esc(row.key)+'" aria-label="'+esc(favorites.has(row.key)?'Убрать из избранного':'В избранное')+'" aria-pressed="'+favorites.has(row.key)+'">'+(favorites.has(row.key)?'★':'☆')+'</button>'+
        '<span class="directory-card-arrow">↗</span></a>';
    }).join('');
    empty.hidden=list.length>0;
    grid.hidden=list.length===0;
    bindImageFallbacks();
  }
  function setFilter(button,key,value){
    filter[key]=value;
    button.parentElement.querySelectorAll('.directory-chip').forEach(chip=>chip.classList.toggle('is-active',chip===button));
    render();
  }
  function addCustom(rows){
    const byKey=new Map(rows.map(row=>[slugKey(row.key),row]));
    customCharacters.forEach(custom=>{
      const previous=byKey.get(custom.key)||{};
      byKey.set(custom.key,{...previous,...custom,img:{...(previous.img||{}),...custom.img}});
    });
    return [...byKey.values()];
  }
  async function fetchJSON(url){
    const response=await fetch(url,{headers:{Accept:'application/json'},cache:'force-cache',signal:AbortSignal.timeout(12000)});
    if(!response.ok) throw new Error('HTTP '+response.status);
    return response.json();
  }
  async function loadDictionaries(){
    const files=['characters','elements','weapons'];
    await Promise.allSettled(files.map(async file=>{
      const data=await fetchJSON(GH_RAW+'/ru/'+file+'.json');
      dictionaries[file]=data||{};
    }));
  }
  async function loadCharacters(){
    grid.innerHTML='<div class="directory-loading-card"><span class="loader-orbit"></span><b>Собираем архив Тейвата…</b><small>Загружаем портреты и характеристики персонажей</small></div>';
    try{
      const payload=await fetchJSON(API+'/characters?details=true&sort=name&order=asc');
      const rows=Array.isArray(payload.characters)?payload.characters:[];
      if(!rows.length) throw new Error('Empty catalogue');
      characters=addCustom(rows);
    }catch(primary){
      try{
        const rows=await fetchJSON(ALT_API+'/characters/all?lang=en');
        characters=addCustom((Array.isArray(rows)?rows:[]).map(row=>({...row,key:slugKey(row.key||row.id||row.name),vision:row.vision||row.element,weapon:row.weapon||row.weapon_type,img:row.img||{icon:row.images?.icon,card:row.images?.card,portrait:row.images?.portrait}})));
      }catch(secondary){
        loadError=true;
        grid.innerHTML='<div class="directory-loading-card"><b>Не удалось подключиться к каталогу</b><small>Проверь соединение и попробуй ещё раз.</small><button type="button" id="characters-retry">Повторить</button></div>';
        $('#characters-retry')?.addEventListener('click',loadCharacters);
        return;
      }
    }
    total.textContent=characters.length;
    guided.textContent=characters.filter(row=>row.key==='anastasya'||row.key==='danica'||row.key==='furina'||row.key==='nahida'||row.key==='bennett'||row.key==='xiangling'||row.key==='fischl'||row.key==='xingqiu'||row.key==='kuki-shinobu'||row.key==='sucrose').length;
    render();
  }
  grid.addEventListener('click',event=>{
    const button=event.target.closest('[data-favorite]');
    if(!button) return;
    event.preventDefault();event.stopPropagation();
    const key=button.dataset.favorite;
    if(favorites.has(key)) favorites.delete(key); else favorites.add(key);
    saveFavorites(favorites);render();
  });
  search.addEventListener('input',()=>{searchTerm=search.value;render();});
  sort.addEventListener('change',render);
  $('#element-filters').addEventListener('click',event=>{const b=event.target.closest('[data-element]');if(b)setFilter(b,'element',b.dataset.element);});
  $('#weapon-filters').addEventListener('click',event=>{const b=event.target.closest('[data-weapon]');if(b)setFilter(b,'weapon',b.dataset.weapon);});
  $('#rarity-filters').addEventListener('click',event=>{const b=event.target.closest('[data-rarity]');if(b)setFilter(b,'rarity',b.dataset.rarity);});
  $('#characters-favorites-only').addEventListener('change',event=>{filter.favorites=event.target.checked;render();});
  $('#characters-reset').addEventListener('click',()=>{
    searchTerm='';search.value='';filter={element:'all',weapon:'all',rarity:'all',favorites:false};
    document.querySelectorAll('.directory-chip').forEach(chip=>chip.classList.toggle('is-active',['all'].includes(chip.dataset.element||chip.dataset.weapon||chip.dataset.rarity)));
    $('#characters-favorites-only').checked=false;render();
  });
  try{language=localStorage.getItem('aurumascend-language')==='en'?'en':'ru';}catch{}
  if(languageSelect){languageSelect.value=language;languageSelect.addEventListener('change',()=>{language=languageSelect.value==='en'?'en':'ru';try{localStorage.setItem('aurumascend-language',language);}catch{}render();});}
  document.addEventListener('aurum-language-change',event=>{language=event.detail?.language==='en'?'en':'ru';if(languageSelect)languageSelect.value=language;render();});
  document.addEventListener('keydown',event=>{if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){event.preventDefault();search.focus();}});
  loadDictionaries().finally(loadCharacters);
})();