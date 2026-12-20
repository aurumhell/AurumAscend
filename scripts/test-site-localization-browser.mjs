import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { chromium } from 'playwright';

const root = resolve(process.cwd());
const port = Number(process.env.PORT || 4181);
const mime = {
  '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8',
  '.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp',
  '.jpg':'image/jpeg','.jpeg':'image/jpeg'
};
const server = createServer(async (req,res) => {
  try {
    const url = new URL(req.url || '/', 'http://127.0.0.1:' + port);
    const requested = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
    const file = resolve(root, '.' + requested);
    if (file !== root && !file.startsWith(root + sep)) {
      res.writeHead(403).end('Forbidden'); return;
    }
    const data = await readFile(file);
    res.writeHead(200, {
      'Content-Type': mime[extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control':'no-store'
    });
    res.end(data);
  } catch {
    res.writeHead(404).end('Not found');
  }
});

const failures = [];
const browser = await chromium.launch({headless:true});
let serverStarted = false;
try {
  await new Promise((resolveListen,reject) => {
    server.once('error',reject);
    server.listen(port,'127.0.0.1',resolveListen);
  });
  serverStarted = true;
  const page = await browser.newPage({viewport:{width:1280,height:900}});
  page.on('pageerror',error=>failures.push(error.message));
  await page.route('**/*',route=>{
    const url = route.request().url();
    if (url.startsWith('http://127.0.0.1:' + port) || url.startsWith('data:') || url.startsWith('blob:')) return route.continue();
    return route.abort();
  });

  async function open(path) {
    await page.goto('http://127.0.0.1:' + port + '/' + path,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(() => window.AurumSiteI18n?.ready && document.querySelector('#language-select'));
    await page.evaluate(() => window.AurumSiteI18n.ready);
  }
  async function setLanguage(language) {
    await page.locator('#language-select').selectOption(language);
    await page.waitForFunction(expected => document.documentElement.lang === expected,language);
    await page.waitForTimeout(60);
  }

  await open('index.html');
  await setLanguage('en');
  assert.equal(await page.locator('#home-drive-info-title').innerText(),'Back up to your Google Drive');
  assert.equal(await page.locator('.home-drive-info-en').count(),0);
  assert.match(await page.locator('.home-drive-info p:not(.eyebrow)').innerText(),/When you choose to save/);
  await setLanguage('ru');
  assert.equal(await page.locator('#home-drive-info-title').innerText(),'Резервная копия в твоём Google Диске');
  assert.match(await page.locator('.home-drive-info p:not(.eyebrow)').innerText(),/По твоей команде/);

  await open('card.html');
  await page.evaluate(() => window.AurumI18n?.ready);
  await setLanguage('en');
  assert.match(await page.locator('h1').innerText(),/THE PATH TO[\s\S]*TEYVAT'S SUMMITS/i);
  assert.match(await page.locator('.tiny-note').innerText(),/catalog is stored in Supabase/i);
  await setLanguage('ru');
  assert.match(await page.locator('h1').innerText(),/ПУТЬ К ВЕРШИНАМ/);
  assert.match(await page.locator('.tiny-note').innerText(),/Каталог хранится в Supabase/);

  await open('account.html');
  await setLanguage('en');
  assert.match(await page.locator('h1').innerText(),/Your Teyvat/i);
  assert.match(await page.locator('#account-form-title').innerText(),/Sign in to AurumAscend/i);
  assert.match(await page.locator('[data-auth-mode="signup"]').innerText(),/Create account/i);
  assert.equal(await page.locator('#auth-submit').innerText(),'Get sign-in code');
  await setLanguage('ru');
  assert.match(await page.locator('h1').innerText(),/Твой Тейват/i);
  assert.equal(await page.locator('#account-form-title').innerText(),'Вход в AurumAscend');

  await open('wish-history.html');
  await setLanguage('en');
  assert.match(await page.locator('h1').innerText(),/Wish[\s\u00a0]+History/i);
  assert.match(await page.getByText('Automatic import',{exact:true}).first().innerText(),/Automatic import/);
  assert.match(await page.getByText('Current pity and guarantees',{exact:true}).innerText(),/Current pity/);
  assert.equal(await page.locator('#wish-history-url').getAttribute('placeholder'),'Paste the full URL containing authkey…');
  assert.equal(await page.locator('#wish-history-analytics').getAttribute('aria-label'),'Wish History statistics');
  assert.ok(await page.evaluate(() => {
    const analytics = document.querySelector('#wish-history-analytics');
    const log = document.querySelector('.wish-lab-table-panel');
    return Boolean(analytics && log && (analytics.compareDocumentPosition(log) & Node.DOCUMENT_POSITION_FOLLOWING));
  }), 'The analytics section must precede the full pull log in the document.');
  await page.evaluate(() => {
    const target = document.createElement('p');
    target.id = 'dynamic-translation-test';
    target.textContent = 'Импорт остановлен.';
    const character = document.createElement('p');
    character.id = 'dynamic-character-translation-test';
    character.textContent = 'Мидзуки';
    const material = document.createElement('p');
    material.id = 'dynamic-material-translation-test';
    material.textContent = 'Осколок нефрита Шивада';
    document.querySelector('main').append(target,character,material);
  });
  await page.waitForFunction(() => document.querySelector('#dynamic-translation-test')?.textContent === 'Import stopped.');
  await page.waitForFunction(() => document.querySelector('#dynamic-character-translation-test')?.textContent === 'Yumemizuki Mizuki');
  await page.waitForFunction(() => document.querySelector('#dynamic-material-translation-test')?.textContent === 'Shivada Jade Sliver');
  await setLanguage('ru');
  await page.waitForFunction(() => document.querySelector('#dynamic-translation-test')?.textContent === 'Импорт остановлен.');
  await page.waitForFunction(() => document.querySelector('#dynamic-character-translation-test')?.textContent === 'Мидзуки');
  await page.waitForFunction(() => document.querySelector('#dynamic-material-translation-test')?.textContent === 'Осколок нефрита Шивада');
  assert.match(await page.locator('h1').innerText(),/История\s*круток/);

  // Keep the selected language when the user navigates to another site section.
  await setLanguage('en');
  await page.locator('.site-nav-link[href="wish-history.html"]').first().click();
  await page.waitForURL(url => url.pathname.endsWith('/wish-history.html'));
  await page.waitForFunction(() => document.documentElement.lang === 'en' &&
    document.querySelector('#language-select')?.value === 'en' &&
    document.querySelector('h1')?.textContent.includes('Wish'));
  assert.equal(await page.locator('#language-select').inputValue(),'en');
  assert.match(await page.locator('h1').innerText(),/Wish.History/);

  await page.locator('.site-nav-link[href="banners.html"]').first().click();
  await page.waitForURL(url => url.pathname.endsWith('/banners.html'));
  await page.waitForFunction(() => document.documentElement.lang === 'en' &&
    document.querySelector('#language-select')?.value === 'en' &&
    document.querySelector('#banner-history-title')?.textContent === 'Banner History');
  assert.equal(await page.title(),'AurumAscend — Banners');
  assert.equal(await page.locator('.banners-intro h1').innerText(),'Version 7.3 Event Wishes');
  assert.equal(await page.locator('#banner-history-title').innerText(),'Banner History');
  assert.equal(await page.locator('[data-history-type="lightrace"]').innerText(),'Lightrace');
  await setLanguage('ru');
  assert.equal(await page.locator('[data-history-type="lightrace"]').innerText(),'Молитва света');
  await setLanguage('en');

  await page.locator('.site-nav-link[href="wish-history.html"]').first().click();
  await page.waitForURL(url => url.pathname.endsWith('/wish-history.html'));
  await page.waitForFunction(() => document.documentElement.lang === 'en' &&
    document.querySelector('#language-select')?.value === 'en');

  await open('privacy-policy.html');
  await setLanguage('en');
  assert.equal(await page.locator('#english').isVisible(),true);
  assert.equal(await page.locator('#russian').isVisible(),false);
  assert.match(await page.locator('h1').innerText(),/Privacy Policy/);
  await setLanguage('ru');
  assert.equal(await page.locator('#russian').isVisible(),true);
  assert.equal(await page.locator('#english').isVisible(),false);

  await open('offline.html');
  await setLanguage('en');
  assert.equal(await page.locator('h1').innerText(),'Looks like Teyvat can wait');
  assert.equal(await page.locator('main a[href="my-teyvat.html"]').innerText(),'Open My Teyvat');
  assert.equal(await page.locator('#language-select').inputValue(),'en');

  await open('my-teyvat.html');
  await setLanguage('en');
const myTeyvatHeading = page.locator('.my-teyvat-hero h1');
  assert.equal(await myTeyvatHeading.getAttribute('aria-label'),'My Teyvat');
  const titleGap = await myTeyvatHeading.evaluate(node => {
    const textNode = [...node.childNodes].find(child => child.nodeType === Node.TEXT_NODE);
    const range = document.createRange();
    range.selectNodeContents(textNode);
    const firstWord = range.getBoundingClientRect();
    const secondWord = node.querySelector('em').getBoundingClientRect();
    return secondWord.left - firstWord.right;
  });
  assert.ok(titleGap > 2, 'The highlighted Teyvat word must have a visible gap after My.');
  assert.equal(await page.locator('#my-account-link').innerText(),'Sign in / Register');
  await setLanguage('ru');
  assert.match(await page.locator('h1').innerText(),/Мой\s*Тейват/);

  await open('character.html');
  await setLanguage('en');
  assert.equal(await page.locator('.character-detail-back a').innerText(),'← All characters');
  assert.equal(await page.locator('[data-tab="overview"]').innerText(),'Overview and abilities');
  await setLanguage('ru');
  assert.equal(await page.locator('[data-tab="overview"]').innerText(),'Обзор и навыки');

  await open('characters.html');
  await setLanguage('en');
  assert.equal(await page.title(),'AurumAscend — Character Archive');
  assert.equal(await page.locator('.directory-section-title .eyebrow').innerText(),'FEATURED · TEYVAT');
  await setLanguage('ru');
  assert.equal(await page.locator('.directory-section-title .eyebrow').innerText(),'В ЦЕНТРЕ ВНИМАНИЯ · ТЕЙВАТ');

  await open('tier-list.html');
  await setLanguage('en');
  assert.equal(await page.title(),'AurumAscend — Character Tier List');
  assert.equal(await page.locator('#tier-role-source').innerText(),'Rankings for Main DPS, Sub DPS, and Support roles');
  await setLanguage('ru');
  assert.equal(await page.locator('#tier-role-source').innerText(),'Рейтинг по основному урону (Main DPS), дополнительному урону (Sub DPS) и поддержке (Support)');

  await open('weapon.html');
  await setLanguage('en');
  assert.equal(await page.locator('.weapon-back-link').innerText(),'← Back to weapon catalog');
  await setLanguage('ru');
  assert.equal(await page.locator('.weapon-back-link').innerText(),'← Назад к каталогу оружия');

  await open('weapons.html');
  await page.evaluate(() => window.AurumI18n?.ready);
  await setLanguage('en');
  assert.equal(await page.locator('h1').innerText(),'Weapons of Teyvat');
  await setLanguage('ru');
  assert.equal(await page.locator('h1').innerText(),'Оружие Тейвата');

  if (failures.length) throw new Error('Browser errors: ' + failures.join(' | '));
  console.log('Site-wide localization browser checks passed across home, card, account, Wish History, banners, privacy, offline, My Teyvat, character, directory, tier list, and weapon pages.');
} finally {
  await browser.close();
  if (serverStarted) await new Promise(resolveClose=>server.close(resolveClose));
}
