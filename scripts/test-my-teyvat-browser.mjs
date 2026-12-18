import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { chromium } from 'playwright';

const root = resolve(process.cwd());
const port = Number(process.env.PORT || 4181);
const mime = {
  '.html':'text/html; charset=utf-8',
  '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8',
  '.json':'application/json; charset=utf-8',
  '.webmanifest':'application/manifest+json',
  '.svg':'image/svg+xml',
  '.png':'image/png',
  '.webp':'image/webp'
};

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://127.0.0.1:${port}`);
    const requested = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
    const file = resolve(root, `.${requested}`);
    if (file !== root && !file.startsWith(root + sep)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    const data = await readFile(file);
    res.writeHead(200, {
      'Content-Type': mime[extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-store'
    });
    res.end(data);
  } catch {
    res.writeHead(404).end('Not found');
  }
});

const sdkStub = `
window.__otpCalls = JSON.parse(localStorage.getItem('otp-calls') || '{"sent":[],"verified":[]}');
const persistOtpCalls = function () {
  localStorage.setItem('otp-calls', JSON.stringify(window.__otpCalls));
};
window.supabase = {
  createClient: function () {
    return {
      auth: {
        getSession: async function () { return { data: { session: null }, error: null }; },
        onAuthStateChange: function () { return { data: { subscription: { unsubscribe: function () {} } } }; },
        signInWithOtp: async function (args) {
          window.__otpCalls.sent.push(args);
          persistOtpCalls();
          return { data: { user: null, session: null }, error: null };
        },
        verifyOtp: async function (args) {
          window.__otpCalls.verified.push(args);
          persistOtpCalls();
          return { data: { session: { user: { id: 'test-user', email: args.email } } }, error: null };
        },
        signOut: async function () { return { error: null }; }
      },
      from: function () { throw new Error('Cloud requests are not expected in this guest-mode test.'); }
    };
  }
};
`;

const characters = [
  { key:'nahida', name:'Nahida', nameRu:'Нахида', vision:'Dendro', weapon:'Catalyst', rarity:5, img:{} },
  { key:'furina', name:'Furina', nameRu:'Фурина', vision:'Hydro', weapon:'Sword', rarity:5, img:{} },
  { key:'bennett', name:'Bennett', nameRu:'Беннет', vision:'Pyro', weapon:'Sword', rarity:4, img:{} },
  { key:'kazuha', name:'Kaedehara Kazuha', nameRu:'Кадзуха', vision:'Anemo', weapon:'Sword', rarity:5, img:{} },
  { key:'anastasya', name:'Anastasya', nameRu:'Анастасия', vision:'Cryo', weapon:'Catalyst', rarity:5, img:{} },
  { key:'danica', name:'Danica', nameRu:'Даника', vision:'Cryo', weapon:'Sword', rarity:5, img:{} },
  { key:'pingmo', name:'Pingmo', nameRu:'Пин Мо', vision:'Geo', weapon:'Polearm', rarity:4, img:{} },
  { key:'qingping', name:'Qingping', nameRu:'Цинпин', vision:'Anemo', weapon:'Sword', rarity:4, img:{} }
];

const splashAssets = {
  characters: {
    anastasya: {splashArt:'https://wbovmojglwjwfabejpxg.supabase.co/storage/v1/object/public/aurum-assets/characters/anastasya-splash.webp'},
    danica: {splashArt:'https://wbovmojglwjwfabejpxg.supabase.co/storage/v1/object/public/aurum-assets/characters/danica-splash.webp'},
    pingmo: {splashArt:'https://wbovmojglwjwfabejpxg.supabase.co/storage/v1/object/public/aurum-assets/characters/pingmo-splash.webp'},
    qingping: {splashArt:'https://wbovmojglwjwfabejpxg.supabase.co/storage/v1/object/public/aurum-assets/characters/qingping-splash.webp'}
  }
};

const failures = [];
const browser = await chromium.launch({ headless:true });
try {
  await new Promise((resolveListen, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', resolveListen);
  });

  for (const width of [360, 390, 414]) {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      serviceWorkers: 'block'
    });
    const page = await context.newPage();
    page.on('pageerror', error => failures.push(`[${width}px] ${error.message}`));
    await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1', route =>
      route.fulfill({ status:200, contentType:'application/javascript', body:sdkStub })
    );
    await page.route('https://wbovmojglwjwfabejpxg.supabase.co/rest/v1/character_catalog**', route =>
      route.fulfill({
        status:200,
        contentType:'application/json',
        body:JSON.stringify([{characters,asset_catalog:splashAssets,synced_at:'2026-12-18T00:00:00Z',character_count:characters.length}])
      })
    );

    await page.goto(`http://127.0.0.1:${port}/account.html`, { waitUntil:'domcontentloaded' });
    await page.evaluate(() => localStorage.setItem('otp-calls', JSON.stringify({sent:[],verified:[]})));
    await page.waitForSelector('#auth-form:not([hidden])');
    const passwordlessForm = await page.locator('#auth-form input[type="password"]').count() === 0;
    await page.locator('[data-auth-mode="signup"]').click();
    await page.locator('#display-name').fill('Traveler');
    await page.locator('#auth-email').fill('new@example.com');
    await page.locator('#auth-submit').click();
    await page.waitForSelector('#otp-form:not([hidden])');
    const signupSent = await page.evaluate(() => window.__otpCalls.sent[0]);
    const signupUiValid = signupSent?.options?.shouldCreateUser === true &&
      signupSent?.options?.data?.display_name === 'Traveler' &&
      await page.locator('#account-status').getAttribute('data-kind') === 'success';
    await page.locator('#otp-code').fill('123456');
    const sanitizedSignupCode = await page.locator('#otp-code').inputValue();
    assert.equal(sanitizedSignupCode, '123456', 'Signup OTP input should keep only six digits.');
    await page.locator('#otp-submit').click();
    await page.waitForFunction(() =>
      location.pathname.endsWith('/my-teyvat.html') ||
      document.querySelector('#account-status')?.dataset.kind === 'error',
      null,
      { timeout: 10000 }
    );
    const signupState = await page.evaluate(() => ({
      path: location.pathname,
      status: document.querySelector('#account-status')?.textContent,
      code: document.querySelector('#otp-code')?.value,
      valid: document.querySelector('#otp-form')?.checkValidity(),
      calls: JSON.parse(localStorage.getItem('otp-calls') || '{"verified":[]}').verified
    }));
    if (!signupState.path.endsWith('/my-teyvat.html')) {
      throw new Error('Signup OTP did not create a session: ' + JSON.stringify(signupState));
    }
    const signupVerified = await page.evaluate(() => JSON.parse(localStorage.getItem('otp-calls')).verified[0]);
    const signupOtpValid = signupVerified?.type === 'email' && signupVerified?.token === '123456';

    await page.goto(`http://127.0.0.1:${port}/account.html`, { waitUntil:'domcontentloaded' });
    await page.waitForSelector('#auth-form:not([hidden])');
    await page.locator('#auth-email').fill('existing@example.com');
    await page.locator('#auth-submit').click();
    await page.waitForSelector('#otp-form:not([hidden])');
    const loginSent = await page.evaluate(() => JSON.parse(localStorage.getItem('otp-calls')).sent[1]);
    const loginUiValid = loginSent?.options?.shouldCreateUser === false;
    await page.locator('#otp-code').fill('654321');
    await page.locator('#otp-submit').click();
    await page.waitForFunction(() =>
      location.pathname.endsWith('/my-teyvat.html') ||
      document.querySelector('#account-status')?.dataset.kind === 'error',
      null,
      { timeout: 10000 }
    );
    const loginState = await page.evaluate(() => ({
      path: location.pathname,
      status: document.querySelector('#account-status')?.textContent,
      calls: JSON.parse(localStorage.getItem('otp-calls') || '{"verified":[]}').verified
    }));
    if (!loginState.path.endsWith('/my-teyvat.html')) {
      throw new Error('Login OTP did not create a session: ' + JSON.stringify(loginState));
    }
    const loginVerified = await page.evaluate(() => JSON.parse(localStorage.getItem('otp-calls')).verified[1]);
    const loginOtpValid = loginVerified?.type === 'email' && loginVerified?.token === '654321';

    await page.evaluate(() => new Promise((resolve, reject) => {
      const request = indexedDB.open('aurumascend-wish-history', 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains('histories')) {
          request.result.createObjectStore('histories', {keyPath:'profileId'});
        }
      };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const transaction = db.transaction('histories', 'readwrite');
        transaction.objectStore('histories').put({
          profileId:'active',
          uid:'123456789',
          region:'os_euro',
          server:'Europe',
          updatedAt:'2026-12-18T12:00:00.000Z',
          pulls:[
            {id:'1',name:'Kaedehara Kazuha',item_type:'Character',rank_type:'5',gacha_type:'301'},
            {id:'2',name:'Кадзуха',item_type:'Character',rank_type:'5',gacha_type:'301'},
            {id:'3',name:'Беннет',item_type:'Character',rank_type:'4',gacha_type:'200'},
            {id:'4',name:'Кадзуха',item_type:'Weapon',rank_type:'5',gacha_type:'301'},
            {id:'5',name:'Кадзуха',item_type:'Character',rank_type:'3',gacha_type:'301'}
          ]
        });
        transaction.oncomplete = () => { db.close(); resolve(true); };
        transaction.onerror = () => { db.close(); reject(transaction.error); };
      };
    }));
    await page.goto(`http://127.0.0.1:${port}/my-teyvat.html`, { waitUntil:'domcontentloaded' });
    await page.waitForFunction(() => document.querySelectorAll('#my-character-grid .my-char-card').length === 8);
    await page.waitForFunction(() => document.querySelector('#my-owned-count')?.textContent === '2');
    const catalogLoaded = await page.locator('#my-roster-total').textContent() === '8';
    const wishImportValid = await page.evaluate(() => {
      const kazuha = document.querySelector('[data-character-card="kazuha"]');
      const ben = document.querySelector('[data-character-card="bennett"]');
      return Boolean(
        kazuha?.querySelector('[data-character-action="owned"]')?.checked &&
        kazuha?.querySelector('[data-character-field="constellation"]')?.value === '1' &&
        ben?.querySelector('[data-character-action="owned"]')?.checked &&
        ben?.querySelector('[data-character-field="constellation"]')?.value === '0'
      );
    });
    const splashArtsValid = await page.evaluate(() => ['anastasya','danica','pingmo','qingping'].every(id =>
      document.querySelector('[data-character-card="' + id + '"] img')?.getAttribute('src')?.includes('/characters/' + id + '-splash.webp')
    ));
    const profilePanelRemoved = await page.locator('#my-profile-title').count() === 0;

    await page.locator('#my-character-search').fill('Нахида');
    await page.waitForFunction(() => document.querySelectorAll('#my-character-grid .my-char-card').length === 1);
    const searchValid = await page.locator('#my-character-grid .my-char-card h3').textContent() === 'Нахида';
    await page.locator('#my-character-search').fill('');

    await page.locator('input[data-character-action="owned"][data-character-id="nahida"]').check();
    await page.waitForFunction(() => document.querySelector('#my-owned-count')?.textContent === '3');
    const ownedStateValid = await page.locator('select[data-character-field="level"][data-character-id="nahida"]').isVisible();

    await page.locator('select[data-character-field="targetLevel"][data-character-id="nahida"]').selectOption('80');
    await page.waitForFunction(() => document.querySelector('#my-goal-list')?.innerText.includes('80'));
    const goalValid = await page.locator('#my-goal-list').innerText().then(text => text.includes('80'));

    await context.setOffline(true);
    await page.locator('input[data-character-action="planned"][data-character-id="furina"]').check();
    await page.waitForFunction(() => document.querySelector('#my-planned-count')?.textContent === '1');
    const plannedControlsValid = await page.evaluate(() => {
      const card = document.querySelector('[data-character-card="furina"]');
      return Boolean(
        card?.querySelector('[data-character-field="constellation"]') &&
        !card?.querySelector('[data-character-field="level"]') &&
        !card?.querySelector('[data-character-field="targetLevel"]')
      );
    });
    await page.waitForFunction(() => new Promise(resolve => {
      const request = indexedDB.open('aurumascend-my-teyvat', 1);
      request.onerror = () => resolve(false);
      request.onsuccess = () => {
        const get = request.result.transaction('documents', 'readonly').objectStore('documents').get('guest');
        get.onerror = () => resolve(false);
        get.onsuccess = () => resolve(Boolean(get.result?.state?.roster?.furina?.planned));
      };
    }));
    const offlineCopy = await page.evaluate(async () => new Promise((resolve, reject) => {
      const request = indexedDB.open('aurumascend-my-teyvat', 1);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const get = request.result.transaction('documents', 'readonly').objectStore('documents').get('guest');
        get.onerror = () => reject(get.error);
        get.onsuccess = () => resolve(Boolean(get.result?.state?.roster?.furina?.planned));
      };
    }));
    const layout = await page.evaluate(() => ({
      width: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
      gridColumns: getComputedStyle(document.querySelector('.my-char-grid')).gridTemplateColumns
    }));
    const mobileFit = layout.scrollWidth <= layout.width + 1;

    console.log(JSON.stringify({
      width, passwordlessForm, signupUiValid, signupOtpValid, loginUiValid, loginOtpValid,
      sanitizedSignupCode, catalogLoaded, wishImportValid, splashArtsValid, profilePanelRemoved,
      plannedControlsValid, searchValid, ownedStateValid, goalValid, offlineCopy, mobileFit, layout
    }));
    if (!passwordlessForm) failures.push(`[${width}px] password field is still present`);
    if (!signupUiValid || !signupOtpValid || sanitizedSignupCode !== '123456') failures.push(`[${width}px] signup OTP flow failed`);
    if (!loginUiValid || !loginOtpValid) failures.push(`[${width}px] login OTP flow failed`);
    if (!catalogLoaded) failures.push(`[${width}px] cached character catalog did not load`);
    if (!wishImportValid) failures.push(`[${width}px] wish history did not mark characters and constellations correctly`);
    if (!splashArtsValid) failures.push(`[${width}px] registered splash art URLs were not used for all four characters`);
    if (!profilePanelRemoved) failures.push(`[${width}px] player profile panel is still present`);
    if (!plannedControlsValid) failures.push(`[${width}px] wishlist characters still show level progression controls`);
    if (!searchValid) failures.push(`[${width}px] character search failed`);
    if (!ownedStateValid) failures.push(`[${width}px] character ownership/progression controls failed`);
    if (!goalValid) failures.push(`[${width}px] goal/progression summary failed`);
    if (!offlineCopy) failures.push(`[${width}px] offline IndexedDB state was not saved`);
    if (!mobileFit) failures.push(`[${width}px] My Teyvat page overflows the mobile viewport`);
    await context.close();
  }
} finally {
  await browser.close();
  await new Promise(resolveClose => server.close(resolveClose));
}

if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
} else {
  console.log('My Teyvat account and offline checks passed at 360, 390 and 414 px.');
}
