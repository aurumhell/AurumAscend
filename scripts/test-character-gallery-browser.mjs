import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { chromium } from 'playwright';

const root = resolve(process.cwd());
const mime = {
  '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8',
  '.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp',
  '.jpg':'image/jpeg','.jpeg':'image/jpeg'
};
const server = createServer(async (req,res) => {
  try {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const requested = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
    const file = resolve(root, `.${requested}`);
    if (file !== root && !file.startsWith(root + sep)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    const data = await readFile(file);
    res.writeHead(200, {
      'Content-Type':mime[extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control':'no-store'
    });
    res.end(data);
  } catch {
    res.writeHead(404).end('Not found');
  }
});

const transparentPixel = Buffer.from('R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=', 'base64');
const characterRows = [
  {key:'nahida',name:'Nahida',nameRu:'Нахида',vision:'Dendro',weapon:'Catalyst',rarity:5,nation:'Sumeru',img:{}},
  {key:'furina',name:'Furina',nameRu:'Фурина',vision:'Hydro',weapon:'Sword',rarity:5,nation:'Fontaine',img:{}},
  {key:'amber',name:'Amber',nameRu:'Эмбер',vision:'Pyro',weapon:'Bow',rarity:4,nation:'Mondstadt',img:{}}
];
const assetUrl = (key,type) =>
  `https://wbovmojglwjwfabejpxg.supabase.co/storage/v1/object/public/aurum-assets/characters/${key}/${type}.webp`;
const assets = [
  ...['nahida','furina','amber'].map(key => ({
    owner_type:'character',owner_id:key,asset_type:'splash-art',
    storage_path:`characters/${key}/splash-art.webp`,public_url:assetUrl(key,'splash-art'),
    mime_type:'image/webp'
  })),
  ...['nahida','furina'].map(key => ({
    owner_type:'character',owner_id:key,asset_type:'namecard-background',
    storage_path:`characters/${key}/namecard-background.webp`,public_url:assetUrl(key,'namecard-background'),
    mime_type:'image/webp'
  }))
];

const browser = await chromium.launch({headless:true});
try {
  await new Promise((resolveListen,reject) => {
    server.once('error',reject);
    server.listen(0,'127.0.0.1',resolveListen);
  });
  const port = server.address().port;
  const results = [];
  for (const width of [360,390,414,1280]) {
    const page = await browser.newPage({viewport:{width,height:960},deviceScaleFactor:1});
    const pageErrors = [];
    page.on('pageerror',error=>pageErrors.push(error.message));

    const corsHeaders = {
      'access-control-allow-origin':'*',
      'access-control-allow-methods':'GET, OPTIONS',
      'access-control-allow-headers':'apikey,authorization,content-type'
    };
    const mockJsonEndpoint = (payload) => async route => {
      if(route.request().method()==='OPTIONS'){
        await route.fulfill({status:204,headers:corsHeaders});
        return;
      }
      await route.fulfill({
        status:200,contentType:'application/json',headers:corsHeaders,
        body:JSON.stringify(payload)
      });
    };
    await page.route('https://wbovmojglwjwfabejpxg.supabase.co/rest/v1/character_catalog**',mockJsonEndpoint([
      {characters:characterRows,asset_catalog:{characters:{}}}
    ]));
    await page.route('https://wbovmojglwjwfabejpxg.supabase.co/rest/v1/aa_assets**',mockJsonEndpoint(assets));
    await page.route('https://wbovmojglwjwfabejpxg.supabase.co/storage/v1/object/public/aurum-assets/**',route=>route.fulfill({
      status:200,contentType:'image/gif',
      headers:{'access-control-allow-origin':'*','cache-control':'public,max-age=3600'},
      body:transparentPixel
    }));
    await page.route('https://genshin-api.deve.sh/**',route=>route.fulfill({
      status:200,contentType:'application/json',body:JSON.stringify({characters:[],weapons:[]})
    }));
    await page.route('https://genshin.jmp.blue/**',route=>route.fulfill({
      status:200,contentType:'application/json',body:JSON.stringify([])
    }));
    await page.route('https://raw.githubusercontent.com/Genshin-Impact-Helper-Team/genshin-builds/main/src/i18n/**',route=>route.fulfill({
      status:200,contentType:'application/json',body:JSON.stringify({})
    }));

    await page.goto(`http://127.0.0.1:${port}/characters.html`,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(() =>
      ['nahida','furina','amber'].every(key =>
        Boolean(document.querySelector(`.directory-character-card[href="character.html?name=${key}"] .directory-character-splash`))
      ),null,{timeout:20000});
    for(const key of ['nahida','furina','amber']){
      await page.locator(`.directory-character-card[href="character.html?name=${key}"]`).scrollIntoViewIfNeeded();
      await page.waitForFunction(key => {
        const card=document.querySelector(`.directory-character-card[href="character.html?name=${key}"]`);
        if(!card)return false;
        return [...card.querySelectorAll('.directory-character-splash,.directory-character-atmosphere,.directory-character-background')]
          .every(image=>image.complete && image.naturalWidth>0);
      },key,{timeout:12000});
    }

    const composition = await page.locator('.directory-character-card').evaluateAll(cards =>
      cards.filter(card=>['nahida','furina','amber'].some(key=>card.getAttribute('href')===`character.html?name=${key}`))
        .map(card=>{
          const art=card.querySelector('.directory-character-art');
          const splash=art.querySelector('.directory-character-splash');
          const atmosphere=art.querySelector('.directory-character-atmosphere');
          const namecard=art.querySelector('.directory-character-background');
          return {
            key:card.getAttribute('href').split('name=')[1],
            hasNamecard:art.classList.contains('has-namecard-background'),
            splashSrc:splash?.getAttribute('src')||'',
            splashLoaded:Boolean(splash?.naturalWidth),
            splashFit:getComputedStyle(splash).objectFit,
            splashZ:getComputedStyle(splash).zIndex,
            atmosphereSrc:atmosphere?.getAttribute('src')||'',
            atmosphereLoaded:Boolean(atmosphere?.naturalWidth),
            atmosphereFilter:getComputedStyle(atmosphere).filter,
            namecardSrc:namecard?.getAttribute('src')||'',
            namecardLoaded:namecard?Boolean(namecard.naturalWidth):false,
            backgroundZ:namecard?getComputedStyle(namecard).zIndex:''
          };
        })
    );
    const byKey=Object.fromEntries(composition.map(item=>[item.key,item]));
    for (const key of ['nahida','furina']) {
      assert.equal(byKey[key]?.hasNamecard,true,` ${key} must have its registered namecard backdrop.`);
      assert.ok(byKey[key]?.namecardSrc.includes(`/characters/${key}/namecard-background.webp`));
      assert.ok(byKey[key]?.namecardLoaded);
    }
    assert.equal(byKey.amber?.hasNamecard,false,'Amber fixture has no dedicated namecard background.');
    for (const key of ['nahida','furina','amber']) {
      const row=byKey[key];
      assert.ok(row,`Missing ${key} character card.`);
      assert.ok(row.splashSrc.includes(`/characters/${key}/splash-art.webp`));
      assert.ok(row.splashLoaded,`${key} splash art must load.`);
      assert.equal(row.splashFit,'contain',`${key} foreground splash art must keep its full composition.`);
      assert.ok(row.atmosphereSrc.includes(`/characters/${key}/splash-art.webp`));
      assert.ok(row.atmosphereLoaded,`${key} must have a blurred splash atmosphere.`);
      assert.match(row.atmosphereFilter,/blur\(/,`${key} atmosphere must be softened behind the character.`);
    }
    assert.equal(pageErrors.length,0,`Unexpected browser errors: ${pageErrors.join('; ')}`);
    results.push({width,characters:composition.map(row=>({key:row.key,namecard:row.hasNamecard,splashLoaded:row.splashLoaded,backgroundLoaded:row.atmosphereLoaded})),pageErrors});
    await page.close();
  }
  console.log(JSON.stringify({status:'passed',viewports:results,assertions:[
    'registered namecard backgrounds appear behind Nahida and Furina',
    'characters without a namecard still receive a blurred splash-art atmosphere',
    'full splash artwork remains sharp and uses contain sizing',
    'mobile and desktop card layouts preserve all three layers'
  ]},null,2));
} finally {
  await browser.close();
  await new Promise(resolveClose=>server.close(resolveClose));
}
