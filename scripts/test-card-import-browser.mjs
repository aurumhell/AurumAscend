import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { chromium } from 'playwright';

const root = resolve(process.cwd());
const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#f2d89a"/><stop offset="1" stop-color="#3d7d9b"/></linearGradient></defs><rect width="160" height="160" rx="18" fill="#172944"/><path d="M80 10 140 45 140 115 80 150 20 115 20 45Z" fill="url(#g)" stroke="#fff1d2" stroke-width="5"/><circle cx="80" cy="80" r="30" fill="#fff1d2" opacity=".8"/></svg>`);
const materials = [
  {key:'mora',name:'Mora',nameEn:'Mora',nameRu:'Мора',category:'mora',rarity:3,quantity:1000000},
  {key:'Hero’s Wit',name:"Hero's Wit",nameRu:'Опыт героя',category:'character-experience',rarity:4,quantity:415},
  {key:'imported-frost-relic',name:'Imported Frost Relic',nameRu:'Реликвия морозного венца',category:'boss-material',rarity:5,quantity:46,image:'https://gi.deve.sh/materials/imported-frost-relic.png'},
  {key:'clearwater-jade',name:'Clearwater Jade',nameRu:'Нефрит чистой воды',category:'local-specialty',rarity:1,quantity:168},
  {key:'crown-of-insight',name:'Crown of Insight',nameRu:'Корона прозрения',category:'talent-boss',rarity:5,quantity:3},
  {key:'guide-to-charity',name:'Guide to Charity',nameRu:'Указания о Милосердии',category:'talent-book',rarity:3,quantity:9},
  {key:'philosophies-of-charity',name:'Philosophies of Charity',nameRu:'Философия о Милосердии',category:'talent-book',rarity:4,quantity:114},
  {key:'teachings-of-charity',name:'Teachings of Charity',nameRu:'Учения о Милосердии',category:'talent-book',rarity:2,quantity:9},
  {key:'shattered-stability-anchor',name:'Shattered Stability Anchor',nameRu:'Якорь разрушенной стабильности',category:'boss-material',rarity:4,quantity:18},
  {key:'prime-chimeric-nexus',name:'Prime Chimeric Nexus',nameRu:'Первичный химерический узел',category:'boss-material',rarity:5,quantity:46},
  {key:'shivada-jade-sliver',name:'Shivada Jade Sliver',nameRu:'Осколок нефрита Шивада',category:'character-ascension',rarity:2,quantity:1},
  {key:'shivada-jade-fragment',name:'Shivada Jade Fragment',nameRu:'Фрагмент нефрита Шивада',category:'character-ascension',rarity:3,quantity:9},
  {key:'shivada-jade-chunk',name:'Shivada Jade Chunk',nameRu:'Кусок нефрита Шивада',category:'character-ascension',rarity:4,quantity:9},
  {key:'shivada-jade-gemstone',name:'Shivada Jade Gemstone',nameRu:'Драгоценный нефрит Шивада',category:'character-ascension',rarity:5,quantity:6},
  {key:'fairy-wormwood',name:'Fairy Wormwood',nameRu:'Волшебная полынь',category:'local-specialty',rarity:1,quantity:168},
  {key:'symbiotic-chimeric-nucleus',name:'Symbiotic Chimeric Nucleus',nameRu:'Симбиотическое химерическое ядро',category:'common-ascension',rarity:3,quantity:36},
  {key:'adventurers-experience',name:"Adventurer's Experience",nameRu:'Опыт искателя приключений',category:'character-experience',rarity:3,quantity:11},
  {key:'wanderers-advice',name:"Wanderer's Advice",nameRu:'Опыт странника',category:'character-experience',rarity:2,quantity:12}
];
const knownMaterials = materials.filter(item => item.key !== 'imported-frost-relic')
  .map(item => item.key === 'Hero’s Wit' ? { ...item, id:'heros-wit', nameEn:"Hero's Wit" } : { ...item, id:item.key });
const materialRows = knownMaterials.map(item => ({
  id:item.id || item.key,
  name_en:item.nameEn || item.name,
  name_ru:item.nameRu,
  category:item.category,
  rarity:item.rarity
}));
const materialAssets = knownMaterials.map(item => ({
  owner_type:'material',
  owner_id:item.id || item.key,
  asset_type:'icon',
  public_url:`https://wbovmojglwjwfabejpxg.supabase.co/storage/v1/object/public/aurum-assets/materials/${item.id || item.key}.png`,
  mime_type:'image/png'
}));
const plan = {
  materials,
  mora:5344200,
  moraBreakdown:{leveling:1200000,ascension:420000,talents:2884200,crafting:84000,total:5344200},
  characterExp:8362650
};
const characterCatalog = [{
  characters:[{key:'anastasya',name:'Anastasya',nameRu:'Анастасия',vision:'Cryo',weapon:'Bow',rarity:5,nation:'Snezhnaya'}],
  asset_catalog:{
    characters:{},
    materials:{},
    elements:{},
    characterPlans:{anastasya:plan}
  },
  synced_at:'2027-01-02T10:00:00.000Z'
}];
const registeredAssets = [
  ...materialAssets,
  {
    owner_type:'material',owner_id:'imported-frost-relic',asset_type:'icon',
    public_url:'https://gi.deve.sh/materials/imported-frost-relic.png',
    mime_type:'image/png'
  },
  {
    owner_type:'character',owner_id:'anastasya',asset_type:'splash-art',
    public_url:'https://wbovmojglwjwfabejpxg.supabase.co/storage/v1/object/public/aurum-assets/characters/anastasya/splash-art.webp',
    mime_type:'image/webp'
  },
  {
    owner_type:'character',owner_id:'anastasya',asset_type:'namecard-background',
    public_url:'https://wbovmojglwjwfabejpxg.supabase.co/storage/v1/object/public/aurum-assets/characters/anastasya/namecard-background.webp',
    mime_type:'image/webp'
  },
  {
    owner_type:'element',owner_id:'cryo',asset_type:'icon',
    public_url:'https://wbovmojglwjwfabejpxg.supabase.co/storage/v1/object/public/aurum-assets/elements/cryo.webp',
    mime_type:'image/webp'
  }
];
const mime = {
  '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8',
  '.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'
};
const server = createServer(async (req,res) => {
  try {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const requested = decodeURIComponent(url.pathname === '/' ? '/card.html' : url.pathname);
    const target = resolve(root, '.' + requested);
    if (target !== root && !target.startsWith(root + sep)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    const body = await readFile(target);
    res.writeHead(200, {
      'Content-Type':mime[extname(target).toLowerCase()] || 'application/octet-stream',
      'Cache-Control':'no-store'
    });
    res.end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
});

const browser = await chromium.launch({headless:true});
try {
  await new Promise((resolveListen,reject) => {
    server.once('error',reject);
    server.listen(0,'127.0.0.1',resolveListen);
  });
  const port = server.address().port;
  const page = await browser.newPage({viewport:{width:1440,height:1200},acceptDownloads:true});
  const pageErrors = [];
  let externalCorsRequests = 0;
  page.on('pageerror',error=>pageErrors.push(error.message));
  page.on('request',request=>{
    if(request.url().includes('gi.deve.sh/materials/imported-frost-relic.png') &&
      Object.hasOwn(request.headers(),'origin')) externalCorsRequests += 1;
  });
  await page.addInitScript(() => {
    window.__cardPngSizes = [];
    const originalToBlob = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function(...args) {
      window.__cardPngSizes.push({width:this.width,height:this.height});
      return originalToBlob.apply(this,args);
    };
  });

  const corsHeaders = {
    'access-control-allow-origin':'*',
    'access-control-allow-methods':'GET, OPTIONS',
    'access-control-allow-headers':'apikey,authorization,content-type'
  };
  const mockJson = payload => async route => {
    if(route.request().method()==='OPTIONS') {
      await route.fulfill({status:204,headers:corsHeaders});
      return;
    }
    await route.fulfill({status:200,contentType:'application/json',headers:corsHeaders,body:JSON.stringify(payload)});
  };
  await page.route('https://wbovmojglwjwfabejpxg.supabase.co/rest/v1/character_catalog**',mockJson(characterCatalog));
  await page.route('https://wbovmojglwjwfabejpxg.supabase.co/rest/v1/aa_assets**',mockJson(registeredAssets));
  await page.route('https://wbovmojglwjwfabejpxg.supabase.co/rest/v1/aa_materials**',mockJson(materialRows));
  await page.route('https://wbovmojglwjwfabejpxg.supabase.co/storage/v1/object/public/aurum-assets/**',route=>route.fulfill({
    status:200,contentType:'image/svg+xml',
    headers:{'access-control-allow-origin':'*','cache-control':'public,max-age=3600'},
    body:svg
  }));
  // This image intentionally has no Access-Control-Allow-Origin header:
  // it must still be visible in the HTML preview, but must not taint PNG export.
  await page.route('https://gi.deve.sh/materials/imported-frost-relic.png',route=>route.fulfill({
    status:200,contentType:'image/svg+xml',headers:{'cache-control':'no-store'},body:svg
  }));
  await page.route('https://api.traveler.moe/**',route=>route.fulfill({
    status:404,contentType:'application/json',body:JSON.stringify({error:'not available in this fixture'})
  }));
  await page.route('https://fonts.googleapis.com/**',route=>route.abort());
  await page.route('https://fonts.gstatic.com/**',route=>route.abort());

  await page.goto(`http://127.0.0.1:${port}/card.html`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(() =>
    window.AurumI18n?.ready &&
    [...(document.querySelector('#character-select')?.options || [])].some(option=>option.value==='anastasya'),
    null,{timeout:20000}
  );
  await page.locator('#character-select').selectOption('anastasya');
  await page.waitForFunction(() => document.querySelector('#character-select')?.value==='anastasya');
  await page.locator('#level-from').selectOption('1');
  await page.locator('#level-to').selectOption('90');
  for(const selector of ['#talent-normal','#talent-skill','#talent-burst']) {
    await page.locator(selector).selectOption('10');
  }
  await page.locator('#generate-button').click();
  await page.waitForFunction(() => document.querySelectorAll('.material-item').length >= 15,null,{timeout:20000});
  await page.waitForFunction(() => {
    const images=[...document.querySelectorAll('.material-item .material-icon img')];
    return images.length >= 15 && images.every(image=>image.complete && image.naturalWidth > 0);
  },null,{timeout:20000});

  const aliasImage = await page.locator('.material-item img[src*="/materials/heros-wit.png"]').count();
  assert.ok(aliasImage > 0,'Imported "Hero’s Wit" name must resolve to the canonical heros-wit asset.');
  const externalPreview = page.locator('.material-item img[src*="gi.deve.sh/materials/imported-frost-relic.png"]');
  assert.equal(await externalPreview.count(),1,'The imported external material image must be used in the live preview.');
  assert.ok(await externalPreview.evaluate(image=>image.complete && image.naturalWidth>0),
    'The preview must display regular HTTPS images even when the host does not enable CORS.');

  const desktopMetrics = await page.locator('#poster').evaluate(poster=>{
    const rect=poster.getBoundingClientRect();
    const text=poster.querySelector('.material-text b');
    const icon=poster.querySelector('.material-icon');
    return {
      width:rect.width,
      height:rect.height,
      fontSize:parseFloat(getComputedStyle(text).fontSize),
      iconSize:icon.getBoundingClientRect().width
    };
  });
  assert.ok(desktopMetrics.width >= 680,'The card preview must use the wider readable layout: '+JSON.stringify(desktopMetrics));
  assert.ok(desktopMetrics.fontSize >= 9,'Material names must not render at the old 5–6px size: '+JSON.stringify(desktopMetrics));
  assert.ok(desktopMetrics.iconSize >= 34,'Material icons must be larger in the preview: '+JSON.stringify(desktopMetrics));

  await page.setViewportSize({width:390,height:900});
  const mobileMetrics=await page.locator('#poster').evaluate(poster=>{
    const text=poster.querySelector('.material-text b');
    const icon=poster.querySelector('.material-icon');
    return {
      width:poster.getBoundingClientRect().width,
      fontSize:parseFloat(getComputedStyle(text).fontSize),
      iconSize:icon.getBoundingClientRect().width,
      pageWidth:document.documentElement.scrollWidth,
      viewportWidth:document.documentElement.clientWidth
    };
  });
  assert.ok(mobileMetrics.fontSize >= 7,'Mobile imported material names must remain readable: '+JSON.stringify(mobileMetrics));
  assert.ok(mobileMetrics.iconSize >= 26,'Mobile material icons must remain visible: '+JSON.stringify(mobileMetrics));
  assert.ok(mobileMetrics.pageWidth <= mobileMetrics.viewportWidth,'Card page must not gain horizontal overflow: '+JSON.stringify(mobileMetrics));

  await page.setViewportSize({width:1440,height:1200});
  const downloadPromise=page.waitForEvent('download');
  await page.locator('#download-png-button').click();
  const download=await downloadPromise;
  assert.match(download.suggestedFilename(),/anastasya.*1080x1920\.png/i);
  const pngSizes=await page.evaluate(()=>window.__cardPngSizes.at(-1));
  assert.deepEqual(pngSizes,{width:1080,height:1920},'Card PNG export must remain the existing 1080×1920 format.');
  assert.equal(externalCorsRequests,0,'A non-CORS external material image must never be requested as a canvas source.');
  assert.deepEqual(pageErrors,[],'Unexpected browser errors: '+pageErrors.join('; '));
  console.log(JSON.stringify({
    status:'passed',
    importedCharacter:'anastasya',
    materialIconsLoaded:await page.locator('.material-item img').count(),
    aliasImageResolved:true,
    externalPreviewWithoutCors:true,
    desktopMetrics,
    mobileMetrics,
    png:pngSizes,
    pageErrors
  },null,2));
} finally {
  await browser.close();
  await new Promise(resolveClose=>server.close(resolveClose));
}
