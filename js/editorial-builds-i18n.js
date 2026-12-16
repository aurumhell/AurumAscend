(() => {
  'use strict';
  window.AURUM_EDITORIAL_BUILDS_EN = {
    anastasya: {
      roles: {
        dps: {
          label:'On-field DPS',subtitle:'Anastasya on field',
          intro:'A personal-damage build focused on Stellar Conduction. Silverdawn increases Anastasya’s damage and helps with Energy requirements.',
          weapons:[
            {name:'Silverdawn',rank:'Best option · 5★',note:'Signature bow with CRIT DMG, ATK, Stellar Radiance bonuses and Energy support.'},
            {name:'Jade Vista',rank:'Best alternative · 4★',note:'A strong option for her on-field playstyle when the team already covers Energy needs.'},
            {name:'Elegy for the End',rank:'Team option · 5★',note:'Choose it when strengthening the whole team matters more than Anastasya’s personal damage.'},
            {name:'Favonius Warbow',rank:'Energy alternative · 4★',note:'Helps the team use Bursts more often, at the cost of some personal damage.'}
          ],
          artifacts:[
            {name:'Epochal Advent · 4-piece',rank:'General-purpose set',note:'A consistent option for an on-field damage build.'},
            {name:'Disenchantment in Deep Shadow · 4-piece',rank:'Stellar Conduction focus',note:'Specialized for Stellar Conduction, with reaction damage and a more convenient CRIT Rate profile.'}
          ],
          mainStats:['Sands: ATK%','Goblet: ATK%','Circlet: CRIT Rate / CRIT DMG'],
          substats:['Energy Recharge to team requirements','CRIT Rate and CRIT DMG','ATK%','Elemental Mastery'],
          targets:'On-field Energy Recharge guideline: roughly 100–140%. The exact requirement depends on a second Cryo unit, weapon choice and Burst frequency.',
          teams:[
            {name:'Stellar Conduction · standard',note:'A balanced on-field team: Odette and Danica provide support, while Yae Miko supplies Electro application and additional damage.'},
            {name:'Stellar Conduction · alternative',note:'Alyosha C6 can replace the Electro slot. Without C6, consider Fischl, Kuki Shinobu or Beidou.'}
          ],
          rotation:[
            'Before Anastasya takes the field, use Odette’s, Danica’s and the Electro support’s abilities and Bursts.',
            'Switch to Anastasya and hold her Elemental Skill to enter the Glory stance.',
            'Use her Elemental Burst in the offensive stance, then perform the empowered attack sequence.',
            'While the Burst mechanic locks the team, avoid planning an urgent character swap. Deal Stellar reaction damage to shorten the downtime.'
          ],
          talent:'For the on-field role, prioritize Elemental Skill and Elemental Burst. Normal Attacks matter in the offensive stance. Her two modes make a generic talent priority unreliable.',
          usage:'Hold the Skill to enter the offensive mode, prepare team buffs beforehand, then use the Burst window for on-field damage.'
        },
        support:{
          label:'Support',subtitle:'Off-field Anastasya',
          intro:'A team-support build with periodic Cryo damage. In the Love stance, Anastasya leaves the Polar Star Crown on the field, buffs Stellar reactions and can safely switch out after her Burst.',
          weapons:[
            {name:'Breezeborne Refrain',rank:'Team choice · 4★',note:'At higher refinement it grants a strong Stellar Radiance bonus to the team and can outperform her signature in total team damage.'},
            {name:'Elegy for the End',rank:'Team choice · 5★',note:'Provides Energy Recharge and a teamwide buff.'},
            {name:'Silverdawn',rank:'Personal damage and Energy · 5★',note:'A strong signature weapon, although a team-support bow can provide more overall value in this role.'},
            {name:'Favonius Warbow',rank:'Energy alternative · 4★',note:'Use it when Anastasya or her teammates need more Energy to maintain their rotations.'}
          ],
          artifacts:[
            {name:'Heart of the Furnace · 4-piece',rank:'Stellar reaction support',note:'The preferred team set when no other teammate is already using it.'},
            {name:'Tenacity of the Millelith · 4-piece',rank:'Support alternative',note:'Use it when the team has no other convenient carrier.'},
            {name:'Epochal Advent · 4-piece',rank:'General-purpose option',note:'A reasonable choice when personal damage matters more than maximizing team buffs.'}
          ],
          mainStats:['Sands: ATK%','Goblet: ATK%','Circlet: CRIT Rate / CRIT DMG'],
          substats:['Energy Recharge','CRIT Rate / CRIT DMG','ATK%','Elemental Mastery'],
          targets:'A typical Energy Recharge guideline is around 130–150%; the practical range can reach 130–180% depending on teammates and weapons.',
          teams:[
            {name:'Stellar Conduction · support',note:'Sandrone stays on field while Anastasya buffs Stellar Conduction and deals damage from off field.'},
            {name:'Stellar Swirl · example team',note:'Sandrone is the on-field damage dealer. Odette and Yae Miko support Stellar reactions; adjust the final slot for the reaction the team needs.'}
          ],
          rotation:[
            'Tap the Elemental Skill to enter the Love stance and summon the Polar Star Crown.',
            'Use the other supports’ Skills and Bursts, then prepare the main damage dealer.',
            'Use Anastasya’s Elemental Burst and switch to the on-field character.',
            'Deal Stellar damage to maintain the mechanic and shorten Anastasya’s lockout period.'
          ],
          talent:'Prioritize Elemental Skill and Elemental Burst. Normal Attacks are rarely needed in the support role.',
          usage:'Tap the Skill, use the Burst, then leave the field. Her value here is team buffs and Stellar reaction support rather than extended field time.'
        }
      }
    },
    danica: {
      roles: {
        support: {
          label:'Support',subtitle:'Danica · support build',
          intro:'Prioritize reliable Burst uptime and high ATK. Do not sacrifice Energy Recharge just to reach 4,000 ATK: that figure is the cap for her buff, not a mandatory target for a functional build.',
          weapons:[
            {name:'Torrents of Spring',rank:'Signature · 5★',note:'Makes a high ATK total easier to reach and increases the active character’s Stellar Conduction damage.'},
            {name:'Favonius Greatsword',rank:'Best Energy option · 4★',note:'Use it when Danica or the team cannot recharge their Bursts consistently. Reliable rotations matter more than maximum ATK.'},
            {name:'Ultimate Overlord’s Mega Magic Sword',rank:'Strong alternative · 4★',note:'Provides a large amount of ATK and some Energy Recharge.'},
            {name:'Flame-Forged Insight',rank:'Free event alternative · 4★',note:'A good option when the signature and the Melusine claymore are unavailable.'},
            {name:'Skyward Pride',rank:'Alternative · 5★',note:'Offers high Base ATK and Energy Recharge.'}
          ],
          artifacts:[
            {name:'Tenacity of the Millelith · 4-piece',rank:'Usually the best support set',note:'Increases team ATK and shield strength; Danica can maintain the effect from off field.'},
            {name:'Heart of the Furnace · 4-piece',rank:'Alternative when available',note:'Especially useful when no other team member is carrying the set.'},
            {name:'Instructor · 4-piece',rank:'Team alternative',note:'Can be a strong option in teams built around Mitya.'}
          ],
          mainStats:['Sands: Energy Recharge or ATK%','Goblet: ATK%','Circlet: ATK%'],
          substats:['Energy Recharge to team requirements','ATK%','Flat ATK','CRIT Rate for Favonius Greatsword'],
          targets:'A support Energy Recharge guideline is roughly 160–250%. The range depends on a second Electro unit, Favonius Greatsword and the weapons used by teammates.',
          teams:[
            {name:'Stellar Conduction · standard',note:'Danica provides a team buff and shield; Anastasya and Odette support the Stellar reaction, while Yae Miko adds Electro damage.'},
            {name:'Stellar Conduction · alternate carry',note:'Sandrone is the on-field damage dealer. Danica and Anastasya provide buffs and off-field damage.'},
            {name:'Electro support · budget option',note:'Danica fills the Electro support slot. The other teammates are accessible 4-star units.'}
          ],
          rotation:[
            'Use Danica’s Elemental Skill to create the shield and apply the Electro mark.',
            'Use her Elemental Burst to activate the team ATK bonus.',
            'Switch to the main damage dealer and maintain Stellar Conduction.',
            'Return to Danica when her Skill and Burst are ready. Avoid keeping her on field without a reason.'
          ],
          talent:'For support, prioritize Elemental Burst over Elemental Skill. Normal Attacks can remain low level; the Skill matters for shield strength and Electro application.',
          usage:'Keep Danica off field for most of the rotation: use her Skill for the shield and Electro, then Burst for the team buff before switching to the main damage dealer. Do not chase 4,000 ATK at the expense of Burst uptime.'
        }
      }
    }
  };
})();