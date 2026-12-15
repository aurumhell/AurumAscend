/**
 * Curated GachaBase 7.3.50 data for the four characters absent from genshin-api.deve.sh.
 * Quantities match the current GachaBase beta character calculator.
 * Russian spellings follow the Russian game/wiki terminology where published;
 * newly introduced beta-only item names are editorial translations.
 */
const RU_MATERIAL_NAMES = {
  mora: 'Мора',
  'fairy-wormwood': 'Фейская полынь',
  'flockingweed': 'Стайная трава',
  'clearwater-jade': 'Нефрит чистой воды',
  'glaze-lily': 'Глазурная лилия',
  'shivada-jade-sliver': 'Осколок нефрита Шивада',
  'shivada-jade-fragment': 'Фрагмент нефрита Шивада',
  'shivada-jade-chunk': 'Кусок нефрита Шивада',
  'shivada-jade-gemstone': 'Драгоценный нефрит Шивада',
  'vajrada-amethyst-sliver': 'Осколок аметиста Ваджрада',
  'vajrada-amethyst-fragment': 'Фрагмент аметиста Ваджрада',
  'vajrada-amethyst-chunk': 'Кусок аметиста Ваджрада',
  'vajrada-amethyst-gemstone': 'Драгоценный аметист Ваджрада',
  'varunada-lazurite-sliver': 'Осколок лазурита Варунада',
  'varunada-lazurite-fragment': 'Фрагмент лазурита Варунада',
  'varunada-lazurite-chunk': 'Кусок лазурита Варунада',
  'varunada-lazurite-gemstone': 'Драгоценный лазурит Варунада',
  'crown-of-insight': 'Корона прозрения',
  'heros-wit': 'Опыт героя',
  'adventurers-experience': 'Опыт искателя приключений',
  'wanderers-advice': 'Опыт странника',
  'teachings-of-charity': 'Учения о «Милосердии»',
  'guide-to-charity': 'Указания о «Милосердии»',
  'philosophies-of-charity': 'Философия о «Милосердии»',
  'teachings-of-glory': 'Учения о «Славе»',
  'guide-to-glory': 'Указания о «Славе»',
  'philosophies-of-glory': 'Философия о «Славе»',
  'teachings-of-prosperity': 'Учения о «Процветании»',
  'guide-to-prosperity': 'Указания о «Процветании»',
  'philosophies-of-prosperity': 'Философия о «Процветании»',
  'teachings-of-diligence': 'Учения о «Усердии»',
  'guide-to-diligence': 'Указания о «Усердии»',
  'philosophies-of-diligence': 'Философия о «Усердии»',
  'chimeric-core': 'Химерическое ядро',
  'symbiotic-chimeric-nucleus': 'Симбиотическое химерическое ядро',
  'prime-chimeric-nexus': 'Первозданный химерический узел',
  'ethereal-glimmershard': 'Эфирный мерцающий осколок',
  'ethereal-crystal': 'Эфирный кристалл',
  'ethereal-crystalscale-stone': 'Эфирный чешуйчатый камень',
  'recruits-insignia': 'Шеврон рядового',
  'sergeants-insignia': 'Шеврон сержанта',
  'lieutenants-insignia': 'Шеврон офицера',
  'firm-arrowhead': 'Прочный наконечник стрелы',
  'sharp-arrowhead': 'Острый наконечник стрелы',
  'weathered-arrowhead': 'Старый наконечник стрелы',
  'shattered-stability-anchor': 'Разбитый якорь стабильности',
  'effulgent-illusion-s-crown': 'Корона сияющей иллюзии',
  'damaged-flint': 'Повреждённый кремень',
  'ravager-s-broken-horn': 'Сломанный рог Разорителя',
  'effulgent-illusion-s-essence': 'Сущность сияющей иллюзии',
  'twisted-withered-branch': 'Искривлённая увядшая ветвь',
  'profaned-sprout': 'Осквернённый росток',
  'vagabond-s-cracked-armor': 'Треснувшая броня странника'
};

function inferMaterialRarity(key, category) {
  if (category === 'mora') return 3;
  if (category === 'character-experience') {
    if (key === 'heros-wit') return 4;
    if (key === 'adventurers-experience') return 3;
    if (key === 'wanderers-advice') return 2;
  }
  if (category === 'local-specialty') return 1;
  if (category === 'boss-material') return 4;
  if (category === 'talent-boss') return 5;
  if (category === 'talent-book') {
    if (key.startsWith('teachings-')) return 2;
    if (key.startsWith('guide-to-')) return 3;
    if (key.startsWith('philosophies-of-')) return 4;
  }
  if (category === 'character-ascension') {
    if (key.endsWith('-sliver')) return 2;
    if (key.endsWith('-fragment')) return 3;
    if (key.endsWith('-chunk')) return 4;
    if (key.endsWith('-gemstone')) return 5;
  }
  if (category === 'common-ascension') {
    if (/^(chimeric-core|ethereal-glimmershard|recruits-insignia|firm-arrowhead)$/.test(key)) return 2;
    if (/^(symbiotic-chimeric-nucleus|ethereal-crystal|sergeants-insignia|sharp-arrowhead)$/.test(key)) return 3;
    if (/^(prime-chimeric-nexus|ethereal-crystalscale-stone|lieutenants-insignia|weathered-arrowhead)$/.test(key)) return 4;
  }
  return null;
}

const item = (key, name, quantity, category, rarity = null) => ({
  key, name, nameEn: name, nameRu: RU_MATERIAL_NAMES[key] || null,
  quantity, category, rarity: rarity || inferMaterialRarity(key, category),
  source: 'GachaBase 7.3.50'
});

export const GACHABASE_EXTRA_MEDIA = {
  anastasya: {
    portrait: 'https://i.gachabase.net/clKrrBG_qfDv9jHuUE_GnqVlloP79lxQG9ay6m_lNAA/q:50/f:webp/plain/gi/assets/7d45a97221f1bab0b57a641ff1a25710.png',
    namecard: 'https://i.gachabase.net/H5IbUX80em0HNMhoEz_U2vxlmxtYJRvPG6S7As7Yr3I/q:50/f:webp/plain/gi/assets/82795afd9cd09cad987f2206ccfdd565.png'
  },
  danica: {
    portrait: 'https://i.gachabase.net/w2s_tdo3eVmW7_mi1ltevI75qLLnKL4oI4ooP0vV5TM/q:50/f:webp/plain/gi/assets/511fe3f27cd0857f3d7592d370fabddb.png',
    namecard: 'https://i.gachabase.net/7kchdy01F-0zi5awRvcnyCLxkdjGkrJfNidcSflZM_o/q:50/f:webp/plain/gi/assets/b6511c1e8796bc508977628ddae0f047.png'
  },
  pingmo: {
    portrait: 'https://i.gachabase.net/tpCsBmx2ne9t7A0CMLIFCCOuz0Omyd5HQy3_xSL__Qs/q:50/f:webp/plain/gi/assets/90edd6c17ee3bd0289e76e51c64f5fcf.png',
    namecard: 'https://i.gachabase.net/bcs-Tv94aRnsPlz_D96PM82cYzC_4YsDCqEz3gCslgA/q:50/f:webp/plain/gi/assets/9beea6715f7b8bc820720b947564b50f.png'
  },
  qingping: {
    portrait: 'https://i.gachabase.net/h9eG2-WpAq1aGhf_oVgaYzXzXDlAhVEBV93tKuYdQF4/q:50/f:webp/plain/gi/assets/fea1f8188e5a5deac14720af6384df91.png',
    namecard: 'https://i.gachabase.net/XimvdV4X0XKiTqKaJSNWc6_sroYtFfJ7k2WdJZBCbCM/q:50/f:webp/plain/gi/assets/d9d36ef90dbfa7e10069702c5163a029.png'
  }
};

export const GACHABASE_EXTRA_PLANS = {
  anastasya: {
    mora: 7050030,
    moraBreakdown: { leveling: 1672530, ascension: 420000, talents: 4957500, crafting: 0, total: 7050030 },
    level: { from: 1, to: 90 },
    characterExp: 8362650,
    talents: { normal: 10, skill: 10, burst: 10 },
    materials: [
      item('mora', 'Mora', 7050030, 'mora'),
      item('fairy-wormwood', 'Fairy Wormwood', 168, 'local-specialty'),
      item('shivada-jade-sliver', 'Shivada Jade Sliver', 1, 'character-ascension'),
      item('shivada-jade-fragment', 'Shivada Jade Fragment', 9, 'character-ascension'),
      item('shivada-jade-chunk', 'Shivada Jade Chunk', 9, 'character-ascension'),
      item('shivada-jade-gemstone', 'Shivada Jade Gemstone', 6, 'character-ascension'),
      item('crown-of-insight', 'Crown of Insight', 3, 'talent-boss'),
      item('teachings-of-charity', 'Teachings of Charity', 9, 'talent-book'),
      item('guide-to-charity', 'Guide to Charity', 63, 'talent-book'),
      item('philosophies-of-charity', 'Philosophies of Charity', 114, 'talent-book'),
      item('chimeric-core', 'Chimeric Core', 36, 'common-ascension'),
      item('symbiotic-chimeric-nucleus', 'Symbiotic Chimeric Nucleus', 96, 'common-ascension'),
      item('prime-chimeric-nexus', 'Prime Chimeric Nexus', 129, 'common-ascension'),
      item('shattered-stability-anchor', 'Shattered Stability Anchor', 46, 'boss-material'),
      item('effulgent-illusion-s-crown', "Effulgent Illusion's Crown", 18, 'talent-boss'),
      item('heros-wit', "Hero's Wit", 415, 'character-experience'),
      item('adventurers-experience', "Adventurer's Experience", 11, 'character-experience'),
      item('wanderers-advice', "Wanderer's Advice", 12, 'character-experience')

    ]
  },
  danica: {
    mora: 7050030,
    moraBreakdown: { leveling: 1672530, ascension: 420000, talents: 4957500, crafting: 0, total: 7050030 },
    level: { from: 1, to: 90 },
    characterExp: 8362650,
    talents: { normal: 10, skill: 10, burst: 10 },
    materials: [
      item('mora', 'Mora', 7050030, 'mora'),
      item('flockingweed', 'Flockingweed', 168, 'local-specialty'),
      item('vajrada-amethyst-sliver', 'Vajrada Amethyst Sliver', 1, 'character-ascension'),
      item('vajrada-amethyst-fragment', 'Vajrada Amethyst Fragment', 9, 'character-ascension'),
      item('vajrada-amethyst-chunk', 'Vajrada Amethyst Chunk', 9, 'character-ascension'),
      item('vajrada-amethyst-gemstone', 'Vajrada Amethyst Gemstone', 6, 'character-ascension'),
      item('crown-of-insight', 'Crown of Insight', 3, 'talent-boss'),
      item('teachings-of-glory', 'Teachings of Glory', 9, 'talent-book'),
      item('guide-to-glory', 'Guide to Glory', 63, 'talent-book'),
      item('philosophies-of-glory', 'Philosophies of Glory', 114, 'talent-book'),
      item('ethereal-glimmershard', 'Ethereal Glimmershard', 36, 'common-ascension'),
      item('ethereal-crystal', 'Ethereal Crystal', 96, 'common-ascension'),
      item('ethereal-crystalscale-stone', 'Ethereal Crystalscale Stone', 129, 'common-ascension'),
      item('twisted-withered-branch', 'Twisted Withered Branch', 18, 'talent-boss'),
      item('damaged-flint', 'Damaged Flint', 46, 'boss-material'),
      item('heros-wit', "Hero's Wit", 415, 'character-experience'),
      item('adventurers-experience', "Adventurer's Experience", 11, 'character-experience'),
      item('wanderers-advice', "Wanderer's Advice", 12, 'character-experience')

    ]
  },
  qingping: {
    mora: 7050030,
    moraBreakdown: { leveling: 1672530, ascension: 420000, talents: 4957500, crafting: 0, total: 7050030 },
    level: { from: 1, to: 90 },
    characterExp: 8362650,
    talents: { normal: 10, skill: 10, burst: 10 },
    materials: [
      item('mora', 'Mora', 7050030, 'mora'),
      item('clearwater-jade', 'Clearwater Jade', 168, 'local-specialty'),
      item('shivada-jade-sliver', 'Shivada Jade Sliver', 1, 'character-ascension'),
      item('shivada-jade-fragment', 'Shivada Jade Fragment', 9, 'character-ascension'),
      item('shivada-jade-chunk', 'Shivada Jade Chunk', 9, 'character-ascension'),
      item('shivada-jade-gemstone', 'Shivada Jade Gemstone', 6, 'character-ascension'),
      item('teachings-of-prosperity', 'Teachings of Prosperity', 9, 'talent-book'),
      item('guide-to-prosperity', 'Guide to Prosperity', 63, 'talent-book'),
      item('philosophies-of-prosperity', 'Philosophies of Prosperity', 114, 'talent-book'),
      item('crown-of-insight', 'Crown of Insight', 3, 'talent-boss'),
      item('recruits-insignia', "Recruit's Insignia", 36, 'common-ascension'),
      item('sergeants-insignia', "Sergeant's Insignia", 96, 'common-ascension'),
      item('lieutenants-insignia', "Lieutenant's Insignia", 129, 'common-ascension'),
      item('profaned-sprout', 'Profaned Sprout', 18, 'talent-boss'),
      item('vagabond-s-cracked-armor', "Vagabond's Cracked Armor", 46, 'boss-material'),
      item('heros-wit', "Hero's Wit", 415, 'character-experience'),
      item('adventurers-experience', "Adventurer's Experience", 11, 'character-experience'),
      item('wanderers-advice', "Wanderer's Advice", 12, 'character-experience')

    ]
  },
  pingmo: {
    mora: 7050030,
    moraBreakdown: { leveling: 1672530, ascension: 420000, talents: 4957500, crafting: 0, total: 7050030 },
    level: { from: 1, to: 90 },
    characterExp: 8362650,
    talents: { normal: 10, skill: 10, burst: 10 },
    materials: [
      item('mora', 'Mora', 7050030, 'mora'),
      item('glaze-lily', 'Glaze Lily', 168, 'local-specialty'),
      item('varunada-lazurite-sliver', 'Varunada Lazurite Sliver', 1, 'character-ascension'),
      item('varunada-lazurite-fragment', 'Varunada Lazurite Fragment', 9, 'character-ascension'),
      item('varunada-lazurite-chunk', 'Varunada Lazurite Chunk', 9, 'character-ascension'),
      item('varunada-lazurite-gemstone', 'Varunada Lazurite Gemstone', 6, 'character-ascension'),
      item('teachings-of-diligence', 'Teachings of Diligence', 9, 'talent-book'),
      item('guide-to-diligence', 'Guide to Diligence', 63, 'talent-book'),
      item('philosophies-of-diligence', 'Philosophies of Diligence', 114, 'talent-book'),
      item('crown-of-insight', 'Crown of Insight', 3, 'talent-boss'),
      item('firm-arrowhead', 'Firm Arrowhead', 36, 'common-ascension'),
      item('sharp-arrowhead', 'Sharp Arrowhead', 96, 'common-ascension'),
      item('weathered-arrowhead', 'Weathered Arrowhead', 129, 'common-ascension'),
      item('effulgent-illusion-s-essence', "Effulgent Illusion's Essence", 18, 'talent-boss'),
      item('ravager-s-broken-horn', "Ravager's Broken Horn", 46, 'boss-material'),
      item('heros-wit', "Hero's Wit", 415, 'character-experience'),
      item('adventurers-experience', "Adventurer's Experience", 11, 'character-experience'),
      item('wanderers-advice', "Wanderer's Advice", 12, 'character-experience')

    ]
  }
};

/**
 * Character pages supplied by GachaBase. The missing item icons are collected
 * from the calculator material tiles actually rendered on these pages.
 */
export const GACHABASE_EXTRA_CHARACTER_PAGES = {
  danica: 'https://gi.gachabase.net/characters/10000147/danica/beta?lang=en',
  anastasya: 'https://gi.gachabase.net/characters/10000149/anastasya/beta?lang=en',
  qingping: 'https://gi.gachabase.net/characters/10000144/qingping/beta?lang=en',
  pingmo: 'https://gi.gachabase.net/characters/10000142/pingmo/beta?lang=en'
};

/**
 * The two already verified CDN files remain direct sources. Two previously
 * blocked item-page requests are now resolved through Danica/Pingmo calculator pages.
 */
export const GACHABASE_EXTRA_MATERIAL_MEDIA = {
  'shattered-stability-anchor': {
    imageUrl: 'https://i.gachabase.net/YSFZft6oQ7xNq-6jcxrcq_NsIfCyfb8vjIHZ9aqSlKw/q%3A50/f%3Awebp/plain/gi/assets/e29b25b8b0781014bb2c7500b03d6a2f.png'
  },
  'damaged-flint': { characterKey: 'danica' },
  'ravager-s-broken-horn': { characterKey: 'pingmo' },
  'effulgent-illusion-s-essence': { characterKey: 'pingmo' },
  'effulgent-illusion-s-crown': {
    imageUrl: 'https://kaption.one/img/characters/genshin/material/UI_ItemIcon_113095.webp'
  }
};

export const GACHABASE_EXTRA_MATERIALS = Object.values(GACHABASE_EXTRA_PLANS)
  .flatMap((plan) => plan.materials)
  .reduce((map, material) => {
    const current = map[material.key] || {};
    map[material.key] = { ...current, ...material };
    return map;
  }, {});
