(() => {
 'use strict';
 const copy={
  ru:{
   eyebrow:'МОЛИТВЫ СОБЫТИЯ · ТЕЙВАТ',title:'Баннеры версии 7.3',subtitle:'«Мир, который она любит» · Фаза I',
   dates:'После выхода обновления 7.3 — 5 января 2027, 17:59 (время сервера)',
   phase:'Обе молитвы события персонажа идут одновременно в Фазе I.',
   names:['Молитва события персонажа 1','Молитва события персонажа 2','Молитва события оружия'],
   featured:['Анастасия','Даника'],weapon:'Крио · Лук · Новый легендарный персонаж',
   weapon2:'Электро · Двуручный меч · Новый легендарный персонаж',
   rate:'Повышенный шанс:',weaponRate:'Также повышенный шанс:',
   footer:'AurumAscend — независимый фанатский проект. · Фанатский инструмент. Не связан с HoYoverse.'
  },
  en:{
   eyebrow:'EVENT WISHES · TEYVAT',title:'Version 7.3 Event Wishes',subtitle:'“The World She Loves” · Phase I',
   dates:'After Version 7.3 launches — January 5, 2027, 17:59 (server time)',
   phase:'Both Character Event Wishes run simultaneously during Phase I.',
   names:['Character Event Wish 1','Character Event Wish 2','Weapon Event Wish'],
   featured:['Anastasya','Danica'],weapon:'Cryo · Bow · New 5-star character',
   weapon2:'Electro · Claymore · New 5-star character',
   rate:'Rate-up 4-star characters:',weaponRate:'Also on rate-up:',
   footer:'AurumAscend — an independent fan project. · Fan-made tool. Not affiliated with HoYoverse.'
  }
 };
 function apply(language){
  const en=language==='en',v=en?copy.en:copy.ru;
  document.documentElement.lang=en?'en':'ru';
  const set=(selector,text)=>{const node=document.querySelector(selector);if(node)node.textContent=text;};
  set('.banners-intro .eyebrow',v.eyebrow);set('.banners-intro h1',v.title);
  const intro=document.querySelectorAll('.banners-intro > p');if(intro[1])intro[1].textContent=v.subtitle;
  set('.banner-dates',v.dates);set('.banner-phase-note',v.phase);
  const cards=[...document.querySelectorAll('.banner-card')];
  cards.forEach((card,i)=>{
   const kind=card.querySelector('.banner-kind');if(kind)kind.textContent=v.names[i]||v.names[0];
   const heading=card.querySelector('h2');
   if(heading&&en)heading.textContent=i===0?'“The Darkest Night Gives Way to Dawn”':i===1?'“In the Service of the Pale Star”':'“Epitome Invocation”';
   if(heading&&!en)heading.textContent=i===0?'«Самая тёмная ночь сменяется рассветом»':i===1?'«На службе бледной звезды»':'«Эпитома призыва»';
   const featured=card.querySelectorAll('.banner-featured');
   if(i<2&&featured[0])featured[0].firstChild.textContent=v.featured[i]+' ';
   if(i===2&&featured.length>1){
    featured[0].firstChild.textContent=en?'Silverdawn ':'Серебряный рассвет ';
    featured[1].firstChild.textContent=en?'Torrents of Spring ':'Весенние потоки ';
   }
   const detail=card.querySelector('.banner-card-body > p:not(.banner-featured)');
   if(detail&&i===0)detail.textContent=v.weapon;
   if(detail&&i===1)detail.textContent=v.weapon2;
   const rate=card.querySelector('.banner-four-stars span');if(rate)rate.textContent=i===2?v.weaponRate:v.rate;
   const four=card.querySelector('.banner-four-stars b');
   if(four&&i<2)four.textContent=en?'Alyosha · Layla · Sucrose':'Алёша · Лайла · Сахароза';
   if(four&&i===2)four.textContent=en?'Breezeborne Refrain · Lion’s Roar · Rainslasher · Favonius Lance · Sacrificial Fragments':'Рождённая ветром мелодия · Драконий рык · Дождерез · Копьё Фавония · Жертвенные нефритовые обломки';
   const image=card.querySelector('img');
   if(image)image.alt=en?'Event Wish artwork — '+(v.names[i]||'Event Wish'):'Изображение '+(v.names[i]||'молитвы события');
  });
  const footer=document.querySelector('.site-footer');
  if(footer){const spans=footer.querySelectorAll('span');if(spans[0])spans[0].textContent=en?'AurumAscend — an independent fan project.':'AurumAscend — независимый фанатский проект.';if(spans[1])spans[1].textContent=en?'Fan-made tool. Not affiliated with HoYoverse.':'Фанатский инструмент. Не связан с HoYoverse.';}
  const source=document.querySelector('.banner-source');if(source)source.hidden=true;
  document.title=en?'AurumAscend — Event Wishes':'AurumAscend — Баннеры';
  const description=document.querySelector('meta[name="description"]');if(description)description.content=en?'Genshin Impact Version 7.3 event wish banners.':'Баннеры Genshin Impact версии 7.3 в AurumAscend.';
 }
 let language='ru';try{language=localStorage.getItem('aurumascend-language')==='en'?'en':'ru';}catch{}
 apply(language);
 document.addEventListener('aurum-language-change',event=>apply(event.detail?.language==='en'?'en':'ru'));
 document.querySelectorAll('.banner-card-art img').forEach((img,index)=>{
  const fallbackSources=['tsaritsa-icon.png','danica-icon.webp','Silverdawn-splash-art.webp'];
  img.addEventListener('error',()=>{
   if(!img.dataset.localFallbackUsed&&fallbackSources[index]){
    img.dataset.localFallbackUsed='1';
    img.src=fallbackSources[index];
    return;
   }
   const fallback=document.createElement('div');fallback.className='banner-image-fallback';fallback.textContent='✦';
   img.replaceWith(fallback);
  });
 });
})();