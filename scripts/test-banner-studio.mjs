import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = async path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const readJson = async path => JSON.parse(await read(path));
const [page, script, styles, referenceStyles, nav, serviceWorker, ru, en, banners] = await Promise.all([
  read('banner-studio.html'),
  read('js/banner-studio.js'),
  read('css/banner-studio.css'),
  read('css/banner-studio-reference.css'),
  read('js/site-nav.js'),
  read('service-worker.js'),
  readJson('i18n/ru.json'),
  readJson('i18n/en.json'),
  read('banners.html')
]);

assert.match(page, /<body data-page="banner-studio">/);
assert.match(page, /data-frame-style="elemental"/);
assert.ok(script.includes("frameStyle:'reference'"), 'The reference frame must be the default frame style.');
assert.ok(script.includes('frameStyleVersion:3'), 'The frame-style migration must preserve future user selections.');
assert.match(page, /js\/supabase-config\.js/);
assert.match(page, /js\/supabase-client\.js/);
assert.match(page, /js\/data\.js/);
assert.match(page, /js\/i18n\.js/);
assert.match(page, /js\/banner-studio\.js/);
assert.match(page, /js\/site-i18n\.js/);
assert.match(page, /js\/site-nav\.js/);
assert.equal((page.match(/data-slot="[0-3]"/g) || []).length, 4,
  'The page must always contain exactly four banner slots.');
assert.equal((page.match(/class="banner-studio-frame"/g) || []).length, 4,
  'The page must always render exactly four decorative frames.');
assert.ok(page.indexOf('ui.bannerStudioFirstHalf') < page.indexOf('data-slot="0"'));
assert.ok(page.indexOf('ui.bannerStudioSecondHalf') < page.indexOf('data-slot="2"'));
for (const value of ['ornate','minimal','crystal','elemental','midnight','dawn','aurora']) {
  assert.ok(page.includes('value="' + value + '"'), 'Missing visual variant: ' + value);
}
assert.match(page, /banner-studio-export/);
assert.match(page, /banner-character-picker/);
assert.ok(!nav.includes("href:'banner-studio.html'"), 'Banner Studio must not appear in shared navigation.');
assert.ok(!banners.includes('banner-studio-promo'), 'The prominent Banner Studio promotion must stay removed.');
assert.match(banners, /<a class="banner-studio-secret-link" href="banner-studio\.html">Фанатский инструмент<\/a>/);
assert.match(page, /<meta name="robots" content="noindex, nofollow">/);

for (const key of [
  'bannerStudioTitle','bannerStudioIntro','bannerStudioFirstHalf','bannerStudioSecondHalf',
  'bannerStudioChooseCharacter','bannerStudioExport','bannerStudioSourceSupabase',
  'bannerStudioExportSuccess','bannerStudioCta','bannerStudioPosition','bannerStudioFrameCrystal','bannerStudioFrameElemental'
]) {
  assert.ok(ru.ui[key], 'Missing Russian Banner Studio translation: ' + key);
  assert.ok(en.ui[key], 'Missing English Banner Studio translation: ' + key);
}

assert.ok(script.includes('client.getCharacterCatalog()'),
  'The character roster must come from the existing Supabase character catalog.');
assert.ok(script.includes("client.getRegisteredAssets('character')"),
  'The builder must reuse registered character artwork from Supabase.');
assert.ok(script.includes("client.getMaterialCatalog()"), 'Frame decoration names must be read from the Supabase material catalog.');
assert.ok(script.includes("client.getRegisteredAssets('material')"), 'Frame decoration icons must be read from registered material assets.');
assert.ok(script.includes("client.getRegisteredAssets('element')"), 'Element icons must be read from registered element assets.');
assert.ok(script.includes('positionY'), 'Vertical character positioning must be supported.');
assert.ok(script.includes('Math.min(2.4'), 'Character zoom must extend to 240%.');
assert.match(page, /data-position-y-slot="0"/);
assert.match(page, /value="52" data-position-y-slot="0"/);
assert.match(page, /max="240"[^>]*data-scale-slot="0"/);
assert.match(page, /id="banner-decoration-style"/);
assert.equal((page.match(/data-frame-materials/g)||[]).length,4);
assert.match(page, /id="banner-composition-format"/);
assert.equal((page.match(/data-slot-element-icon-wrap/g)||[]).length,4);
assert.equal((page.match(/data-slot-elemental-mark/g)||[]).length,4);
assert.equal((page.match(/data-slot-elemental-icon/g)||[]).length,4);
assert.ok(page.includes('data-i18n="ui.bannerStudioFormatTelegram"'));
assert.match(styles, /aspect-ratio: 3 \/ 5/);
assert.match(referenceStyles, /aspect-ratio: 3 \/ 5/);
assert.match(styles, /background-size:100% 100%/);
assert.match(styles, /banner-studio-material-token/);
assert.ok(script.includes('drawMaterialArt'));
assert.ok(!script.includes('drawMaterialToken'));
assert.match(page, /id="banner-material-picker"/);
assert.equal((page.match(/data-choose-materials="/g)||[]).length,4);
assert.ok(script.includes('decorationIds'));
assert.ok(script.includes('onMaterialPickerClick'));
assert.ok(script.includes('positionMode:\'center\''));
assert.ok(script.includes('function artworkBounds(image)'), 'The app retains an image-bounds diagnostic helper.');
assert.ok(script.includes('function artworkFit(image,box,slot)'), 'Each source must be proportionally fitted to the available frame.');
assert.ok(script.includes('registered.portrait,registered.image'), 'Transparent character portraits must be preferred to cropped splash art.');
assert.ok(script.includes('artworkFitVersion:3'), 'Old user zoom and position settings must migrate to full-source contain fit.');
assert.ok(script.includes('Use the entire decoded source image'), 'The fitting algorithm must preserve the complete original image.');
assert.ok(script.includes('groupCenter(first)'), 'Half labels must be centered from actual first-half card positions.');
assert.ok(script.includes('groupCenter(second)'), 'Half labels must be centered from actual second-half card positions.');
assert.ok(!script.includes('205 + (615*2+110)/2'), 'Obsolete hard-coded phase heading coordinates must not return.');
assert.ok(script.includes('function resolveArtworkCandidates(character)'), 'The image loader must retain alternate art assets.');
assert.ok(script.includes('await loadCharacterCanvasImage(character)'), 'PNG export must retry alternate character art.');
assert.ok(script.includes('const nextIndex = candidateIndex + 1'), 'The live preview must retry alternate character art.');
assert.ok(!script.includes("image.crossOrigin = 'anonymous'"), 'The live preview must not require CORS merely to display artwork.');
assert.ok(script.includes('const scale = Math.min(box.width/sourceWidth,box.height/sourceHeight)'), 'The fit must contain the complete decoded source image without alpha-bound cropping.');
assert.ok(script.includes('function drawFittedArtwork(ctx,image,box,slot)'), 'PNG export must use the same measured fit as the live preview.');
assert.ok(script.includes('image.dataset.artworkDimensions = image.naturalWidth+\'x\'+image.naturalHeight'), 'The preview must read decoded image dimensions instead of assuming a fixed size.');
assert.match(styles, /banner-studio-material-art/);
assert.match(styles, /banner-material-picker-card/);
assert.ok(script.includes('getDecorationsForSlot'));
assert.ok(script.includes('decorationsVersion:2'), 'Saved settings must carry the item-selection migration version.');
assert.ok(script.includes('restoreAutomaticMaterials'), 'Users must be able to restore automatic material selection.');
assert.ok(script.includes('slot.decorationIds = null'), 'Legacy empty item selections must migrate back to automatic decoration.');
assert.ok(ru.ui.bannerStudioAutoMaterials && en.ui.bannerStudioAutoMaterials);
assert.ok(script.includes("loadCanvasImage(material.imageUrl)"));
assert.ok(ru.ui.bannerStudioPositionVertical && en.ui.bannerStudioPositionVertical);
assert.ok(ru.ui.bannerStudioDecorGems && en.ui.bannerStudioDecorGems);
assert.ok(ru.ui.bannerStudioChooseMaterials && en.ui.bannerStudioChooseMaterials);
assert.ok(ru.ui.bannerStudioMaterialPickerTitle && en.ui.bannerStudioMaterialPickerTitle);
assert.ok(script.includes('fetchApiRoster()'), 'The existing public character API should be used as a fallback.');
assert.ok(script.includes("mode:'cors'"), 'PNG images must be fetched through readable CORS responses.');
assert.ok(script.includes("credentials:'omit'"), 'Public artwork fetches must not send credentials.');
assert.ok(script.includes("cache:'no-store'"), 'Canvas artwork fetches must bypass opaque image caches.');
assert.ok(script.includes('createImageBitmap(blob)'), 'Canvas must decode the fetched image blob before drawing.');
assert.ok(script.includes('releaseCanvasImage'), 'Decoded image resources must be released after drawing.');
assert.ok(script.includes("'600 54px Cinzel, Georgia, serif'"), 'Character names in the PNG must be prominent and readable.');
assert.ok(script.includes("'600 58px Cinzel, Georgia, serif'"), 'The composition title must be centered and prominent.');
assert.ok(script.includes("ctx.fillText('@aurumhell',width/2"), 'The centered creator signature must be @aurumhell.');
assert.ok(script.includes('drawElementMedallion'), 'Element icons must appear next to each character name in classic exports.');
assert.ok(script.includes('drawElementalFrame'), 'The elemental arch style must render its own tapered frame and element emblem.');
assert.ok(script.includes('function elementalFrameSvg'), 'The detailed ornamental frame must use a reusable vector template.');
assert.ok(script.includes('loadElementalFrameImage'), 'PNG export must use the same SVG frame artwork as the live preview.');
assert.ok(page.includes('data-slot-elemental-art'), 'Each live frame must have the shared SVG artwork layer.');
assert.ok(!styles.includes('clip-path:polygon('), 'The elemental arch must not fall back to a polygon mask.');
assert.ok(script.includes('★★★★★'), 'The elemental arch style must include five gold rarity stars.');
assert.ok(script.includes("font.match(/([0-9]+)px/i)"), 'Canvas text fitting must parse pixel size, not the font weight.');
assert.ok(script.includes("'600 28px Cinzel, Georgia, serif'"), 'Half headings must be larger and readable.');
assert.ok(script.includes("'800 44px Manrope, sans-serif'"), 'The new frame must render five large stars in PNG.');
assert.ok(script.includes("const telegram = el.exportFormat.value === 'telegram'"), 'The editor must expose a dedicated Telegram portrait export.');
assert.ok(script.includes('const width = 2400'));
assert.ok(script.includes('const height = telegram ? 3000 : 1350'));
assert.ok(script.includes('const outputScale = 1.6'));
assert.ok(script.includes('canvas.width = width*outputScale'));
assert.ok(script.includes('canvas.height = height*outputScale'));
assert.ok(script.includes('function drawHalfHeading'), 'The exported halves must have dedicated decorative heading plaques.');
assert.ok(script.includes('const cardHeight = cardWidth*1.66'), 'Wide exports must use tall portrait frames.');
assert.ok(script.includes('const cardHeight = 920'), 'Classic wide exports must also use portrait frames.');
assert.ok(script.includes('const cardHeight = cardWidth*1.65'), 'Telegram exports must use portrait frames too.');
assert.ok(script.includes('3840 × 2160 px · 16:9'), 'The wide export must use one exact 16:9 ratio.');
assert.ok(script.includes('canvas.toBlob'), 'PNG export must use a real canvas PNG blob.');
assert.ok(script.includes('aurumascend-banner-composition.png'));
assert.ok(!/weapon|weapon-banner|weapon-item/i.test(page),
  'The builder page must not include weapon selection or weapon items.');
assert.match(styles, /@media\(max-width:520px\)/);
assert.match(styles, /banner-studio-slot-grid/);
assert.match(styles, /grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
assert.match(page, /class="banner-studio-halves"/);
assert.match(page, /id="banner-background-upload" type="file" accept="image\/png,image\/jpeg,image\/webp"/);
assert.match(page, /id="banner-background-reset"/);
assert.ok(script.includes('applyCustomBackground'));
assert.ok(script.includes('state.customBackgroundImage'));
assert.ok(script.includes('drawImageCover'));
assert.ok(script.includes('const width = 2400'));
assert.ok(script.includes('const height = telegram ? 3000 : 1350'));
assert.ok(ru.ui.bannerStudioUploadBackground && en.ui.bannerStudioUploadBackground);
assert.ok(ru.ui.bannerStudioFormat && en.ui.bannerStudioFormat);
assert.ok(ru.ui.bannerStudioFormatTelegram && en.ui.bannerStudioFormatTelegram);
assert.ok(ru.ui.bannerStudioExportSizeTelegram && en.ui.bannerStudioExportSizeTelegram);
assert.ok(ru.ui.bannerStudioBackgroundLoaded && en.ui.bannerStudioBackgroundLoaded);
assert.match(serviceWorker, /'banner-studio\.html'/);
assert.match(serviceWorker, /'css\/banner-studio\.css'/);
assert.match(serviceWorker, /'js\/banner-studio\.js'/);
assert.match(serviceWorker, /aurumascend-shell-v\d+/);
assert.match(serviceWorker, /aurumascend-images-v6/);
assert.match(serviceWorker, /aurumascend-images-cors-v1/);
assert.match(serviceWorker, /request\.mode === 'cors'/);
assert.match(serviceWorker, /cached\.type !== 'opaque'/);

console.log(JSON.stringify({
  status:'passed',
  frames:4,
  halves:2,
  bilingualKeys:Object.keys(ru.ui).filter(key => key.startsWith('bannerStudio')).length,
  characterSource:'Supabase character_catalog + aa_assets',
  export:'PNG 3840×2160',
  responsive:true
}, null, 2));
