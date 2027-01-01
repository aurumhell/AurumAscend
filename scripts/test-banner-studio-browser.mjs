import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { chromium } from 'playwright';

const root = resolve(process.cwd());
const port = Number(process.env.BANNER_STUDIO_TEST_PORT || 4192);
const artUrl = 'https://wbovmojglwjwfabejpxg.supabase.co/storage/v1/object/public/aurum-assets/characters/nahida/splash-art.webp';
const materialArtUrl = 'https://wbovmojglwjwfabejpxg.supabase.co/storage/v1/object/public/aurum-assets/materials/test-item.png';
const mime = {
  '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8',
  '.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'
};
const art = '<svg xmlns="http://www.w3.org/2000/svg" width="520" height="760" viewBox="0 0 520 760"><defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="#f8dca6"/><stop offset="1" stop-color="#79d5e0"/></linearGradient></defs><rect width="520" height="760" rx="40" fill="#122945"/><circle cx="260" cy="180" r="115" fill="#f3d18e" opacity=".8"/><path d="M75 760c15-210 65-340 185-340s170 130 185 340" fill="url(#a)"/><path d="M190 390h140l50 100H140z" fill="#e7c68c"/></svg>';

const server = createServer(async (req,res) => {
  try {
    const url = new URL(req.url || '/', 'http://127.0.0.1:' + port);
    if (url.pathname === '/banner-studio-test-art.svg') {
      res.writeHead(200,{'Content-Type':'image/svg+xml','Access-Control-Allow-Origin':'*','Cache-Control':'no-store'});
      res.end(art);
      return;
    }
    const requested = decodeURIComponent(url.pathname === '/' ? '/banner-studio.html' : url.pathname);
    const file = resolve(root,'.' + requested);
    if (file !== root && !file.startsWith(root + sep)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    const body = await readFile(file);
    res.writeHead(200,{
      'Content-Type':mime[extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control':'no-store'
    });
    res.end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
});

const failures = [];
let corsImageRequests = 0;
let corsCharacterImageRequests = 0;
let corsMaterialImageRequests = 0;
let corsElementImageRequests = 0;
const browser = await chromium.launch({ headless:true });
const context = await browser.newContext({
  viewport:{width:1280,height:950},
  acceptDownloads:true,
  serviceWorkers:'block'
});
try {
  await new Promise((resolveListen,reject) => {
    server.once('error',reject);
    server.listen(port,'127.0.0.1',resolveListen);
  });
  const page = await context.newPage();
  page.on('pageerror',error => failures.push(error.message));
  await page.route('**/*',route => {
    const url = new URL(route.request().url());
    if (url.hostname === '127.0.0.1') return route.continue();
    if (url.hostname === 'wbovmojglwjwfabejpxg.supabase.co') {
      if (url.pathname.startsWith('/storage/v1/object/public/aurum-assets/')) {
        if (route.request().headers().origin) {
          corsImageRequests += 1;
          if (url.pathname.includes('/characters/')) corsCharacterImageRequests += 1;
          if (url.pathname.includes('/materials/')) corsMaterialImageRequests += 1;
          if (url.pathname.includes('/elements/')) corsElementImageRequests += 1;
        }
        return route.fulfill({
          status:200,
          contentType:'image/svg+xml',
          headers:{'Access-Control-Allow-Origin':'*','Cache-Control':'no-store'},
          body:art
        });
      }
      if (url.pathname.endsWith('/rest/v1/character_catalog')) {
        const payload = [{
          characters:[
            {key:'nahida',name:'Nahida',nameRu:'Нахида',vision:'Dendro',rarity:5,img:{}},
            {key:'furina',name:'Furina',nameRu:'Фурина',vision:'Hydro',rarity:5,img:{}}
          ],
          asset_catalog:{
            characters:{
              nahida:{splashArt:artUrl,icon:artUrl},
              furina:{splashArt:artUrl,icon:artUrl}
            }
          }
        }];
        return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(payload)});
      }
      if (url.pathname.endsWith('/rest/v1/aa_materials')) {
        const payload = [
          {id:'shivada-jade-chunk',name_en:'Shivada Jade Chunk',name_ru:'Кусок нефрита Шивада',category:'character-ascension',rarity:4},
          {id:'vajrada-amethyst-chunk',name_en:'Vajrada Amethyst Chunk',name_ru:'Кусок аметиста Ваджрада',category:'character-ascension',rarity:4},
          {id:'varunada-lazurite-chunk',name_en:'Varunada Lazurite Chunk',name_ru:'Кусок лазурита Варунада',category:'character-ascension',rarity:4},
          {id:'prithiva-topaz-chunk',name_en:'Prithiva Topaz Chunk',name_ru:'Кусок топаза Притхива',category:'character-ascension',rarity:4},
          {id:'guide-to-charity',name_en:'Guide to Charity',name_ru:'Указания о Милосердии',category:'talent-book',rarity:3},
          {id:'clearwater-jade',name_en:'Clearwater Jade',name_ru:'Нефрит чистой воды',category:'local-specialty',rarity:1}
        ];
        return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(payload)});
      }
      if (url.pathname.endsWith('/rest/v1/aa_assets')) {
        const isMaterial = url.searchParams.get('owner_type') === 'eq.material';
        const isElement = url.searchParams.get('owner_type') === 'eq.element';
        const payload = isMaterial ? [
          'shivada-jade-chunk','vajrada-amethyst-chunk','varunada-lazurite-chunk',
          'prithiva-topaz-chunk','guide-to-charity','clearwater-jade'
        ].map(owner_id => ({owner_type:'material',owner_id,asset_type:'icon',public_url:materialArtUrl,mime_type:'image/svg+xml'})) : isElement ? [
          'anemo','cryo','dendro','electro','geo','hydro','pyro'
        ].map(owner_id => ({owner_type:'element',owner_id,asset_type:'icon',public_url:'https://wbovmojglwjwfabejpxg.supabase.co/storage/v1/object/public/aurum-assets/elements/'+owner_id+'.webp',mime_type:'image/webp'})) : [];
        return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(payload)});
      }
      return route.fulfill({status:404,contentType:'application/json',body:'[]'});
    }
    return route.abort();
  });

  await page.addInitScript(() => {
    window.__bannerCanvasTextSamples = [];
    window.__bannerCanvasSizes = [];
    const originalFillText = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function(text,...args) {
      if (typeof text === 'string' && text !== '✧') {
        window.__bannerCanvasTextSamples.push({text,font:this.font,textAlign:this.textAlign,x:args[0],y:args[1]});
      }
      return originalFillText.call(this,text,...args);
    };
    const originalToBlob = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function(...args) {
      window.__bannerCanvasSizes.push({width:this.width,height:this.height});
      return originalToBlob.apply(this,args);
    };
    localStorage.setItem('aurumascend-banner-studio-v1',JSON.stringify({
      slots:Array.from({length:4},() => ({characterKey:'',zoom:1,position:50,positionY:52,decorationIds:[]}))
    }));
  });
  await page.goto('http://127.0.0.1:' + port + '/banner-studio.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(() =>
    window.AurumI18n?.ready && document.querySelector('#language-select') &&
    document.querySelector('#banner-studio-catalog-status')?.textContent.includes('персонажей')
  );
  assert.equal(await page.locator('.banner-studio-slot').count(),4,'The editor must keep exactly four slots.');
  assert.equal(await page.locator('.banner-studio-frame').count(),4,'The editor must render exactly four frames.');
  const columns = await page.locator('.banner-studio-slot-grid').evaluate(node => getComputedStyle(node).gridTemplateColumns.split(' ').length);
  assert.equal(columns,4,'The four banner frames must be laid out in one horizontal row.');
  assert.equal(await page.locator('#banner-half-one-title').innerText(),'Первая половина');
  assert.equal(await page.locator('#banner-half-two-title').innerText(),'Вторая половина');
  const portraitFrame = await page.locator('.banner-studio-frame').first().evaluate(node => {
    const rect=node.getBoundingClientRect();
    return {width:rect.width,height:rect.height,ratio:rect.width/rect.height};
  });
  assert.ok(portraitFrame.ratio > .58 && portraitFrame.ratio < .62,
    'Live banner template frames must be tall portrait cards (3:5), not square: '+JSON.stringify(portraitFrame));
  assert.equal(await page.locator('[data-slot-elemental-art]').count(),4,'Each preview must render the shared ornamental SVG layer.');
  await page.waitForFunction(() => document.querySelectorAll('.banner-studio-frame-materials img').length === 8);
  assert.equal(await page.locator('#banner-studio-export').isEnabled(),true);
  assert.equal(await page.locator('.banner-studio-material-art').count(),8,'Legacy empty selections must migrate to the automatic items from Supabase.');
  assert.equal(JSON.parse(await page.evaluate(() => localStorage.getItem('aurumascend-banner-studio-v1'))).decorationsVersion,2,
    'The migrated material settings must be persisted.');
  assert.equal(await page.locator('.banner-studio-material-token').count(),0,'Item medallion borders and backing plates must be removed.');

  await page.locator('[data-choose-slot="0"]').click();
  await page.locator('#banner-picker-grid [data-character-key="nahida"]').click();
  assert.equal(await page.locator('[data-slot="0"] [data-slot-name]').innerText(),'Нахида');
  await page.waitForFunction(() => {
    const icon = document.querySelector('[data-slot="0"] [data-slot-element-icon]');
    return icon && icon.getAttribute('src')?.includes('/elements/dendro.webp') &&
      !icon.closest('[data-slot-element-icon-wrap]').hidden && icon.complete && icon.naturalWidth > 0;
  });
  assert.ok(await page.locator('[data-slot="0"] [data-slot-element-icon]').evaluate(node => node.naturalWidth > 0),
    'The selected character must show the elemental icon sourced from Supabase.');
  await page.waitForFunction(() => {
    const image = document.querySelector('[data-slot="0"] [data-slot-image]');
    return image && !image.hidden && image.complete && image.naturalWidth > 0;
  });
  const imageFit = await page.locator('[data-slot="0"] [data-slot-image]').evaluate(image => {
    const frame = image.closest('.banner-studio-frame');
    const frameRect = frame.getBoundingClientRect();
    const imageRect = image.getBoundingClientRect();
    return {
      frameWidth:frameRect.width,frameHeight:frameRect.height,
      imageWidth:imageRect.width,imageHeight:imageRect.height,
      naturalWidth:image.naturalWidth,naturalHeight:image.naturalHeight,
      measured:image.dataset.artworkDimensions
    };
  });
  assert.equal(imageFit.measured,imageFit.naturalWidth+'x'+imageFit.naturalHeight,
    'Each selected artwork must be measured from its decoded pixel dimensions.');
  assert.ok(imageFit.imageWidth >= imageFit.frameWidth*.60,
    'Elemental preview must scale the visible character to at least 68% of the frame width.');
  assert.ok(imageFit.imageHeight >= imageFit.frameHeight*.68,
    'Elemental preview must scale the visible character to at least 68% of the frame height.');
  assert.ok(Math.abs((imageFit.imageWidth/imageFit.imageHeight)-
    (imageFit.naturalWidth/imageFit.naturalHeight))<.035,
    'Automatic image sizing must preserve the original artwork aspect ratio.');
  await page.locator('[data-scale-slot="0"]').evaluate(node => { node.value = '225'; node.dispatchEvent(new Event('input',{bubbles:true})); });
  await page.locator('[data-position-slot="0"]').evaluate(node => { node.value = '64'; node.dispatchEvent(new Event('input',{bubbles:true})); });
  await page.locator('[data-position-y-slot="0"]').evaluate(node => { node.value = '32'; node.dispatchEvent(new Event('input',{bubbles:true})); });
  const adjustment = await page.locator('[data-slot="0"] .banner-studio-frame').evaluate(node => ({
    scale:node.style.getPropertyValue('--slot-scale'),
    position:node.style.getPropertyValue('--slot-position-x'),
    positionY:node.style.getPropertyValue('--slot-position-y')
  }));
  assert.equal(adjustment.scale,'2.25');
  assert.equal(adjustment.position,'62.04%');
  assert.equal(adjustment.positionY,'34.08%');
  const characterPosition = await page.locator('[data-slot="0"] [data-slot-image]').evaluate(node => ({
    left:getComputedStyle(node).left,
    top:getComputedStyle(node).top,
    transform:getComputedStyle(node).transform,
    width:getComputedStyle(node).width,
    height:getComputedStyle(node).height
  }));
  assert.ok(characterPosition.left !== '50%' && characterPosition.top !== '100%',
    'X/Y sliders must move the entire character image, not only its object-position.');
  assert.equal(await page.locator('[data-scale-slot="0"]').getAttribute('max'),'240');

  await page.locator('#banner-frame-style').selectOption('elemental');
  const elementalPreview = await page.locator('[data-slot="0"] .banner-studio-frame').evaluate(node => {
    const art = node.querySelector('[data-slot-elemental-art]');
    const background = art?.style.backgroundImage || '';
    const match = background.match(/data:image\/svg\+xml;charset=utf-8,([^"]+)/);
    return {
      clipPath:getComputedStyle(node).clipPath,
      aspectRatio:(node.getBoundingClientRect().width/node.getBoundingClientRect().height),
      elementColor:getComputedStyle(node).getPropertyValue('--element-color').trim(),
      element:node.dataset.element,
      stars:node.querySelector('[data-slot-elemental-stars]')?.textContent,
      icon:node.querySelector('[data-slot-elemental-icon]')?.getAttribute('src'),
      svg:match ? decodeURIComponent(match[1]) : ''
    };
  });
  assert.ok(elementalPreview.aspectRatio > .58 && elementalPreview.aspectRatio < .62,
    'Elemental frame style must keep the vertical 3:5 silhouette.');
  assert.equal(elementalPreview.clipPath,'none','The refined frame must not use a polygon clip mask.');
  assert.equal(elementalPreview.elementColor,'#91d05e','Frame tint must follow the selected character element.');
  assert.equal(elementalPreview.element,'dendro');
  assert.equal(elementalPreview.stars,'★★★★★');
  assert.ok(elementalPreview.icon?.includes('/elements/dendro.webp'),'The elemental tip must use the registered Dendro icon.');
  assert.ok(elementalPreview.svg.includes('M200 22 C216 50'),'The preview must use the smooth arched SVG silhouette.');
  assert.ok(elementalPreview.svg.includes('stroke-width="8.5"'),'The SVG must preserve its double metallic border.');
  await page.locator('#banner-background-style').selectOption('aurora');
  await page.locator('[data-choose-materials="0"]').click();
  assert.equal(await page.locator('#banner-material-picker').isVisible(),true);
  await page.locator('#banner-material-grid [data-material-id="shivada-jade-chunk"]').click();
  await page.locator('#banner-material-grid [data-material-id="guide-to-charity"]').click();
  assert.equal(await page.locator('[data-slot="0"] .banner-studio-material-art').count(),2);
  assert.equal(await page.locator('[data-slot="0"] .banner-studio-material-art[data-material-id="guide-to-charity"]').count(),1,
    'The chosen material must replace the default item in this frame.');
  await page.locator('#banner-material-clear').click();
  assert.equal(await page.locator('[data-slot="0"] .banner-studio-material-art').count(),0,
    'A frame must allow removing all decorations.');
  await page.locator('#banner-material-grid [data-material-id="guide-to-charity"]').click();
  await page.locator('#banner-material-auto').click();
  assert.equal(await page.locator('[data-slot="0"] .banner-studio-material-art').count(),2,
    'The automatic selection button must restore default frame items.');
  await page.locator('#banner-material-picker-close').click();
  await page.locator('#banner-decoration-style').selectOption('flowers');
  assert.equal(await page.locator('#banner-studio-preview').getAttribute('data-decoration-style'),'flowers');
  assert.equal(await page.locator('.banner-studio-slot-grid [data-slot="2"] .banner-studio-material-art').first().getAttribute('data-material-id'),'clearwater-jade');
  await page.locator('#banner-decoration-style').selectOption('gems');
  assert.equal(await page.locator('#banner-studio-preview').getAttribute('data-frame-style'),'elemental');
  assert.equal(await page.locator('#banner-studio-preview').getAttribute('data-background-style'),'aurora');
  await page.locator('#banner-background-upload').setInputFiles({
    name:'custom-background.png',
    mimeType:'image/png',
    buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lS8AAAAASUVORK5CYII=','base64')
  });
  await page.waitForFunction(() => document.querySelector('#banner-studio-preview')?.classList.contains('has-custom-background'));
  assert.equal(await page.locator('#banner-background-reset').isVisible(),true);

  const downloadPromise = page.waitForEvent('download');
  await page.locator('#banner-studio-export').click();
  const download = await downloadPromise;
  assert.equal(download.suggestedFilename(),'aurumascend-banner-composition.png');
  await page.waitForFunction(() => document.querySelector('#banner-studio-result')?.textContent.includes('PNG-композиция скачана'));
  assert.ok(corsImageRequests > 0,'PNG export must load Supabase images using anonymous CORS.');
  assert.ok(corsCharacterImageRequests > 0,'PNG export must load the selected character artwork using anonymous CORS.');
  assert.ok(corsMaterialImageRequests > 0,'PNG export must load material icons using anonymous CORS.');
  assert.ok(corsElementImageRequests > 0,'PNG export must fetch elemental icons from the Supabase assets bucket.');
  const canvasText = await page.evaluate(() => window.__bannerCanvasTextSamples);
  const characterNameFont = canvasText.find(item => item.text === 'Нахида')?.font || '';
  assert.match(characterNameFont,/54px Cinzel/i,'Character names in the PNG must use prominent 54px typography.');
  const halfHeadingFont = canvasText.find(item => item.text === 'ПЕРВАЯ ПОЛОВИНА')?.font || '';
  assert.match(halfHeadingFont,/28px Cinzel/i,'Half headings must be clearly readable at 28px.');
  const brandSample = canvasText.find(item => item.text === '@aurumhell');
  assert.ok(brandSample && brandSample.textAlign === 'center','The export must show @aurumhell centered at the top.');
  const compositionTitle = await page.locator('#banner-composition-title').inputValue();
  const titleSample = canvasText.find(item => item.text === compositionTitle);
  assert.ok(titleSample && titleSample.textAlign === 'center','The main composition title must be centered.');
  const starsSample = canvasText.find(item => item.text === '★★★★★');
  assert.match(starsSample?.font || '',/44px Manrope/i,'The elemental frame stars must be prominent in the PNG.');
  const wideCanvas = await page.evaluate(() => window.__bannerCanvasSizes.at(-1));
  assert.deepEqual(wideCanvas,{width:3840,height:2160},'The wide export must use an exact 16:9 4K canvas.');
  assert.equal(wideCanvas.width/wideCanvas.height,16/9,'The exported PNG aspect ratio must be exactly 16:9.');
  const largestTextSize = Math.max(...canvasText.map(item => Number(item.font.match(/([0-9]+)px/)?.[1] || 0)));
  assert.ok(largestTextSize <= 58,'PNG headings and names must not exceed 58px: ' + largestTextSize);

  await page.locator('#banner-frame-style').selectOption('crystal');
  assert.equal(await page.locator('#banner-studio-preview').getAttribute('data-frame-style'),'crystal');
  await page.locator('#banner-composition-format').selectOption('telegram');
  assert.match(await page.locator('#banner-studio-export-size').innerText(),/2400 × 3000/);
  const telegramDownloadPromise = page.waitForEvent('download');
  await page.locator('#banner-studio-export').click();
  const telegramDownload = await telegramDownloadPromise;
  assert.equal(telegramDownload.suggestedFilename(),'aurumascend-banner-telegram-4x5.png');
  const telegramCanvas = await page.evaluate(() => window.__bannerCanvasSizes.at(-1));
  assert.deepEqual(telegramCanvas,{width:3840,height:4800},'Telegram export must use a high-resolution vertical 4:5 canvas.');
  assert.equal(telegramCanvas.width/telegramCanvas.height,4/5,'Telegram export aspect ratio must remain 4:5.');

  await page.locator('#banner-background-reset').click();
  assert.equal(await page.locator('#banner-studio-preview').evaluate(node => node.classList.contains('has-custom-background')),false);
  assert.equal(await page.locator('#banner-background-reset').isVisible(),false);

  await page.locator('#language-select').selectOption('en');
  await page.waitForFunction(() => document.documentElement.lang === 'en' &&
    document.querySelector('#banner-half-one-title')?.textContent === 'First half' &&
    document.querySelector('#banner-half-two-title')?.textContent === 'Second half');
  assert.equal(await page.locator('[data-slot="0"] [data-slot-name]').innerText(),'Nahida');
  assert.match(await page.locator('[data-choose-slot="1"]').innerText(),/Choose character/);
  assert.equal(await page.locator('#banner-frame-style option[value="minimal"]').innerText(),'Minimal');

  await page.setViewportSize({width:360,height:850});
  const overflow = await page.evaluate(() => ({
    page:document.documentElement.scrollWidth,
    viewport:document.documentElement.clientWidth
  }));
  assert.ok(overflow.page <= overflow.viewport,'Banner Studio has horizontal overflow on mobile: ' + JSON.stringify(overflow));
  assert.deepEqual(failures,[],'Unexpected browser errors: ' + failures.join('; '));
  console.log('Banner Studio browser test passed: Supabase catalog, thumbnail picker, four frames, adjustments, themes, localization, PNG export, manual material selection, clean item art, vertical/horizontal positioning, 240% zoom, custom background upload/reset, and mobile layout.');
} finally {
  await context.close();
  await browser.close();
  await new Promise(resolveClose => server.close(resolveClose));
}
