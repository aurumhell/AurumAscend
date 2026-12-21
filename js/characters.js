(() => {
  'use strict';
  const API = 'https://genshin-api.deve.sh';
  const ALT_API = 'https://genshin.jmp.blue';
  const GH_RAW = 'https://raw.githubusercontent.com/Genshin-Impact-Helper-Team/genshin-builds/main/src/i18n';
  const GUIDE_INDEX = 'data/character-build-index.json';
  const $ = selector => document.querySelector(selector);
  const grid = $('#characters-grid');
  const empty = $('#characters-empty');
  const search = $('#characters-search');
  const sort = $('#characters-sort');
  const count = $('#characters-result-count');
  const total = $('#characters-total');
  const guided = $('#characters-guided');
  const languageSelect = $('#language-select');
  let language = 'ru';
  try { language = localStorage.getItem('aurumascend-language') === 'en' ? 'en' : 'ru'; } catch {}
  let characters = [];
  let registeredCharacterAssets = {};
  let dictionaries = {characters:{},elements:{},weapons:{}};
  let filter = {element:'all',weapon:'all',rarity:'all',favorites:false};
  let searchTerm = '';
  let loadError = false;

  const elementNames = {Pyro:{ru:'Пиро',en:'Pyro'},Hydro:{ru:'Гидро',en:'Hydro'},Electro:{ru:'Электро',en:'Electro'},Cryo:{ru:'Крио',en:'Cryo'},Anemo:{ru:'Анемо',en:'Anemo'},Geo:{ru:'Гео',en:'Geo'},Dendro:{ru:'Дендро',en:'Dendro'}};
  const weaponNames = {Sword:{ru:'Одноручный меч',en:'Sword'},Claymore:{ru:'Двуручный меч',en:'Claymore'},Polearm:{ru:'Копьё',en:'Polearm'},Bow:{ru:'Лук',en:'Bow'},Catalyst:{ru:'Катализатор',en:'Catalyst'}};
  const fallbackRu = {
    anastasya:'Анастасия',danica:'Даника',furina:'Фурина',nahida:'Нахида',fischl:'Фишль',xingqiu:'Син Цю',
    'kuki-shinobu':'Куки Синобу',sucrose:'Сахароза','shogun-raiden':'Райдэн',raiden:'Райдэн',xiangling:'Сян Лин',
    'traveler-aether':'Путешественник (брат)','traveler-lumine':'Путешественник (сестра)','traveler-anemo':'Путешественник (Анемо)','traveler-geo':'Путешественник (Гео)','traveler-electro':'Путешественник (Электро)','traveler-dendro':'Путешественник (Дендро)','traveler-hydro':'Путешественник (Гидро)','traveler-pyro':'Путешественник (Пиро)','traveler-cryo':'Путешественник (Крио)','dendro-traveler':'Путешественник (Дендро)',
    bennett:'Беннет',columbina:'Коломбина',alyosha:'Алёша',odette:'Одетта',sandrone:'Сандроне',mitya:'Митя',vesna:'Весна',valeriy:'Валерий',
    qingping:'Цинпин',pingmo:'Пин Мо',vodyanitsa:'Водяница',lohen:'Лоэн',durin:'Дурин',linnea:'Линнея',varka:'Варка',mavuika:'Мавуика',
    chasca:'Часка',traveler:'Путешественник',mika:'Мика',escoffier:'Эскофье',skirk:'Скирк',kinich:'Кинич',iansan:'Иансан',varesa:'Вареса',kachina:'Качина',xilonen:'Шилонен',dahlia:'Далия',
    nicole:'Николь',nefer:'Нефер',flins:'Флинс',ineffa:'Инеффа',zibai:'Цзы Бай',prune:'Прун',illuga:'Иллуга',aino:'Айно',
    'kaedehara-kazuha':'Кадзуха','kamisato-ayaka':'Аяка','kamisato-ayato':'Аято','sangonomiya-kokomi':'Кокоми','arataki-itto':'Итто',
    'shikanoin-heizou':'Хэйдзо','yumemizuki-mizuki':'Юмэмидзуки Мидзуки','raiden-shogun':'Райдэн','shogun-raiden':'Райдэн',
    'hu-tao':'Ху Тао','kuki-shinobu':'Куки Синобу','xianyun':'Сянь Юнь','wriothesley':'Ризли','alhaitham':'Аль-Хайтам',
    'sangonomiya-kokomi':'Кокоми','kamisato-ayaka':'Аяка','kamisato-ayato':'Аято'
  };
  const extraImages = {
    travelerBoy:'https://enka.network/ui/UI_AvatarIcon_PlayerBoy.png',
    travelerGirl:'https://enka.network/ui/UI_AvatarIcon_PlayerGirl.png'
  };
  const customCharacters = [
    {key:'anastasya',name:'Anastasya',nameRu:'Анастасия',title:'Tsaritsa',vision:'Cryo',weapon:'Bow',nation:'Snezhnaya',rarity:5,
      img:{banner:'https://raw.githubusercontent.com/MadeBaruna/paimon-moe/main/static/images/characters/full/anastasya.png',card:'https://raw.githubusercontent.com/MadeBaruna/paimon-moe/main/static/images/characters/full/anastasya.png',icon:'tsaritsa-icon.png',portrait:'tsaritsa-icon.png'}},
    {key:'danica',name:'Danica',nameRu:'Даника',title:'The Maid of the Winter Palace',vision:'Electro',weapon:'Claymore',nation:'Snezhnaya',rarity:5,
      img:{banner:'https://raw.githubusercontent.com/MadeBaruna/paimon-moe/main/static/images/characters/full/danica.png',card:'https://raw.githubusercontent.com/MadeBaruna/paimon-moe/main/static/images/characters/full/danica.png',icon:'danica-icon.webp',portrait:'danica-icon.webp'}},
    {key:'qingping',name:'Qingping',nameRu:'Цинпин',title:'',vision:'Cryo',weapon:'Catalyst',nation:'Liyue',rarity:4,
      gachabaseId:10000144,gachabaseUrl:'https://gi.gachabase.net/characters/10000144/qingping/beta?lang=ru',
      img:{card:'https://i.gachabase.net/h9eG2-WpAq1aGhf_oVgaYzXzXDlAhVEBV93tKuYdQF4/q%3A50/f%3Awebp/plain/gi/assets/fea1f8188e5a5deac14720af6384df91.png',portrait:'https://i.gachabase.net/h9eG2-WpAq1aGhf_oVgaYzXzXDlAhVEBV93tKuYdQF4/q%3A50/f%3Awebp/plain/gi/assets/fea1f8188e5a5deac14720af6384df91.png'}},
    {key:'pingmo',name:'Pingmo',nameRu:'Пин Мо',title:'',vision:'Hydro',weapon:'Polearm',nation:'Liyue',rarity:5,
      gachabaseId:10000142,gachabaseUrl:'https://gi.gachabase.net/characters/10000142/pingmo/beta?lang=ru',
      img:{card:'https://i.gachabase.net/tpCsBmx2ne9t7A0CMLIFCCOuz0Omyd5HQy3_xSL__Qs/q%3A50/f%3Awebp/plain/gi/assets/90edd6c17ee3bd0289e76e51c64f5fcf.png',portrait:'https://i.gachabase.net/tpCsBmx2ne9t7A0CMLIFCCOuz0Omyd5HQy3_xSL__Qs/q%3A50/f%3Awebp/plain/gi/assets/90edd6c17ee3bd0289e76e51c64f5fcf.png'}},
    {key:'traveler-aether',name:'Aether',nameRu:'Путешественник (брат)',title:'The Traveler',vision:'Anemo',weapon:'Sword',nation:'Mondstadt',rarity:5,travelerSide:'aether',
      img:{card:extraImages.travelerBoy,icon:extraImages.travelerBoy,portrait:extraImages.travelerBoy}},
    {key:'traveler-lumine',name:'Lumine',nameRu:'Путешественник (сестра)',title:'The Traveler',vision:'Anemo',weapon:'Sword',nation:'Mondstadt',rarity:5,travelerSide:'lumine',
      img:{card:extraImages.travelerGirl,icon:extraImages.travelerGirl,portrait:extraImages.travelerGirl}}
  ];
  const favoritesKey='aurumascend-character-favorites';
  const recentKey='aurumascend-character-recent';
  const readFavorites=()=>{try{return new Set(JSON.parse(localStorage.getItem(favoritesKey)||'[]'));}catch{return new Set();}};
  const readRecent=()=>{try{const rows=JSON.parse(localStorage.getItem(recentKey)||'[]');return Array.isArray(rows)?rows.map(item=>typeof item==='string'?item:item?.key).filter(Boolean):[];}catch{return [];}};
  const saveFavorites=set=>{try{localStorage.setItem(favoritesKey,JSON.stringify([...set]));}catch{}};
  let favorites=readFavorites();
  const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const transliterate = value => String(value||'').replace(/([a-z])/gi, ch => ({a:'а',b:'б',c:'к',d:'д',e:'е',f:'ф',g:'г',h:'х',i:'и',j:'дж',k:'к',l:'л',m:'м',n:'н',o:'о',p:'п',q:'к',r:'р',s:'с',t:'т',u:'у',v:'в',w:'в',x:'кс',y:'й',z:'з'}[ch.toLowerCase()]||ch)).replace(/\b([А-Яа-я])/g, ch=>ch.toUpperCase());
  const label=(row)=>language==='ru'?(row.nameRu||dictionaries.characters[row.key]||fallbackRu[row.key]||transliterate(row.name)):row.name;
  const slugKey=key=>String(key||'').toLowerCase().replace(/_/g,'-');
  const PAIMON_CHARACTER_ALIASES = {
    raiden:'raiden_shogun','raiden-shogun':'raiden_shogun','shogun-raiden':'raiden_shogun',
    hutao:'hu_tao','hu-tao':'hu_tao',yae:'yae_miko','yae-miko':'yae_miko',
    ayaka:'kamisato_ayaka','kamisato-ayaka':'kamisato_ayaka',
    ayato:'kamisato_ayato','kamisato-ayato':'kamisato_ayato',
    kazuha:'kaedehara_kazuha','kaedehara-kazuha':'kaedehara_kazuha',
    kokomi:'sangonomiya_kokomi','sangonomiya-kokomi':'sangonomiya_kokomi',
    itto:'arataki_itto','arataki-itto':'arataki_itto',
    'kuki-shinobu':'kuki_shinobu','shikanoin-heizou':'shikanoin_heizou',
    mizuki:'yumemizuki_mizuki','yumemizuki-mizuki':'yumemizuki_mizuki',
    'lan-yan':'lan_yan','yun-jin':'yun_jin','hu-tao':'hu_tao'
  };
  function paimonCharacterKey(value){
    const key=slugKey(value);
    if(['traveler-aether','traveler-lumine','traveler'].includes(key))return '';
    return PAIMON_CHARACTER_ALIASES[key]||key.replace(/-/g,'_');
  }
  function imageSources(row){
    const img=row.img||row.images||{};
    const registered=registeredCharacterAssets[slugKey(row.key)]||registeredCharacterAssets[row.key]||{};
    const databaseImage=registered.splashArt||registered['splash-art']||registered.banner||registered.card||registered.image||registered.portrait||'';
    const sources=[databaseImage,registered.banner,registered.card,registered.image,registered.portrait,registered.icon,img.banner,img.card,img.portrait,img['icon-big'],img.full,img.icon];
    const paimonKey=paimonCharacterKey(row.key);
    const fallbacks=paimonKey?[
      'https://raw.githubusercontent.com/MadeBaruna/paimon-moe/main/static/images/characters/full/'+encodeURIComponent(paimonKey)+'.png',
      'https://raw.githubusercontent.com/MadeBaruna/paimon-moe/main/static/images/characters/'+encodeURIComponent(paimonKey)+'.png'
    ]:[];
    fallbacks.push(
      'https://genshin.jmp.blue/characters/'+encodeURIComponent(row.key)+'/icon-big',
      'https://genshin.jmp.blue/characters/'+encodeURIComponent(row.key)+'/icon'
    );
    const validImage = value => typeof value === 'string' &&
      (value.startsWith('http') || ['.png', '.webp', '.jpg', '.jpeg'].some(extension => value.toLowerCase().endsWith(extension))) &&
      !value.includes('..');
    return [...new Set(sources.concat(fallbacks).filter(validImage))];
  }
  function bestRegisteredCharacterImage(key){
    const asset=registeredCharacterAssets[slugKey(key)]||registeredCharacterAssets[key]||{};
    return asset.splashArt||asset['splash-art']||asset.banner||asset.card||asset.image||asset.portrait||asset.icon||'';
  }
  async function loadRegisteredCharacterAssets(){
    const client=window.GenshinSupabase;
    if(!client?.isConfigured?.())return [];
    const [snapshot,assets]=await Promise.all([
      client.getCharacterCatalog().catch(()=>null),
      client.getRegisteredAssets('character').catch(()=>[])
    ]);
    registeredCharacterAssets={...(snapshot?.asset_catalog?.characters||{})};
    (Array.isArray(assets)?assets:[]).forEach(asset=>{
      if(asset.owner_type!=='character'||!asset.owner_id||!asset.asset_type||!asset.public_url)return;
      const owner=slugKey(asset.owner_id);
      const record=registeredCharacterAssets[owner]||{};
      const type=String(asset.asset_type).toLowerCase();
      record[type]=asset.public_url;
      if(asset.source_url)record[type.replace(/-([a-z])/g,(_,letter)=>letter.toUpperCase())+'SourceUrl']=asset.source_url;
      if(type==='splash-art'){
        record.splashArt=asset.public_url;
        if(asset.source_url)record.splashArtSourceUrl=asset.source_url;
      }
      registeredCharacterAssets[owner]=record;
    });
    document.querySelectorAll('[data-character-asset]').forEach(image=>{
      const url=bestRegisteredCharacterImage(image.dataset.characterAsset);
      if(url){image.src=url;image.hidden=false;}
    });
    return Array.isArray(snapshot?.characters)?snapshot.characters:[];
  }
  // These four custom roster artworks contain unusually wide internal margins.
  // Keep their foreground figures visibly comparable with the rest of the gallery.
  const DIRECTORY_ART_ZOOM = {danica:1.58,pingmo:1.58,anastasya:1.82,qingping:1.05};
  const DIRECTORY_ART_VERTICAL_SHIFT = {anastasya:-.045,qingping:.03};
  const characterArtworkBoundsCache = new Map();

  function inspectCharacterArtwork(source){
    if(characterArtworkBoundsCache.has(source))return characterArtworkBoundsCache.get(source);
    const promise=new Promise(resolve=>{
      const probe=new Image();
      probe.crossOrigin='anonymous';
      probe.onload=()=>{
        const sourceWidth=probe.naturalWidth,sourceHeight=probe.naturalHeight;
        const full={left:0,top:0,right:1,bottom:1};
        if(!sourceWidth||!sourceHeight){resolve(full);return;}
        try{
          const sampleScale=Math.min(1,192/sourceWidth,320/sourceHeight);
          const width=Math.max(1,Math.round(sourceWidth*sampleScale));
          const height=Math.max(1,Math.round(sourceHeight*sampleScale));
          const canvas=document.createElement('canvas');
          canvas.width=width;canvas.height=height;
          const context=canvas.getContext('2d',{willReadFrequently:true});
          if(!context){resolve(full);return;}
          context.drawImage(probe,0,0,width,height);
          const pixels=context.getImageData(0,0,width,height).data;
          const pixelCount=width*height,mask=new Uint8Array(pixelCount);
          let visiblePixels=0;
          for(let index=0;index<pixelCount;index++){
            if(pixels[index*4+3]>=56){visiblePixels++;}
          }
          if(visiblePixels<pixelCount*.002){resolve(full);return;}
          const opaqueImage=visiblePixels>=pixelCount*.985;
          if(!opaqueImage){
            for(let index=0;index<pixelCount;index++){
              if(pixels[index*4+3]>=56)mask[index]=1;
            }
          }else{
            // Some providers export the character on an opaque, nearly solid
            // backdrop. Estimate that backdrop from the most common edge colour
            // and keep only foreground components that do not touch the canvas.
            const borderColors=new Map();
            const addBorderSample=index=>{
              const offset=index*4;
              if(pixels[offset+3]<56)return;
              const red=pixels[offset],green=pixels[offset+1],blue=pixels[offset+2];
              const key=(red>>4)+','+(green>>4)+','+(blue>>4);
              const bucket=borderColors.get(key)||{count:0,red:0,green:0,blue:0};
              bucket.count++;bucket.red+=red;bucket.green+=green;bucket.blue+=blue;
              borderColors.set(key,bucket);
            };
            for(let x=0;x<width;x++){addBorderSample(x);addBorderSample((height-1)*width+x);}
            for(let y=1;y<height-1;y++){addBorderSample(y*width);addBorderSample(y*width+width-1);}
            const dominant=[...borderColors.values()].sort((a,b)=>b.count-a.count)[0];
            const borderCount=2*width+2*height-4;
            if(!dominant||dominant.count/borderCount<.18){resolve(full);return;}
            const backgroundRed=dominant.red/dominant.count;
            const backgroundGreen=dominant.green/dominant.count;
            const backgroundBlue=dominant.blue/dominant.count;
            const thresholdSquared=42*42;
            for(let index=0;index<pixelCount;index++){
              const offset=index*4;
              if(pixels[offset+3]<56)continue;
              const red=pixels[offset]-backgroundRed;
              const green=pixels[offset+1]-backgroundGreen;
              const blue=pixels[offset+2]-backgroundBlue;
              if(red*red+green*green+blue*blue>thresholdSquared)mask[index]=1;
            }
          }
          const stack=new Int32Array(pixelCount),components=[];
          for(let start=0;start<pixelCount;start++){
            if(!mask[start])continue;
            let stackSize=1;stack[0]=start;mask[start]=0;
            let area=0,minX=width,minY=height,maxX=-1,maxY=-1,sumX=0,sumY=0,touchesEdge=false;
            while(stackSize){
              const index=stack[--stackSize],x=index%width,y=Math.floor(index/width);
              area++;sumX+=x;sumY+=y;
              minX=Math.min(minX,x);maxX=Math.max(maxX,x);
              minY=Math.min(minY,y);maxY=Math.max(maxY,y);
              if(x===0||y===0||x===width-1||y===height-1)touchesEdge=true;
              for(let dy=-1;dy<=1;dy++){
                const ny=y+dy;if(ny<0||ny>=height)continue;
                for(let dx=-1;dx<=1;dx++){
                  if(!dx&&!dy)continue;
                  const nx=x+dx;if(nx<0||nx>=width)continue;
                  const neighbor=ny*width+nx;
                  if(mask[neighbor]){mask[neighbor]=0;stack[stackSize++]=neighbor;}
                }
              }
            }
            components.push({area,minX,minY,maxX,maxY,centerX:sumX/area,centerY:sumY/area,touchesEdge});
          }
          const usableComponents=opaqueImage?components.filter(component=>!component.touchesEdge):components;
          usableComponents.sort((a,b)=>b.area-a.area);
          const main=usableComponents[0];
          if(!main){resolve(full);return;}
          const relevant=usableComponents.filter(component=>component===main||
            (component.area>=main.area*.025&&
             component.centerX>=main.minX-width*.16&&component.centerX<=main.maxX+width*.16&&
             component.centerY>=main.minY-height*.18&&component.centerY<=main.maxY+height*.18));
          const minX=Math.min(...relevant.map(component=>component.minX));
          const minY=Math.min(...relevant.map(component=>component.minY));
          const maxX=Math.max(...relevant.map(component=>component.maxX));
          const maxY=Math.max(...relevant.map(component=>component.maxY));
          const padX=Math.max(1,width*.012),padY=Math.max(1,height*.012);
          resolve({
            left:Math.max(0,minX-padX)/width,
            top:Math.max(0,minY-padY)/height,
            right:Math.min(width,maxX+1+padX)/width,
            bottom:Math.min(height,maxY+1+padY)/height
          });
        }catch{resolve(full);}
      };
      probe.onerror=()=>resolve({left:0,top:0,right:1,bottom:1});
      probe.src=source;
    });
    characterArtworkBoundsCache.set(source,promise);
    return promise;
  }

  async function fitDirectoryCharacterImage(image){
    if(!image||!image.isConnected)return;
    const source=image.currentSrc||image.src;
    if(!source||!image.complete||!image.naturalWidth||!image.naturalHeight)return;
    const bounds=await inspectCharacterArtwork(source);
    if(!image.isConnected||(image.currentSrc||image.src)!==source)return;
    const host=image.closest('.directory-character-art');
    if(!host)return;
    const rect=host.getBoundingClientRect();
    const boxWidth=rect.width,boxHeight=rect.height;
    if(!boxWidth||!boxHeight)return;
    const sourceWidth=image.naturalWidth,sourceHeight=image.naturalHeight;
    const visibleWidth=Math.max(.01,bounds.right-bounds.left)*sourceWidth;
    const visibleHeight=Math.max(.01,bounds.bottom-bounds.top)*sourceHeight;
    const characterKey=slugKey(host.dataset.characterKey||'');
    const isDirectoryCard=Boolean(host.closest('.directory-character-card'));
    const artworkZoom=isDirectoryCard?(DIRECTORY_ART_ZOOM[characterKey]||1):1;
    const verticalShift=isDirectoryCard?(DIRECTORY_ART_VERTICAL_SHIFT[characterKey]||0):0;
    const scale=Math.min(boxWidth*.96/visibleWidth,boxHeight*.975/visibleHeight)*artworkZoom;
    const imageWidth=sourceWidth*scale,imageHeight=sourceHeight*scale;
    const visibleCenterX=(bounds.left+bounds.right)*.5*sourceWidth;
    const left=boxWidth*.5-visibleCenterX*scale;
    const top=boxHeight*.985-bounds.bottom*sourceHeight*scale+boxHeight*verticalShift;
    Object.assign(image.style,{
      width:imageWidth+'px',height:imageHeight+'px',
      left:left+'px',top:top+'px',right:'auto',bottom:'auto',
      padding:'0',objectFit:'fill',maxWidth:'none',maxHeight:'none'
    });
    image.dataset.artworkPixels=sourceWidth+'x'+sourceHeight;
    image.dataset.artworkZoom=String(artworkZoom);
    image.dataset.artworkVerticalShift=String(verticalShift);
    image.dataset.visibleArtworkBounds=[bounds.left,bounds.top,bounds.right,bounds.bottom].join(',');
  }

  function fitLoadedDirectoryImages(root=document){
    root.querySelectorAll('.directory-character-splash').forEach(image=>{
      if(image.complete&&image.naturalWidth)fitDirectoryCharacterImage(image);
    });
  }

  function cardImage(row){
    const srcs=imageSources(row);
    const image=srcs[0]||'';
    const fallback=srcs.slice(1).join('|');
    const registered=registeredCharacterAssets[slugKey(row.key)]||registeredCharacterAssets[row.key]||{};
    const namecard=registered['namecard-background']||registered.namecardBackground||'';
    const elementColors={Pyro:'#e8755e',Hydro:'#59bfe5',Electro:'#b58be9',Cryo:'#a6dfea',Anemo:'#69cdb5',Geo:'#dcb56c',Dendro:'#8fbe63'};
    const color=elementColors[row.vision]||'#7398c4';
    const glyph={Pyro:'♨',Hydro:'◇',Electro:'ϟ',Cryo:'❄',Anemo:'〰',Geo:'⬟',Dendro:'❧'}[row.vision]||'✦';
    const artClass=namecard?'directory-character-art has-namecard-background':'directory-character-art';
    const splashStyle=image?'--directory-splash-image:url(&quot;'+esc(image)+'&quot;);':'';
    const backdropStyle=namecard?';--directory-card-backdrop:url(&quot;'+esc(namecard)+'&quot;)':'';
    return '<div class="'+artClass+'" data-character-key="'+esc(row.key)+'" data-element="'+esc(String(row.vision||'').toLowerCase())+'" style="--directory-element-color:'+color+';'+splashStyle+backdropStyle+'" data-fallback="' + esc(fallback) + '" data-glyph="' + glyph + '">' +
      (image
        ? '<span class="directory-character-atmosphere" aria-hidden="true"></span>'+
          (namecard?'<span class="directory-character-background" aria-hidden="true"></span>':'')+
          '<img class="directory-character-splash" src="'+esc(image)+'" alt="" aria-hidden="true" loading="lazy" decoding="async">'
        : '<span class="directory-art-glyph">'+glyph+'</span>')+
      '<span class="directory-art-shade"></span><span class="directory-rarity">'+('★'.repeat(Number(row.rarity)||4))+'</span></div>';
  }
  function recentPortraitSources(row){
    const img=row.img||row.images||{};
    const registered=registeredCharacterAssets[slugKey(row.key)]||registeredCharacterAssets[row.key]||{};
    const paimonKey=paimonCharacterKey(row.key);
    const resolveImage=value=>{
      const raw=String(value||'').trim();
      if(!raw||raw.includes('..'))return '';
      try{
        const url=new URL(raw,document.baseURI);
        return ['https:','http:'].includes(url.protocol)?url.href:'';
      }catch{return '';}
    };
    const splashUrls=new Set([
      registered.splashArt,registered['splash-art'],registered.banner,registered.card,registered.image,
      registered.splashArtSourceUrl,registered['splash-artSourceUrl'],
      img.banner,img.card,img.full
    ].map(resolveImage).filter(Boolean));
    const splashSourceUrls=new Set([
      registered.splashArtSourceUrl,registered['splash-artSourceUrl'],
      registered.bannerSourceUrl,registered.cardSourceUrl,registered.imageSourceUrl,
      img.banner,img.card,img.full
    ].map(value=>String(value||'').trim()).filter(Boolean));
    const portraitSource=String(registered.portraitSourceUrl||'').trim();
    const registeredSources = [
      [registered.portrait,portraitSource],
      [registered.icon,String(registered.iconSourceUrl||'').trim()]
    ];
    const isPortrait=(url,original='')=>{
      if(!url||splashUrls.has(url))return false;
      const sourceUrl=registeredSources.find(([value])=>value===original)?.[1]||'';
      if(sourceUrl&&splashSourceUrls.has(sourceUrl))return false;
      try{
        const path=new URL(url).pathname.toLowerCase();
        if(path.includes('/full/')||path.includes('splash-art')||path.includes('/banner/')||path.includes('/namecard'))return false;
      }catch{return false;}
      return true;
    };
    const databasePortraitCandidates=[
      registered.portrait,
      registered.icon
    ].map(value=>({value,url:resolveImage(value)}))
      .filter(item=>isPortrait(item.url,item.value)).map(item=>item.url);
    const iconCandidates=[
      img.icon,
      img['icon-big']
    ].map(value=>({value,url:resolveImage(value)}))
      .filter(item=>isPortrait(item.url,item.value)).map(item=>item.url);
    const portraitCandidates=[
      img.portrait
    ].map(value=>({value,url:resolveImage(value)}))
      .filter(item=>isPortrait(item.url,item.value)).map(item=>item.url);
    const fallbacks=paimonKey?[
      'https://raw.githubusercontent.com/MadeBaruna/paimon-moe/main/static/images/characters/'+encodeURIComponent(paimonKey)+'.png'
    ]:[];
    fallbacks.push(
      'https://genshin.jmp.blue/characters/'+encodeURIComponent(row.key)+'/icon-big',
      'https://genshin.jmp.blue/characters/'+encodeURIComponent(row.key)+'/icon'
    );
    const verifiedFallbacks=fallbacks.map(value=>({value,url:resolveImage(value)}))
      .filter(item=>isPortrait(item.url,item.value)).map(item=>item.url);
    return [...new Set(databasePortraitCandidates.concat(iconCandidates,portraitCandidates,verifiedFallbacks))];
  }
  function recentPortraitImage(row){
    const sources=recentPortraitSources(row);
    const primary=sources[0]||'';
    const fallback=sources.slice(1).join('|');
    const alt=language==='ru'?'Портрет: '+label(row):'Portrait: '+label(row);
    return '<span class="directory-recent-portrait" data-fallback="'+esc(fallback)+'">'+
      (primary?'<img class="directory-recent-image" src="'+esc(primary)+'" alt="'+esc(alt)+'" loading="lazy" decoding="async">':'<span class="directory-recent-placeholder" aria-hidden="true">✦</span>')+
      '<span class="directory-recent-portrait-frame" aria-hidden="true"></span></span>';
  }
  function bindRecentPortraitFallbacks(root){
    root.querySelectorAll('.directory-recent-image').forEach(image=>{
      if(image.dataset.fallbackBound)return;
      image.dataset.fallbackBound='true';
      image.addEventListener('error',()=>{
        const frame=image.closest('.directory-recent-portrait');
        if(!frame)return;
        const next=(frame.dataset.fallback||'').split('|').filter(Boolean);
        if(next.length){
          image.src=next.shift();
          frame.dataset.fallback=next.join('|');
        }else{
          image.remove();
          frame.classList.add('is-empty');
        }
      });
    });
  }
  function renderRecent(){
    const section=$('#recently-viewed-characters'),host=$('#recent-characters');
    if(!section||!host)return;
    const rows=readRecent().map(key=>characters.find(row=>slugKey(row.key)===slugKey(key))).filter(Boolean);
    const unique=[...new Map(rows.map(row=>[slugKey(row.key),row])).values()].slice(0,8);
    section.hidden=!unique.length;
    if(!unique.length){host.innerHTML='';return;}
    host.innerHTML=unique.map(row=>{
      const key=slugKey(row.key);
      const element=elementNames[row.vision]?.[language]||row.vision||'—';
      return '<a class="directory-recent-card" href="character.html?name='+encodeURIComponent(key)+'">'+
        recentPortraitImage(row)+'<span class="directory-recent-copy"><b>'+esc(label(row))+'</b><small>'+esc(element)+' · '+esc(weaponNames[row.weapon]?.[language]||row.weapon||'—')+'</small></span><span class="directory-recent-arrow" aria-hidden="true">↗</span></a>';
    }).join('');
    bindRecentPortraitFallbacks(host);
  }
  function bindImageFallbacks(root=grid){
    root.querySelectorAll('.directory-character-splash').forEach(img=>{
      if(!img.dataset.fitListenerBound){
        img.dataset.fitListenerBound='true';
        img.addEventListener('load',()=>fitDirectoryCharacterImage(img));
        if(img.complete&&img.naturalWidth)fitDirectoryCharacterImage(img);
      }
      img.addEventListener('error',()=>{
        const host=img.closest('.directory-character-art');
        if(!host)return;
        const next=(host.dataset.fallback||'').split('|').filter(Boolean);
        if(next.length){
          const url=next.shift();
          host.dataset.fallback=next.join('|');
          host.style.setProperty('--directory-splash-image','url("'+url.replace(/["\\]/g,'')+'")');
          if(!host.classList.contains('has-namecard-background')){
            host.style.setProperty('--directory-card-backdrop','url("'+url.replace(/["\\]/g,'')+'")');
          }
          img.src=url;
        }else{
          host.querySelectorAll('.directory-character-atmosphere').forEach(layer=>layer.remove());
          img.remove();
          host.classList.add('no-art');
          host.insertAdjacentHTML('afterbegin','<span class="directory-art-glyph">'+esc(host.dataset.glyph||'✦')+'</span>');
        }
      },{once:true});
    });
  }
  function match(row){
    const name=label(row);
    const en=row.name||'';
    const needle=searchTerm.toLowerCase().trim();
    if(needle&&!name.toLowerCase().includes(needle)&&!en.toLowerCase().includes(needle)&&!row.key.includes(needle)) return false;
    if(filter.element!=='all'&&row.vision!==filter.element) return false;
    if(filter.weapon!=='all'&&row.weapon!==filter.weapon) return false;
    if(filter.rarity!=='all'&&String(row.rarity)!==filter.rarity) return false;
    if(filter.favorites&&!favorites.has(row.key)) return false;
    return true;
  }
  function translateStatic(){
    const en=language==='en';
    const set=(selector,value)=>{const node=$(selector);if(node)node.textContent=value;};
    const setHtml=(selector,value)=>{const node=$(selector);if(node)node.innerHTML=value;};
    document.documentElement.lang=language;
    set('.character-directory-hero .eyebrow',en?'TEYVAT ARCHIVE · CHARACTER INDEX':'АРХИВ ТЕЙВАТА · КАТАЛОГ ПЕРСОНАЖЕЙ');
    set('.character-directory-hero h1',en?'Character archive':'Галерея персонажей');
    set('.character-directory-hero > p:not(.eyebrow)',en?'Explore Teyvat’s full roster. Search by name, element, weapon or region, then open a detailed character profile.':'Весь ростер Тейвата в одном месте. Найди героя по имени, стихии, оружию или региону и открой подробное досье.');
    const statLabels=en?['characters in catalogue','published build profiles','tier list · v7.3 · Dec 14, 2026']:['персонажей в каталоге','профилей с подробными сборками','тир-лист · 7.3 · 14.12.2026'];
    document.querySelectorAll('.directory-hero-stats span').forEach((node,i)=>{if(statLabels[i])node.textContent=statLabels[i];});
    set('.directory-primary-link',en?'Browse characters':'Найти персонажа');
    const quiet=$('.directory-quiet-link[href^="character.html"]');if(quiet){quiet.textContent=en?'Open featured profile ↗':'Открыть профиль Царицы ↗';quiet.href='character.html?name=anastasya';}
    const tierLink=$('.directory-quiet-link[href="tier-list.html"]');if(tierLink)tierLink.textContent=en?'Character tier list ↗':'Тир-лист персонажей ↗';
    const section=$('.directory-section-title h2');if(section)section.textContent=en?'Featured profiles':'В центре внимания';
    const sectionCopy=$('.directory-section-title p:not(.eyebrow)');if(sectionCopy)sectionCopy.textContent=en?'Quick access to featured characters and their full profiles.':'Быстрый переход к подробным профилям и сборкам.';
    const live=$('.directory-live-pill');if(live)live.textContent=en?'Featured':'Подборка';
    set('.directory-recent-heading .eyebrow',en?'YOUR TEYVAT':'ТВОЙ ТЕЙВАТ');
    set('.directory-recent-heading h2',en?'Recently viewed':'Недавно просмотренные');
    set('.directory-recent-heading p:not(.eyebrow)',en?'Quick access to the profiles you opened most recently.':'Быстрый доступ к последним открытым профилям.');
    set('#clear-recent-characters',en?'Clear history':'Очистить историю');
    set('.directory-browser-heading .eyebrow',en?'CHARACTER DATABASE':'БАЗА ПЕРСОНАЖЕЙ');
    set('.directory-browser-heading h2',en?'All characters':'Все персонажи');
    if(search)search.placeholder=en?'Search by character name…':'Поиск по имени персонажа…';
    if(search){const label=search.closest('label');if(label){const kbd=label.querySelector('kbd');label.childNodes[0].textContent=en?'⌕ ':'⌕ ';if(kbd)kbd.textContent=en?'Ctrl K':'⌘ K';}}
    if(sort)sort.setAttribute('aria-label',en?'Sort characters':'Сортировка персонажей');
    const favorites=$('#characters-favorites-only');if(favorites)favorites.setAttribute('aria-label',en?'Show favorites only':'Показывать только избранных');
    const sortOptions=sort?.options||[];
    if(sortOptions[0])sortOptions[0].textContent=en?'Name':'По имени';
    if(sortOptions[1])sortOptions[1].textContent=en?'5★ first':'Сначала 5★';
    if(sortOptions[2])sortOptions[2].textContent=en?'Newest':'Новые персонажи';
    const filterLabels=document.querySelectorAll('.directory-filter-label');
    if(filterLabels[0])filterLabels[0].textContent=en?'Element':'Стихия';
    if(filterLabels[1])filterLabels[1].textContent=en?'Weapon type':'Тип оружия';
    set('.directory-filter-bottom .directory-show-favorites span',en?'Favorites only':'Только избранные');
    const chipText={
      element:{all:en?'All':'Все',Pyro:en?'Pyro':'Пиро',Hydro:en?'Hydro':'Гидро',Electro:en?'Electro':'Электро',Cryo:en?'Cryo':'Крио',Anemo:en?'Anemo':'Анемо',Geo:en?'Geo':'Гео',Dendro:en?'Dendro':'Дендро'},
      weapon:{all:en?'All':'Все',Sword:en?'Sword':'Одноручное',Claymore:en?'Claymore':'Двуручное',Polearm:en?'Polearm':'Копьё',Bow:en?'Bow':'Лук',Catalyst:en?'Catalyst':'Катализатор'},
      rarity:{all:en?'Any rarity':'Любая редкость'}
    };
    document.querySelectorAll('[data-element]').forEach(node=>node.textContent=chipText.element[node.dataset.element]||node.textContent);
    document.querySelectorAll('[data-weapon]').forEach(node=>node.textContent=chipText.weapon[node.dataset.weapon]||node.textContent);
    document.querySelectorAll('[data-rarity]').forEach(node=>node.textContent=chipText.rarity[node.dataset.rarity]||node.textContent);
    set('.directory-result-count',en?'Loading…':'Загружаем…');
    set('.directory-empty-state b',en?'No characters found':'Никого не нашли');
    set('.directory-empty-state p',en?'Change the search or reset the filters.':'Измени запрос или сбрось фильтры.');
    set('#characters-reset',en?'Reset filters':'Сбросить фильтры');
    const featured=document.querySelectorAll('.directory-featured-card');
    const featuredData=en?[['Cryo · Bow','Anastasya','Open profile ↗'],['Electro · Claymore','Danica','Open profile ↗']]:[['Крио · Лук','Анастасия','Открыть профиль ↗'],['Электро · Двуручный меч','Даника','Открыть профиль ↗']];
    featured.forEach((card,i)=>{const parts=card.querySelectorAll('small,b,em');if(parts.length===3){parts[0].textContent=featuredData[i][0];parts[1].textContent=featuredData[i][1];parts[2].textContent=featuredData[i][2];}card.href='character.html?name='+(i===0?'anastasya':'danica');});
    set('.directory-loading-card b',en?'Loading Teyvat archive…':'Собираем архив Тейвата…');
    set('.directory-loading-card small',en?'Loading character portraits and data':'Загружаем портреты и характеристики персонажей');
    const footer=document.querySelector('.site-footer');if(footer){const spans=footer.querySelectorAll('span');if(spans[0])spans[0].textContent=en?'AurumAscend — an independent fan project.':'AurumAscend — независимый фанатский проект.';if(spans[1])spans[1].textContent=en?'Fan-made tool. Not affiliated with HoYoverse.':'Фанатский инструмент. Не связан с HoYoverse.';}
    document.title=en?'AurumAscend — Character Archive':'AurumAscend — Персонажи';
  }

  function render(){
    let list=characters.filter(match);
    const mode=sort.value||'name';
    if(mode==='rarity') list.sort((a,b)=>(b.rarity||0)-(a.rarity||0)||label(a).localeCompare(label(b),language));
    else if(mode==='recent') list.sort((a,b)=>(b.id||0)-(a.id||0));
    else list.sort((a,b)=>label(a).localeCompare(label(b),language));
    count.textContent=language==='ru'?('Найдено: '+list.length):('Found: '+list.length);
    grid.innerHTML=list.map(row=>{
      const key=slugKey(row.key);
      const el=elementNames[row.vision]?.[language]||row.vision||'—';
      const weap=weaponNames[row.weapon]?.[language]||row.weapon||'—';
      return '<a class="directory-character-card element-'+esc(String(row.vision||'').toLowerCase())+'" href="character.html?name='+encodeURIComponent(key)+'">'+
        cardImage(row)+
        '<div class="directory-character-copy"><div class="directory-character-tags"><span>'+esc(el)+'</span><span>'+esc(weap)+'</span></div>'+
        '<h3>'+esc(label(row))+'</h3><span class="directory-character-title">'+esc(language==='ru'?'Открыть досье':'Open profile')+'</span></div>'+
        '<button class="directory-favorite" type="button" data-favorite="'+esc(row.key)+'" aria-label="'+esc(language==='ru'?(favorites.has(row.key)?'Убрать из избранного':'В избранное'):(favorites.has(row.key)?'Remove from favorites':'Add to favorites'))+'" aria-pressed="'+favorites.has(row.key)+'">'+(favorites.has(row.key)?'★':'☆')+'</button>'+
        '<span class="directory-card-arrow">↗</span></a>';
    }).join('');
    empty.hidden=list.length>0;
    grid.hidden=list.length===0;
    bindImageFallbacks();
    renderRecent();
  }
  function setFilter(button,key,value){
    filter[key]=value;
    button.parentElement.querySelectorAll('.directory-chip').forEach(chip=>chip.classList.toggle('is-active',chip===button));
    render();
  }
  const canonicalCharacterKeys={
    raiden:'shogun-raiden','raiden-shogun':'shogun-raiden','raidenshogun':'shogun-raiden',
    hutao:'hu-tao','hu-tao':'hu-tao','kamisatoayaka':'kamisato-ayaka','kamisatoayato':'kamisato-ayato',
    kaedeharakazuha:'kaedehara-kazuha','sangonomiyakokomi':'sangonomiya-kokomi',
    kukishinobu:'kuki-shinobu','aratakiitto':'arataki-itto','shikanoinheizou':'shikanoin-heizou',
    yaemiko:'yae-miko'
  };
  function normalizeApiCharacter(row){
    const rawKey=slugKey(row?.key||row?.id||row?.name);
    const key=canonicalCharacterKeys[rawKey]||rawKey;
    return {...row,key,name:row?.name||row?.nameEn||key,vision:row?.vision||row?.element||null,
      weapon:row?.weapon||row?.weapon_type||null,nation:row?.nation||row?.region||null,
      rarity:Number(row?.rarity)||null,img:row?.img||row?.images||{}};
  }
  function isTravelerVariant(key){
    return /^(traveler|aether|lumine|dendro-traveler)(-|$)/.test(key)||/^traveler(?:anemo|geo|electro|dendro|hydro|pyro|cryo)$/.test(key)||key==='traveler';
  }
  function addCustom(rows){
    const byKey=new Map();
    (Array.isArray(rows)?rows:[]).map(normalizeApiCharacter).filter(row=>row.key&&!isTravelerVariant(row.key))
      .forEach(row=>{
        const previous=byKey.get(row.key)||{};
        byKey.set(row.key,{
          ...row,...previous,key:row.key,
          name:previous.name||row.name,vision:previous.vision||row.vision,weapon:previous.weapon||row.weapon,
          nation:previous.nation||row.nation,rarity:previous.rarity||row.rarity,
          img:{...(row.img||{}),...(previous.img||{})}
        });
      });
    customCharacters.forEach(custom=>{
      const previous=byKey.get(custom.key)||{};
      byKey.set(custom.key,{...previous,...custom,img:{...(previous.img||{}),...custom.img}});
    });
    return [...byKey.values()];
  }
  async function fetchJSON(url){
    const response=await fetch(url,{headers:{Accept:'application/json'},cache:'force-cache',signal:AbortSignal.timeout(12000)});
    if(!response.ok) throw new Error('HTTP '+response.status);
    return response.json();
  }
  async function loadGuideCoverage(){
    const manifest=await fetchJSON(GUIDE_INDEX);
    const covered=new Set(Object.keys(manifest.characters||{}));
    ['anastasya','danica'].forEach(key=>covered.add(key));
    return covered.size;
  }
  async function loadDictionaries(){
    const files=['characters','elements','weapons'];
    await Promise.allSettled(files.map(async file=>{
      try{dictionaries[file]=await fetchJSON(GH_RAW+'/'+language+'/'+file+'.json');}
      catch{dictionaries[file]={};}
    }));
  }
  async function loadCharacters(){
    grid.innerHTML='<div class="directory-loading-card"><span class="loader-orbit"></span><b>Собираем архив Тейвата…</b><small>Загружаем портреты и характеристики персонажей</small></div>';
    const [databaseRows,sources]=await Promise.all([
      loadRegisteredCharacterAssets().catch(error=>{console.warn('Supabase character images unavailable:',error);return []; }),
      Promise.allSettled([
        fetchJSON(API+'/characters?details=true&sort=name&order=asc'),
        fetchJSON(ALT_API+'/characters/all?lang=en')
      ])
    ]);
    const primary=sources[0].status==='fulfilled'?(sources[0].value.characters||[]):[];
    const secondary=sources[1].status==='fulfilled'?(Array.isArray(sources[1].value)?sources[1].value:[]):[];
    // Supabase supplies curated records and registered media, but it may contain
    // only a subset of the full roster. Merge it with both public game catalogs.
    const rows=[...primary,...secondary,...databaseRows];
    characters=addCustom(rows);
    if(!rows.length)loadError=true;
    total.textContent=characters.length;
    guided.textContent='—';
    loadGuideCoverage().then(value=>{guided.textContent=String(value);}).catch(()=>{guided.textContent='—';});
    translateStatic();render();
  }
  grid.addEventListener('click',event=>{
    const button=event.target.closest('[data-favorite]');
    if(!button) return;
    event.preventDefault();event.stopPropagation();
    const key=button.dataset.favorite;
    if(favorites.has(key)) favorites.delete(key); else favorites.add(key);
    saveFavorites(favorites);render();
  });
  search.addEventListener('input',()=>{searchTerm=search.value;render();});
  sort.addEventListener('change',render);
  $('#element-filters').addEventListener('click',event=>{const b=event.target.closest('[data-element]');if(b)setFilter(b,'element',b.dataset.element);});
  $('#weapon-filters').addEventListener('click',event=>{const b=event.target.closest('[data-weapon]');if(b)setFilter(b,'weapon',b.dataset.weapon);});
  $('#rarity-filters').addEventListener('click',event=>{const b=event.target.closest('[data-rarity]');if(b)setFilter(b,'rarity',b.dataset.rarity);});
  $('#characters-favorites-only').addEventListener('change',event=>{filter.favorites=event.target.checked;render();});
  $('#clear-recent-characters')?.addEventListener('click',()=>{try{localStorage.removeItem(recentKey);}catch{}renderRecent();});
  $('#characters-reset').addEventListener('click',()=>{
    searchTerm='';search.value='';filter={element:'all',weapon:'all',rarity:'all',favorites:false};
    document.querySelectorAll('.directory-chip').forEach(chip=>chip.classList.toggle('is-active',['all'].includes(chip.dataset.element||chip.dataset.weapon||chip.dataset.rarity)));
    $('#characters-favorites-only').checked=false;render();
  });
  if(languageSelect){languageSelect.value=language;languageSelect.addEventListener('change',()=>{language=languageSelect.value==='en'?'en':'ru';try{localStorage.setItem('aurumascend-language',language);}catch{}translateStatic();render();});}
  document.addEventListener('aurum-language-change',async event=>{const next=event.detail?.language==='en'?'en':'ru';if(next===language)return;language=next;if(languageSelect)languageSelect.value=language;await loadDictionaries();translateStatic();render();});
  window.addEventListener('resize',()=>fitLoadedDirectoryImages(),{passive:true});
  document.addEventListener('keydown',event=>{if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){event.preventDefault();search.focus();}});
  translateStatic();loadDictionaries().finally(loadCharacters);
})();