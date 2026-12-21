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
    {id:'100001',uid,gacha_type:'301',time:'2026-12-16 10:00:00',name:'Anastasya',item_type:'Character',rank_type:'5',item_id:'10000149'},
    {id:'100002',uid,gacha_type:'301',time:'2026-12-16 10:01:00',name:'Layla',item_type:'Character',rank_type:'4',item_id:'10000074'}
  ],
  '400':[
    {id:'100003',uid,gacha_type:'400',time:'2026-12-16 10:02:00',name:'Danica',item_type:'Character',rank_type:'5',item_id:'10000147'}
  ],
  '302':[
    {id:'100005',uid,gacha_type:'302',time:'2026-12-16 10:03:00',name:'Меч Сокола',item_type:'Weapon',rank_type:'5',item_id:'11501'}
  ],
  '200':[
    {id:'100006',uid,gacha_type:'200',time:'2026-12-16 10:04:00',name:'Дилюк',item_type:'Character',rank_type:'5',item_id:'10000016'},
    {id:'100007',uid,gacha_type:'200',time:'2026-12-16 10:05:00',name:'Лайла',item_type:'Character',rank_type:'4',item_id:'10000074'}
  ],
  '100':[],
  '500':[]
};
const proxyCalls = [];
const failures = [];
let driveFile = null;
const driveCalls = [];
const browser = await chromium.launch({headless:true});

try {
  await new Promise((resolveListen,reject) => {
    server.once('error',reject);
    server.listen(port,'127.0.0.1',resolveListen);
  });

  const context = await browser.newContext({viewport:{width:360,height:900}});
  const page = await context.newPage();
  page.on('pageerror',error=>failures.push(error.message));
  await page.addInitScript(()=>{
    window.AURUM_GOOGLE_DRIVE_CONFIG = {clientId:'test-google-client.apps.googleusercontent.com'};
  });
  await page.route('**/*',async route=>{
    const url = new URL(route.request().url());
    if (url.hostname === '127.0.0.1') return route.continue();
    if (url.hostname === 'accounts.google.com' && url.pathname === '/gsi/client') {
      return route.fulfill({
        status:200,
        contentType:'text/javascript',
        body:`window.google={accounts:{oauth2:{initTokenClient(options){return{requestAccessToken(){options.callback({access_token:'test-drive-access-token',expires_in:3600})}}}}}};`
      });
    }
    if (url.hostname === 'www.googleapis.com' && url.pathname === '/drive/v3/files' &&
        route.request().method() === 'GET') {
      driveCalls.push({method:'GET',authorization:route.request().headers().authorization || ''});
      return route.fulfill({
        status:200,
        contentType:'application/json',
        body:JSON.stringify({files:driveFile?[driveFile]:[]})
      });
    }
    if (url.hostname === 'www.googleapis.com' && url.pathname === '/upload/drive/v3/files' &&
        route.request().method() === 'POST') {
      const body = route.request().postData() || '';
      driveCalls.push({method:'POST',authorization:route.request().headers().authorization || '',body});
      driveFile = {
        id:'drive-backup-001',
        name:'AurumAscend-Wish-History-UIGF-v4.2.json',
        modifiedTime:'2026-12-17T16:30:00Z',
        webViewLink:'https://drive.google.com/file/d/drive-backup-001/view'
      };
      return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(driveFile)});
    }
    if (url.hostname === 'www.googleapis.com' && url.pathname === '/upload/drive/v3/files/drive-backup-001' &&
        route.request().method() === 'PATCH') {
      const body = route.request().postData() || '';
      driveCalls.push({method:'PATCH',authorization:route.request().headers().authorization || '',body});
      return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(driveFile)});
    }
    if (url.hostname === 'raw.githubusercontent.com' &&
        url.pathname.endsWith('/src/data/characters.js')) {
      return route.fulfill({
        status:200,contentType:'text/javascript',
        body:`export const characters = {
  anastasya: {
    id: 'anastasya',
    name: 'Anastasya',
    rarity: 5,
    weapon: weapons.sword,
  },
  mavuika: {
    id: 'mavuika',
    name: 'Mavuika',
    rarity: 5,
    weapon: weapons.claymore,
  },
  danica: {
    id: 'danica',
    name: 'Danica',
    rarity: 5,
    weapon: weapons.sword,
  },
};`
      });
    }
    if (url.hostname === 'raw.githubusercontent.com' &&
        url.pathname.endsWith('/src/data/weaponList.js')) {
      return route.fulfill({
        status:200,contentType:'text/javascript',
        body:`export const weaponList = {
  travelers_sword: {
    name: "Traveler's Handy Sword",
    id: 'travelers_sword',
    rarity: 3,
  },
};`
      });
    }
    if (url.hostname === 'api.uigf.org' && url.pathname.endsWith('/en.json')) {
      return route.fulfill({
        status:200,contentType:'application/json',
        body:JSON.stringify({items:{
          anastasya:{id:'10000149'},mavuika:{id:'10000106'}
        }})
      });
    }
    if (url.hostname === 'api.uigf.org' && url.pathname.endsWith('/ru.json')) {
      return route.fulfill({
        status:200,contentType:'application/json',
        body:JSON.stringify({items:{
          'Анастасия':{id:'10000149'},'Мавуика':{id:'10000106'}
        }})
      });
    }
    if (url.hostname === 'enka.network' && url.pathname.startsWith('/ui/')) {
      return route.fulfill({
        status:200,contentType:'image/png',
        body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0y8AAAAASUVORK5CYII=','base64')
      });
    }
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
  await page.waitForFunction(()=>Boolean(window.google?.accounts?.oauth2),null,{timeout:10000});
  assert.equal(await page.locator('header.topbar.aurum-topbar').count(),1,'Wish history must use the shared site header');
  assert.equal(await page.locator('footer.site-footer').count(),1,'Wish history must use the shared site footer');
  assert.equal(await page.locator('footer.site-footer button').count(),0,'The shared footer must not contain extra buttons');
  const viewportBefore = await page.evaluate(()=>({
    width:window.innerWidth,scrollWidth:document.documentElement.scrollWidth
  }));
  assert.ok(viewportBefore.scrollWidth <= viewportBefore.width,'Wish page overflows at 360px: '+JSON.stringify(viewportBefore));
  assert.ok(await page.locator('.site-nav-link[href="wish-history.html"]').count() >= 1,'Wish history must appear in desktop or mobile navigation');

  const testUrl = 'https://public-operation-hk4e-sg.hoyoverse.com/event/gacha_info/api/getGachaLog?authkey=' +
    encodeURIComponent(authkey) + '&authkey_ver=1';
  await page.locator('#wish-history-url').fill(testUrl);
  await page.locator('#auto-import-button').click();
  await page.waitForFunction(()=>document.querySelector('#stat-total')?.textContent === '6',null,{timeout:15000});
  assert.equal(await page.locator('#stat-five').textContent(),'4');
  assert.equal(await page.locator('#stat-four').textContent(),'2');
  assert.equal(await page.locator('#wish-five-star-summary .wish-lab-five-star-pool').count(),3,
    'The summary should show combined Character Event, Standard, and Weapon pools.');
  assert.equal(await page.locator('#wish-five-star-summary .is-character .wish-lab-five-star-entry').count(),2,
    'Both character event banner codes (301 and 400) must be grouped together.');
  assert.equal(await page.locator('#wish-five-star-summary .is-standard .wish-lab-five-star-entry').count(),1);
  assert.equal(await page.locator('#wish-five-star-summary .is-weapon .wish-lab-five-star-entry').count(),1);
  assert.ok((await page.locator('#wish-five-star-summary .is-character').textContent()).includes('Анастасия'));
  assert.ok((await page.locator('#wish-five-star-summary .is-character').textContent()).includes('Даника'));
  const characterPityLabels = await page.locator('#wish-five-star-summary .is-character .wish-lab-five-star-pity').allTextContents();
  assert.ok(characterPityLabels.some(value => value.trim().endsWith('~1')),
    'The first 5-star in a partial history must be marked approximate.');
  assert.ok(characterPityLabels.some(value => value.trim().endsWith('2')),
    'The next 5-star must show the two pulls since the previous 5-star, shared across character banners.');
  assert.equal(await page.locator('#wish-tab-pulls').getAttribute('aria-selected'),'true');
  assert.equal(await page.locator('#wish-pulls-view').isVisible(),true);
  assert.equal(await page.locator('#wish-drop-cards .wish-lab-banner-group').count(),4,'Each banner must have its own section');
  assert.equal(await page.locator('#wish-drop-cards .wish-lab-drop-card').count(),4);
  assert.equal(await page.locator('#wish-drop-cards .is-5.is-character').count(),3);
  assert.equal(await page.locator('#wish-drop-cards .is-5.is-weapon').count(),1);
  assert.equal(await page.locator('#wish-drop-cards .is-4').count(),0,'4-star items on the three selected pools remain in the journal only');
  assert.ok((await page.locator('#wish-drop-cards').textContent()).includes('Ивентовый баннер персонажа I: Анастасия'));
  assert.ok((await page.locator('#wish-drop-cards').textContent()).includes('Ивентовый баннер персонажа II: Даника'));
  assert.ok((await page.locator('#wish-drop-cards').textContent()).includes('Меч Сокола'));
  assert.ok((await page.locator('#wish-drop-cards').textContent()).includes('Дилюк'));
  assert.equal(await page.locator('#wish-drop-cards .wish-lab-drop-image').count(),4);
  assert.equal(await page.locator('#wish-drop-cards .wish-lab-drop-image[src*="UI_AvatarIcon_Anastasya.png"]').count(),1);
  assert.equal(await page.locator('#wish-drop-cards .wish-lab-drop-image[src*="UI_EquipIcon_Sword_Falcon.png"]').count(),1);
  const cardLayout = await page.locator('#wish-drop-cards .wish-lab-drop-card.is-character').first().evaluate(card=>{
    const css = selector=>getComputedStyle(card.querySelector(selector)).fontSize;
    const art = card.querySelector('.wish-lab-drop-art').getBoundingClientRect();
    const image = card.querySelector('.wish-lab-drop-image').getBoundingClientRect();
    return {
      nameFont:parseFloat(css('.wish-lab-drop-name')),
      bannerFont:parseFloat(css('.wish-lab-drop-banner')),
      metaLabelFont:parseFloat(css('.wish-lab-drop-meta small')),
      metaValueFont:parseFloat(css('.wish-lab-drop-meta b')),
      imageCenterX:image.left+image.width/2,
      imageCenterY:image.top+image.height/2,
      artCenterX:art.left+art.width/2,
      artCenterY:art.top+art.height/2
    };
  });
  assert.ok(cardLayout.nameFont>=16,'Wish item names must be comfortably readable: '+JSON.stringify(cardLayout));
  assert.ok(cardLayout.bannerFont>=12,'Wish banner labels must be at least 12px: '+JSON.stringify(cardLayout));
  assert.ok(cardLayout.metaLabelFont>=12 && cardLayout.metaValueFont>=13,'Wish card metadata must be readable: '+JSON.stringify(cardLayout));
  assert.ok(Math.abs(cardLayout.imageCenterX-cardLayout.artCenterX)<=1.5 &&
    Math.abs(cardLayout.imageCenterY-cardLayout.artCenterY)<=1.5,
    'Character artwork must be centered inside its tile: '+JSON.stringify(cardLayout));
  assert.equal(await page.locator('.wish-lab-chart-grid').isVisible(),true);
  assert.equal(await page.locator('#wish-pool-chart .wish-lab-pool-chart-row').count(),3);
  assert.equal(await page.locator('#luck-featured').textContent(),'2');
  assert.ok(proxyCalls.some(call=>String(call.gachaType)==='400'),'Auto-import must request the second character banner (400)');
  assert.ok(proxyCalls.some(call=>String(call.gachaType)==='301'),'Auto-import must request the first character banner (301)');
  assert.equal(await page.locator('#history-account-label').textContent().then(s=>s.includes(uid)),true);
  assert.equal(await page.locator('#wish-rows tr').count(),6);
  assert.equal(await page.locator('#wish-rows .wish-lab-item-name.is-character.is-five').count(),3);
  assert.equal(await page.locator('#wish-rows .wish-lab-item-name.is-character.is-four').count(),2);
  assert.equal(await page.locator('#wish-rows .wish-lab-item-name.is-weapon.is-five').count(),1);
  assert.equal(await page.locator('.wish-lab-results-heading button').count(),0,'Backup and delete actions must not sit in the results heading');
  await page.locator('#wish-tab-import').click();
  assert.equal(await page.locator('#wish-import-view').isVisible(),true);
  assert.equal(await page.locator('#save-google-drive-button').isEnabled(),true);
  await page.locator('#save-google-drive-button').click();
  await page.waitForFunction(()=>document.querySelector('#google-drive-message')?.textContent.includes('сохранена'),null,{timeout:10000});
  assert.equal(driveCalls.filter(call=>call.method==='POST').length,1,'First Google Drive save must create one backup file');
  assert.ok(driveCalls.some(call=>call.method==='POST' && call.authorization==='Bearer test-drive-access-token'),'Google Drive upload must use the in-memory OAuth token');
  assert.ok(driveCalls.find(call=>call.method==='POST').body.includes('Anastasya'),'Google Drive upload must contain the exported wish history');
  await page.locator('#save-google-drive-button').click();
  await page.waitForFunction(()=>document.querySelector('#google-drive-message')?.textContent.includes('обновлена'),null,{timeout:10000});
  assert.equal(driveCalls.filter(call=>call.method==='POST').length,1,'Subsequent Google Drive saves must not create duplicate files');
  assert.equal(driveCalls.filter(call=>call.method==='PATCH').length,1,'Subsequent Google Drive saves must update the existing file');
  const oauthTokenStored = await page.evaluate(()=>JSON.stringify(Object.fromEntries(
    Object.keys(localStorage).map(key=>[key,localStorage.getItem(key)])
  )).includes('test-drive-access-token'));
  assert.equal(oauthTokenStored,false,'Google OAuth access token must never be persisted in localStorage');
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
  assert.equal(await page.locator('#stat-total').textContent(),'6');
  assert.ok(proxyCalls.length > callCountBeforeRepeat);

  // UIGF-shaped JSON can add records to the current local history without replacing it.
  const uigf = {
    info:{uid,timezone:1,version:'v4.2'},
    hk4e:[{uid,timezone:1,lang:'ru-ru',list:[
      {id:'100004',gacha_type:'200',uigf_gacha_type:'200',item_id:'11303',count:'1',
       time:'2026-12-16 10:06:00',name:'Меч путешественника',item_type:'Weapon',rank_type:'3'}
    ]}]
  };
  // Import the same HoYoverse wish from Paimon.moe in English. Its item_id/time/banner
  // match the saved HoYoverse row, so the history total must not increase.
  await page.locator('#wish-tab-import').click();
  const paimonExport = {
    'main-wish-uid':uid,
    'main-wish-counter-character-event':{
      pulls:[{
        id:'anastasya',
        time:'2026-12-16 10:00:00',
        type:'character',
        pity:1
      }]
    }
  };
  await page.locator('#file-input').setInputFiles({
    name:'paimon-export.json',
    mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify(paimonExport))
  });
  await page.waitForFunction(()=>document.querySelector('#paimon-account-picker')?.hidden === false);
  await page.locator('#paimon-import-selected').click();
  await page.waitForFunction(()=>document.querySelector('#stat-total')?.textContent === '6' &&
    document.querySelector('#import-message')?.textContent.includes('Добавлено записей: 0'),null,{timeout:15000});
  assert.ok((await page.locator('#import-message').textContent()).includes('Добавлено записей: 0'),
    'The Paimon import summary must report zero new wishes when every record is already present.');
  assert.equal(await page.locator('#stat-total').textContent(),'6',
    'Importing the same wish from Paimon.moe must not increase the history total.');
  assert.equal(await page.locator('#wish-rows .wish-lab-item-name').filter({hasText:'Анастасия'}).count(),1,
    'Cross-source duplicate wishes must appear only once in the journal.');

  await page.locator('#wish-tab-import').click();
  await page.locator('#file-input').setInputFiles({
    name:'uigf-backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(uigf))
  });
  await page.waitForFunction(()=>document.querySelector('#stat-total')?.textContent === '7' &&
    document.querySelector('#import-message')?.textContent.includes('uigf-backup.json'));
  assert.equal(await page.locator('#stat-total').textContent(),'7');
  await page.locator('#wish-tab-import').click();
  await page.locator('#file-input').setInputFiles({
    name:'uigf-backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(uigf))
  });
  await page.waitForFunction(()=>document.querySelector('#stat-total')?.textContent === '7' &&
    document.querySelector('#import-message')?.textContent.includes('Добавлено 0 новых записей'));
  await page.locator('#wish-tab-pulls').click();

  // A second local save snapshot (for example imported from another browser) must
  // be merged with IndexedDB before the next import is persisted.
  const secondLocationPull = {
    id:'100008',uid,gacha_type:'200',time:'2026-12-16 10:07:00',
    name:'Холодное лезвие',item_type:'Weapon',rank_type:'3',item_id:'11301'
  };
  await page.evaluate(({uid,row})=>{
    localStorage.setItem('aurumascend.wish-history.profile.'+uid,JSON.stringify({
      version:2,uid,region:'os_euro',server:'Europe',
      updatedAt:'2026-12-21T18:00:00.000Z',pulls:[row]
    }));
  },{uid,row:secondLocationPull});
  const ownPull = {
    id:'100009',uid,gacha_type:'200',time:'2026-12-16 10:08:00',
    name:'Клятва стрелка',item_type:'Weapon',rank_type:'3',item_id:'11302'
  };
  const followupImport = {
    info:{uid,timezone:1,version:'v4.2'},
    hk4e:[{uid,timezone:1,lang:'ru-ru',list:[ownPull]}]
  };
  await page.locator('#wish-tab-import').click();
  await page.locator('#file-input').setInputFiles({
    name:'followup-import.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(followupImport))
  });
  await page.waitForFunction(()=>document.querySelector('#stat-total')?.textContent === '9',null,{timeout:10000});
  assert.equal(await page.locator('#stat-total').textContent(),'9',
    'Adding a local import after merging a second stored snapshot must keep all previous and new pulls.');
  const storedPullIds = await page.evaluate(async uid=>{
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('aurumascend-wish-history',1);
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    const data=await new Promise((resolve,reject)=>{
      const request=db.transaction('histories','readonly').objectStore('histories').get('uid:'+uid);
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    db.close();
    return (data?.pulls||[]).map(row=>row.id);
  },uid);
  assert.ok(storedPullIds.includes('100008'),'The imported snapshot from another location must survive the subsequent local import.');
  assert.ok(storedPullIds.includes('100009'),'The new local import must be saved alongside the imported snapshot.');
  assert.equal(await page.evaluate(uid=>localStorage.getItem('aurumascend.wish-history.profile.'+uid),uid),null,
    'Consolidated fallback copies should be removed after they have been safely merged into IndexedDB.');

  // Repair a legacy Paimon banner-II record that was previously mislabeled as
  // 301, even though its matching HoYoverse record is 400.
  await page.evaluate(async uid=>{
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('aurumascend-wish-history',1);
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    await new Promise((resolve,reject)=>{
      const tx=db.transaction('histories','readwrite');
      const store=tx.objectStore('histories');
      const request=store.get('uid:'+uid);
      request.onsuccess=()=>{
        const record=request.result;
        record.pulls.push({
          id:'legacy-paimon-row',wish_id:'legacy-paimon-row',uid,gachaType:'301',poolType:'character',banner:'Молитва события персонажа',
          time:'2026-12-16 10:02:00',name:'Danica',itemType:'character',rarity:null,
          itemId:'',pity:'15',
          raw:{uid,gacha_type:'301',time:'2026-12-16 10:02:00',name:'Danica',
            item_type:'Character',rank_type:'',item_id:'',pity:'15'}
        });
        store.put(record);
      };
      request.onerror=()=>reject(request.error);
      tx.oncomplete=resolve;
      tx.onerror=()=>reject(tx.error);
      tx.onabort=()=>reject(tx.error);
    });
    db.close();
  },uid);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>{
    const message=document.querySelector('#auto-import-message')?.textContent||'';
    return /Восстановлено из локального хранилища|Старая история Paimon\.moe исправлена|Не удалось загрузить локальную историю/.test(message);
  },null,{timeout:20000});
  const reloadDiagnostics=await page.evaluate(async uid=>{
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('aurumascend-wish-history',1);
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    const data=await new Promise((resolve,reject)=>{
      const request=db.transaction('histories','readonly').objectStore('histories').get('uid:'+uid);
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    db.close();
    return {
      total:document.querySelector('#stat-total')?.textContent||'',
      message:document.querySelector('#auto-import-message')?.textContent||'',
      danicaRows:(data?.pulls||[]).filter(row=>
        String(row.time||'')==='2026-12-16 10:02:00' ||
        /danica|даника/i.test(String(row.name||'')) ||
        String(row.itemId||row.item_id||'')==='10000147'
      ).map(row=>({
        id:row.id,wish_id:row.wish_id,gachaType:row.gachaType||row.gacha_type,gacha_type:row.gacha_type,itemId:row.itemId||row.item_id,
        uid:row.uid,time:row.time,date:row.date,name:row.name,
        sourceItemKey:row.sourceItemKey,pity:row.pity,rarity:row.rarity,
        itemType:row.itemType,raw:row.raw
      }))
    };
  },uid);
  assert.equal(reloadDiagnostics.total,'9',
    'Legacy Paimon repair must finish during restore. Diagnostics: '+JSON.stringify(reloadDiagnostics));
  const repairedHistory=await page.evaluate(async uid=>{
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('aurumascend-wish-history',1);
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    const data=await new Promise((resolve,reject)=>{
      const request=db.transaction('histories','readonly').objectStore('histories').get('uid:'+uid);
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    db.close();
    return {
      total:data?.pulls?.length||0,
      danica:data?.pulls?.filter(row=>String(row.itemId||row.item_id)==='10000147')
        .map(row=>({id:row.id,gachaType:row.gachaType,pity:row.pity}))
    };
  },uid);
  assert.equal(repairedHistory.total,9,
    'The history restore must automatically remove an old Paimon/HoYoverse duplicate.');
  assert.deepEqual(repairedHistory.danica,[{id:'100003',gachaType:'400',pity:'15'}],
    'The repaired banner-II wish must keep its HoYoverse ID, correct gacha_type 400, and Paimon pity metadata.');
  assert.equal(reloadDiagnostics.danicaRows[0]?.gacha_type,'400',
    'The stored snake_case alias must agree with the canonical HoYoverse banner code after repair.');
  const danicaAssetId = await page.evaluate(async uid=>{
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('aurumascend-wish-history',1);
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    const data=await new Promise((resolve,reject)=>{
      const request=db.transaction('histories','readonly').objectStore('histories').get('uid:'+uid);
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    db.close();
    return data?.pulls?.find(row=>row.id==='100003')?.itemId || '';
  },uid);
  assert.equal(danicaAssetId,'10000147',
    'The legacy Paimon character item ID must be inferred from its local UI_AvatarIcon asset when the UIGF dictionary has no entry.');
  await page.locator('#wish-tab-pulls').click();

  // Filters act on the history table rather than deleting records.
  await page.locator('#history-banner-filter').selectOption('standard');
  assert.equal(await page.locator('#wish-rows tr').count(),5);
  await page.locator('#history-banner-filter').selectOption('all');
  await page.locator('#history-rarity-filter').selectOption('5');
  assert.equal(await page.locator('#wish-rows tr').count(),4);
  await page.locator('#history-rarity-filter').selectOption('all');
  await page.locator('#history-search').fill('Даника');
  assert.equal(await page.locator('#wish-rows tr').count(),1);
  await page.locator('#history-search').fill('');

  // Reload proves history is restored from IndexedDB without the authkey.
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#stat-total')?.textContent === '9',null,{timeout:10000});
  assert.equal(await page.locator('#stat-total').textContent(),'9');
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

  console.log('Wish history browser test passed: six-type auto-import, gacha_type 400, idempotent updates, cross-snapshot and UIGF merges, filters, IndexedDB restore, authkey privacy and 360px layout.');
} finally {
  await browser.close();
  await new Promise(resolveClose=>server.close(resolveClose));
}

