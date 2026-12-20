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
    if (url.hostname === '127.0.0.1') {
      if (url.pathname.includes('/js/banners.js')) return route.abort();
      return route.continue();
    }
    if (url.hostname === 'static.nanoka.cc' && url.pathname.startsWith('/assets/gi/UI_AvatarIcon_')) {
      return route.fulfill({
        status:200,
        contentType:'image/svg+xml',
        body:'<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="8" fill="#263e61"/><circle cx="32" cy="24" r="13" fill="#d8bd83"/><path d="M8 62c2-17 13-25 24-25s22 8 24 25" fill="#82d8e6"/></svg>'
      });
    }
    if (url.hostname === 'static.nanoka.cc' && url.pathname.startsWith('/assets/gi/UI_EquipIcon_')) {
      return route.fulfill({
        status:200,
        contentType:'image/svg+xml',
        body:'<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="8" fill="#263e61"/><path d="M14 48 47 15l4 4-33 33z" fill="#d8bd83"/><path d="m8 56 10-10 5 5-10 10z" fill="#82d8e6"/></svg>'
      });
    }
    if (url.hostname === 'enka.network' && url.pathname.startsWith('/ui/UI_AvatarIcon_Side_')) {
      return route.fulfill({
        status:200,contentType:'image/svg+xml',
        body:'<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" fill="#263e61"/><circle cx="32" cy="24" r="13" fill="#d8bd83"/><path d="M8 62c2-17 13-25 24-25s22 8 24 25" fill="#82d8e6"/></svg>'
      });
    }
    if (['enka.network','gi.yatta.moe','upload-os-bbs.mihoyo.com','genshin.jmp.blue'].includes(url.hostname)) {
      return route.fulfill({ status:404, body:'not found' });
    }
    if (url.hostname === 'wbovmojglwjwfabejpxg.supabase.co') return route.abort();
    return route.abort();
  });
  await page.goto('http://127.0.0.1:' + port + '/banners.html', { waitUntil:'domcontentloaded' });
  await page.waitForFunction(() => document.querySelector('#banner-history-results')?.dataset.resultCount === '311');
  assert.equal(await page.locator('.banner-history-card').count(), 36, 'First page should render 36 banner records');
  assert.match(await page.locator('#banner-history-total').textContent(), /311/);
  assert.equal(await page.locator('.banner-featured-icon').count(), 2, 'Current character wishes should show 5-star portraits');
  await page.waitForFunction(() => Array.from(document.querySelectorAll('.banner-featured-icon')).every(image => image.complete && image.naturalWidth > 0 && !image.hidden));
  const currentFeaturedIcons = await page.locator('.banner-featured-icon').evaluateAll(images =>
    images.map(image => ({src:image.getAttribute('src'), width:image.naturalWidth, hidden:image.hidden}))
  );
  assert.equal(currentFeaturedIcons.length, 2, 'Both current 5-star characters need visible portraits');
  assert.ok(currentFeaturedIcons.every(item => item.width > 0 && !item.hidden),
    'Current 5-star portraits must load from static HTML even when the banner assets script is unavailable');
  assert.ok(currentFeaturedIcons.every(item => item.src.includes('static.nanoka.cc/assets/gi/')),
    'Current 5-star portraits should use the stable static icon CDN path');

  const fourStarIcons = await page.locator('.banner-four-star-icons img').evaluateAll(images =>
    images.map(image => ({src:image.getAttribute('src'),width:image.naturalWidth,hidden:image.hidden}))
  );
  assert.equal(fourStarIcons.length, 6, 'Both current wishes should show all six static 4-star icons');
  await page.waitForFunction(() => Array.from(document.querySelectorAll('.banner-four-star-icons img')).every(image => image.complete && image.naturalWidth > 0 && !image.hidden));
  assert.ok(fourStarIcons.every(item => item.src.includes('static.nanoka.cc/assets/gi/')),
    'Current 4-star portraits should have static image sources before JavaScript runs');

  assert.equal(await page.locator('.banner-weapon-featured-icon').count(), 2,
    'The current weapon wish should show both featured 5-star weapon icons');
  await page.waitForFunction(() => Array.from(document.querySelectorAll('.banner-weapon-featured-icon'))
    .every(image => image.complete && image.naturalWidth > 0 && !image.hidden));
  assert.equal(await page.locator('.banner-weapon-chip img').count(), 5,
    'The current weapon wish should show all five featured 4-star weapon icons');
  await page.waitForFunction(() => Array.from(document.querySelectorAll('.banner-weapon-chip img'))
    .every(image => image.complete && image.naturalWidth > 0 && !image.hidden));
  const currentBannerSizes = await page.evaluate(() => ({
    characterIcon:document.querySelector('.banner-featured-icon')?.getBoundingClientRect().width || 0,
    fourStarCharacterIcon:document.querySelector('.banner-four-star-icons img')?.getBoundingClientRect().width || 0,
    weaponFiveStarIcon:document.querySelector('.banner-weapon-featured-icon')?.getBoundingClientRect().width || 0,
    weaponFourStarIcon:document.querySelector('.banner-weapon-chip img')?.getBoundingClientRect().width || 0,
    weaponFourStarText:parseFloat(getComputedStyle(document.querySelector('.banner-weapon-chip')).fontSize),
    bannerDescription:parseFloat(getComputedStyle(document.querySelector('.banner-card-body p:not(.banner-featured)')).fontSize)
  }));
  assert.ok(currentBannerSizes.characterIcon >= 50, 'Current 5-star character icon should be at least 50px');
  assert.ok(currentBannerSizes.fourStarCharacterIcon >= 36, 'Current 4-star character icons should be at least 36px');
  assert.ok(currentBannerSizes.weaponFiveStarIcon >= 80, 'Featured 5-star weapon icons should be at least 80px');
  assert.ok(currentBannerSizes.weaponFourStarIcon >= 54, 'Current 4-star weapon icons should be at least 54px');
  assert.ok(currentBannerSizes.weaponFourStarText >= 10.5, 'Current 4-star weapon labels should be readable on mobile');
  assert.ok(currentBannerSizes.bannerDescription >= 12, 'Current banner descriptions should be at least 12px');

  assert.ok(await page.locator('.banner-weapon-featured-icon').evaluateAll(images =>
    images.every(image => image.getAttribute('src').includes('static.nanoka.cc/assets/gi/UI_EquipIcon_'))
  ), 'Current weapon thumbnails should have direct static sources in the HTML');

  await page.waitForFunction(() => Array.from(document.querySelectorAll('.banner-history-item-art img')).some(image => image.complete && image.naturalWidth > 0));
  assert.ok(await page.locator('.banner-history-item-art img').evaluateAll(images =>
    images.some(image => image.complete && image.naturalWidth > 0 && !image.hidden)
  ), 'Historical featured character portraits must load without the current-banner assets script');
  const historicalFourStarIcon = page.locator('.banner-history-chip.is-character img').first();
  await historicalFourStarIcon.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => Array.from(document.querySelectorAll('.banner-history-chip.is-character img')).some(image => image.complete && image.naturalWidth > 0));
  assert.ok(await page.locator('.banner-history-chip.is-character img').evaluateAll(images =>
    images.some(image => image.complete && image.naturalWidth > 0 && !image.hidden)
  ), 'Historical 4-star character portraits must load from the standalone static CDN fallback');

  await page.locator('#banner-history-search').fill('Анастасия');
  await page.waitForFunction(() => document.querySelector('#banner-history-results')?.dataset.resultCount === '1');
  assert.equal(await page.locator('.banner-history-card').count(), 1);
  assert.match(await page.locator('.banner-history-item-name').first().textContent(), /Анастасия/);

  await page.locator('#banner-history-search').fill('Мидзуки');
  await page.waitForFunction(() => document.querySelector('#banner-history-results')?.dataset.resultCount === '1');
  assert.match(await page.locator('.banner-history-item-name').first().textContent(),/Мидзуки/);
  const mizukiPortrait = page.locator('.banner-history-item-art img').first();
  await mizukiPortrait.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => {
    const image=document.querySelector('.banner-history-item-art img');
    return image && image.complete && image.naturalWidth > 0;
  });
  assert.ok((await mizukiPortrait.getAttribute('src')).includes('enka.network/ui/UI_AvatarIcon_Side_Mizuki.png'),
    'Mizuki 5-star banner portrait should resolve directly from the local wish asset catalogue.');

  for (const name of ['Лань Янь','Оророн','Линетт','Юнь Цзинь','Кирара','Тома','Янь Фэй','Ноэлль','Эмбер']) {
    await page.locator('#banner-history-search').fill(name);
    await page.waitForFunction(expected => Number(document.querySelector('#banner-history-results')?.dataset.resultCount) > 0,name);
    const portrait = page.locator('.banner-history-chip.is-character img').first();
    await portrait.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => {
      const image=document.querySelector('.banner-history-chip.is-character img');
      return image && image.complete && image.naturalWidth > 0;
    });
    assert.match(await page.locator('.banner-history-chip.is-character').first().textContent(),new RegExp(name));
    assert.ok((await portrait.getAttribute('src')).includes('enka.network/ui/UI_AvatarIcon_Side_'),
      name + ' 4-star portrait should resolve from the local wish asset catalogue.');
  }

  await page.locator('#banner-history-search').fill('');
  await page.locator('[data-history-type="weapon"]').click();
  await page.waitForFunction(() => document.querySelector('#banner-history-results')?.dataset.resultCount === '109');
  assert.equal(await page.locator('[data-history-type="weapon"]').getAttribute('aria-pressed'), 'true');
  const firstWeaponCard = page.locator('.banner-history-card.type-weapon').first();
  await firstWeaponCard.scrollIntoViewIfNeeded();
  assert.equal(await firstWeaponCard.locator('.banner-history-item-art img').count(), 2,
    'Featured 5-star weapons in archive cards should have icons');
  assert.equal(await firstWeaponCard.locator('.banner-history-chip.is-weapon img').count(), 5,
    'All five 4-star weapon rate-up chips should have icons');
  await page.waitForFunction(() => {
    const card = document.querySelector('.banner-history-card.type-weapon');
    if (!card) return false;
    const images = Array.from(card.querySelectorAll('.banner-history-item-art img, .banner-history-chip.is-weapon img'));
    return images.length === 7 && images.every(image => image.complete && image.naturalWidth > 0);
  });
  assert.equal(await firstWeaponCard.locator('.banner-history-item-art img[data-item-kind="weapon"]').count(), 2);
  assert.equal(await firstWeaponCard.locator('.banner-history-chip.is-weapon img[data-item-kind="weapon"]').count(), 5);

  const archiveWeaponSizes = await firstWeaponCard.evaluate(card => ({
    featuredIcon:card.querySelector('.banner-history-item-art img')?.getBoundingClientRect().width || 0,
    fourStarIcon:card.querySelector('.banner-history-chip.is-weapon img')?.getBoundingClientRect().width || 0,
    fourStarText:parseFloat(getComputedStyle(card.querySelector('.banner-history-chip.is-weapon')).fontSize),
    featuredName:parseFloat(getComputedStyle(card.querySelector('.banner-history-item-name')).fontSize)
  }));
  assert.ok(archiveWeaponSizes.featuredIcon >= 46, 'Historical featured weapon thumbnails should be at least 46px');
  assert.ok(archiveWeaponSizes.fourStarIcon >= 24, 'Historical 4-star weapon thumbnails should be at least 24px');
  assert.ok(archiveWeaponSizes.fourStarText >= 9.5, 'Historical 4-star weapon labels should be readable');
  assert.ok(archiveWeaponSizes.featuredName >= 11, 'Historical featured weapon names should be readable');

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
  const mobileIconSizes = await page.evaluate(() => ({
    fourStarCharacter:document.querySelector('.banner-four-star-icons img')?.getBoundingClientRect().width || 0,
    fourStarWeapon:document.querySelector('.banner-weapon-chip img')?.getBoundingClientRect().width || 0
  }));
  assert.ok(mobileIconSizes.fourStarCharacter >= 36, '4-star character portraits should remain large on narrow mobile screens');
  assert.ok(mobileIconSizes.fourStarWeapon >= 54, '4-star weapon icons should remain large on narrow mobile screens');
  const overflow = await page.evaluate(() => ({
    pageWidth:document.documentElement.scrollWidth,
    viewportWidth:window.innerWidth,
    historyWidth:document.querySelector('#banner-history').getBoundingClientRect().width
  }));
  assert.ok(overflow.pageWidth <= overflow.viewportWidth, 'Unexpected horizontal page overflow: ' + JSON.stringify(overflow));
  assert.ok(overflow.historyWidth <= overflow.viewportWidth);
  assert.deepEqual(failures, [], 'Unexpected browser errors: ' + failures.join('; '));
  console.log('Banner archive browser test passed: character and weapon icons, search, filters, pagination, localization, and mobile viewport.');
} finally {
  await browser.close();
  await new Promise(resolveClose => server.close(resolveClose));
}
