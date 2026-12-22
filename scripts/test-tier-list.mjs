import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { chromium } from 'playwright';

const root=resolve(process.cwd());
const port=Number(process.env.PORT||4180);
const mime={
  '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8',
  '.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'
};
const server=createServer(async(req,res)=>{
  try{
    const url=new URL(req.url||'/',`http://127.0.0.1:${port}`);
    const requested=decodeURIComponent(url.pathname==='/'?'/tier-list.html':url.pathname);
    const file=resolve(root,`.${requested}`);
    if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403).end('Forbidden');return;}
    const body=await readFile(file);
    res.writeHead(200,{'Content-Type':mime[extname(file).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store'});
    res.end(body);
  }catch{res.writeHead(404).end('Not found');}
});

const failures=[];
const [tierData,roleData,roleTierData,constellationData]=await Promise.all([
  readFile(resolve(root,'data/character-tier-list.json'),'utf8').then(JSON.parse),
  readFile(resolve(root,'data/character-roles-7.3.json'),'utf8').then(JSON.parse),
  readFile(resolve(root,'data/character-role-tiers-7.3.json'),'utf8').then(JSON.parse),
  readFile(resolve(root,'data/character-constellation-tiers-7.3.json'),'utf8').then(JSON.parse)
]);
const normalizeName=name=>{
  const raw=String(name||'').trim();
  const match=raw.match(/^(?:Traveler \((Anemo|Cryo|Dendro|Electro|Geo|Hydro|Pyro)\)|(Anemo|Cryo|Dendro|Electro|Geo|Hydro|Pyro) Traveler|Traveler (Anemo|Cryo|Dendro|Electro|Geo|Hydro|Pyro))$/i);
  if(!match)return raw.toLowerCase();
  return 'traveler ('+(match[1]||match[2]||match[3]).toLowerCase()+')';
};
const roster=[...new Set(tierData.tiers.flatMap(group=>group.characters))];
const rankedNames=new Set(roleTierData.tiers.flatMap(group=>Object.values(group.roles||{}).flat()).map(normalizeName));
const missingRolePlacements=roster.filter(name=>!rankedNames.has(normalizeName(name)));
const constellationNames=new Set(constellationData.tiers.flatMap(group=>Object.values(group.roles||{}).flat().map(entry=>normalizeName(entry.name))));
const missingConstellationPlacements=roster.filter(name=>!constellationNames.has(normalizeName(name)));
if(tierData.version!=='7.3'||roleTierData.gameVersion!=='7.3'||constellationData.gameVersion!=='7.3')failures.push('All tier list sources must be explicitly version 7.3.');
if(!roleTierData.source?.url?.includes('icy-veins.com'))failures.push('Role tier snapshot must cite Icy Veins.');
if(!constellationData.source?.url?.includes('prydwen.gg'))failures.push('Constellation snapshot must cite Prydwen.');
if(!tierData.sourceUrl?.includes('genshinlab.com'))failures.push('Overall snapshot must cite GenshinLab.');
if(missingRolePlacements.length)failures.push('Characters missing role-tier placements: '+missingRolePlacements.join(', '));
if(missingConstellationPlacements.length)failures.push('Characters missing constellation snapshot placements: '+missingConstellationPlacements.join(', '));
if(!roleTierData.tiers.find(group=>group.tier==='D')?.roles?.['main-dps']?.some(entry=>(typeof entry==='string'?entry:entry.name)==='Manekin'))failures.push('Manekin placement from the source must be retained.');
const invalidConstellations=constellationData.tiers.flatMap(group=>Object.values(group.roles||{}).flat()).filter(entry=>!Number.isInteger(entry.constellation)||entry.constellation<0||entry.constellation>6);
if(invalidConstellations.length)failures.push('Every Prydwen placement must preserve its C0–C6 baseline.');
if(!String(constellationData.constellationMeaning?.ru||'').includes('не означает'))failures.push('Constellation methodology must clarify that source C levels are not required constellations.');
const browser=await chromium.launch({headless:true});
try{
  await new Promise((resolveListen,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',resolveListen);});
  const page=await browser.newPage({viewport:{width:390,height:900}});
  page.on('pageerror',error=>failures.push('Browser error: '+error.message));
  const iconRequests=[];
  const imageRequests=[];
  page.on('request',request=>{
    if(request.resourceType()==='image'){
      imageRequests.push(request.url());
      if(request.url().includes('mock-icons.test'))iconRequests.push(request.url());
    }
  });

  await page.route('https://wbovmojglwjwfabejpxg.supabase.co/rest/v1/aa_assets**',async route=>{
    const url=new URL(route.request().url());
    const owner=(url.searchParams.get('owner_type')||'').replace(/^eq\./,'');
    const fixtures=[
      {owner_type:'character',owner_id:'raiden',asset_type:'splash-art',public_url:'https://mock-assets.test/raiden-splash.webp'},
      {owner_type:'character',owner_id:'raiden',asset_type:'namecard-background',public_url:'https://mock-assets.test/raiden-namecard.webp'},
      {owner_type:'character',owner_id:'anastasya',asset_type:'splash-art',public_url:'https://mock-assets.test/anastasya-splash.webp'},
      {owner_type:'character',owner_id:'danica',asset_type:'splash-art',public_url:'https://mock-assets.test/danica-splash.webp'}
    ];
    const filtered=owner?fixtures.filter(row=>row.owner_type===owner):fixtures;
    await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(filtered)});
  });
  await page.route('https://mock-assets.test/**',route=>route.fulfill({
    status:200,contentType:'image/gif',
    body:Buffer.from('R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=','base64')
  }));
  await page.route('https://mock-icons.test/**',route=>route.fulfill({
    status:200,contentType:'image/gif',
    body:Buffer.from('R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=','base64')
  }));
  await page.route('https://raw.githubusercontent.com/Genshin-Impact-Helper-Team/genshin-builds/main/src/assets/character-assets/**',route=>route.fulfill({
    status:200,contentType:'image/gif',
    body:Buffer.from('R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=','base64')
  }));
  const apiKeyAliases={
    'raiden shogun':'raiden','kamisato ayaka':'ayaka','kamisato ayato':'ayato','kaedehara kazuha':'kazuha',
    'sangonomiya kokomi':'kokomi','arataki itto':'itto','shikanoin heizou':'heizou','kuki shinobu':'kuki',
    'yae miko':'yae','kujou sara':'sara','yun jin':'yun-jin',
    'traveler (anemo)':'aether-anemo','traveler (geo)':'aether-geo','traveler (electro)':'aether-electro',
    'traveler (dendro)':'aether-dendro','traveler (hydro)':'aether-hydro','traveler (pyro)':'aether-pyro','traveler (cryo)':'aether-cryo'
  };
  const slug=value=>String(value||'').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const apiCharacters=[...new Set(tierData.tiers.flatMap(group=>group.characters))]
    .filter(name=>name!=='Aino')
    .map(name=>{
      const key=apiKeyAliases[name.toLowerCase()]||slug(name);
      if(name==='Furina')return {key,name,vision:'Hydro',rarity:5,img:{}};
      return {key,name,img:{icon:'https://mock-icons.test/'+key+'-icon.webp','icon-big':'https://mock-icons.test/'+key+'-icon-big.webp'}};
    });
  await page.route('https://genshin-api.deve.sh/characters?details=true&sort=name&order=asc',route=>route.fulfill({
    status:200,contentType:'application/json',body:JSON.stringify({characters:apiCharacters})
  }));
  await page.route('https://genshin.jmp.blue/**',route=>route.fulfill({status:404,body:'Not found'}));
  await page.route('https://raw.githubusercontent.com/Genshin-Impact-Helper-Team/genshin-builds/main/src/i18n/ru/characters.json',route=>route.fulfill({
    status:200,contentType:'application/json',body:JSON.stringify({})
  }));
  await page.route('https://raw.githubusercontent.com/Genshin-Impact-Helper-Team/genshin-builds/main/src/i18n/en/characters.json',route=>route.fulfill({
    status:200,contentType:'application/json',body:JSON.stringify({})
  }));

  await page.goto(`http://127.0.0.1:${port}/tier-list.html`,{waitUntil:'domcontentloaded'});
  await page.waitForSelector('.tier-board-header',{timeout:15000});
  await page.waitForSelector('.tier-character-card[data-character-key="raiden"] img',{timeout:10000});
  await page.waitForFunction(()=>document.querySelector('.tier-character-card[data-character-key="furina"] img')?.src.includes('/src/assets/character-assets/hydro/5/furina/portrait.webp'),null,{timeout:10000});
  const baseline=await page.evaluate(()=>{
    const roleHeads=[...document.querySelectorAll('.tier-board-column-head b')].map(node=>node.textContent.trim());
    const cards=selector=>[...document.querySelectorAll(selector)];
    const raiden=cards('.tier-character-card[data-character-key="raiden"]');
    const anastasya=cards('.tier-character-card[data-character-key="anastasya"]');
    const danica=cards('.tier-character-card[data-character-key="danica"]');
    const furina=document.querySelector('.tier-character-card[data-character-key="furina"] img');
    const ayaka=document.querySelector('.tier-character-card[data-character-key="ayaka"] img');
    const styles=raiden.map(card=>getComputedStyle(card.querySelector('.tier-character-art img')).objectFit).filter(Boolean);
    return {
      roleHeads,raidenPlacements:raiden.length,anastasyaPlacements:anastasya.length,danicaPlacements:danica.length,
      raidenIcons:raiden.map(card=>card.querySelector('img')?.getAttribute('src')||''),
      ayakaIcon:ayaka?.getAttribute('src')||'',furinaGuidePortrait:furina?.getAttribute('src')||'',
      raidenObjectFits:styles,
      manekinInD:document.querySelector('.tier-board-row[data-tier="D"] [data-role="main-dps"] [data-character-key="manekin"]')!==null,
      manekinTag:document.querySelector('.tier-board-row[data-tier="D"] [data-role="main-dps"] [data-character-key="manekin"] .tier-character-tags')?.textContent||'',
      roleRankRows:cards('.tier-board-row').map(row=>row.dataset.tier),
      pageWidth:document.documentElement.scrollWidth,
      viewportWidth:document.documentElement.clientWidth,
      boardScrollWidth:document.querySelector('.tier-board-viewport')?.scrollWidth||0,
      sourceHref:document.querySelector('#tier-role-source')?.href
    };
  });
  if(baseline.roleHeads.join('|')!=='Основной ДД|Саб-ДД|Поддержка')failures.push('Default role view must show Main DPS, Sub-DPS and Support columns.');
  if(baseline.raidenPlacements!==2)failures.push('Icy Veins role view must show Raiden in Main DPS and Sub-DPS only.');
  if(baseline.anastasyaPlacements!==2)failures.push('Anastasya must appear in Main DPS and Support.');
  if(baseline.danicaPlacements!==1)failures.push('Danica must appear in the Icy Veins Support column.');
  if(!baseline.manekinInD)failures.push('Manekin must appear in the D-tier Main DPS position, with restricted-mode tag.');
  if(!baseline.raidenIcons.length||baseline.raidenIcons.some(src=>!src.includes('mock-icons.test')))failures.push('Raiden must use API portrait icons.');
  if(!baseline.ayakaIcon.includes('mock-icons.test/ayaka-icon.webp'))failures.push('Kamisato Ayaka must resolve to the canonical API asset key.');
  if(!baseline.furinaGuidePortrait.includes('/src/assets/character-assets/hydro/5/furina/portrait.webp'))failures.push('Furina must use the canonical guide portrait fallback.');
  if(baseline.raidenObjectFits.some(value=>value!=='contain'))failures.push('Role-board character portraits must use object-fit: contain.');
  if(!baseline.manekinTag.includes('Не участвует'))failures.push('Manekin must display the endgame restriction note.');
  if(!baseline.sourceHref?.includes('icy-veins.com'))failures.push('Role-board source link must point to Icy Veins.');
  if(baseline.pageWidth>baseline.viewportWidth+1)failures.push('Role board must not cause page-level horizontal overflow.');
  if(baseline.boardScrollWidth>baseline.viewportWidth)failures.push('Role board must fit within the mobile viewport.');

  await page.locator('#tier-filters [data-tier="S"]').click();
  const sOnly=await page.locator('.tier-board-row').count()>0&&await page.locator('.tier-board-row:not([data-tier="S"])').count()===0;
  if(!sOnly)failures.push('S filter must hide all other role tiers.');
  if(!(await page.locator('.tier-character-source').allTextContents()).some(text=>text.endsWith('S+'))) {
    failures.push('The original S+ rating must be visible on a card in the S row.');
  }
  await page.locator('#tier-filters [data-tier="all"]').click();
  await page.locator('#tier-search').fill('Anastasya');
  const searchPlacements=await page.locator('.tier-character-card[data-character-key="anastasya"]').count();
  if(searchPlacements!==2)failures.push('Search must preserve Anastasya placements across both role columns.');
  await page.locator('#tier-search').fill('nonexistent character');
  if(await page.locator('.directory-empty-state').count()!==1)failures.push('Search must report an empty result.');
  await page.locator('#tier-search').fill('');

  await page.locator('#tier-view-modes [data-view="constellations"]').click();
  await page.waitForFunction(()=>document.querySelector('#tier-constellation-controls')?.hidden===false);
  const conBaseline=await page.evaluate(()=>{
    const columns=[...document.querySelectorAll('.tier-board-column-head b')].map(node=>node.textContent.trim());
    const danica=[...document.querySelectorAll('.tier-character-card[data-character-key="danica"]')].map(card=>({tier:card.closest('.tier-board-row')?.dataset.tier,role:card.closest('.tier-board-cell')?.dataset.role,c:card.dataset.constellation}));
    const anastasya=[...document.querySelectorAll('.tier-character-card[data-character-key="anastasya"]')].map(card=>({tier:card.closest('.tier-board-row')?.dataset.tier,role:card.closest('.tier-board-cell')?.dataset.role,c:card.dataset.constellation}));
    const sucrose=document.querySelector('.tier-character-card[data-character-key="sucrose"]');
    return {columns,danica,anastasya,sucroseC:sucrose?.dataset.constellation||null,hasCbadges:document.querySelectorAll('.tier-constellation-badge').length>0};
  });
  if(conBaseline.columns.join('|')!=='Основной ДД|Саб-ДД|Саппорт / Sustain')failures.push('Constellation view must use Prydwen role columns.');
  if(conBaseline.danica.length!==2||conBaseline.danica.some(x=>x.c!=='0'))failures.push('Danica must show separate C0 on-field DPS and support placements in Prydwen view.');
  if(conBaseline.anastasya.length!==2||conBaseline.anastasya.some(x=>x.c!=='0'))failures.push('Anastasya must show separate C0 Main DPS and Damage Support placements.');
  if(conBaseline.sucroseC!=='6')failures.push('Sucrose must retain Prydwen C6 support baseline.');
  if(!conBaseline.hasCbadges)failures.push('Constellation view must show visible C badges.');

  await page.locator('#tier-constellation-filters [data-constellation="6"]').click();
  const c6Only=await page.locator('.tier-character-card[data-constellation]:not([data-constellation="6"])').count()===0&&await page.locator('.tier-character-card[data-constellation="6"]').count()>0;
  if(!c6Only)failures.push('C6 filter must show only C6 placements.');
  await page.locator('#tier-constellation-filters [data-constellation="0"]').click();
  const c0Only=await page.locator('.tier-character-card[data-constellation]:not([data-constellation="0"])').count()===0&&await page.locator('.tier-character-card[data-constellation="0"]').count()>0;
  if(!c0Only)failures.push('C0 filter must show only C0 placements.');
  await page.locator('#tier-constellation-filters [data-constellation="all"]').click();

  await page.locator('#tier-view-modes [data-view="overall"]').click();
  await page.waitForFunction(()=>document.querySelector('#tier-constellation-controls')?.hidden===true);
  const overall=await page.evaluate(()=>({
    columns:[...document.querySelectorAll('.tier-board-column-head b')].map(node=>node.textContent.trim()),
    originalRanks:[...document.querySelectorAll('.tier-board-row[data-tier="S"] .tier-character-source')].map(a=>a.textContent),
    danicaRank:document.querySelector('.tier-board-row[data-tier="S"] .tier-character-card[data-character-key="danica"] .tier-character-source')?.textContent,
    source:document.querySelector('#tier-source')?.href
  }));
  if(overall.columns.length!==1||overall.columns[0]!=='Общая оценка')failures.push('Overall mode must show a single overall-rating column.');
  if(!overall.danicaRank?.endsWith('SS')||!overall.originalRanks.some(text=>text.endsWith(' · S'))||!overall.source?.includes('genshinlab.com'))failures.push('The S row must preserve the original GenshinLab S and SS placements.');

  await page.locator('#language-select').selectOption('en');
  await page.waitForFunction(()=>document.querySelector('.tier-board-column-head')?.innerText.includes('Overall'),null,{timeout:10000});
  const englishLabels=await page.locator('.tier-board-column-head').allTextContents();
  if(!englishLabels[0]?.includes('Overall')&&!englishLabels.some(text=>text.includes('Main DPS')))failures.push('Role/overall headers must translate to English.');

  const forbiddenSplashUsed=await page.evaluate(()=>[...document.querySelectorAll('.tier-character-art img')]
    .some(image=>/splash-art|namecard-background/i.test(image.src)));
  if(forbiddenSplashUsed)failures.push('A splash-art or namecard-background image was used in a tier card.');
  const noSplashRequests=imageRequests.filter(url=>/splash-art|namecard-background/i.test(url));
  if(noSplashRequests.length)failures.push('Tier-list image requests included splash-art or namecard images.');
  const canonicalPortraitRequests=imageRequests.filter(url=>url.includes('/src/assets/character-assets/'));
  if(!canonicalPortraitRequests.some(url=>url.includes('/hydro/5/furina/portrait.webp')))failures.push('Canonical portrait fallback was not requested.');

  console.log(JSON.stringify({roster:roster.length,missingRolePlacements,missingConstellationPlacements,baseline,sOnly,searchPlacements,conBaseline,c6Only,c0Only,overall,englishLabels,forbiddenSplashUsed,noSplashRequests,iconRequests:iconRequests.length,failures},null,2));
  await page.screenshot({path:'artifacts/tier-list-role-constellation-views.png',fullPage:true}).catch(()=>{});
}finally{
  await browser.close();
  await new Promise(resolveClose=>server.close(resolveClose));
}
if(failures.length){console.error(failures.join('\n'));process.exitCode=1;}
else console.log('Tier-list role, overall and constellation checks passed.');
