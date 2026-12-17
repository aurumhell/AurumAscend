import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { chromium } from 'playwright';

const root = resolve(process.cwd());
const port = Number(process.env.WISH_HISTORY_TEST_PORT || 4181);
const mime = {
  '.html':'text/html; charset=utf-8',
  '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8',
  '.json':'application/json; charset=utf-8',
  '.svg':'image/svg+xml',
  '.png':'image/png',
  '.webp':'image/webp'
};

const server = createServer(async (req,res) => {
  try {
    const url = new URL(req.url || '/', 'http://127.0.0.1:' + port);
    const requested = decodeURIComponent(url.pathname);
    const file = resolve(root,'.' + requested);
    if (file !== root && !file.startsWith(root + sep)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    const data = await readFile(file);
    res.writeHead(200,{'Content-Type':mime[extname(file).toLowerCase()] || 'application/octet-stream','Cache-Control':'no-store'});
    res.end(data);
  } catch {
    res.writeHead(404).end('Not found');
  }
});

const uid = '700000001';
const authkey = 'test-secret-authkey-never-persist';
const apiRows = {
  '301':[
    {id:'100001',uid,gacha_type:'301',time:'2026-12-16 10:00:00',name:'Anastasya',item_type:'Character',rank_type:'5',item_id:'10001'},
    {id:'100002',uid,gacha_type:'301',time:'2026-12-16 10:01:00',name:'Layla',item_type:'Character',rank_type:'4',item_id:'10002'}
  ],
  '400':[
    {id:'100003',uid,gacha_type:'400',time:'2026-12-16 10:02:00',name:'Danica',item_type:'Character',rank_type:'5',item_id:'10003'}
  ],
  '302':[],
  '200':[],
  '100':[],
  '500':[]
};
const proxyCalls = [];
const failures = [];
const browser = await chromium.launch({headless:true});

try {
  await new Promise((resolveListen,reject) => {
    server.once('error',reject);
    server.listen(port,'127.0.0.1',resolveListen);
  });

  const context = await browser.newContext({viewport:{width:360,height:900}});
  const page = await context.newPage();
  page.on('pageerror',error=>failures.push(error.message));
  await page.route('**/*',async route=>{
    const url = new URL(route.request().url());
    if (url.hostname === '127.0.0.1') return route.continue();
    if (url.hostname === 'wbovmojglwjwfabejpxg.supabase.co' &&
        url.pathname === '/functions/v1/wish-history-proxy') {
      if (route.request().method() === 'OPTIONS') {
        return route.fulfill({
          status:204,
          headers:{
            'Access-Control-Allow-Origin':'http://127.0.0.1:' + port,
            'Access-Control-Allow-Headers':'authorization, apikey, content-type',
            'Access-Control-Allow-Methods':'POST, OPTIONS'
          }
        });
      }
      const body = route.request().postDataJSON();
      proxyCalls.push(body);
      const list = apiRows[String(body.gachaType)] || [];
      return route.fulfill({
        status:200,
        contentType:'application/json',
        headers:{
          'Access-Control-Allow-Origin':'http://127.0.0.1:' + port,
          'Access-Control-Allow-Headers':'authorization, apikey, content-type',
          'Access-Control-Allow-Methods':'POST, OPTIONS'
        },
        body:JSON.stringify({retcode:0,message:'OK',data:{region:'Europe',list}})
      });
    }
    return route.abort();
  });

  await page.goto('http://127.0.0.1:' + port + '/wish-history.html',{waitUntil:'domcontentloaded'});
  await page.waitForSelector('#auto-import-button');
  const viewportBefore = await page.evaluate(()=>({
    width:window.innerWidth,scrollWidth:document.documentElement.scrollWidth
  }));
  assert.ok(viewportBefore.scrollWidth <= viewportBefore.width,'Wish page overflows at 360px: '+JSON.stringify(viewportBefore));
  assert.ok(await page.locator('.site-nav-link[href="wish-history.html"]').count() >= 1,'Wish history must appear in desktop or mobile navigation');

  const testUrl = 'https://public-operation-hk4e-sg.hoyoverse.com/event/gacha_info/api/getGachaLog?authkey=' +
    encodeURIComponent(authkey) + '&authkey_ver=1';
  await page.locator('#wish-history-url').fill(testUrl);
  await page.locator('#auto-import-button').click();
  await page.waitForFunction(()=>document.querySelector('#stat-total')?.textContent === '3',null,{timeout:15000});
  assert.equal(await page.locator('#stat-five').textContent(),'2');
  assert.equal(await page.locator('#stat-four').textContent(),'1');
  assert.equal(await page.locator('#wish-tab-pulls').getAttribute('aria-selected'),'true');
  assert.equal(await page.locator('#wish-pulls-view').isVisible(),true);
  assert.equal(await page.locator('#wish-drop-cards .wish-lab-drop-card').count(),3);
  assert.equal(await page.locator('#wish-drop-cards .is-5.is-character').count(),2);
  assert.equal(await page.locator('#wish-drop-cards .is-4.is-character').count(),1);
  assert.ok((await page.locator('#wish-drop-cards').textContent()).includes('Баннер персонажа: Даника'));
  assert.ok((await page.locator('#wish-drop-cards').textContent()).includes('Баннер персонажа: Анастасия'));
  assert.equal(await page.locator('.wish-lab-chart-grid').isVisible(),true);
  assert.equal(await page.locator('#wish-pool-chart .wish-lab-pool-chart-row').count(),1);
  assert.equal(await page.locator('#luck-featured').textContent(),'2');
  assert.ok(proxyCalls.some(call=>String(call.gachaType)==='400'),'Auto-import must request the second character banner (400)');
  assert.ok(proxyCalls.some(call=>String(call.gachaType)==='301'),'Auto-import must request the first character banner (301)');
  assert.equal(await page.locator('#history-account-label').textContent().then(s=>s.includes(uid)),true);
  assert.equal(await page.locator('#wish-rows tr').count(),3);
  assert.equal(await page.locator('#wish-rows .wish-lab-item-name.is-character.is-five').count(),2);
  assert.equal(await page.locator('#wish-rows .wish-lab-item-name.is-character.is-four').count(),1);
  await page.locator('#wish-tab-import').click();
  assert.equal(await page.locator('#wish-import-view').isVisible(),true);
  assert.equal(await page.locator('#wish-pulls-view').isVisible(),false);
  await page.locator('#wish-tab-pulls').click();
  assert.equal(await page.locator('#wish-pulls-view').isVisible(),true);
  assert.equal(await page.locator('#wish-pulls-view #wish-empty-state').count(),1);

  // The URL is cleared after use and the authkey must never be written to browser storage.
  assert.equal(await page.locator('#wish-history-url').inputValue(),'');
  const secretStored = await page.evaluate(async secret=>{
    const serialized = JSON.stringify({
      localStorage:Object.fromEntries(Object.keys(localStorage).map(key=>[key,localStorage.getItem(key)]))
    });
    return serialized.includes(secret);
  },authkey);
  assert.equal(secretStored,false,'Temporary authkey must not be persisted in localStorage');

  // A second import is idempotent and does not add duplicate rows.
  const callCountBeforeRepeat = proxyCalls.length;
  await page.locator('#wish-tab-import').click();
  await page.locator('#wish-history-url').fill(testUrl);
  await page.locator('#auto-import-button').click();
  await page.waitForFunction(()=>document.querySelector('#auto-import-message')?.textContent.includes('Новых записей нет'),null,{timeout:15000});
  assert.equal(await page.locator('#stat-total').textContent(),'3');
  assert.ok(proxyCalls.length > callCountBeforeRepeat);

  // UIGF-shaped JSON can add records to the current local history without replacing it.
  const uigf = {
    info:{uid,timezone:1,version:'v4.2'},
    hk4e:[{uid,timezone:1,lang:'ru-ru',list:[
      {id:'100004',gacha_type:'200',uigf_gacha_type:'200',item_id:'30003',count:'1',
       time:'2026-12-16 10:03:00',name:'Debate Club',item_type:'Weapon',rank_type:'3'}
    ]}]
  };
  await page.locator('#wish-tab-import').click();
  await page.locator('#json-input').fill(JSON.stringify(uigf));
  await page.locator('#analyze-button').click();
  await page.waitForFunction(()=>document.querySelector('#stat-total')?.textContent === '4');
  assert.equal(await page.locator('#stat-total').textContent(),'4');
  await page.locator('#wish-tab-import').click();
  await page.locator('#json-input').fill(JSON.stringify(uigf));
  await page.locator('#analyze-button').click();
  await page.waitForFunction(()=>document.querySelector('#stat-total')?.textContent === '4');
  await page.locator('#wish-tab-pulls').click();

  // Filters act on the history table rather than deleting records.
  await page.locator('#history-banner-filter').selectOption('standard');
  assert.equal(await page.locator('#wish-rows tr').count(),1);
  await page.locator('#history-banner-filter').selectOption('all');
  await page.locator('#history-rarity-filter').selectOption('5');
  assert.equal(await page.locator('#wish-rows tr').count(),2);
  await page.locator('#history-rarity-filter').selectOption('all');
  await page.locator('#history-search').fill('Danica');
  assert.equal(await page.locator('#wish-rows tr').count(),1);
  await page.locator('#history-search').fill('');

  // Reload proves history is restored from IndexedDB without the authkey.
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#stat-total')?.textContent === '4',null,{timeout:10000});
  assert.equal(await page.locator('#stat-total').textContent(),'4');
  const idbSecretStored = await page.evaluate(async secret=>{
    const db = await new Promise((resolve,reject)=>{
      const request=indexedDB.open('aurumascend-wish-history',1);
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    const data = await new Promise((resolve,reject)=>{
      const request=db.transaction('histories','readonly').objectStore('histories').get('active');
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    db.close();
    return JSON.stringify(data || {}).includes(secret);
  },authkey);
  assert.equal(idbSecretStored,false,'Temporary authkey must not be persisted in IndexedDB');
  const viewportAfter = await page.evaluate(()=>({width:window.innerWidth,scrollWidth:document.documentElement.scrollWidth}));
  assert.ok(viewportAfter.scrollWidth <= viewportAfter.width,'Wish page overflows at 360px after results: '+JSON.stringify(viewportAfter));
  assert.deepEqual(failures,[],'Unexpected browser errors: '+failures.join('; '));

  console.log('Wish history browser test passed: six-type auto-import, gacha_type 400, idempotent updates, UIGF merge, filters, IndexedDB restore, authkey privacy and 360px layout.');
} finally {
  await browser.close();
  await new Promise(resolveClose=>server.close(resolveClose));
}

