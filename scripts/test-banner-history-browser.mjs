import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { chromium } from 'playwright';

const root = resolve(process.cwd());
const port = Number(process.env.BANNER_TEST_PORT || 4178);
const mime = {
  '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.json':'application/json; charset=utf-8',
  '.svg':'image/svg+xml', '.png':'image/png', '.webp':'image/webp'
};
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://127.0.0.1:' + port);
    const requested = decodeURIComponent(url.pathname === '/' ? '/banners.html' : url.pathname);
    const file = resolve(root, '.' + requested);
    if (file !== root && !file.startsWith(root + sep)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type':mime[extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control':'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
});

const failures = [];
const browser = await chromium.launch({ headless:true });
try {
  await new Promise((resolveListen, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', resolveListen);
  });
  const page = await browser.newPage({ viewport:{ width:390, height:900 } });
  page.on('pageerror', error => failures.push(error.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.hostname === '127.0.0.1') return route.continue();
    if (url.hostname === 'wbovmojglwjwfabejpxg.supabase.co') {
      if (route.request().method() === 'OPTIONS') {
        return route.fulfill({
          status:204,
          headers:{
            'access-control-allow-origin':'*',
            'access-control-allow-methods':'GET, OPTIONS',
            'access-control-allow-headers':'apikey, authorization, accept, content-type',
            'access-control-max-age':'86400'
          }
        });
      }
      if (url.pathname.endsWith('/rest/v1/aa_assets')) {
        const ids = ['danica','alyosha','layla','sucrose','klee','venti','hu-tao','hutao'];
        const rows = url.searchParams.get('owner_type') === 'eq.weapon' ? [] : ids.map(id => ({
          owner_type:'character',
          owner_id:id,
          asset_type:'splash-art',
          public_url:'https://wbovmojglwjwfabejpxg.supabase.co/storage/v1/object/public/aurum-assets/characters/' + id + '/splash-art.webp'
        }));
        return route.fulfill({
          status:200,
          contentType:'application/json',
          headers:{ 'access-control-allow-origin':'*' },
          body:JSON.stringify(rows)
        });
      }
      if (url.pathname.endsWith('/rest/v1/character_catalog')) {
        const ids = ['anastasya','danica','alyosha','layla','sucrose','klee','venti','hutao'];
        return route.fulfill({
          status:200,
          contentType:'application/json',
          headers:{ 'access-control-allow-origin':'*' },
          body:JSON.stringify([{characters:ids.map(key=>({key,apiName:key,name:key})),asset_catalog:{characters:{}}}])
        });
      }
      if (url.pathname.includes('/storage/v1/object/public/aurum-assets/')) {
        return route.fulfill({
          status:200,
          contentType:'image/svg+xml',
          body:'<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="8" fill="#263e61"/><circle cx="32" cy="24" r="13" fill="#d8bd83"/><path d="M8 62c2-17 13-25 24-25s22 8 24 25" fill="#82d8e6"/></svg>'
        });
      }
    }
    if (url.hostname === 'gi.yatta.moe' &&
        url.pathname.endsWith('/UI_AvatarIcon_Anastasya.png')) {
      return route.fulfill({
        status:200,
        contentType:'image/svg+xml',
        body:'<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="8" fill="#263e61"/><circle cx="32" cy="24" r="13" fill="#d8bd83"/><path d="M8 62c2-17 13-25 24-25s22 8 24 25" fill="#82d8e6"/></svg>'
      });
    }
    if (url.hostname === 'static.nanoka.cc' && url.pathname.includes('/gi/UI/')) {
      return route.fulfill({
        status:200,
        contentType:'image/svg+xml',
        body:'<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="8" fill="#263e61"/><circle cx="32" cy="24" r="13" fill="#d8bd83"/><path d="M8 62c2-17 13-25 24-25s22 8 24 25" fill="#82d8e6"/></svg>'
      });
    }
    if (['enka.network','gi.yatta.moe','upload-os-bbs.mihoyo.com','genshin.jmp.blue'].includes(url.hostname)) {
      return route.fulfill({ status:404, body:'not found' });
    }
    return route.abort();
  });
  await page.goto('http://127.0.0.1:' + port + '/banners.html', { waitUntil:'domcontentloaded' });
  await page.waitForFunction(() => document.querySelector('#banner-history-results')?.dataset.resultCount === '311');
  assert.equal(await page.locator('.banner-history-card').count(), 36, 'First page should render 36 banner records');
  assert.match(await page.locator('#banner-history-total').textContent(), /311/);
  assert.equal(await page.locator('.banner-featured-icon').count(), 2, 'Current character wishes should show 5-star portraits');
  await page.waitForFunction(() => Array.from(document.querySelectorAll('.banner-featured-icon')).every(image => image.complete && image.naturalWidth > 0));
  const currentFeaturedIcons = await page.locator('.banner-featured-icon').evaluateAll(images =>
    images.map(image => ({src:image.getAttribute('src'), width:image.naturalWidth, hidden:image.hidden}))
  );
  assert.equal(currentFeaturedIcons.length, 2, 'Both current 5-star characters need visible portraits');
  assert.ok(currentFeaturedIcons.every(item => item.width > 0 && !item.hidden),
    'Current 5-star portraits must be loaded and visible, not merely have an img src');
  assert.ok(currentFeaturedIcons.some(item =>
    item.src.includes('gi.yatta.moe/assets/UI/') || item.src.includes('static.nanoka.cc/gi/UI/')
  ), 'A new character without a registered storage portrait should fall back to a mirrored icon CDN');
  assert.ok(currentFeaturedIcons.some(item => item.src.includes('/storage/v1/object/public/aurum-assets/')),
    'Characters with registered artwork should fall back to AurumAscend storage when the primary CDN fails');

  await page.waitForFunction(() => Array.from(document.querySelectorAll('.banner-four-star-icons img')).length >= 6 &&
    Array.from(document.querySelectorAll('.banner-four-star-icons img')).every(image => image.complete && image.naturalWidth > 0));
  const fourStarIcons = await page.locator('.banner-four-star-icons img').evaluateAll(images =>
    images.map(image => ({src:image.getAttribute('src'),width:image.naturalWidth,hidden:image.hidden}))
  );
  assert.ok(fourStarIcons.length >= 6, 'Current wishes should show 4-star character icons');
  assert.ok(fourStarIcons.every(item => item.width > 0 && !item.hidden),
    'Every current 4-star icon must be actually loaded and visible');
  assert.ok(fourStarIcons.every(item => item.src.includes('/storage/v1/object/public/aurum-assets/')),
    'Current 4-star icons should use the registered AurumAscend storage fallback when CDNs fail');

  await page.waitForFunction(() => Array.from(document.querySelectorAll('.banner-history-item-art img')).some(image => image.complete && image.naturalWidth > 0));
  assert.ok(await page.locator('.banner-history-item-art img').evaluateAll(images =>
    images.some(image => image.complete && image.naturalWidth > 0 && !image.hidden)
  ), 'Historical featured character portraits must have loaded pixels');
  const historicalFourStarIcon = page.locator('.banner-history-chip.is-character img').first();
  await historicalFourStarIcon.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => Array.from(document.querySelectorAll('.banner-history-chip.is-character img')).some(image => image.complete && image.naturalWidth > 0));
  assert.ok(await page.locator('.banner-history-chip.is-character img').evaluateAll(images =>
    images.some(image => image.complete && image.naturalWidth > 0 && !image.hidden)
  ), 'Historical 4-star character portraits must have loaded pixels');

  await page.locator('#banner-history-search').fill('Анастасия');
  await page.waitForFunction(() => document.querySelector('#banner-history-results')?.dataset.resultCount === '1');
  assert.equal(await page.locator('.banner-history-card').count(), 1);
  assert.match(await page.locator('.banner-history-item-name').first().textContent(), /Анастасия/);

  await page.locator('#banner-history-search').fill('');
  await page.locator('[data-history-type="weapon"]').click();
  await page.waitForFunction(() => document.querySelector('#banner-history-results')?.dataset.resultCount === '109');
  assert.equal(await page.locator('[data-history-type="weapon"]').getAttribute('aria-pressed'), 'true');

  await page.locator('[data-history-type="all"]').click();
  await page.locator('#banner-history-version').selectOption('7.2');
  await page.waitForFunction(() => Number(document.querySelector('#banner-history-results')?.dataset.resultCount) > 0);
  assert.ok(await page.locator('.banner-history-card').count() > 0);
  assert.equal(await page.locator('.banner-history-card.type-chronicled').count(), 1);

  await page.locator('#banner-history-version').selectOption('all');
  await page.locator('[data-history-type="all"]').click();
  await page.locator('#banner-history-more').click();
  assert.ok(await page.locator('.banner-history-card').count() > 36, 'Show more should append records');

  await page.evaluate(() => document.dispatchEvent(new CustomEvent('aurum-language-change', { detail:{ language:'en' } })));
  assert.equal(await page.locator('#banner-history-title').textContent(), 'Banner History');
  assert.equal(await page.locator('[data-history-type="weapon"]').textContent(), 'Weapons');
  assert.match(await page.locator('#banner-history-total').textContent(), /311/);

  await page.setViewportSize({ width:360, height:850 });
  const overflow = await page.evaluate(() => ({
    pageWidth:document.documentElement.scrollWidth,
    viewportWidth:window.innerWidth,
    historyWidth:document.querySelector('#banner-history').getBoundingClientRect().width
  }));
  assert.ok(overflow.pageWidth <= overflow.viewportWidth, 'Unexpected horizontal page overflow: ' + JSON.stringify(overflow));
  assert.ok(overflow.historyWidth <= overflow.viewportWidth);
  assert.deepEqual(failures, [], 'Unexpected browser errors: ' + failures.join('; '));
  console.log('Banner archive browser test passed: search, type/version filters, pagination, English localization, and 360px viewport.');
} finally {
  await browser.close();
  await new Promise(resolveClose => server.close(resolveClose));
}
