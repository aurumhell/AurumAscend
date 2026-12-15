/* Beta-оружия GachaBase: самостоятельные списки материалов и локальные переводы. */
(() => {
  'use strict';
  const weaponExpMaterials = [
    {key:'mystic-enhancement-ore',name:'Mystic Enhancement Ore',quantity:906,rarity:3,category:'weapon-exp',image:'https://enka.network/ui/UI_ItemIcon_104013.png'},
    {key:'fine-enhancement-ore',name:'Fine Enhancement Ore',quantity:2,rarity:2,category:'weapon-exp',image:'https://enka.network/ui/UI_ItemIcon_104012.png'},
    {key:'enhancement-ore',name:'Enhancement Ore',quantity:2,rarity:1,category:'weapon-exp',image:'https://enka.network/ui/UI_ItemIcon_104011.png'}
  ];
  const silverdawnMaterials = [
    {key:'ethereal-glimmershard',name:'Ethereal Glimmershard',quantity:15,rarity:2,category:'weapon-ascension'},
    {key:'ethereal-crystal',name:'Ethereal Crystal',quantity:23,rarity:3,category:'weapon-ascension'},
    {key:'ethereal-crystalscale-stone',name:'Ethereal Crystalscale Stone',quantity:27,rarity:4,category:'weapon-ascension'},
    {key:'snowborn-heartshard',name:'Snowborn Heartshard',quantity:23,rarity:2,category:'weapon-ascension'},
    {key:'snowborn-mirrorheart',name:'Snowborn Mirrorheart',quantity:27,rarity:3,category:'weapon-ascension'},
    {key:'snowborn-heart-of-ignorance',name:'Snowborn Heart of Ignorance',quantity:41,rarity:4,category:'weapon-ascension'},
    {key:'the-frost-emperor-s-revival',name:"The Frost Emperor's Revival",quantity:5,rarity:2,category:'weapon-ascension'},
    {key:'the-frost-emperor-s-ceremony',name:"The Frost Emperor's Ceremony",quantity:14,rarity:3,category:'weapon-ascension'},
    {key:'the-frost-emperor-s-lament',name:"The Frost Emperor's Lament",quantity:14,rarity:4,category:'weapon-ascension'},
    {key:'the-frost-emperor-s-farewell',name:"The Frost Emperor's Farewell",quantity:6,rarity:5,category:'weapon-ascension'},
    ...weaponExpMaterials
  ];
  const torrentsMaterials = [
    {key:'rise-of-the-pale-star-army',name:'Rise of the Pale Star Army',quantity:5,rarity:2,category:'weapon-ascension'},
    {key:'muster-of-the-pale-star-army',name:'Muster of the Pale Star Army',quantity:14,rarity:3,category:'weapon-ascension'},
    {key:'clarion-of-the-pale-star-army',name:'Clarion of the Pale Star Army',quantity:14,rarity:4,category:'weapon-ascension'},
    {key:'triumph-of-the-pale-star-army',name:'Triumph of the Pale Star Army',quantity:6,rarity:5,category:'weapon-ascension'},
    {key:'accreted-fragment',name:'Accreted Fragment',quantity:15,rarity:2,category:'weapon-ascension'},
    {key:'accreted-mass',name:'Accreted Mass',quantity:23,rarity:3,category:'weapon-ascension'},
    {key:'accreted-growth',name:'Accreted Growth',quantity:27,rarity:4,category:'weapon-ascension'},
    {key:'chimeric-core',name:'Chimeric Core',quantity:23,rarity:2,category:'weapon-ascension'},
    {key:'symbiotic-chimeric-nucleus',name:'Symbiotic Chimeric Nucleus',quantity:27,rarity:3,category:'weapon-ascension'},
    {key:'prime-chimeric-nexus',name:'Prime Chimeric Nexus',quantity:41,rarity:4,category:'weapon-ascension'},
    ...weaponExpMaterials
  ];
  const silverdawnEffect = "The equipping character gains White Crown's Bequest for 6s after using an Elemental Skill or Elemental Burst, increasing their ATK by 40% and Stellar Glimmer reaction CRIT DMG by 40%. Its duration is extended by 3s when the equipping character triggers a Stellar Glimmer reaction or deals Stellar Glimmer reaction DMG while White Crown's Bequest is active. This extension can occur once every 0.1s, up to 8 times per instance of White Crown's Bequest. Additionally, the equipping character regenerates 10 Elemental Energy when they trigger a Stellar Glimmer reaction or deal Stellar Glimmer reaction DMG, up to once every 18s. These effects can be triggered even when the equipping character is off-field.";
  const silverdawnEffectRu = "После применения элементального навыка или взрыва стихии экипирующий персонаж на 6 сек. получает эффект «Дар Белой короны», повышающий силу атаки на 40%, а крит. урон реакции «Звёздное сияние» — на 40%. Если персонаж вызывает реакцию «Звёздное сияние» или наносит ею урон, длительность эффекта увеличивается на 3 сек. Такое продление может срабатывать раз в 0,1 сек. и не более 8 раз за одно действие эффекта. Кроме того, при вызове реакции «Звёздное сияние» или нанесении ею урона персонаж восстанавливает 10 ед. энергии. Этот эффект срабатывает не чаще одного раза в 18 сек. Все эффекты могут срабатывать, даже когда персонаж не находится на поле боя.";
  const torrentsEffect = "The equipping character's ATK is increased by 16%. When their Electro attacks hit opponents, they gain Attendant's Measure for 15s: the Stellar-Conduct reaction DMG dealt by the active party member is increased by 20%. While this effect is active, hits from the equipping character's attacks that trigger Stellar-Conduct or are considered to deal Stellar-Conduct reaction DMG enhance the effect, granting the equipping character an additional 16% ATK and the active party member an additional 20% Stellar-Conduct reaction DMG bonus. These effects can be triggered even when the equipping character is off-field.";
  const torrentsEffectRu = "Сила атаки экипирующего персонажа повышается на 16%. Когда его атаки Электро поражают противников, он на 15 сек. получает эффект «Мера служанки»: урон реакции «Электропроводимость», наносимый активным персонажем отряда, повышается на 20%. Пока действует эффект, попадания атак экипирующего персонажа, вызывающих «Электропроводимость» или считающихся уроном этой реакции, усиливают его: сила атаки экипирующего персонажа дополнительно повышается на 16%, а бонус урона реакции «Электропроводимость» активного персонажа отряда — ещё на 20%. Эффекты могут срабатывать, даже когда экипирующий персонаж не находится на поле боя.";
  window.AURUM_EXTRA_WEAPONS = [
    {key:'silverdawn',id:15517,name:'Silverdawn',nameRu:'Серебряный рассвет',type:'Bow',rarity:5,
     description:"A longbow as pure as a winter dawn, said to have been forged in the first crystal flame ever ignited in a Kresnik's Torch.",
     descriptionRu:'Длинный лук, чистый, как зимний рассвет. Говорят, его выковали из первого кристального пламени, зажжённого в Факеле Кресника.',
     base_atk:674,sub_stat:'CRIT DMG',stats:{max_level:90,sub_stat:{percent:true},levels:[{level:90,atk:674,sub_stat:44.1}]},growth:{max_level:90},
     passive_name:'White Star Overture',passive_name_ru:'Увертюра Белой звезды',passive_desc:silverdawnEffect,passive_desc_ru:silverdawnEffectRu,
     passive_upgrades:[silverdawnEffect],passive_upgrades_ru:[silverdawnEffectRu],refinementLevels:1,mora:1131445,materials:silverdawnMaterials,
     signatureCharacter:{key:'anastasya',name:'Anastasya',nameRu:'Анастасия (Царица)',vision:'Cryo',weapon:'Bow',rarity:5,img:{icon:'tsaritsa-icon.png'}},
     materialsSourceUrl:'https://uu-top.com/en/blog/tsaritsa-materials-guide',sourceUrl:'https://gi.gachabase.net/weapons/15517/silverdawn/beta?lang=en'},
    {key:'torrents-of-spring',id:12517,name:'Torrents of Spring',nameRu:'Весенние потоки',type:'Claymore',rarity:5,
     description:"A colossal sword as weighty as a ship's anchor. Legend has it that it once belonged to the founder of Port Belovodye.",
     descriptionRu:'Гигантский меч, тяжёлый, словно корабельный якорь. По легенде, он когда-то принадлежал основателю порта Беловодье.',
     base_atk:741,sub_stat:'ATK%',stats:{max_level:90,sub_stat:{percent:true},levels:[{level:90,atk:741,sub_stat:16.5}]},growth:{max_level:90},
     passive_name:'Wavebreaking Thunder',passive_name_ru:'Гром, раскалывающий волны',passive_desc:torrentsEffect,passive_desc_ru:torrentsEffectRu,
     passive_upgrades:[torrentsEffect],passive_upgrades_ru:[torrentsEffectRu],refinementLevels:1,mora:1131445,materials:torrentsMaterials,
     signatureCharacter:{key:'danica',name:'Danica',nameRu:'Даника',vision:'Electro',weapon:'Claymore',rarity:5,img:{icon:'danica-icon.webp'}},
     materialsSourceUrl:'https://uu-top.com/en/blog/danica-materials-guide',sourceUrl:'https://gi.gachabase.net/weapons/12517/torrents-of-spring/beta?lang=en'}
  ];
})();
