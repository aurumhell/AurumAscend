import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { chromium } from 'playwright';

const root=resolve(process.cwd());
const port=Number(process.env.PORT||4182);
const mime={
  '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8',
  '.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'
};
const imageBody=Buffer.from('R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=','base64');
const server=createServer(async(req,res)=>{
  try{
    const url=new URL(req.url||'/',`http://127.0.0.1:${port}`);
    const requested=decodeURIComponent(url.pathname==='/'?'/character.html':url.pathname);
    const file=resolve(root,`.${requested}`);
    if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403).end('Forbidden');return;}
    const body=await readFile(file);
    res.writeHead(200,{'Content-Type':mime[extname(file).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store'});
    res.end(body);
  }catch{res.writeHead(404).end('Not found');}
});

const failures=[];
const browser=await chromium.launch({headless:true});
try{
  await new Promise((resolveListen,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',resolveListen);});
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  page.on('pageerror',error=>failures.push('Browser error: '+error.message));

  await page.route('https://genshin-api.deve.sh/**',async route=>{
    const url=new URL(route.request().url());
    if(url.pathname==='/characters/furina'){
      await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({
        key:'furina',name:'Furina',vision:'Hydro',weapon:'Sword',rarity:5,nation:'Fontaine',
        img:{icon:'https://mock-build-assets.test/furina-icon.webp'}
      })});
      return;
    }
    await route.fulfill({status:404,contentType:'application/json',body:'{}'});
  });
  await page.route('https://mock-build-assets.test/**',route=>route.fulfill({
    status:200,contentType:'image/gif',body:imageBody
  }));
  await page.route('https://wbovmojglwjwfabejpxg.supabase.co/rest/v1/**',async route=>{
    const pathname=new URL(route.request().url()).pathname;
    if(pathname.endsWith('/character_catalog')){
      await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify([{
        characters:[{key:'furina',name:'Furina',vision:'Hydro',weapon:'Sword',rarity:5}],
        asset_catalog:{},synced_at:'2026-12-17T00:00:00Z',character_count:1
      }])});
      return;
    }
    await route.fulfill({status:200,contentType:'application/json',body:'[]'});
  });
  await page.route('https://raw.githubusercontent.com/Genshin-Impact-Helper-Team/genshin-builds/**',async route=>{
    const path=new URL(route.request().url()).pathname.split('/').slice(4).join('/');
    const json=(body,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});
    if(path.startsWith('src/i18n/')){await json({});return;}
    if(path==='src/content/hydro/5/furina/metadata.json'){
      await json({weapon:'sword',last_updated:'7.2',version_released:'4.2'});return;
    }
    if(path==='src/content/hydro/5/furina/high-energy-requirement/build-notes.json'){
      await json({name:{en:'High Energy Requirement · Off-field DPS',ru:'Карманный ДД · высокая потребность в энергии'},last_updated:'7.2',notes:[{en:'Test build source note.',ru:'Тестовая заметка.'}]});return;
    }
    if(path==='src/content/hydro/5/furina/high-energy-requirement/weapons.json'){
      await json({weapons:[{items:['favonius-sword']}]});return;
    }
    if(path==='src/content/hydro/5/furina/artifacts-sets.json'){
      await json({artifact_sets:[{groups:[{items:[{name:'golden-troupe',pieces:4}]}]}]});return;
    }
    if(path==='src/content/hydro/5/furina/artifacts-mainstats.json'){
      await json({main_stats:{sands:['hp%'],goblet:['hp%'],circlet:['cr']}});return;
    }
    if(path==='src/content/hydro/5/furina/artifacts-substats.json'){
      await json({substats_priority:['hp%','cr','cd']});return;
    }
    if(path==='src/content/hydro/5/furina/talents.json'){
      await json({talents:[{items:[{name:'skill'}]}]});return;
    }
    if(path==='src/assets/item-assets/weapons/sword/favonius-sword.webp'||
       path==='src/assets/item-assets/artifacts/golden-troupe.webp'){
      await route.fulfill({status:200,contentType:'image/gif',body:imageBody});return;
    }
    await json({},404);
  });

  await page.goto(`http://127.0.0.1:${port}/character.html?name=furina`,{waitUntil:'domcontentloaded'});
  await page.waitForSelector('#character-detail-hero h1',{timeout:15000});
  await page.locator('[data-tab="build"]').click();
  await page.waitForSelector('.detail-role-tab',{timeout:15000});
  await page.waitForFunction(()=>document.querySelector('.detail-build-summary .detail-version-tag')?.textContent.includes('7.2'),null,{timeout:15000});
  await page.waitForFunction(()=>document.querySelector('[data-item-kind="weapons"] img')?.src.includes('/src/assets/item-assets/weapons/sword/favonius-sword.webp'),null,{timeout:15000});
  await page.waitForFunction(()=>document.querySelector('[data-item-kind="artifacts"] img')?.src.includes('/src/assets/item-assets/artifacts/golden-troupe.webp'),null,{timeout:15000});

  await page.waitForSelector('.detail-build-sources a[href*="/tree/"]');
  await page.waitForFunction(()=>document.querySelector('.detail-talent-pill')?.textContent.includes('Skill'));
  const result=await page.evaluate(()=>({
    buildVersion:document.querySelector('.detail-build-summary .detail-version-tag')?.textContent.trim()||'',
    roleVersion:document.querySelector('.detail-role-tab small')?.textContent.trim()||'',
    weaponSrc:document.querySelector('[data-item-kind="weapons"] img')?.getAttribute('src')||'',
    artifactSrc:document.querySelector('[data-item-kind="artifacts"] img')?.getAttribute('src')||'',
    sourceAudit:document.querySelector('.detail-build-sources')?.innerText||''
  }));
  if(!result.weaponSrc.includes('/src/assets/item-assets/weapons/sword/favonius-sword.webp'))failures.push('Weapon icon did not resolve from the canonical weapon asset path.');
  if(!result.artifactSrc.includes('/src/assets/item-assets/artifacts/golden-troupe.webp'))failures.push('Artifact icon did not resolve from the canonical artifact asset path.');
  if(!result.buildVersion.includes('7.2')||result.roleVersion!=='v7.2')failures.push('The selected build must display its own 7.2 version.');
  if(!result.sourceAudit.includes('22 December 2026')&&!result.sourceAudit.includes('22.12.2026'))failures.push('The build source audit date must remain visible and distinct from the build version.');

  console.log(JSON.stringify({result,failures},null,2));
}finally{
  await browser.close();
  await new Promise(resolveClose=>server.close(resolveClose));
}
if(failures.length){console.error(failures.join('\n'));process.exitCode=1;}
else console.log('Canonical build weapon/artifact artwork and guide-version checks passed.');
