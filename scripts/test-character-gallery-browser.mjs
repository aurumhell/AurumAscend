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

const visibleArtwork = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1100" viewBox="0 0 800 1100">
  <defs><linearGradient id="backdrop" x1="0" y1="0" x2="0.8" y2="1"><stop stop-color="#f2d89a"/><stop offset=".48" stop-color="#577f9d"/><stop offset="1" stop-color="#122344"/></linearGradient><radialGradient id="glow"><stop stop-color="#ffffff" stop-opacity=".85"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient></defs>
  <rect width="800" height="1100" fill="url(#backdrop)"/>
  <circle cx="600" cy="210" r="220" fill="url(#glow)"/>
  <path d="M70 930 Q240 400 410 930 T760 930" fill="none" stroke="#fff1d2" stroke-width="24" opacity=".58"/>
  <path d="M0 1040 Q300 850 800 1030 L800 1100 L0 1100Z" fill="#07142d" opacity=".9"/>
</svg>`);
const visibleSplash = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1100" viewBox="0 0 800 1100">
  <defs><linearGradient id="figure" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f8e6ba"/><stop offset="1" stop-color="#58b9c9"/></linearGradient></defs>
  <circle cx="92" cy="90" r="13" fill="#ffffff" opacity=".8"/>
  <path d="M400 82 C350 125 304 188 306 266 C308 335 352 369 400 376 C448 369 492 335 494 266 C496 188 450 125 400 82 Z" fill="url(#figure)"/>
  <path d="M306 278 C218 338 185 465 196 646 L222 1005 Q228 1056 281 1056 L519 1056 Q572 1056 578 1005 L604 646 C615 465 582 338 494 278 C475 390 443 432 400 432 C357 432 325 390 306 278 Z" fill="url(#figure)"/>
  <path d="M222 1005 Q400 1070 578 1005" fill="none" stroke="#fff1d2" stroke-width="18"/>
</svg>`);
const visiblePortrait = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="520" viewBox="0 0 400 520">
  <rect width="400" height="520" rx="32" fill="#263c5a"/>
  <circle cx="200" cy="186" r="112" fill="#e7d4ae"/>
  <path d="M60 520 C74 370 126 316 200 316 C274 316 326 370 340 520Z" fill="#8bbdc5"/>
  <path d="M90 164 C112 36 288 36 310 164 C266 112 134 112 90 164Z" fill="#2a2a3d"/>
</svg>`);
const opaqueSplash = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1100" viewBox="0 0 800 1100">
  <rect width="800" height="1100" fill="#162a42"/>
  <ellipse cx="400" cy="165" rx="112" ry="118" fill="#ead9b5"/>
  <path d="M290 250 C230 300 180 430 190 610 L210 1035 Q214 1080 270 1080 L530 1080 Q586 1080 590 1035 L610 610 C620 430 570 300 510 250 C480 365 445 420 400 420 C355 420 320 365 290 250 Z" fill="#d9c18c"/>
</svg>`);
const characterRows = [
  {key:'nahida',name:'Nahida',nameRu:'Нахида',vision:'Dendro',weapon:'Catalyst',rarity:5,nation:'Sumeru',img:{portrait:'https://gi.deve.sh/nahida/portrait.png'}},
  {key:'furina',name:'Furina',nameRu:'Фурина',vision:'Hydro',weapon:'Sword',rarity:5,nation:'Fontaine',img:{portrait:'https://gi.deve.sh/furina/portrait.png'}},
  {key:'amber',name:'Amber',nameRu:'Эмбер',vision:'Pyro',weapon:'Bow',rarity:4,nation:'Mondstadt',img:{}}
];
const assetUrl = (key,type) =>
  `https://wbovmojglwjwfabejpxg.supabase.co/storage/v1/object/public/aurum-assets/characters/${key}/${type}.webp`;
const assets = [
  ...['nahida','furina','amber'].map(key => ({
    owner_type:'character',owner_id:key,asset_type:'splash-art',
    storage_path:`characters/${key}/splash-art.webp`,public_url:assetUrl(key,'splash-art'),
    source_url:`https://gi.deve.sh/${key}/splash-art.webp`,
    mime_type:'image/webp'
  })),
  {
    owner_type:'character',owner_id:'furina',asset_type:'portrait',
    storage_path:'characters/furina/portrait.webp',public_url:assetUrl('furina','portrait'),
    source_url:'https://gi.deve.sh/furina/portrait.png',
    mime_type:'image/webp'
  },
  {
    owner_type:'character',owner_id:'amber',asset_type:'portrait',
    storage_path:'characters/amber/portrait.webp',public_url:assetUrl('amber','portrait'),
    source_url:'https://gi.deve.sh/amber/splash-art.webp',
    mime_type:'image/webp'
  },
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
    await page.route('https://wbovmojglwjwfabejpxg.supabase.co/storage/v1/object/public/aurum-assets/**',route=>{
      const imageUrl=route.request().url();
      const isSplash=imageUrl.includes('/splash-art.webp');
      const isPortrait=imageUrl.includes('/portrait.webp');
      route.fulfill({
        status:200,contentType:'image/svg+xml',
        headers:{'access-control-allow-origin':'*','cache-control':'public,max-age=3600'},
        body:isSplash?visibleSplash:isPortrait?visiblePortrait:visibleArtwork
      });
    });
    await page.route('https://gi.deve.sh/**',route=>route.fulfill({
      status:200,contentType:'image/svg+xml',
      headers:{'access-control-allow-origin':'*','cache-control':'public,max-age=3600'},
      body:route.request().url().includes('/portrait.png')?visiblePortrait:visibleSplash
    }));
    await page.route('https://genshin-api.deve.sh/**',route=>route.fulfill({
      status:200,contentType:'application/json',body:JSON.stringify({characters:[
        {key:'kaeya',name:'Kaeya',nameRu:'Кэйа',vision:'Cryo',weapon:'Sword',rarity:4,nation:'Mondstadt',img:{}}
      ],weapons:[]})
    }));
    await page.route('https://genshin.jmp.blue/**',route=>route.fulfill({
      status:200,contentType:'application/json',body:JSON.stringify([])
    }));
    await page.route('https://raw.githubusercontent.com/MadeBaruna/paimon-moe/main/static/images/characters/full/kaeya.png',route=>route.fulfill({
      status:200,contentType:'image/svg+xml',
      headers:{'access-control-allow-origin':'*','cache-control':'public,max-age=3600'},
      body:visibleSplash
    }));
    for (const key of ['anastasya','danica']) {
      await page.route('https://raw.githubusercontent.com/MadeBaruna/paimon-moe/main/static/images/characters/full/' + key + '.png',route=>route.fulfill({
        status:200,contentType:'image/svg+xml',
        headers:{'access-control-allow-origin':'*','cache-control':'public,max-age=3600'},
        body:key==='anastasya'?opaqueSplash:visibleSplash
      }));
    }
    await page.route('https://i.gachabase.net/**',route=>route.fulfill({
      status:200,contentType:'image/svg+xml',
      headers:{'access-control-allow-origin':'*','cache-control':'public,max-age=3600'},
      body:visibleSplash
    }));
    await page.route('https://raw.githubusercontent.com/Genshin-Impact-Helper-Team/genshin-builds/main/src/i18n/**',route=>route.fulfill({
      status:200,contentType:'application/json',body:JSON.stringify({})
    }));

    await page.goto(`http://127.0.0.1:${port}/characters.html`,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(() =>
      ['nahida','furina','amber','kaeya','anastasya','danica','pingmo','qingping'].every(key =>
        Boolean(document.querySelector(`.directory-character-card[href="character.html?name=${key}"] .directory-character-splash`))
      ),null,{timeout:20000});
    for(const key of ['nahida','furina','amber','anastasya','danica','pingmo','qingping']){
      await page.locator(`.directory-character-card[href="character.html?name=${key}"]`).scrollIntoViewIfNeeded();
      await page.waitForFunction(key => {
        const card=document.querySelector(`.directory-character-card[href="character.html?name=${key}"]`);
        if(!card)return false;
        const art=card.querySelector('.directory-character-art');
        const atmosphere=art?.querySelector('.directory-character-atmosphere');
        const background=art?.querySelector('.directory-character-background');
        const splash=art?.querySelector('.directory-character-splash');
        return Boolean(atmosphere && splash?.complete && splash.naturalWidth>0 &&
          splash.dataset.artworkPixels==='800x1100' && splash.dataset.visibleArtworkBounds &&
          getComputedStyle(atmosphere).backgroundImage.includes(
            ['anastasya','danica'].includes(key)?`/full/${key}.png`:
            ['pingmo','qingping'].includes(key)?'i.gachabase.net':'/splash-art.webp') &&
          (!background || getComputedStyle(background).backgroundImage.includes('/namecard-background.webp')));
      },key,{timeout:12000});
    }

    const composition = await page.locator('.directory-character-card').evaluateAll(cards =>
      cards.filter(card=>['nahida','furina','amber','kaeya','anastasya','danica','pingmo','qingping'].some(key=>card.getAttribute('href')===`character.html?name=${key}`))
        .map(card=>{
          const art=card.querySelector('.directory-character-art');
          const splash=art.querySelector('.directory-character-splash');
          const atmosphere=art.querySelector('.directory-character-atmosphere');
          const namecard=art.querySelector('.directory-character-background');
          const key=card.getAttribute('href').split('name=')[1];
          return {
            key,
            hasNamecard:art.classList.contains('has-namecard-background'),
            splashSrc:splash?.getAttribute('src')||'',
            splashLoaded:Boolean(splash?.naturalWidth),
            splashFit:getComputedStyle(splash).objectFit,
            splashPixels:splash?.dataset.artworkPixels||'',
            splashBounds:splash?.dataset.visibleArtworkBounds||'',
            splashZoom:splash?.dataset.artworkZoom||'1',
            splashVerticalShift:splash?.dataset.artworkVerticalShift||'0',
            splashRect:(()=>{const r=splash.getBoundingClientRect(),a=art.getBoundingClientRect();const b=(splash.dataset.visibleArtworkBounds||'').split(',').map(Number);return {imageWidth:r.width,imageHeight:r.height,artWidth:a.width,artHeight:a.height,visibleWidth:b.length===4?r.width*(b[2]-b[0]):0,visibleHeight:b.length===4?r.height*(b[3]-b[1]):0};})(),
            splashZ:getComputedStyle(splash).zIndex,
            atmosphereSrc:getComputedStyle(atmosphere).backgroundImage,
            atmosphereLoaded:getComputedStyle(atmosphere).backgroundImage.includes(
              ['kaeya','anastasya','danica'].includes(key)
                ? `/MadeBaruna/paimon-moe/main/static/images/characters/full/${key}.png`
                : ['pingmo','qingping'].includes(key)
                  ? 'i.gachabase.net'
                  : '/splash-art.webp'
            ),
            atmosphereFilter:getComputedStyle(atmosphere).filter,
            namecardSrc:namecard?getComputedStyle(namecard).backgroundImage:'',
            namecardLoaded:namecard?getComputedStyle(namecard).backgroundImage.includes('/namecard-background.webp'):false,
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
    for (const key of ['nahida','furina','amber','kaeya','anastasya','danica','pingmo','qingping']) {
      const row=byKey[key];
      assert.ok(row,`Missing ${key} character card.`);
      if (['kaeya','anastasya','danica'].includes(key)) {
        assert.ok(row.splashSrc.includes(`/MadeBaruna/paimon-moe/main/static/images/characters/full/${key}.png`));
      } else if (['pingmo','qingping'].includes(key)) {
        assert.ok(row.splashSrc.includes('i.gachabase.net'));
      } else {
        assert.ok(row.splashSrc.includes(`/characters/${key}/splash-art.webp`));
      }
      assert.ok(row.splashLoaded,`${key} splash art must load.`);
      assert.equal(row.splashFit,'fill',`${key} foreground must use the exact source ratio after transparent margins are measured.`);
      assert.equal(row.splashPixels,'800x1100',`${key} must expose its natural image pixel dimensions.`);
      assert.ok(row.splashBounds, `${key} must have measured alpha bounds.`);
      const expectedZoom={danica:1.58,pingmo:1.58,anastasya:1.82,qingping:1.05};
      const expectedVerticalShift={anastasya:-.045,qingping:.03};
      if(Object.hasOwn(expectedZoom,key)){
        assert.equal(Number(row.splashZoom),expectedZoom[key],`${key} must use its dedicated artwork scale.`);
      }
      if(Object.hasOwn(expectedVerticalShift,key)){
        assert.equal(Number(row.splashVerticalShift),expectedVerticalShift[key],
          `${key} must use its dedicated vertical framing.`);
      }
      assert.ok(row.splashRect.visibleHeight>=row.splashRect.artHeight*.90,
        `${key} visible figure must fill at least 90% of the card art height; got ${row.splashRect.visibleHeight}/${row.splashRect.artHeight}.`);
      assert.ok(row.splashRect.visibleWidth>=row.splashRect.artWidth*.40,
        `${key} visible figure must be sized to the card width, not left as a tiny central figure.`);
      assert.ok(row.splashRect.imageWidth/row.splashRect.imageHeight>0.70 &&
        row.splashRect.imageWidth/row.splashRect.imageHeight<0.76,
        `${key} must preserve its 800x1100 source ratio.`);
      if(['kaeya','anastasya','danica'].includes(key)){
        assert.ok(row.atmosphereSrc.includes(`/MadeBaruna/paimon-moe/main/static/images/characters/full/${key}.png`));
      }else if(['pingmo','qingping'].includes(key)){
        assert.ok(row.atmosphereSrc.includes('i.gachabase.net'));
      }else{
        assert.ok(row.atmosphereSrc.includes(`/characters/${key}/splash-art.webp`));
      }
      assert.ok(row.atmosphereLoaded,`${key} must have a blurred splash atmosphere.`);
      assert.match(row.atmosphereFilter,/blur\(/,`${key} atmosphere must be softened behind the character.`);
    }
    assert.ok(byKey.kaeya, 'The public API roster must remain visible alongside the smaller Supabase catalog.');
    assert.ok(byKey.kaeya.splashSrc.includes('/MadeBaruna/paimon-moe/main/static/images/characters/full/kaeya.png'),
      'A character without a registered Supabase asset must load the Paimon.moe full portrait fallback.');
    if(width===360){
      await page.evaluate(()=>{
        localStorage.setItem('aurumascend-character-recent',JSON.stringify([
          {key:'furina',viewedAt:new Date().toISOString()}
        ]));
      });
      await page.reload({waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>{
        const section=document.querySelector('#recently-viewed-characters');
        const image=section?.querySelector('.directory-recent-image');
        return Boolean(section&&!section.hidden&&image?.complete&&image.naturalWidth>0);
      },null,{timeout:20000});
      const recentPortrait=await page.locator('#recent-characters .directory-recent-card').evaluate(card=>{
        const image=card.querySelector('.directory-recent-image');
        return {
          src:image?.getAttribute('src')||'',
          loaded:Boolean(image?.naturalWidth),
          dimensions:image?image.naturalWidth+'x'+image.naturalHeight:'',
          frame:Boolean(card.querySelector('.directory-recent-portrait-frame')),
          hasSplashCard:Boolean(card.querySelector('.directory-character-art'))
        };
      });
      assert.ok(recentPortrait.src.includes('/characters/furina/portrait.webp'),
        'Recently viewed must prefer the registered database portrait over fallback imagery and splash artwork.');
      assert.equal(recentPortrait.loaded,true,'The recent character portrait must load.');
      assert.equal(recentPortrait.dimensions,'400x520',
        'The recently viewed tile must render the dedicated portrait image rather than the portrait-card splash image.');
      assert.equal(recentPortrait.frame,true,'The recent portrait must use the framed portrait card treatment.');
      assert.equal(recentPortrait.hasSplashCard,false,'Recently viewed must not render the full splash-art gallery card.');

      // A database "portrait" row that reuses the splash source is not a portrait.
      await page.evaluate(()=>{
        localStorage.setItem('aurumascend-character-recent',JSON.stringify([{key:'amber'}]));
      });
      await page.reload({waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>{
        const card=document.querySelector('#recent-characters .directory-recent-card');
        const image=card?.querySelector('.directory-recent-image');
        const placeholder=card?.querySelector('.directory-recent-placeholder') ||
          card?.querySelector('.directory-recent-portrait.is-empty');
        return Boolean(card && (placeholder || (image?.complete && image.naturalWidth>0)));
      },null,{timeout:20000});
      const splashRejected=await page.locator('#recent-characters .directory-recent-card').evaluate(card=>{
        const image=card.querySelector('.directory-recent-image');
        return {
          source:image?.getAttribute('src')||'',
          loaded:Boolean(image?.complete&&image.naturalWidth>0),
          placeholder:Boolean(card.querySelector('.directory-recent-placeholder') ||
            card.querySelector('.directory-recent-portrait.is-empty'))
        };
      });
      assert.equal(splashRejected.source.toLowerCase().includes('splash-art') ||
        splashRejected.source.toLowerCase().includes('/full/') ||
        splashRejected.source.includes('/characters/amber/portrait.webp'),false,
        'A database portrait row whose source is the splash artwork must not be used in Recently viewed.');
      assert.equal(splashRejected.loaded||splashRejected.placeholder,true,
        'Without a real catalog portrait, Recently viewed may use a valid icon fallback or a placeholder.');

      // Local custom-character portraits must also resolve correctly on GitHub Pages subpaths.
      await page.evaluate(()=>{
        localStorage.setItem('aurumascend-character-recent',JSON.stringify([{key:'anastasya'}]));
      });
      await page.reload({waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>{
        const image=document.querySelector('#recent-characters .directory-recent-image');
        return Boolean(image?.complete&&image.naturalWidth>0&&image.src.includes('tsaritsa-icon.png'));
      },null,{timeout:15000});
      assert.ok((await page.locator('#recent-characters .directory-recent-image').getAttribute('src')).includes('tsaritsa-icon.png'),
        'The custom character portrait must use the local icon asset, not the full splash artwork.');
    }
    assert.equal(pageErrors.length,0,`Unexpected browser errors: ${pageErrors.join('; ')}`);
    results.push({width,characters:composition.map(row=>({key:row.key,namecard:row.hasNamecard,splashLoaded:row.splashLoaded,backgroundLoaded:row.atmosphereLoaded})),recentPortrait:width===360?'verified':undefined,pageErrors});
    await page.close();
  }
  console.log(JSON.stringify({status:'passed',viewports:results,assertions:[
    'registered namecard backgrounds are assigned directly to CSS background layers',
    'characters without a namecard still receive their own blurred splash art as the CSS background',
    'transparent and opaque artwork both scale from measured visible figure bounds and fill the art window',
    'mobile and desktop card layouts preserve the visible character and all backdrop layers',
    'Tsaritsa receives a larger, higher-framed splash while Qingping is slightly smaller and lowered to reveal her head',
    'the complete public roster is merged with the curated Supabase subset and missing portraits use Paimon.moe fallbacks'
  ]},null,2));
} finally {
  await browser.close();
  await new Promise(resolveClose=>server.close(resolveClose));
}
