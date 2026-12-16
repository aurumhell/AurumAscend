(() => {
'use strict';
const API='https://genshin-api.deve.sh';
const RAW='https://raw.githubusercontent.com/Genshin-Impact-Helper-Team/genshin-builds/main/';
const TREE='https://api.github.com/repos/Genshin-Impact-Helper-Team/genshin-builds/git/trees/main?recursive=1';
const key=new URLSearchParams(location.search).get('name')||'';
const $=s=>document.querySelector(s);
const hero=$('#character-detail-hero'),content=$('#character-detail-content');
let lang='ru',character=null,activeTab='overview',buildRoot='',buildRoles=[],dict={},treePaths=[];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function get(url){const r=await fetch(url,{headers:{Accept:'application/json'},cache:'force-cache'});if(!r.ok)throw Error('HTTP '+r.status);return r.json();}
const titleCase=s=>String(s||'').replace(/[-_]/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
const local=(key,category)=>{const value=dict[category]?.[key];return typeof value==='string'?value:(value?.ru||value?.en||titleCase(key));};
function noteValue(note){if(typeof note==='string')return note;if(!note)return '';return note[lang]||note.en||note.ru||'';}
function cleanNote(note){return esc(noteValue(note).replace(/\[\[(?:character|ability|weapon|set|element|note):([^\]|]+)(?:\|([^\]]+))?\]\]/g,(_,id,label)=>label||titleCase(id)));}
function apiImage(kind,id){return API+'/'+kind+'/'+encodeURIComponent(id);}
function iconHtml(url,alt=''){return url?'<img src="'+esc(url)+'" alt="'+esc(alt)+'" loading="lazy" onerror="this.style.opacity=.15">':'<span class="detail-icon-fallback">✦</span>';}
function switchTab(tab){activeTab=tab;document.querySelectorAll('[data-tab]').forEach(b=>{const on=b.dataset.tab===tab;b.classList.toggle('is-active',on);b.setAttribute('aria-selected',String(on));});renderTab();}
function renderHero(){
 const img=character.img?.card||character.img?.banner||character.img?.portrait||character.img?.icon;
 hero.innerHTML='<div class="character-detail-art">'+iconHtml(img,character.name)+'</div><div class="character-detail-copy"><p class="eyebrow">CHARACTER PROFILE · '+esc(character.nation||'TEYVAT')+'</p><div class="detail-stars">'+('★'.repeat(character.rarity||4))+'</div><h1>'+esc(character.name)+'</h1><p class="character-detail-subtitle">'+esc(character.title||'')+'</p><div class="character-detail-tags"><span>'+esc(character.vision||'')+'</span><span>'+esc(character.weapon||'')+'</span><span>'+esc(character.nation||'')+'</span><span>'+esc(character.rarity||4)+'★</span></div><p>'+esc(character.description||'Информация о персонаже из открытого игрового каталога.')+'</p><div class="character-detail-hero-actions"><a class="directory-primary-link" href="#character-detail-content" >Открыть сборку ↘</a><a class="directory-quiet-link" href="https://keqingmains.com/?s='+encodeURIComponent(character.name)+'" target="_blank" rel="noopener">Теориякрафт-гайд ↗</a></div></div>';
}
function renderOverview(){
 const skills=character.skillTalents||[],passives=character.passiveTalents||[],cons=character.constellations||[];
 const cards=skills.map((x,i)=>'<article class="detail-skill-card"><span class="detail-skill-index">0'+(i+1)+'</span><small>'+esc(x.unlock||x.type||'Навык')+'</small><h3>'+esc(x.name)+'</h3><p>'+esc(x.description||x.info?.description||'Описание способности')+'</p></article>').join('');
 const passive=passives.map(x=>'<article class="detail-mini-card"><b>'+esc(x.name)+'</b><p>'+esc(x.description||'')+'</p></article>').join('');
 const constellation=cons.map((x,i)=>'<article class="detail-mini-card"><small>С'+(i+1)+'</small><b>'+esc(x.name)+'</b><p>'+esc(x.description||'')+'</p></article>').join('');
 content.innerHTML='<div class="detail-section-heading"><div><p class="eyebrow">KIT BREAKDOWN</p><h2>Навыки и механики</h2><p>Что делает персонаж и как устроен его игровой набор.</p></div></div><div class="detail-skill-grid">'+(cards||'<p>Подробные описания навыков пока не доступны.</p>')+'</div><div class="detail-subsection"><h2>Пассивные таланты</h2><div class="detail-mini-grid">'+passive+'</div></div><div class="detail-subsection"><h2>Созвездия</h2><div class="detail-mini-grid">'+constellation+'</div></div><div class="detail-subsection"><h2>Практические ориентиры</h2><div class="detail-tip-grid"><article><b>Роль</b><p>Определи, где персонаж наносит основной урон: на поле, из кармана или через усиление команды.</p></article><article><b>Энергия</b><p>Следи за восстановлением энергии: комфортная ротация важнее небольшой прибавки к урону на бумаге.</p></article><article><b>Реакции</b><p>Подбирай союзников по элементальным взаимодействиям и длительности навыков.</p></article></div></div>';
}
function roleTitle(role){return role.name?.[lang]||role.name?.en||titleCase(role.slug);}
async function itemImage(kind,id){try{const data=await get(apiImage(kind,id));return data.img?.icon||data.img?.icon-big||data.img?.icon_url||data.img?.image||'';}catch{return '';}}
function renderRankedItems(groups,kind){
 if(!groups?.length)return '<p class="detail-muted">В этой сборке нет отдельного списка.</p>';
 return '<div class="detail-ranked-list">'+groups.map((group,i)=>{
  const items=group.items||[];
  return '<div class="detail-rank-group"><span class="detail-rank-number">'+(i+1)+'</span><div class="detail-rank-items">'+items.map(item=>{
   const id=typeof item==='string'?item:item.name;const note=typeof item==='object'?cleanNote(item.note):'';
   return '<article class="detail-ranked-item"><div class="detail-item-image" data-item-kind="'+kind+'" data-item-id="'+esc(id)+'">'+iconHtml('',id)+'</div><div><b>'+esc(local(id,kind==='weapons'?'weapons':'artifact-sets'))+'</b>'+(item.pieces?'<small>'+item.pieces+' предмета</small>':'')+(note?'<p>'+note+'</p>':'')+'</div></article>';
  }).join('')+'</div></div>';
 }).join('')+'</div>';
}
function renderBuild(){
 if(['anastasya','danica'].includes(key)&&!buildRoles.length){content.innerHTML='<div class="detail-empty-build"><h2>Подробная сборка версии 7.3</h2><p>Открой отдельную редакционную сборку с вариантами роли, экипировкой, статами и отрядами.</p><a class="directory-primary-link" href="builds.html?character='+encodeURIComponent(key)+'">Открыть подробную сборку ↗</a></div>';return;}
 if(!buildRoles.length){content.innerHTML='<div class="detail-empty-build"><h2>Сборка ещё не опубликована</h2><p>В открытой базе пока нет проверенного профиля экипировки для этого персонажа. Не подменяем его выдуманным тир-листом.</p><a class="directory-primary-link" href="https://keqingmains.com/?s='+encodeURIComponent(character.name)+'" target="_blank" rel="noopener">Найти руководство KQM ↗</a></div>';return;}
 content.innerHTML='<div class="detail-section-heading"><div><p class="eyebrow">BUILD LAB · COMMUNITY THEORYCRAFT</p><h2>Сборка и экипировка</h2><p>Оружие, артефакты, статы и порядок прокачки из структурированных билдов.</p></div></div><div class="detail-role-tabs">'+buildRoles.map((r,i)=>'<button class="detail-role-tab '+(i===0?'is-active':'')+'" data-role-index="'+i+'">'+esc(roleTitle(r))+'</button>').join('')+'</div><div id="detail-build-role"></div>';
 const renderRole=async idx=>{
  const role=buildRoles[idx],host=$('#detail-build-role');
  const [weapons,sets,main,subs,talents,notes]=await Promise.all(['weapons','artifacts-sets','artifacts-mainstats','artifacts-substats','talents','build-notes'].map(async file=>{try{return await get(RAW+role.path+file+'.json');}catch{return {};}}));
  const weaponGroups=weapons.weapons||[],artifactGroups=sets.artifact_sets||[];
  const stat=main.main_stats||{};
  const statHtml=Object.entries(stat).map(([slot,items])=>'<div class="detail-stat-row"><b>'+esc(({sands:'Часы',goblet:'Кубок',circlet:'Корона'})[slot]||slot)+'</b><span>'+items.map(x=>esc(local(x.name,'stats'))).join(' / ')+'</span></div>').join('');
  const subHtml=(subs.substats_priority||[]).map((x,i)=>'<li><b>'+(i+1)+'.</b> '+esc(local(typeof x==='string'?x:x.name,'stats'))+(typeof x==='object'&&x.note?'<p>'+cleanNote(x.note)+'</p>':'')+'</li>').join('');
  const noteHtml=(notes.notes||[]).filter(n=>noteValue(n)).map(n=>'<p class="detail-build-note">'+cleanNote(n)+'</p>').join('');
  const talentHtml=(talents.talents||[]).map((g,i)=>'<span class="detail-talent-pill">'+(i+1)+'. '+(g.items||[]).map(x=>esc(local(x.name,'abilities'))).join(' / ')+'</span>').join('');
  host.innerHTML='<div class="detail-build-summary"><span class="detail-version-tag">Данные: '+esc((character.buildUpdated||'Community guide'))+'</span><h3>'+esc(roleTitle(role))+'</h3>'+noteHtml+'</div><div class="detail-build-columns"><section class="detail-build-panel"><h3>Оружие</h3>'+renderRankedItems(weaponGroups,'weapons')+'</section><section class="detail-build-panel"><h3>Артефакты</h3>'+renderRankedItems(artifactGroups,'artifacts')+'</section><section class="detail-build-panel"><h3>Главные характеристики</h3>'+statHtml+'</section><section class="detail-build-panel"><h3>Приоритет сабстатов</h3><ol class="detail-substat-list">'+subHtml+'</ol></section><section class="detail-build-panel"><h3>Приоритет талантов</h3><div class="detail-talent-list">'+talentHtml+'</div></section></div>';
  host.querySelectorAll('[data-item-kind]').forEach(async node=>{const url=await itemImage(node.dataset.itemKind,node.dataset.itemId);if(url)node.innerHTML=iconHtml(url,node.dataset.itemId);});
 };
 host.querySelectorAll('[data-role-index]').forEach(b=>b.addEventListener('click',()=>{host.querySelectorAll('[data-role-index]').forEach(x=>x.classList.toggle('is-active',x===b));renderRole(Number(b.dataset.roleIndex));}));
 renderRole(0);
}
function renderTeams(){
 if(['anastasya','danica'].includes(key)){content.innerHTML='<div class="detail-empty-build"><h2>Отряды персонажа</h2><p>Для персонажа баннера доступны редакционные варианты отрядов в разделе билдов.</p><a class="directory-primary-link" href="builds.html?character='+encodeURIComponent(key)+'">Открыть отряды ↗</a></div>';return;}
 const teams={
  fischl:[
   {name:'Аггравация',budget:false,members:['fischl','nahida','kazuha','zhongli'],note:'Нахида поддерживает Дендро-ауру, Фишль стабильно вызывает Вегетативное обострение, Кадзуха усиливает Электро-урон и группирует врагов, Чжун Ли даёт комфорт и срез сопротивления.'},
   {name:'Тизер',budget:false,members:['fischl','beidou','xingqiu','sucrose'],note:'Двойной Электро снижает требования к энергии; Сахароза выступает драйвером, Син Цю и Бэй Доу дают постоянный урон вне поля.'},
   {name:'Бюджетный электро-отряд',budget:true,members:['fischl','beidou','xingqiu','sucrose'],note:'Все четыре персонажа доступны как 4★. Хороший стартовый вариант без обязательных лимитированных героев.'}
  ],
  xingqiu:[
   {name:'Национальная команда',budget:false,members:['xingqiu','xiangling','bennett','sucrose'],note:'Син Цю обеспечивает Гидро для Паров, Сян Лин наносит основной урон из кармана, Беннетт усиливает атаку и лечит, Сахароза раздувает элементы.'},
   {name:'Гиперцветение',budget:false,members:['xingqiu','nahida','kuki-shinobu','dendro-traveler'],note:'Син Цю создаёт Дендро-ядра, Куки стабильно активирует их Электро и лечит, два Дендро повышают комфорт и частоту наложения элемента.'},
   {name:'Доступная националка',budget:true,members:['xingqiu','xiangling','bennett','sucrose'],note:'Команда собрана из четырёхзвёздочных персонажей. Особенно важно накопить достаточно восстановления энергии Син Цю и Сян Лин.'}
  ],
  'kuki-shinobu':[
   {name:'Гиперцветение',budget:false,members:['kuki-shinobu','nahida','xingqiu','alhaitham'],note:'Куки — единственный Электро-триггер: собирай ей МС во всех слотах и прокачивай уровень до 90. Нахида и Аль-Хайтам поддерживают Дендро, Син Цю создаёт ядра.'},
   {name:'Двойное Гидро',budget:false,members:['kuki-shinobu','nahida','xingqiu','furina'],note:'Высокая частота Гидро помогает создавать ядра; лечение Куки поддерживает отряд, но следи за её HP и выживаемостью.'},
   {name:'Бюджетное гиперцветение',budget:true,members:['kuki-shinobu','dendro-traveler','xingqiu','collei'],note:'Доступный состав из 4★ и бесплатного Путешественника. Куки собирает мастерство стихий, Син Цю даёт Гидро, два Дендро поддерживают реакцию.'}
  ],
  sucrose:[
   {name:'Национальная команда',budget:false,members:['sucrose','xingqiu','xiangling','bennett'],note:'Сахароза играет на поле, раздувает Гидро и Пиро, передаёт мастерство стихий и помогает Сян Лин закрывать реакции Пар.'},
   {name:'Тизер',budget:false,members:['sucrose','xingqiu','fischl','beidou'],note:'Сахароза — драйвер атак Син Цю и Электро-аппликации; двойной Электро делает ротацию Бэй Доу комфортнее.'},
   {name:'Бюджетный тизер',budget:true,members:['sucrose','xingqiu','fischl','beidou'],note:'Все ключевые герои — 4★. Сахароза собирает противников и активирует рассеивание, остальные наносят урон навыками вне поля.'}
  ]
 };
 const list=teams[key];
 content.innerHTML='<div class="detail-section-heading"><div><p class="eyebrow">TEAM SYNERGY</p><h2>Отряды и синергия</h2><p>Готовые составы, роли персонажей и зачем они сочетаются.</p></div></div>'+
 (list?'<div class="detail-team-card-list">'+list.map((team,i)=>'<article class="detail-team-card '+(team.budget?'is-budget':'')+'"><div class="detail-team-card-head"><span>'+(team.budget?'ДОСТУПНЫЙ СОСТАВ':'ОТРЯД '+(i+1))+'</span><h3>'+esc(team.name)+'</h3></div><div class="detail-team-roster">'+team.members.map(id=>'<div class="detail-team-unit" data-team-member="'+id+'"><span class="detail-team-unit-art">✦</span><b>'+esc(titleCase(id))+'</b></div>').join('')+'</div><p>'+esc(team.note)+'</p></article>').join('')+'</div>':'<div class="detail-empty-build"><h3>Готовые отряды для этого героя пока не проверены</h3><p>Собирай команду вокруг основной роли, аппликатора реакции, усиления и выживаемости. Важно, чтобы длительность навыков союзников совпадала с окном урона персонажа.</p><div class="detail-team-slots"><span>01 · Основной слот</span><span>02 · Реакция</span><span>03 · Усиление</span><span>04 · Выживаемость</span></div><a class="directory-primary-link" href="https://keqingmains.com/?s='+encodeURIComponent(character.name)+'" target="_blank" rel="noopener">Посмотреть варианты в гайде ↗</a></div>');
 content.querySelectorAll('[data-team-member]').forEach(async node=>{const id=node.dataset.teamMember;try{const data=await get(API+'/characters/'+id);const url=data.img?.icon||data.img?.portrait||data.img?.card;if(url)node.querySelector('.detail-team-unit-art').innerHTML='<img src="'+esc(url)+'" alt="" loading="lazy">';}catch{}});
}
function renderTab(){if(!character)return;if(activeTab==='overview')renderOverview();if(activeTab==='build')renderBuild();if(activeTab==='teams')renderTeams();}
async function loadBuildIndex(){
 try{const tree=await get(TREE);treePaths=(tree.tree||[]).map(x=>x.path);const base=treePaths.find(p=>p.startsWith('src/content/')&&p.split('/').length===5&&p.split('/')[4]===key&&p.endsWith('/'+key));if(!base)return;buildRoot=base;const prefix=base+'/';try{const meta=await get(RAW+prefix+'metadata.json');character.buildUpdated=meta.last_updated||'';}catch{}const dirs=[...new Set(treePaths.filter(p=>p.startsWith(prefix)&&p.split('/').length===7).map(p=>p.split('/')[5]))];buildRoles=dirs.map(slug=>({slug,path:prefix+slug+'/'})).filter(r=>treePaths.includes(r.path+'build-notes.json')||treePaths.includes(r.path+'weapons.json'));}catch{buildRoles=[];}
}
async function load(){
 if(!key){hero.innerHTML='<p>Персонаж не выбран. Вернись в каталог.</p>';return;}
 try{
  const custom={anastasya:{name:'Анастасия',title:'Наследница Снежной',vision:'Cryo',weapon:'Bow',nation:'Snezhnaya',rarity:5,description:'Новый персонаж баннера. Для подробной сборки и вариантов роли используй отдельный профиль версии.',img:{card:'https://hoyobuild.com/assets/img/games/genshin/splash/anastasya.webp',banner:'https://hoyobuild.com/assets/img/games/genshin/splash/anastasya.webp'}},danica:{name:'Даника',title:'Героиня Снежной',vision:'Electro',weapon:'Claymore',nation:'Snezhnaya',rarity:5,description:'Новый персонаж баннера. Для подробной сборки и вариантов роли используй отдельный профиль версии.',img:{card:'https://hoyobuild.com/assets/img/games/genshin/splash/danica.webp',banner:'https://hoyobuild.com/assets/img/games/genshin/splash/danica.webp'}}};
  try{character=await get(API+'/characters/'+encodeURIComponent(key)+'?lang='+lang);}catch(error){if(!custom[key])throw error;character=custom[key];}
  renderHero();await loadBuildIndex();renderTab();
  const tabs=document.querySelectorAll('[data-tab]');tabs.forEach(b=>b.addEventListener('click',()=>switchTab(b.dataset.tab)));
  document.addEventListener('click',event=>{const a=event.target.closest('a[href="#character-detail-content"]');if(a){event.preventDefault();switchTab('build');content.scrollIntoView({behavior:'smooth'});}});
  const langFiles=['characters','elements','weapons','artifact-sets','stats','abilities'];
  await Promise.allSettled(langFiles.map(async file=>{dict[file]=await get('https://raw.githubusercontent.com/Genshin-Impact-Helper-Team/genshin-builds/main/src/i18n/ru/'+file+'.json');}));
  if(activeTab==='build')renderBuild();
 }catch(error){hero.innerHTML='<div class="detail-empty-build"><h2>Не удалось загрузить персонажа</h2><p>Проверь соединение и вернись в каталог.</p><a href="characters.html">← К каталогу</a></div>';}
}
load();
})();