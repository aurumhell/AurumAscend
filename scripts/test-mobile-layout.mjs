import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { chromium } from 'playwright';

const root = resolve(process.cwd());
const port = Number(process.env.PORT || 4177);
const mime = {
  '.html':'text/html; charset=utf-8',
  '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8',
  '.json':'application/json; charset=utf-8',
  '.svg':'image/svg+xml',
  '.png':'image/png',
  '.webp':'image/webp',
  '.jpg':'image/jpeg',
  '.jpeg':'image/jpeg'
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

const failures = [];
const browser = await chromium.launch({ headless: true });
try {
  await new Promise((resolveListen, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', resolveListen);
  });

  for (const width of [360, 390, 414]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
    page.on('pageerror', error => failures.push(`[${width}px] ${error.message}`));
    // The local fixtures include deterministic character artwork; real repository
    // assets are not required for this browser regression test.
    await page.route(`http://127.0.0.1:${port}/assets/characters/**`, route => route.fulfill({
      status:200,
      contentType:'image/gif',
      body:Buffer.from('R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=', 'base64')
    }));
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.developer-card');
    const homePageValid = await page.evaluate(() =>
      Boolean(document.querySelector('.developer-card') &&
        document.querySelector('.site-nav-link[href="card.html"]') &&
        document.querySelector('.site-nav-link[href="weapons.html"]') &&
        document.querySelector('.site-nav-link[href="tier-list.html"]') &&
        document.querySelector('.home-tools') &&
        document.querySelector('.home-tool-card[href="characters.html"]') &&
        document.querySelector('.home-tool-card[href="wish-history.html"]') &&
        document.querySelector('.site-nav-link[href="wish-history.html"]') &&
        document.querySelector('.home-drive-info') &&
        document.querySelector('.home-footer a[href="privacy-policy.html"]') &&
        !document.querySelector('.settings-panel'))
    );
    const registryFixtures = [
      ...Array.from({ length: 1100 }, (_, index) => ({
        owner_type: 'material',
        owner_id: `fixture-material-${index + 1}`,
        asset_type: 'icon',
        storage_path: `materials/fixture-material-${index + 1}.webp`,
        public_url: `https://wbovmojglwjwfabejpxg.supabase.co/storage/v1/object/public/aurum-assets/materials/fixture-material-${index + 1}.webp`
      })),
      ...[
        'ethereal-glimmershard','ethereal-crystal','ethereal-crystalscale-stone',
        'snowborn-heartshard','snowborn-mirrorheart','snowborn-heart-of-ignorance',
        'the-frost-emperor-s-revival','the-frost-emperor-s-ceremony','the-frost-emperor-s-lament',
        'the-frost-emperor-s-farewell','mystic-enhancement-ore',
        'rise-of-the-pale-star-army','muster-of-the-pale-star-army','clarion-of-the-pale-star-army',
        'triumph-of-the-pale-star-army','accreted-fragment','accreted-mass','accreted-growth',
        'chimeric-core','symbiotic-chimeric-nucleus','prime-chimeric-nexus'
      ].map(key => ({
        owner_type:'material', owner_id:key, asset_type:'icon',
        storage_path:`materials/${key}.png`,
        public_url:`https://wbovmojglwjwfabejpxg.supabase.co/storage/v1/object/public/aurum-assets/materials/${key}.png`
      })),
      ...['silverdawn','torrents-of-spring'].map(key => ({
        owner_type:'weapon', owner_id:key, asset_type:'artwork',
        storage_path:`weapons/${key}/artwork.webp`,
        public_url:`https://wbovmojglwjwfabejpxg.supabase.co/storage/v1/object/public/aurum-assets/weapons/${key}/artwork.webp`
      })),
      ...['nahida','furina','amber'].flatMap(key => [
        {
          owner_type:'character', owner_id:key, asset_type:'splash-art',
          storage_path:`characters/${key}/splash-art.webp`,
          public_url:`https://wbovmojglwjwfabejpxg.supabase.co/storage/v1/object/public/aurum-assets/characters/${key}/splash-art.webp`
        },
        ...(key==='amber'?[]:[{
          owner_type:'character', owner_id:key, asset_type:'namecard-background',
          storage_path:`characters/${key}/namecard-background.webp`,
          public_url:`https://wbovmojglwjwfabejpxg.supabase.co/storage/v1/object/public/aurum-assets/characters/${key}/namecard-background.webp`
        }])
      ]),
      ...['anemo', 'cryo', 'dendro', 'electro', 'geo', 'hydro', 'pyro'].map(key => ({
        owner_type: 'element',
        owner_id: key,
        asset_type: 'icon',
        storage_path: `elements/${key}.webp`,
        public_url: `https://wbovmojglwjwfabejpxg.supabase.co/storage/v1/object/public/aurum-assets/elements/${key}.webp`
      }))
    ];
    await page.route('https://wbovmojglwjwfabejpxg.supabase.co/storage/v1/object/public/aurum-assets/**', route => route.fulfill({
      status: 200,
      contentType: 'image/gif',
      body: Buffer.from('R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=', 'base64')
    }));
    await page.route('https://wbovmojglwjwfabejpxg.supabase.co/rest/v1/aa_assets**', async route => {
      const url = new URL(route.request().url());
      const ownerFilter = (url.searchParams.get('owner_type') || '').replace(/^eq\./, '');
      const filtered = ownerFilter
        ? registryFixtures.filter(asset => asset.owner_type === ownerFilter)
        : registryFixtures;
      const offset = Number(url.searchParams.get('offset')) || 0;
      const limit = Number(url.searchParams.get('limit')) || 500;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(filtered.slice(offset, offset + limit))
      });
    });
    await page.route('https://wbovmojglwjwfabejpxg.supabase.co/rest/v1/character_catalog**', route => route.fulfill({
      status:200,
      contentType:'application/json',
      body:JSON.stringify([{
        characters:[
          {key:'mitya',name:'Mitya',vision:'Electro',weapon:'Catalyst',rarity:5,nation:'Snezhnaya',img:{}},
          {key:'ayato',name:'Kamisato Ayato',vision:'Hydro',weapon:'Sword',rarity:5,nation:'Inazuma',img:{}}
        ],
        asset_catalog:{characters:{
          mitya:{splashArt:'assets/characters/mitya/splash-art.webp'},
          ayato:{splashArt:'assets/characters/ayato/splash-art.webp'}
        },materials:{},elements:{}},synced_at:'2026-12-17T00:00:00Z',character_count:2
      }])
    }));
    await page.route('https://genshin-api.deve.sh/weapons?details=true&sort=name&order=asc', route => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ weapons: [
        { key: 'amos-bow', name: "Amos' Bow", type: 'Bow', rarity: 5, img: {} },
        { key: 'favonius-sword', name: 'Favonius Sword', type: 'Sword', rarity: 4, img: {} },
        { key: 'staff-of-homa', name: 'Staff of Homa', type: 'Polearm', rarity: 5, img: {} }
      ] })
    }));
    await page.route('https://genshin-db-api.vercel.app/api/v5/weapons**', async route => {
      const query = new URL(route.request().url()).searchParams.get('query') || '';
      const names = { "Amos' Bow": 'Лук Амос', 'Staff of Homa': 'Посох Хомы', 'Favonius Sword': 'Меч Фавония' };
      const localizedName = names[query] || query;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ result: {
          name: localizedName,
          description: 'Русское описание оружия.',
          weaponText: 'Стрелковое',
          mainStatText: 'Сила атаки',
          effectName: 'Волевая стрела',
          story: 'История оружия.',
          r1: { description: 'Увеличивает урон на 12%.' },
          r2: { description: 'Увеличивает урон на 15%.' },
          r3: { description: 'Увеличивает урон на 18%.' },
          r4: { description: 'Увеличивает урон на 21%.' },
          r5: { description: 'Увеличивает урон на 24%.' }
        } })
      });
    });
    await page.route('https://genshin-db-api.vercel.app/api/v5/materials**', async route => {
      const query = new URL(route.request().url()).searchParams.get('query') || '';
      const names = {
        'Grain of Aerosiderite': 'Зерно чёрного сидерита',
        'Slime Condensate': 'Слизь слайма'
      };
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ result: { name: names[query] || query, rarity: 2 } })
      });
    });
    await page.route('https://genshin-api.deve.sh/weapons/amos-bow', route => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: 15502, key: 'amos-bow', name: "Amos' Bow", type: 'Bow', rarity: 5,
        description: 'An ancient bow.',
        sub_stat: 'ATK%', base_atk: 45.9,
        passive_name: "Strong-Willed", passive_desc: 'Increases normal attack damage.',
        passive_upgrades: [
          'R1 English effect', 'R2 English effect', 'R3 English effect', 'R4 English effect', 'R5 English effect'
        ],
        img: {},
        growth: { max_level: 90 },
        stats: {
          max_level: 90,
          sub_stat: { key: 'atk', name: 'ATK%', percent: true },
          levels: [{ level: 90, ascension: 6, atk: 608, sub_stat: 49.6 }]
        }
      })
    }));
    await page.route('https://genshin-api.deve.sh/planner/plan', route => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        targets: [{ type: 'weapon', key: 'amos-bow', name: "Amos' Bow", mora: 1131480 }],
        materials: [
          { key: 'grain-of-aerosiderite', name: 'Grain of Aerosiderite', category: 'weapon-ascension', rarity: 4, quantity: 6 },
          { key: 'slime-condensate', name: 'Slime Condensate', category: 'common', rarity: 1, quantity: 15 }
        ],
        mora: { leveling: 0, ascension: 225000, crafting: 0, total: 1131480 },
        exp: { weapon: 9064450 },
        crafting: []
      })
    }));
    await page.route('https://genshin-api.deve.sh/characters?weapon=Bow&details=true&sort=name&order=asc', route => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ characters: [
        { key: 'amber', name: 'Amber', vision: 'Pyro', weapon: 'Bow', rarity: 4, img: {} },
        { key: 'ganyu', name: 'Ganyu', vision: 'Cryo', weapon: 'Bow', rarity: 5, img: {} },
        { key: 'ororon', name: 'Ororon', vision: 'Electro', weapon: 'Bow', rarity: 5, img: {} },
        { key: 'sethos', name: 'Sethos', vision: 'Electro', weapon: 'Bow', rarity: 4, img: {} }
      ] })
    }));
    await page.route('https://genshin-api.deve.sh/characters?weapon=Claymore&details=true&sort=name&order=asc', route => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ characters: [
        { key: 'noelle', name: 'Noelle', vision: 'Geo', weapon: 'Claymore', rarity: 4, img: {} },
        { key: 'beidou', name: 'Beidou', vision: 'Electro', weapon: 'Claymore', rarity: 4, img: {} },
        { key: 'sayu', name: 'Sayu', vision: 'Anemo', weapon: 'Claymore', rarity: 4, img: {} }
      ] })
    }));
    await page.route('https://genshin-api.deve.sh/weapons/silverdawn', route => route.fulfill({
      status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Not found' })
    }));
    await page.route('https://genshin-api.deve.sh/weapons/torrents-of-spring', route => route.fulfill({
      status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Not found' })
    }));
    await page.locator('.mobile-menu-toggle').click();
    await page.locator('.mobile-menu-panel .site-nav-link[href="weapons.html"]').click();
    await page.waitForFunction(() => location.pathname.endsWith('/weapons.html'));
    await page.waitForSelector('#weapons-grid .weapon-card', { timeout: 10000 });
    const weaponsPageValid = await page.evaluate(() =>
      document.body.dataset.page === 'weapons' &&
      document.querySelector('.weapons-shell h1')?.textContent.trim() === 'Оружие Тейвата' &&
      document.querySelectorAll('#weapons-grid .weapon-card').length === 5 &&
      document.querySelector('#weapon-type-filter') &&
      document.querySelector('.weapons-intro-copy')?.textContent.includes('характеристики на 90 уровне') &&
      !document.querySelector('.settings-panel')
    );
    await page.waitForFunction(() => [...document.querySelectorAll('#weapons-grid .weapon-card-title')].some(node => node.textContent.trim() === 'Посох Хомы'), null, { timeout: 10000 });
    await page.locator('#weapon-search').fill('Staff');
    const weaponSearchValid = await page.locator('#weapons-grid .weapon-card').count() === 1 &&
      await page.locator('#weapons-grid .weapon-card h2').first().textContent() === 'Посох Хомы';
    await page.locator('#weapon-search').fill('');
    await page.selectOption('#weapon-type-filter', 'Bow');
    await page.waitForFunction(() => [...document.querySelectorAll('#weapons-grid .weapon-card-title')].some(node => node.textContent.trim() === 'Серебряный рассвет'), null, { timeout: 10000 });
    const weaponTypeFilterValid = await page.locator('#weapons-grid .weapon-card').count() === 2 &&
      [...await page.locator('#weapons-grid .weapon-card h2').allTextContents()].includes('Лук Амос') &&
      [...await page.locator('#weapons-grid .weapon-card h2').allTextContents()].includes('Серебряный рассвет');

    await page.locator('#weapons-grid a.weapon-card-link[href*="amos-bow"]').click();
    await page.waitForFunction(() => location.pathname.endsWith('/weapon.html'));
    await page.waitForFunction(() => document.querySelector('#weapon-detail-content')?.hidden === false, null, { timeout: 10000 });
    await page.waitForFunction(() => document.querySelector('#weapon-detail-name')?.textContent.trim() === 'Лук Амос', null, { timeout: 10000 });
    await page.waitForFunction(() =>
      document.querySelectorAll('#weapon-materials-grid .weapon-material-card').length >= 2 &&
      document.querySelector('#weapon-detail-mora')?.textContent.replace(/[^0-9]/g, '') === '1131480'
    , null, { timeout: 10000 });
    await page.waitForFunction(() => document.querySelectorAll('#weapon-compatible-grid .weapon-character-card').length >= 4, null, { timeout: 10000 });
    const compatibleCardsLoaded = await page.locator('#weapon-compatible-grid .weapon-character-card').count() >= 4;
    const weaponDetailValid = await page.evaluate(() =>
      document.body.dataset.page === 'weapon' &&
      document.querySelector('#weapon-detail-name')?.textContent.trim() === 'Лук Амос' &&
      document.querySelector('#weapon-detail-passive-name')?.textContent.trim() === 'Волевая стрела' &&
      document.querySelector('#weapon-detail-atk')?.textContent === '608' &&
      document.querySelector('#weapon-detail-mora')?.textContent.replace(/[^0-9]/g, '') === '1131480' &&
      document.querySelectorAll('#weapon-materials-grid .weapon-material-card').length === 2 &&
      document.querySelectorAll('#weapon-compatible-grid .weapon-character-card').length >= 4 &&
      [...document.querySelectorAll('#weapon-compatible-grid .weapon-character-info b')].slice(0,3).map(node => node.textContent).join('|') === 'Оророн|Гань Юй|Сетос'
    );
    await page.selectOption('#weapon-refinement', '1');
    const refinementValid = await page.locator('#weapon-detail-passive-description').textContent() === 'Увеличивает урон на 15%.';

    await page.locator('.weapon-back-link').click();
    await page.waitForFunction(() => location.pathname.endsWith('/weapons.html'));
    await page.locator('#weapons-grid a.weapon-card-link[href*="silverdawn"]').click();
    await page.waitForFunction(() => document.querySelector('#weapon-detail-content')?.hidden === false, null, { timeout: 10000 });
    await page.waitForFunction(() => document.querySelector('#weapon-detail-name')?.textContent.trim() === 'Серебряный рассвет', null, { timeout: 10000 });
    await page.waitForFunction(() =>
      document.querySelectorAll('#weapon-materials-grid .weapon-material-card').length === 11 &&
      document.querySelector('#weapon-detail-mora')?.textContent.replace(/[^0-9]/g, '') === '1131445'
    , null, { timeout: 10000 });
    await page.waitForFunction(() => document.querySelector('#weapon-compatible-grid .weapon-character-info b')?.textContent === 'Анастасия (Царица)', null, { timeout: 10000 });
    const silverdawnDetailValid = await page.evaluate(() =>
      document.querySelector('#weapon-detail-atk')?.textContent === '674' &&
      document.querySelector('#weapon-detail-substat')?.textContent === '44,1%' &&
      document.querySelector('#weapon-detail-mora')?.textContent.replace(/[^0-9]/g, '') === '1131445' &&
      document.querySelectorAll('#weapon-materials-grid .weapon-material-card').length === 11 &&
      [...document.querySelectorAll('#weapon-materials-grid .weapon-material-card img')].length === 11 &&
      document.querySelector('#weapon-detail-image')?.src.includes('/weapons/silverdawn/artwork.webp') &&
      document.querySelector('#weapon-signature-name')?.textContent === 'Анастасия (Царица)' &&
      document.querySelector('#weapon-signature-image')?.src.endsWith('tsaritsa-icon.png') &&
      document.querySelector('#weapon-compatible-grid .weapon-character-info b')?.textContent === 'Анастасия (Царица)'
    );
    await page.locator('.weapon-back-link').click();
    await page.waitForFunction(() => location.pathname.endsWith('/weapons.html'));
    await page.locator('#weapons-grid a.weapon-card-link[href*="torrents-of-spring"]').click();
    await page.waitForFunction(() => document.querySelector('#weapon-detail-content')?.hidden === false, null, { timeout: 10000 });
    await page.waitForFunction(() => document.querySelector('#weapon-detail-name')?.textContent.trim() === 'Весенние потоки', null, { timeout: 10000 });
    await page.waitForFunction(() =>
      document.querySelectorAll('#weapon-materials-grid .weapon-material-card').length === 11 &&
      document.querySelector('#weapon-detail-mora')?.textContent.replace(/[^0-9]/g, '') === '1131445'
    , null, { timeout: 10000 });
    await page.waitForFunction(() => document.querySelector('#weapon-compatible-grid .weapon-character-info b')?.textContent === 'Даника', null, { timeout: 10000 });
    const torrentsDetailValid = await page.evaluate(() =>
      document.querySelector('#weapon-detail-atk')?.textContent === '741' &&
      document.querySelector('#weapon-detail-substat')?.textContent === '16,5%' &&
      document.querySelector('#weapon-detail-mora')?.textContent.replace(/[^0-9]/g, '') === '1131445' &&
      document.querySelectorAll('#weapon-materials-grid .weapon-material-card').length === 11 &&
      [...document.querySelectorAll('#weapon-materials-grid .weapon-material-card img')].length === 11 &&
      document.querySelector('#weapon-detail-image')?.src.includes('/weapons/torrents-of-spring/artwork.webp') &&
      document.querySelector('#weapon-signature-name')?.textContent === 'Даника' &&
      document.querySelector('#weapon-signature-image')?.src.endsWith('danica-icon.webp') &&
      document.querySelector('#weapon-compatible-grid .weapon-character-info b')?.textContent === 'Даника'
    );

    await page.locator('.mobile-menu-toggle').click();
    await page.locator('.mobile-menu-panel .site-nav-link[href="card.html"]').click();
    await page.waitForFunction(() => location.pathname.endsWith('/card.html'));
    await page.waitForSelector('.settings-panel');
    if (!weaponsPageValid) failures.push(`[${width}px] Weapons page smoke test failed`);
    if (!weaponSearchValid) failures.push(`[${width}px] Weapon name search failed`);
    if (!weaponTypeFilterValid) failures.push(`[${width}px] Weapon type filter failed`);
    if (!weaponDetailValid) failures.push(`[${width}px] Weapon detail page did not render stats, materials, translations or compatible characters`);
    if (!refinementValid) failures.push(`[${width}px] Weapon refinement selector did not update passive text`);
    if (!silverdawnDetailValid) failures.push(`[${width}px] Silverdawn beta weapon detail or GachaBase materials did not render`);
    if (!torrentsDetailValid) failures.push(`[${width}px] Torrents of Spring beta weapon detail or GachaBase materials did not render`);
    await page.waitForFunction(() => {
      const values = [...document.querySelectorAll('#character-select option')].map(option => option.value);
      return ['anastasya', 'danica', 'qingping', 'pingmo', 'mitya', 'ayato'].every(key => values.includes(key));
    }, null, { timeout: 15000 });
    const targetCharactersPresent = await page.evaluate(() => {
      const values = [...document.querySelectorAll('#character-select option')].map(option => option.value);
      return ['anastasya', 'danica', 'qingping', 'pingmo', 'mitya', 'ayato'].every(key => values.includes(key));
    });

    const pdfCardActionRemoved = await page.evaluate(() => !document.querySelector('#print-button'));
    if (!pdfCardActionRemoved) failures.push(`[${width}px] Character card still exposes a PDF/print action`);
    const redundantCardSettingsRemoved = await page.evaluate(() =>
      !document.querySelector('#character-name') &&
      !document.querySelector('#rarity') &&
      !document.querySelector('.watermark-lock') &&
      !document.querySelector('#poster-base-stats') &&
      Boolean(document.querySelector('#poster-watermark')) &&
      Boolean(document.querySelector('#character-element-filter'))
    );
    await page.selectOption('#character-element-filter', 'Hydro');
    const elementFilterValid = await page.evaluate(() => {
      const values = [...document.querySelectorAll('#character-select option')].map(option => option.value);
      return values.includes('ayato') && !values.includes('mitya');
    });
    await page.selectOption('#character-element-filter', 'all');
    if (!redundantCardSettingsRemoved) failures.push(`[${width}px] Redundant character settings or base stats are still present`);
    if (!elementFilterValid) failures.push(`[${width}px] Element filter did not reduce the character list`);

    const travelerOptions = await page.locator('#character-select option').evaluateAll(options => ({
      unifiedCount: options.filter(option => option.value === 'traveler').length,
      splitCount: options.filter(option => /^(aether|lumine)-/.test(option.value)).length
    }));

    const travelerPlannerTargets = new Set();
    // Simulate a secondary API returning the wrong character metadata for these keys.
    // The catalog must remain authoritative for names, elements, weapons and planner IDs.
    const mismatchedCharacterDetails = {
      mitya: { name: 'Kamisato Ayato', apiName: 'Kamisato Ayato', vision: 'Hydro', weapon: 'Sword', rarity: 5, nation: 'Inazuma' },
      ayato: { name: 'Mitya', apiName: 'Mitya', vision: 'Electro', weapon: 'Catalyst', rarity: 5, nation: 'Snezhnaya' }
    };
    for (const [key, details] of Object.entries(mismatchedCharacterDetails)) {
      await page.route(`https://genshin-api.deve.sh/characters/${key}`, route => route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(details)
      }));
    }
    for (const [key, vision] of [['aether-anemo', 'Anemo'], ['lumine-cryo', 'Cryo']]) {
      await page.route(`https://genshin-api.deve.sh/characters/${key}`, route => route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ name: 'Traveler', vision, weapon: 'Sword', rarity: 5 })
      }));
    }
    await page.route('https://genshin-api.deve.sh/planner/plan', async route => {
      const payload = route.request().postDataJSON();
      travelerPlannerTargets.add(payload?.targets?.[0]?.name || null);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          targets: [{ name: 'lumine-cryo' }],
          materials: [],
          mora: { total: 0 },
          exp: { character: 0 },
          crafting: []
        })
      });
    });

    await page.selectOption('#character-select', 'traveler');
    await page.waitForSelector('#traveler-dialog[open]');
    const travelerDialogOpened = await page.locator('#traveler-dialog').evaluate(dialog => dialog.open);
    await page.locator('[data-traveler-side="aether"]').click();
    await page.locator('[data-traveler-element="Anemo"]').click();
    await page.locator('#traveler-confirm').click();
    await page.waitForFunction(() =>
      document.querySelector('#poster-character-name')?.textContent === 'ИТЕР' &&
      document.querySelector('#character-select')?.value === 'traveler' &&
      !document.querySelector('#traveler-dialog')?.open
    );
    await page.locator('#generate-button').click();
    await page.waitForFunction(() => document.querySelector('#status-message')?.classList.contains('success'), null, { timeout: 10000 });

    await page.locator('#traveler-change').click();
    await page.waitForSelector('#traveler-dialog[open]');
    await page.locator('[data-traveler-side="lumine"]').click();
    await page.locator('[data-traveler-element="Cryo"]').click();
    await page.locator('#traveler-confirm').click();
    await page.waitForFunction(() =>
      document.querySelector('#poster-character-name')?.textContent === 'ЛЮМИН' &&
      document.querySelector('#character-select')?.value === 'traveler' &&
      !document.querySelector('#traveler-dialog')?.open
    );
    await page.locator('#generate-button').click();
    await page.waitForFunction(() => document.querySelector('#status-message')?.classList.contains('success'), null, { timeout: 10000 });
    const travelerPlannerKeyValid = travelerPlannerTargets.has('aether-anemo') && travelerPlannerTargets.has('lumine-cryo') && travelerPlannerTargets.size === 2;
    await page.selectOption('#language-select', 'en');
    const calculateButtonEnglish = await page.locator('#generate-button').innerText();
    await page.selectOption('#language-select', 'ru');
    const calculateButtonRussian = await page.locator('#generate-button').innerText();
    const calculateButtonLanguageValid = calculateButtonEnglish.includes('Calculate materials') && calculateButtonRussian.includes('Рассчитать материалы');

    await page.locator('#traveler-change').click();
    await page.waitForSelector('#traveler-dialog[open]');
    const travelerDialogResponsive = await page.locator('#traveler-dialog').evaluate(dialog => {
      const bounds = dialog.getBoundingClientRect();
      const buttons = [...dialog.querySelectorAll('button')].map(button => button.getBoundingClientRect());
      return bounds.left >= -1 && bounds.right <= window.innerWidth + 1 &&
        buttons.every(rect => rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1);
    });
    await page.locator('[data-traveler-close]').first().click();
    await page.selectOption('#character-select', 'mitya');
    await page.waitForFunction(() =>
      document.querySelector('#poster-character-name')?.textContent === 'МИТЯ' &&
      document.querySelector('#character-meta .element-chip b')?.textContent === 'ЭЛЕКТРО' &&
      document.querySelector('#character-meta .weapon-chip')?.textContent === 'КАТАЛИЗАТОР' &&
      document.querySelector('#poster-character-image')?.src.includes('/characters/mitya/splash-art.webp')
    , null, { timeout: 10000 });
    const mityaIdentityValid = await page.evaluate(() =>
      document.querySelector('#poster-character-name')?.textContent === 'МИТЯ' &&
      document.querySelector('#character-meta .element-chip b')?.textContent === 'ЭЛЕКТРО' &&
      document.querySelector('#character-meta .weapon-chip')?.textContent === 'КАТАЛИЗАТОР' &&
      document.querySelector('#poster-character-image')?.src.includes('/characters/mitya/splash-art.webp')
    );
    await page.selectOption('#character-select', 'ayato');
    await page.waitForFunction(() =>
      document.querySelector('#poster-character-name')?.textContent === 'АЯТО' &&
      document.querySelector('#character-meta .element-chip b')?.textContent === 'ГИДРО' &&
      document.querySelector('#character-meta .weapon-chip')?.textContent === 'ОДНОРУЧНЫЙ МЕЧ' &&
      document.querySelector('#poster-character-image')?.src.includes('/characters/ayato/splash-art.webp')
    , null, { timeout: 10000 });
    const ayatoIdentityValid = await page.evaluate(() =>
      document.querySelector('#poster-character-name')?.textContent === 'АЯТО' &&
      document.querySelector('#character-meta .element-chip b')?.textContent === 'ГИДРО' &&
      document.querySelector('#character-meta .weapon-chip')?.textContent === 'ОДНОРУЧНЫЙ МЕЧ' &&
      document.querySelector('#poster-character-image')?.src.includes('/characters/ayato/splash-art.webp')
    );
    await page.locator('#poster-zoom-in').click();
    const zoomInValue = await page.locator('#poster').evaluate(poster => poster.style.zoom);
    await page.locator('#poster-zoom-out').click();
    const zoomOutValue = await page.locator('#poster').evaluate(poster => poster.style.zoom);
    const previewZoomValid = zoomInValue === '1.1' && zoomOutValue === '1';
    await page.selectOption('#character-select', 'nahida');
    await page.waitForFunction(() => {
      const icon = document.querySelector('.element-chip-icon');
      const portrait = document.querySelector('#poster-character-image');
      return Boolean(icon?.complete && icon.naturalWidth > 0 && icon.src.includes('/elements/'))
        && Boolean(portrait?.complete && portrait.naturalWidth > 0 && portrait.style.width && portrait.style.height);
    }, null, { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(250);

    const imageFixtureBase64 = await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 96; canvas.height = 96;
      const context = canvas.getContext('2d');
      context.fillStyle = '#d7bd85'; context.fillRect(0, 0, 96, 96);
      context.fillStyle = '#18243c'; context.fillRect(24, 24, 48, 48);
      return canvas.toDataURL('image/png').split(',')[1];
    });
    const imageFixture = Buffer.from(imageFixtureBase64, 'base64');
    await page.locator('#character-image-file').setInputFiles({
      name: 'custom-portrait.png', mimeType: 'image/png', buffer: imageFixture
    });
    await page.waitForFunction(() => {
      const image = document.querySelector('#poster-character-image');
      return Boolean(image && !image.hidden && image.complete && image.naturalWidth > 0 &&
        image.src.startsWith('data:image/webp;base64,'));
    }, null, { timeout: 10000 });
    const uploadedPortraitValid = await page.evaluate(() =>
      document.querySelector('#poster-character-image')?.src.startsWith('data:image/webp;base64,') &&
      document.querySelector('#character-image-file-name')?.textContent.includes('custom-portrait.png') &&
      !document.querySelector('#character-image-remove')?.hidden
    );

    await page.locator('#background-image-file').setInputFiles({
      name: 'custom-background.png', mimeType: 'image/png', buffer: imageFixture
    });
    await page.waitForFunction(() =>
      document.querySelector('#poster')?.style.backgroundImage.includes('data:image/webp;base64,')
    , null, { timeout: 10000 });
    const uploadedBackgroundValid = await page.evaluate(() =>
      document.querySelector('#poster')?.style.backgroundImage.includes('data:image/webp;base64,') &&
      document.querySelector('#background-image-file-name')?.textContent.includes('custom-background.png')
    );

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(
      document.querySelector('#character-select option[value="nahida"]') &&
      document.querySelector('#character-select option[value="furina"]')
    ), null, { timeout: 15000 });

    // Force a new selection token after reload so the async IndexedDB hydration
    // for the restored character is deterministic (the initial option may already
    // be "nahida", in which case selectOption would not fire a change event).
    await page.selectOption('#character-select', 'furina');
    await page.waitForFunction(() => document.querySelector('#character-select')?.value === 'furina');
    await page.selectOption('#character-select', 'nahida');
    await page.waitForFunction(() =>
      document.querySelector('#character-select')?.value === 'nahida' &&
      document.querySelector('#character-image-file-name')?.textContent.includes('custom-portrait.png') &&
      document.querySelector('#background-image-file-name')?.textContent.includes('custom-background.png') &&
      !document.querySelector('#character-image-remove')?.hidden &&
      !document.querySelector('#background-image-remove')?.hidden &&
      document.querySelector('#poster-character-image')?.src.startsWith('data:image/webp;base64,') &&
      !document.querySelector('#poster-character-image')?.hidden &&
      document.querySelector('#poster')?.style.backgroundImage.includes('data:image/webp;base64,')
    , null, { timeout: 15000 });

    const localImagesRestoreState = await page.evaluate(() => ({
      portraitRestored: document.querySelector('#poster-character-image')?.src.startsWith('data:image/webp;base64,') &&
        document.querySelector('#character-image-file-name')?.textContent.includes('custom-portrait.png') &&
        !document.querySelector('#character-image-remove')?.hidden,
      backgroundRestored: document.querySelector('#poster')?.style.backgroundImage.includes('data:image/webp;base64,') &&
        document.querySelector('#background-image-file-name')?.textContent.includes('custom-background.png') &&
        !document.querySelector('#background-image-remove')?.hidden
    }));
    const localImagesRestoreValid = Boolean(
      localImagesRestoreState.portraitRestored && localImagesRestoreState.backgroundRestored
    );

    await page.waitForFunction(() => {
      const icon = document.querySelector('.element-chip-icon');
      return Boolean(icon && icon.complete && icon.naturalWidth > 0 && icon.src.includes('/elements/'));
    }, null, { timeout: 10000 });

    const registryAudit = width === 360 ? await page.evaluate(async () => {
      const rows = await window.GenshinSupabase.getRegisteredAssets();
      return {
        total: rows.length,
        materialIcons: rows.filter(row => row.owner_type === 'material' && row.asset_type === 'icon').length,
        elementIcons: rows.filter(row => row.owner_type === 'element' && row.asset_type === 'icon').length,
        uniqueMaterialIds: new Set(rows.filter(row => row.owner_type === 'material' && row.asset_type === 'icon').map(row => row.owner_id)).size
      };
    }) : null;

    const result = await page.evaluate(() => {
      const viewportWidth = document.documentElement.clientWidth;
      const rect = selector => {
        const node = document.querySelector(selector);
        if (!node) return null;
        const r = node.getBoundingClientRect();
        return { left:r.left, right:r.right, width:r.width, height:r.height };
      };
      const image = document.querySelector('#poster-character-image');
      const style = image ? getComputedStyle(image) : null;
      const elementIcon = document.querySelector('.element-chip-icon');
      const iconStyle = elementIcon ? getComputedStyle(elementIcon) : null;
      const panels = ['.settings-panel', '.preview-column', '#poster'];
      const panelRects = Object.fromEntries(panels.map(selector => [selector, rect(selector)]));
      const controls = [...document.querySelectorAll('.settings-panel input, .settings-panel select, .settings-panel button, .toolbar-actions button')];
      const outOfBoundsControls = controls
        .map(node => {
          const r = node.getBoundingClientRect();
          return { tag:node.tagName, id:node.id || '', left:r.left, right:r.right };
        })
        .filter(item => item.left < -1 || item.right > viewportWidth + 1);
      const outOfBoundsPanels = Object.entries(panelRects)
        .filter(([, r]) => r && (r.left < -1 || r.right > viewportWidth + 1))
        .map(([selector, r]) => ({ selector, left:r.left, right:r.right }));
      return {
        viewportWidth,
        cardPageLoaded:location.pathname.endsWith('/card.html'),
        documentScrollWidth:document.documentElement.scrollWidth,
        bodyScrollWidth:document.body.scrollWidth,
        panelRects,
        outOfBoundsPanels,
        outOfBoundsControls,
        accentControlPresent:Boolean(document.querySelector('#accent-color')),
        elementPanelPresent:Boolean(document.querySelector('#element-panel')),
        stepsPanelPresent:Boolean(document.querySelector('#steps-section')),
        fanPlannerText:document.body.innerText.includes('ФАНАТСКИЙ ПЛАНИРОВЩИК'),
        portraitObjectFit:style?.objectFit || null,
        portraitPosition:style?.position || null,
        portraitWidth: image?.style.width || null,
        portraitHeight: image?.style.height || null,
        elementIcon:{ present:Boolean(elementIcon), src:elementIcon?.getAttribute('src') || null, loaded:Boolean(elementIcon?.complete && elementIcon.naturalWidth > 0), width:iconStyle?.width || null }
      };
    });

    const ok =
      homePageValid &&
      result.cardPageLoaded &&
      targetCharactersPresent &&
      calculateButtonLanguageValid &&
      mityaIdentityValid &&
      ayatoIdentityValid &&
      previewZoomValid &&
      uploadedPortraitValid &&
      uploadedBackgroundValid &&
      localImagesRestoreValid &&
      travelerOptions.unifiedCount === 1 &&
      travelerOptions.splitCount === 0 &&
      travelerDialogOpened &&
      travelerPlannerKeyValid &&
      travelerDialogResponsive &&
      result.documentScrollWidth <= width + 1 &&
      result.bodyScrollWidth <= width + 1 &&
      !result.outOfBoundsControls.length &&
      !result.outOfBoundsPanels.length &&
      !result.accentControlPresent &&
      !result.elementPanelPresent &&
      !result.stepsPanelPresent &&
      !result.fanPlannerText &&
      result.portraitPosition === 'absolute' &&
      Boolean(result.portraitWidth && result.portraitHeight) &&
      result.elementIcon.present &&
      result.elementIcon.loaded &&
      result.elementIcon.src.includes('/elements/');

    await page.screenshot({ path:`artifacts/mobile-${width}.png`, fullPage:true });

    const recentCharacterFixtures = [
      {key:'nahida',name:'Nahida',nameRu:'Нахида',vision:'Dendro',weapon:'Catalyst',rarity:5,img:{}},
      {key:'furina',name:'Furina',nameRu:'Фурина',vision:'Hydro',weapon:'Sword',rarity:5,img:{}},
      {key:'amber',name:'Amber',nameRu:'Эмбер',vision:'Pyro',weapon:'Bow',rarity:4,img:{}}
    ];
    await page.route('https://wbovmojglwjwfabejpxg.supabase.co/rest/v1/character_catalog**', route => route.fulfill({
      status:200, contentType:'application/json', body:JSON.stringify([{characters:recentCharacterFixtures,asset_catalog:{}}])
    }));
    await page.route('https://genshin-api.deve.sh/characters?details=true&sort=name&order=asc', route => route.fulfill({
      status:200, contentType:'application/json', body:JSON.stringify({characters:recentCharacterFixtures})
    }));
    await page.route('https://genshin.jmp.blue/characters/all?lang=en', route => route.fulfill({
      status:200, contentType:'application/json', body:JSON.stringify([])
    }));
    await page.evaluate(() => localStorage.setItem('aurumascend-character-recent', JSON.stringify([
      {key:'nahida',viewedAt:new Date().toISOString()},
      {key:'furina',viewedAt:new Date().toISOString()}
    ])));
    await page.goto(`http://127.0.0.1:${port}/characters.html`, { waitUntil:'domcontentloaded' });
    await page.waitForFunction(() =>
      !document.querySelector('#recently-viewed-characters')?.hidden &&
      document.querySelectorAll('#recent-characters .directory-recent-card').length === 2 &&
      document.querySelectorAll('#characters-grid .directory-character-card').length === 3
    , null, { timeout:15000 });
    const recentHistoryValid = await page.locator('#recent-characters .directory-recent-card').count() === 2;
    const splashComposition = await page.locator('#characters-grid .directory-character-art').evaluateAll(nodes =>
      nodes.map(node => ({
        key:(node.closest('a')?.getAttribute('href')||'').split('name=')[1]||'',
        element:node.dataset.element,
        hasNamecard:node.classList.contains('has-namecard-background'),
        background:node.querySelector('.directory-character-background')?.getAttribute('src') || '',
        atmosphere:node.querySelector('.directory-character-atmosphere')?.getAttribute('src') || '',
        splash:node.querySelector('.directory-character-splash')?.getAttribute('src') || '',
        foregroundFit:getComputedStyle(node.querySelector('.directory-character-splash')).objectFit
      }))
    );
    const nahidaSplash = splashComposition.find(item=>item.key==='nahida');
    const amberSplash = splashComposition.find(item=>item.key==='amber');
    const namecardCompositionValid =
      nahidaSplash?.hasNamecard &&
      nahidaSplash?.background.includes('/characters/nahida/namecard-background.webp') &&
      nahidaSplash?.atmosphere.includes('/characters/nahida/splash-art.webp') &&
      nahidaSplash?.splash.includes('/characters/nahida/splash-art.webp') &&
      nahidaSplash?.foregroundFit === 'contain' &&
      amberSplash?.hasNamecard === false &&
      amberSplash?.atmosphere.includes('/characters/amber/splash-art.webp') &&
      amberSplash?.splash.includes('/characters/amber/splash-art.webp');
    await page.locator('#clear-recent-characters').click();
    await page.waitForFunction(() => document.querySelector('#recently-viewed-characters')?.hidden === true);
    const recentHistoryClearValid = await page.evaluate(() => localStorage.getItem('aurumascend-character-recent') === null);

    console.log(JSON.stringify({ width, ok, recentHistoryValid, recentHistoryClearValid, namecardCompositionValid, splashComposition, registryAudit, homePageValid, uploadedPortraitValid, uploadedBackgroundValid, localImagesRestoreValid, targetCharactersPresent, travelerOptions, travelerDialogOpened, travelerPlannerTargets: [...travelerPlannerTargets], travelerPlannerKeyValid, travelerDialogResponsive, ...result }));
    if (!ok) failures.push(`[${width}px] mobile layout assertions failed`);
    if (!recentHistoryValid || !recentHistoryClearValid) failures.push(`[${width}px] recently viewed character history failed`);
    if (!namecardCompositionValid) failures.push(`[${width}px] character splash background composition failed`);
    if (width === 360 && (!registryAudit || registryAudit.total < 1100 || registryAudit.materialIcons < 900 || registryAudit.elementIcons !== 7 || registryAudit.uniqueMaterialIds < 900)) {
      failures.push('[asset registry] paginated Supabase asset catalog is incomplete');
    }
    await page.close();
  }
} finally {
  await browser.close();
  await new Promise(resolveClose => server.close(resolveClose));
}

if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
} else {
  console.log('Mobile layout checks passed at 360, 390 and 414 px.');
}
