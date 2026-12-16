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
const [tierData,roleData]=await Promise.all([
  readFile(resolve(root,'data/character-tier-list.json'),'utf8').then(JSON.parse),
  readFile(resolve(root,'data/character-roles-7.3.json'),'utf8').then(JSON.parse)
]);
const normalizedRoleName=name=>{
  const match=String(name).match(/^Traveler \(([^)]+)\)$/);
  return match?match[1]+' Traveler':String(name);
};
const roleNames=new Set(Object.values(roleData.roles||{}).flat().map(name=>name.toLowerCase()));
const unassigned=tierData.tiers.flatMap(group=>group.characters).filter(name=>!roleNames.has(normalizedRoleName(name).toLowerCase()));
if(unassigned.length)failures.push('Characters missing role classification: '+unassigned.join(', '));
if(!roleData.source?.url?.includes('icy-veins.com'))failures.push('Role data must cite the public Icy Veins source.');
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
    status:200,contentType:'image/webp',
    body:Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEAAUAmJaQAA3AA/v89WAAAAA==','base64')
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
  await page.waitForSelector('.tier-role-section',{timeout:15000});
  await page.waitForSelector('.tier-character-card[data-character-key="raiden"] img',{timeout:10000});
  await page.waitForFunction(()=>document.querySelector('.tier-character-card[data-character-key="furina"] img')?.src.includes('/src/assets/character-assets/hydro/5/furina/portrait.webp'),null,{timeout:10000});
  const guidePortrait=await page.locator('.tier-character-card[data-character-key="furina"] img').getAttribute('src');
  const placeholderFallback=await page.evaluate(()=>{
    const card=document.querySelector('.tier-character-card[data-character-key="aino"]');
    const image=card?.querySelector('img');
    if(!card||!image)return false;
    image.dataset.fallback='';
    image.dispatchEvent(new Event('error'));
    return Boolean(card.querySelector('.tier-character-icon-placeholder'));
  });

  const baseline=await page.evaluate(placeholderFallback=>{
    const roles=[...document.querySelectorAll('.tier-role-section')].map(node=>node.dataset.role);
    const namesInRole=role=>[...document.querySelectorAll(`.tier-role-section[data-role="${role}"] .tier-character-card`)]
      .map(card=>card.querySelector('.tier-character-name')?.textContent.trim());
    const raiden=[...document.querySelectorAll('.tier-character-card[data-character-key="raiden"]')];
    const anastasya=[...document.querySelectorAll('.tier-character-card[data-character-key="anastasya"]')];
    const danica=[...document.querySelectorAll('.tier-character-card[data-character-key="danica"]')];
    const ayaka=[...document.querySelectorAll('.tier-character-card[data-character-key="ayaka"]')];
    const raidenIcons=raiden.map(card=>card.querySelector('img')?.getAttribute('src')||'');
    const styles=raiden.map(card=>getComputedStyle(card.querySelector('.tier-character-art img')).objectFit).filter(Boolean);
    return {
      roles,raidenPlacements:raiden.length,anastasyaPlacements:anastasya.length,danicaPlacements:danica.length,
      ayakaIcon:ayaka[0]?.querySelector('img')?.getAttribute('src')||'',raidenIcons,objectFits:styles,
      furinaGuidePortrait:document.querySelector('.tier-character-card[data-character-key="furina"] img')?.getAttribute('src')||'',
      placeholderPresent:placeholderFallback,
      roleSources:document.querySelector('#tier-role-source')?.href
    };
  },placeholderFallback);

  if(baseline.roles.join('|')!=='main-dps|sub-dps|support')failures.push('Default view must show Main DPS, Sub-DPS and Support sections.');
  if(baseline.raidenPlacements!==3)failures.push('Raiden must appear in Main DPS, Sub-DPS and Support as described by the public guide.');
  if(baseline.anastasyaPlacements!==2)failures.push('Anastasya must appear in Main DPS and Support.');
  if(baseline.danicaPlacements!==1)failures.push('Danica must appear in the Support section.');
  if(!baseline.raidenIcons.length||baseline.raidenIcons.some(src=>!src.includes('mock-icons.test')))failures.push('Raiden card must use the API character icon.');
  if(!baseline.ayakaIcon.includes('mock-icons.test/ayaka-icon.webp'))failures.push('Kamisato Ayaka must resolve to the canonical Supabase/API asset ID ayaka.');
  if(!baseline.furinaGuidePortrait.includes('/src/assets/character-assets/hydro/5/furina/portrait.webp'))failures.push('Furina must fall back to the canonical guide-repository portrait when the API icon is absent.');
  if(baseline.objectFits.some(value=>value!=='contain'))failures.push('Character icons must use object-fit: contain.');
  if(!baseline.placeholderPresent)failures.push('Missing icon must render a placeholder instead of splash art.');
  if(!baseline.roleSources?.includes('icy-veins.com'))failures.push('Role source link must be visible.');

  const forbiddenSplashUsed=await page.evaluate(()=>[...document.querySelectorAll('.tier-character-art img')]
    .some(image=>/splash-art|namecard-background/i.test(image.src)));
  if(forbiddenSplashUsed)failures.push('A splash-art or namecard-background image was used in a tier card.');

  await page.locator('#tier-role-filters [data-role="sub-dps"]').click();
  const subOnly=await page.locator('.tier-role-section').count()===1&&
    await page.locator('.tier-role-section').getAttribute('data-role')==='sub-dps';
  if(!subOnly)failures.push('Sub-DPS role filter must show only Sub-DPS section.');

  await page.locator('#tier-role-filters [data-role="all"]').click();
  await page.locator('#tier-filters [data-tier="SS"]').click();
  const ssOnly=await page.locator('.tier-group').count()>0&&
    await page.locator('.tier-group:not(.tier-ss)').count()===0;
  if(!ssOnly)failures.push('SS tier filter must hide other tiers.');

  await page.locator('#tier-filters [data-tier="all"]').click();
  await page.locator('#tier-search').fill('Anastasya');
  const searchPlacements=await page.locator('.tier-character-card[data-character-key="anastasya"]').count();
  if(searchPlacements!==2)failures.push('Search must preserve both of Anastasya\'s role placements.');

  await page.locator('#language-select').selectOption('en');
  await page.waitForFunction(()=>document.querySelector('#tier-role-filters')?.innerText.includes('Main DPS'),null,{timeout:10000});
  const englishLabels=await page.locator('#tier-role-filters').innerText();
  if(!englishLabels.includes('Main DPS')||!englishLabels.includes('Sub-DPS'))failures.push('Role filters must translate to English.');

  const noSplashRequests=imageRequests.filter(url=>/splash-art|namecard-background/i.test(url));
  if(noSplashRequests.length)failures.push('Tier-list image requests included splash-art or namecard images.');
  const canonicalPortraitRequests=imageRequests.filter(url=>url.includes('/src/assets/character-assets/'));
  if(!canonicalPortraitRequests.some(url=>url.includes('/hydro/5/furina/portrait.webp')))failures.push('Canonical portrait fallback was not requested.');

  console.log(JSON.stringify({baseline,subOnly,ssOnly,searchPlacements,englishLabels,forbiddenSplashUsed,noSplashRequests,iconRequests:iconRequests.length,failures}));
  await page.screenshot({path:'artifacts/tier-list-roles-icons.png',fullPage:true}).catch(()=>{});
}finally{
  await browser.close();
  await new Promise(resolveClose=>server.close(resolveClose));
}
if(failures.length){console.error(failures.join('\n'));process.exitCode=1;}
else console.log('Tier-list role and icon checks passed.');
