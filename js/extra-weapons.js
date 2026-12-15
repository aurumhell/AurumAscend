/* Дополнительные beta-оружия GachaBase, которых ещё может не быть в основном API. */
(() => {
  'use strict';

  const ascensionMaterials = [
    { key: 'ethereal-glimmershard', name: 'Ethereal Glimmershard', quantity: 15, rarity: 2, category: 'weapon-ascension' },
    { key: 'ethereal-crystal', name: 'Ethereal Crystal', quantity: 23, rarity: 3, category: 'weapon-ascension' },
    { key: 'ethereal-crystalscale-stone', name: 'Ethereal Crystalscale Stone', quantity: 27, rarity: 4, category: 'weapon-ascension' },
    { key: 'snowborn-heartshard', name: 'Snowborn Heartshard', quantity: 23, rarity: 2, category: 'weapon-ascension' },
    { key: 'snowborn-mirrorheart', name: 'Snowborn Mirrorheart', quantity: 27, rarity: 3, category: 'weapon-ascension' },
    { key: 'snowborn-heart-of-ignorance', name: 'Snowborn Heart of Ignorance', quantity: 41, rarity: 4, category: 'weapon-ascension' },
    { key: 'the-frost-emperor-s-revival', name: "The Frost Emperor's Revival", quantity: 5, rarity: 2, category: 'weapon-ascension' },
    { key: 'the-frost-emperor-s-ceremony', name: "The Frost Emperor's Ceremony", quantity: 14, rarity: 3, category: 'weapon-ascension' },
    { key: 'the-frost-emperor-s-lament', name: "The Frost Emperor's Lament", quantity: 14, rarity: 4, category: 'weapon-ascension' },
    { key: 'the-frost-emperor-s-farewell', name: "The Frost Emperor's Farewell", quantity: 6, rarity: 5, category: 'weapon-ascension' }
  ];

  const silverdawnEffect = "The equipping character gains White Crown's Bequest for 6s after using an Elemental Skill or Elemental Burst, increasing their ATK by 40% and Stellar Glimmer reaction CRIT DMG by 40%. Its duration is extended by 3s when the equipping character triggers a Stellar Glimmer reaction or deals Stellar Glimmer reaction DMG while White Crown's Bequest is active. This extension can occur once every 0.1s, up to 8 times per instance of White Crown's Bequest. Additionally, the equipping character regenerates 10 Elemental Energy when they trigger a Stellar Glimmer reaction or deal Stellar Glimmer reaction DMG, up to once every 18s. These effects can be triggered even when the equipping character is off-field.";
  const torrentsEffect = "The equipping character's ATK is increased by 16%. When their Electro attacks hit opponents, they gain Attendant's Measure for 15s: the Stellar-Conduct reaction DMG dealt by the active party member is increased by 20%. While this effect is active, hits from the equipping character's attacks that trigger Stellar-Conduct or are considered to deal Stellar-Conduct reaction DMG enhance the effect, granting the equipping character an additional 16% ATK and the active party member an additional 20% Stellar-Conduct reaction DMG bonus. These effects can be triggered even when the equipping character is off-field.";

  window.AURUM_EXTRA_WEAPONS = [
    {
      key: 'silverdawn',
      id: 15517,
      name: 'Silverdawn',
      type: 'Bow',
      rarity: 5,
      description: "A longbow as pure as a winter dawn, said to have been forged in the first crystal flame ever ignited in a Kresnik's Torch.",
      base_atk: 674,
      sub_stat: 'CRIT DMG',
      stats: { max_level: 90, sub_stat: { percent: true }, levels: [{ level: 90, atk: 674, sub_stat: 44.1 }] },
      growth: { max_level: 90 },
      passive_name: 'White Star Overture',
      passive_desc: silverdawnEffect,
      passive_upgrades: [silverdawnEffect],
      refinementLevels: 1,
      mora: 225000,
      weaponExp: 9064450,
      materials: ascensionMaterials.map((item) => ({ ...item })),
      signatureCharacter: { key: 'anastasya', name: 'Anastasya', nameRu: 'Анастасия', vision: 'Cryo', weapon: 'Bow', rarity: 5 },
      sourceUrl: 'https://gi.gachabase.net/weapons/15517/silverdawn/beta?lang=en'
    },
    {
      key: 'torrents-of-spring',
      id: 12517,
      name: 'Torrents of Spring',
      type: 'Claymore',
      rarity: 5,
      description: "A colossal sword as weighty as a ship's anchor. Legend has it that it once belonged to the founder of Port Belovodye.",
      base_atk: 741,
      sub_stat: 'ATK%',
      stats: { max_level: 90, sub_stat: { percent: true }, levels: [{ level: 90, atk: 741, sub_stat: 16.5 }] },
      growth: { max_level: 90 },
      passive_name: 'Wavebreaking Thunder',
      passive_desc: torrentsEffect,
      passive_upgrades: [torrentsEffect],
      refinementLevels: 1,
      mora: 225000,
      weaponExp: 9064450,
      materials: ascensionMaterials.map((item) => ({ ...item })),
      signatureCharacter: { key: 'danica', name: 'Danica', nameRu: 'Даника', vision: 'Electro', weapon: 'Claymore', rarity: 5 },
      sourceUrl: 'https://gi.gachabase.net/weapons/12517/torrents-of-spring/beta?lang=en'
    }
  ];
})();
