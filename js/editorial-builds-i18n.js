(() => {
  'use strict';
  window.AURUM_EDITORIAL_BUILDS_EN = {
    anastasya: {
      roles: {
        dps: {
          label:'Main DPS · Honor',
          subtitle:'Honor · on-field Stellar Glimmer DPS',
          intro:'Use the held Skill to enter Honor, then deal the main damage with the empowered sequence and Burst. Silverdawn increases ATK and Stellar Glimmer CRIT DMG while restoring Energy.',
          weapons:[
            {name:'Silverdawn',rank:'Signature · Best in Slot · 5★',note:'CRIT DMG, ATK, Stellar Glimmer CRIT DMG and Energy restoration.'},
            {name:'The First Great Magic',rank:'Strong alternative · 5★',note:'CRIT DMG and ATK; its Charged Attack bonus is not used in Honor.'},
            {name:'Polar Star',rank:'Strong alternative · 5★',note:'CRIT Rate and ATK; Skill, Burst and Normal Attack hits build its stacks quickly.'},
            {name:'Aqua Simulacra',rank:'Strong alternative · 5★',note:'CRIT DMG and a personal damage bonus that works off-field.'},
            {name:'Thundering Pulse',rank:'Strong alternative · 5★',note:'CRIT DMG and ATK; the Normal Attack bonus is useful in her on-field mode.'},
            {name:'Jade Vista',rank:'Best 4★ · Battle Pass',note:'CRIT Rate and a party-element-dependent ATK or Elemental Mastery bonus.'},
            {name:'Song of Stillness',rank:'Craftable option · 4★',note:'ATK% and a damage bonus after healing; use it with reliable healing.'}
          ],
          artifacts:[
            {name:'Epochal Advent · 4-piece',rank:'Best general set',note:'Grants ATK and stacking CRIT Rate for Cryo and Stellar Glimmer reaction damage; works in both modes.'},
            {name:'Disenchantment in Deep Shadow · 4-piece',rank:'Stellar-Conduct alternative',note:'Increases Stellar-Conduct and CRIT Rate against affected enemies; it does not benefit Stellar-Swirl teams.'},
            {name:"Gladiator's Finale · 2-piece",rank:'Temporary 2+2 set',note:'Pair with Shimenawa or another ATK% +18% set while farming a full set.'},
            {name:"Shimenawa's Reminiscence · 2-piece",rank:'2+2 alternative',note:'Another ATK% +18% option; choose the pieces with better substats.'}
          ],
          mainStats:['Sands: ATK%','Goblet: ATK%','Circlet: CRIT Rate / CRIT DMG'],
          substats:['CRIT DMG','CRIT Rate','ATK%','Energy Recharge to rotation needs'],
          targets:'DPS targets: 2,000+ ATK (already caps the party’s +14% Stellar Jubilee bonus), 50–60% CRIT Rate with Epochal Advent or 60–70% with other sets, 200–220%+ CRIT DMG and 100–120% ER. Add ER if Burst is not ready for the next window.',
          teams:[
            {name:'Stellar-Conduct · Anastasya carry',note:'Anastasya is on-field; Odette and Danica support her, while Yae Miko provides off-field Electro.'},
            {name:'Stellar-Conduct · alternative',note:'Alyosha C6 can replace the Electro slot. Without C6, consider Fischl, Kuki Shinobu or Beidou.'}
          ],
          rotation:[
            'Set up Odette, Danica and your Electro support before Anastasya takes the field.',
            'Switch to Anastasya and hold her Elemental Skill to enter Honor.',
            'Use her Elemental Burst and perform the empowered on-field sequence.',
            'Deal Stellar damage to shorten the Seal lockout; plan the rotation around the team’s mechanic rather than swapping early.'
          ],
          talent:'Elemental Skill > Elemental Burst >>> Normal Attack. Her empowered sequence scales with Skill level; Normal Attack talent can be left low.',
          usage:'Hold Skill for Honor, prepare team buffs beforehand, then use the Burst window and empowered sequence for on-field damage.'
        },
        support: {
          label:'Off-field Support · Love',
          subtitle:'Love · off-field Stellar Glimmer support',
          intro:'Tap the Skill to summon the Palestar Crown, which follows the active character and applies Cryo. Use Burst to buff Stellar Glimmer reaction damage, then switch to the on-field carry.',
          weapons:[
            {name:'Breezeborne Refrain',rank:'Best team option · 4★',note:'Provides Energy Recharge and a teamwide Stellar Glimmer DMG bonus; stronger refinements increase the party buff.'},
            {name:'Elegy for the End',rank:'Team buff · 5★',note:'Energy Recharge, Elemental Mastery and ATK for the whole party.'},
            {name:'Silverdawn',rank:'Personal damage and Energy · 5★',note:'Improves her own reaction damage, restores Energy and works off-field.'},
            {name:'Favonius Warbow',rank:'Energy alternative · 4★',note:'Helps Anastasya and teammates meet their Energy requirements.'}
          ],
          artifacts:[
            {name:'Heart of the Furnace · 4-piece',rank:'Best team set',note:'Grants the party +50% Stellar Glimmer DMG if no teammate already carries it.'},
            {name:'Tenacity of the Millelith · 4-piece',rank:'Alternative support set',note:'Provides +20% party ATK and Shield Strength when Heart of the Furnace is already used.'},
            {name:'Noblesse Oblige · 4-piece',rank:'Burst support alternative',note:'Grants +20% party ATK after Burst if the set is free.'}
          ],
          mainStats:['Sands: ATK% / Energy Recharge','Goblet: ATK%','Circlet: CRIT Rate / CRIT DMG'],
          substats:['Energy Recharge to team requirements','CRIT Rate','CRIT DMG','ATK%'],
          targets:'Support targets: 130–150% ER with Silverdawn and 150–165% with other weapons. 2,000 ATK already caps the +14% Stellar Jubilee bonus. Use remaining substats for CRIT; add more ER if Burst is not ready every rotation.',
          teams:[
            {name:'Stellar-Conduct · Mitya carry',note:'Anastasya supports Mitya from off-field: the Palestar Crown adds Cryo and damage, while her Love Burst boosts the team’s Stellar Glimmer reactions. Valeriy shields and buffs Stellar-Conduct; Danica or Yae Miko can replace him.'},
            {name:'Stellar-Swirl · Vesna carry',note:'Anastasya supports Vesna from off-field. Vesna swirls Cryo from Anastasya and Odette into Stellar Swirl, while Vodyanitsa buffs the party; Faruzan is an alternative.'}
          ],
          rotation:[
            'Tap Elemental Skill to enter Love and summon the Palestar Crown.',
            'Use the other supports’ Skills and Bursts, then prepare the main damage dealer.',
            'Use Anastasya’s Burst and switch to the on-field character.',
            'Deal Stellar damage to maintain the mechanic and shorten her lockout.'
          ],
          talent:'Elemental Burst > Elemental Skill >>> Normal Attack. Burst provides the team bonus; Skill powers the Palestar Crown.',
          usage:'Tap Skill, use Burst, then leave the field. Her value is team buffs and off-field Cryo/Reaction support rather than extended field time.'
        }
      }
    },
    danica: {
      roles: {
        support: {
          label:'Support · Royal Guard',
          subtitle:'Royal Guard · shield, RES shred and ATK buff',
          intro:'Support Danica is built around Storm Anchor, Will to Protect and her Burst. Set up the Anchor, let your active Cryo/Electro teammate build Will, then swap back for the shield and Royal Guard before using Burst inside a Polestar Field.',
          weapons:[
            {name:'Torrents of Spring',rank:'Signature · Best in Slot · 5★',note:'High Base ATK, ATK% and a Stellar-Conduct DMG buff for the active character; the passive works off-field.'},
            {name:"Wolf's Gravestone",rank:'Strong alternative · 5★',note:'High ATK improves her party buff and shield; its low-HP passive also buffs the party.'},
            {name:'Skyward Pride',rank:'ATK and Energy · 5★',note:'High Base ATK and Energy Recharge help both her buff and Burst uptime.'},
            {name:'Blazing Lionfang',rank:'Free 7.3 event weapon · 4★',note:'Provides ER and ATK after staying off-field; a strong support option.'},
            {name:'Favonius Greatsword',rank:'Team Energy · 4★',note:'Lowers the whole team’s Energy needs, but its low Base ATK reduces Danica’s buff. Build CRIT Rate to trigger the passive.'},
            {name:'Mailed Flower',rank:'Anchor damage · 4★',note:'ATK and Elemental Mastery improve her off-field Anchor damage.'}
          ],
          artifacts:[
            {name:'Heart of the Furnace · 4-piece',rank:'Best team set',note:'Grants the party +50% Stellar Glimmer DMG and increases Danica’s ATK if no teammate already carries it.'},
            {name:'Tenacity of the Millelith · 4-piece',rank:'Alternative when Heart is occupied',note:'Frequent Anchor hits maintain +20% party ATK and Shield Strength.'},
            {name:'Noblesse Oblige · 4-piece',rank:'Burst support alternative',note:'Provides +20% party ATK after Burst if the other support sets are already used.'}
          ],
          mainStats:['Sands: ATK% / Energy Recharge','Goblet: ATK%','Circlet: ATK% / CRIT Rate (Favonius)'],
          substats:['Energy Recharge until Burst is reliable','ATK%','CRIT Rate for Favonius','CRIT DMG and Elemental Mastery after core needs'],
          targets:'Practical targets: 17–20k HP, 2,200–2,400 ATK, 110–200 EM, 60–70% CRIT Rate and 140–150% CRIT DMG. ER: 140–160% with double Electro, around 180% as solo Electro without Favonius, or 105–120% with triple Electro. 2,000 ATK caps Stellar Jubilee’s +14%; 4,000 in-combat ATK caps the Burst’s +400 party ATK at talent level 10.',
          teams:[
            {name:'Stellar-Conduct · Anastasya',note:'Anastasya carries on-field; Danica shields, shreds RES and buffs ATK, Odette buffs Stellar Glimmer, and Yae Miko supplies off-field Electro.'},
            {name:'Stellar-Conduct · Sandrone',note:'Sandrone benefits from Danica’s ATK buff; Storm Anchor shreds Cryo and Electro RES.'},
            {name:'Budget Stellar-Conduct',note:'Cryo Traveler drives on-field, Alyosha adds Electro and buffs, and Qiqi heals while applying Cryo.'}
          ],
          rotation:[
            'Use E to summon Storm Anchor, then switch to an active Cryo/Electro teammate.',
            'Two Cryo or Electro hits against enemies fill Will to Cleanse.',
            'Switch back to Danica: Will to Protect creates the shield and enters Royal Guard, refreshing the Anchor.',
            'Use Q inside a Polestar Field for the party ATK buff, then switch to your main damage dealer.'
          ],
          talent:'Burst > Skill >>> Normal Attack. Burst provides the party ATK buff; Skill improves shield strength and Anchor damage. Normal Attacks can stay at level 1.',
          usage:'4,000 ATK is the cap for her Burst’s +400 ATK at talent level 10, not the minimum for a useful support build. Secure Burst uptime first, then add ATK. 2,000 ATK already caps the +14% Stellar Jubilee bonus.'
        },
        dps: {
          label:'On-field DPS · Cleaner',
          subtitle:'Cleaner · on-field Stellar-Conduct',
          intro:'DPS Danica uses Maid: Cleaner. After E, build Will with Normal Attacks, then use Will to Purge; Q inside a Polestar Field fills Will and boosts Will to Purge. Her key damage scales as ATK, not Electro DMG Bonus.',
          weapons:[
            {name:'Torrents of Spring',rank:'Signature · 5★',note:'Strong ATK bonus and Stellar-Conduct DMG; Will to Purge counts as Stellar-Conduct DMG.'},
            {name:'A Thousand Blazing Suns',rank:'Strong alternative · 5★',note:'CRIT Rate, ATK and CRIT DMG after Skill/Burst; fits her Cleaner window.'},
            {name:'A Teaspoon of Transcendence',rank:'CRIT DMG · 5★',note:'ATK and CRIT DMG; Charged Attack passive is not used, so treat it mainly as a stat stick.'},
            {name:'Beacon of the Reed Sea',rank:'Alternative · 5★',note:'CRIT Rate and ATK after Skill hits; second ATK effect requires taking damage.'},
            {name:'Forged by the Golden Melody',rank:'Best 4★ option',note:'CRIT Rate and rotating ATK, Elemental Mastery and Stellar Glimmer buffs.'},
            {name:'Blade of Atonement',rank:'Accessible alternative · 4★',note:'ATK%, EM after a reaction and additional ATK after Stellar Glimmer.'}
          ],
          artifacts:[
            {name:'Disenchantment in Deep Shadow · 4-piece',rank:'Best DPS set',note:'+40% Stellar-Conduct and +16% CRIT Rate against affected enemies; Will to Purge benefits from the Stellar-Conduct bonus.'},
            {name:'Heart of the Furnace · 4-piece',rank:'Team option',note:'If no teammate already carries it, this set boosts the whole party’s Stellar Glimmer damage.'},
            {name:'Disenchantment in Deep Shadow + Heart of the Furnace · 2+2',rank:'Temporary build',note:'Two ATK% +18% bonuses while farming a full set.'}
          ],
          mainStats:['Sands: ATK%','Goblet: ATK% / Electro DMG Bonus','Circlet: CRIT Rate / CRIT DMG'],
          substats:['CRIT Rate','CRIT DMG','ATK%','Energy Recharge to rotation needs','Elemental Mastery'],
          targets:'DPS targets: 17–20k HP, 2,300–2,400 ATK, 110–140 EM, 120–130% ER, 60–70% CRIT Rate and 140–165% CRIT DMG. 2,000 ATK already caps Stellar Jubilee’s +14%.',
          teams:[
            {name:'Cleaner · Stellar-Conduct',note:'Danica stays on-field; Anastasya in Love buffs Stellar Glimmer, Odette supplies Cryo and buffs, and Yae Miko adds Electro.'},
            {name:'Cleaner · budget team',note:'Cryo Traveler and Alyosha enable Stellar-Conduct, Qiqi heals and applies Cryo, and Danica stays on-field.'}
          ],
          rotation:[
            'Set up Odette and the Electro supports before Danica takes the field.',
            'Use E to summon Storm Anchor.',
            'Build Will with Normal Attacks to 100, then use E for Will to Purge and enter Cleaner.',
            'Use Q inside a Polestar Field; alternate Normal Attacks and Will to Purge until the fifth Purge ends the form.'
          ],
          talent:'Skill > Burst >>> Normal Attack. Will to Purge and Anchor attacks scale with Skill level; Normal Attack can stay at level 1.',
          usage:'Will to Purge counts as Stellar-Conduct DMG, so ATK% is usually more valuable than an Electro goblet. Anchor attacks scale with Skill level, not the Normal Attack talent.'
        }
      }
    }
  };
})();