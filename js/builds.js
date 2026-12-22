(() => {
  'use strict';

  const builds = {
    anastasya: {
      key: 'anastasya',
      name: 'Анастасия',
      englishName: 'Anastasya',
      title: 'Возрождение морозного венца',
      element: 'Крио',
      weaponType: 'Лук',
      rarity: '★★★★★',
      image: 'https://hoyobuild.com/assets/img/games/genshin/splash/anastasya.webp',
      summary: 'Гибкий Крио-персонаж версии 7.3 для Звёздного проводника и Звёздного рассеивания. Удержание навыка включает Honor и основной урон на поле; короткое нажатие включает Love, Корону Полярной звезды и поддержку из кармана. Её лучшие сборки и команды зависят от выбранного режима.',
      roles: {
        dps: {
          label: 'Главный боец',
          subtitle: 'Анастасия на поле',
          intro: 'Сборка для Honor: удерживай навык, чтобы получить боевое Благословение, а затем наноси основной урон серией обычных атак и взрывом стихии. Silverdawn усиливает ATK и крит. урон Звёздных реакций и возвращает энергию.',
          weapons: [
            {key:'silverdawn',name:'Серебряный рассвет',nameEn:'Silverdawn',rank:'Сигнатура · лучший вариант · 5★',note:'Крит. урон, ATK, усиление крит. урона Звёздных реакций и возврат энергии.'},
            {key:'the-first-great-magic',name:'Первый великий фокус',nameEn:'The First Great Magic',rank:'Сильная альтернатива · 5★',note:'Крит. урон и ATK; бонус заряженных атак в Honor почти не используется.'},
            {key:'polar-star',name:'Полярная звезда',nameEn:'Polar Star',rank:'Сильная альтернатива · 5★',note:'Крит. шанс и ATK; навык, взрыв и серия атак быстро набирают стаки.'},
            {key:'aqua-simulacra',name:'Аква симулякрум',nameEn:'Aqua Simulacra',rank:'Сильная альтернатива · 5★',note:'Крит. урон и бонус личного урона, работающий и вне поля.'},
            {key:'thundering-pulse',name:'Громовой пульс',nameEn:'Thundering Pulse',rank:'Сильная альтернатива · 5★',note:'Крит. урон и бонус ATK; усиление обычных атак полезно в атакующем режиме.'},
            {key:'jade-vista',name:'Нефритовый вид',nameEn:'Jade Vista',rank:'Лучший 4★ вариант · боевой пропуск',note:'Крит. шанс и командно-зависимый бонус ATK/МС.'},
            {key:'song-of-stillness',name:'Песня тишины',nameEn:'Song of Stillness',rank:'Крафтовый вариант · 4★',note:'ATK% и бонус урона после лечения; подходит командам с надёжным целителем.'}
          ],
          artifacts: [
            {key:'epochal-advent',name:'Epochal Advent · 4 предмета',nameEn:'Epochal Advent · 4-piece',rank:'Лучший универсальный набор',note:'Даёт ATK и накапливаемый крит. шанс Крио и Звёздных реакций; работает в обоих режимах.'},
            {key:'disenchantment-in-deep-shadow',name:'Disenchantment in Deep Shadow · 4 предмета',nameEn:'Disenchantment in Deep Shadow · 4-piece',rank:'Альтернатива для Stellar-Conduct',note:'Усиливает Stellar-Conduct и даёт крит. шанс против отмеченных реакцией врагов; не подходит для Stellar-Swirl.'},
            {key:'gladiators-finale',name:'Конец гладиатора · 2 предмета',nameEn:"Gladiator's Finale · 2-piece",rank:'Временная сборка · 2+2',note:'Комбинируй с 2 предметами Симэнавы или другим набором ATK% +18%.'},
            {key:'shimenawas-reminiscence',name:'Воспоминания Симэнавы · 2 предмета',nameEn:"Shimenawa's Reminiscence · 2-piece",rank:'Вариант для 2+2',note:'Ещё один набор ATK% +18%; выбирай по лучшим дополнительным характеристикам.'}
          ],
          mainStats: ['Пески: Сила атаки %','Кубок: Сила атаки %','Корона: Крит. шанс / крит. урон'],
          substats: ['Крит. урон','Крит. шанс','Сила атаки %','Восстановление энергии под нужды ротации'],
          targets: 'Ориентиры DPS: ATK 2 000+ (это уже закрывает +14% к базовому урону Звёздных реакций для отряда); крит. шанс 50–60% с Epochal Advent или 60–70% с другими наборами; крит. урон 200–220%+; ВЭ 100–120%. Если взрыв стихии не готов к началу следующего окна, добери ВЭ под реальную ротацию.',
          teams: [
            {name:'Звёздный проводник · основной отряд',members:['Анастасия','Одетта','Даника','Яэ Мико'],note:'Сбалансированный вариант с Анастасией на поле: Одетта и Даника дают поддержку, Яэ Мико обеспечивает Электро и дополнительный урон.'},
            {name:'Звёздный проводник · замена',members:['Анастасия','Одетта','Даника','Алюша C6'],note:'Алюша C6 — сильная замена Электро-слота; без C6 можно рассмотреть Фишль, Куки Синобу или Бэй Доу.'}
          ],
          rotation: [
            'До выхода Анастасии активируй навыки и взрывы поддержки: Одэтты, Даники и Электро-саппорта.',
            'Переключись на Анастасию и удерживай элементальный навык, чтобы получить «Славу».',
            'Используй взрыв стихии в атакующем стиле и проводи усиленную серию атак.',
            'Пока команда запечатана механикой взрыва стихии, не планируй срочную смену персонажа. Сокращай ожидание через Звёздные реакции.'
          ],
          talent: 'Для атакующей роли повышай элементальный навык и взрыв стихии; обычные атаки важны именно в атакующем стиле. Не вкладывайся в таланты по шаблону другого персонажа — у Анастасии два режима.',
          usage: 'Удерживай навык для атакующего режима, заранее подготовь командные усиления и используй окно после взрыва стихии для нанесения урона на поле.'
        },
        support: {
          label: 'Поддержка',
          subtitle: 'Анастасия вне поля',
          intro: 'Сборка для Love: короткое нажатие навыка призывает Palestar Crown, которая наносит Крио-урон рядом с активным персонажем; взрыв стихии усиливает урон Звёздного сияния. После подготовки можно вернуться к основному бойцу.',
          weapons: [
            {key:'breezeborne-refrain',name:'Рождённая ветром мелодия',nameEn:'Breezeborne Refrain',rank:'Лучший командный выбор · 4★',note:'Даёт 20% ВЭ и +24% урона Звёздных реакций всей команде на R1 (+48% на R5); эффект работает из кармана.'},
            {key:'elegy-for-the-end',name:'Элегия погибели',nameEn:'Elegy for the End',rank:'Командный бафф · 5★',note:'ВЭ, мастерство стихий и ATK для команды.'},
            {key:'silverdawn',name:'Серебряный рассвет',nameEn:'Silverdawn',rank:'Личный урон и энергия · 5★',note:'Усиливает собственный урон, возвращает энергию и работает из кармана.'},
            {key:'favonius-warbow',name:'Боевой лук Фавония',nameEn:'Favonius Warbow',rank:'Энергетическая альтернатива · 4★',note:'Помогает самой Анастасии и союзникам чаще использовать взрывы стихии.'}
          ],
          artifacts: [
            {key:'heart-of-the-furnace',name:'Heart of the Furnace · 4 предмета',nameEn:'Heart of the Furnace · 4-piece',rank:'Лучший командный набор',note:'Даёт команде +50% урона Звёздных реакций, если другой участник не носит этот набор.'},
            {key:'tenacity-of-the-millelith',name:'Стойкость Миллелита · 4 предмета',nameEn:'Tenacity of the Millelith · 4-piece',rank:'Альтернатива поддержки',note:'Даёт команде +20% ATK и прочность щита, когда Heart of the Furnace занят.'},
            {key:'noblesse-oblige',name:'Церемония древней знати · 4 предмета',nameEn:'Noblesse Oblige · 4-piece',rank:'Альтернатива взрыва стихии',note:'Даёт команде +20% ATK после взрыва стихии, если набор свободен.'}
          ],
          mainStats: ['Пески: Сила атаки %','Кубок: Сила атаки %','Корона: Крит. шанс / крит. урон'],
          substats: ['Восстановление энергии','Крит. шанс / крит. урон','Сила атаки %','Мастерство стихий'],
          targets: 'Цели поддержки: ВЭ 130–150% с Серебряным рассветом и 150–165% с другим оружием; ATK 2 000+ уже закрывает +14% Stellar Jubilee. Оставшиеся характеристики направляй в крит. шанс и крит. урон. Повышай ВЭ, если взрыв стихии не готов к началу ротации.',
          teams: [
            {name:'Звёздный проводник · поддержка Мити',members:['Митя','Анастасия','Одетта','Валерий'],note:'Анастасия играет в режиме Любви из кармана: Корона Полярной звезды добавляет Крио и урон, а взрыв стихии усиливает Звёздные реакции Мити. Валерий даёт щит и усиление Звёздного проводника; его можно заменить Даникой или Яэ Мико.'},
            {name:'Звёздное рассеивание · команда Весны',members:['Весна','Анастасия','Одетта','Водяница'],note:'Анастасия в режиме Любви наносит Крио-урон из кармана. Весна рассеивает Крио от Анастасии и Одетты в Звёздное рассеивание, а Водяница усиливает отряд; возможная замена — Фарузан.'}
          ],
          rotation: [
            'Включи коротким нажатием элементального навыка режим «Любовь» и призови Корону Полярной звезды.',
            'Активируй навыки остальных саппортов и подготовь основного бойца.',
            'Используй взрыв стихии Анастасии, затем переключись на основного бойца.',
            'Наноси Звёздный урон, чтобы поддерживать механику и сокращать период запечатывания Анастасии.'
          ],
          talent: 'Приоритет: взрыв стихии > элементальный навык >>> обычная атака. Взрыв даёт командный бонус Звёздных реакций, а навык усиливает Корону Полярной звезды.',
          usage: 'Короткое нажатие навыка, затем взрыв стихии и уход с поля. В этой роли ценность Анастасии — командные усиления и поддержка Звёздных реакций, а не длительное пребывание на поле.'
        }
      },
      sources: [
        {name:'HoyoBuild · сборка Анастасии версии 7.3',url:'https://hoyobuild.com/en/genshin/characters/anastasya',date:'версия 7.3 · проверено 19.12.2026'},
        {name:'Icy Veins · Anastasya Guide',url:'https://www.icy-veins.com/genshin-impact/anastasya-guide-best-builds',date:'обновлён 28.11.2026 · предрелизный справочник'}
      ]
    },
    danica: {
      key:'danica',
      name:'Даника',
      englishName:'Danica',
      title:'Тень служанки Зимнего дворца',
      titleEn:"Winter Palace's Attendant Shadow",
      element:'Электро',
      weaponType:'Двуручный меч',
      rarity:'★★★★★',
      image:'https://hoyobuild.com/assets/img/games/genshin/splash/danica.webp',
      summary:'Даника версии 7.3 — гибкий Электро-персонаж для Звёздного проводника: может играть саппортом со щитом, срезом сопротивлений и командным ATK-баффом или наносить основной урон в режиме Cleaner. Её Storm Anchor работает из кармана и поддерживает реакции Крио/Электро.',
      summaryEn:'Danica is a flexible 7.3 Electro Claymore for Stellar-Conduct teams. She can support with a shield, RES shred and team ATK buff, or deal on-field damage in Cleaner form. Her Storm Anchor continues coordinated Electro attacks off-field.',
      roles:{
        support:{
          label:'Поддержка',
          labelEn:'Support / shielder',
          subtitle:'Royal Guard · щит, срез сопротивления и ATK-бафф',
          subtitleEn:'Royal Guard · shield, RES shred and ATK buff',
          intro:'Поддерживающая роль строится вокруг Storm Anchor, Will to Protect и взрыва стихии. Сначала поставь Anchor, затем попади по врагам Крио- и Электро-атаками активного бойца, чтобы набрать Will. Вернись на Данику для щита и Royal Guard, затем используй Q внутри Polestar Field.',
          introEn:'Support Danica is built around Storm Anchor, Will to Protect and her Burst. Set up the Anchor, let your active Cryo/Electro teammate build Will, then swap back for the shield and Royal Guard before using Burst inside a Polestar Field.',
          weapons:[
            {key:'torrents-of-spring',name:'Весенние потоки',nameEn:'Torrents of Spring',rank:'Сигнатура · лучший вариант · 5★',rankEn:'Signature · Best in Slot · 5★',note:'Высокая базовая ATK, ATK% и бонус Stellar-Conduct активного персонажа; пассивный эффект работает из кармана.',noteEn:'High Base ATK, ATK% and a Stellar-Conduct DMG buff for the active character; the passive works off-field.'},
            {key:'wolfs-gravestone',name:'Волчья погибель',nameEn:"Wolf's Gravestone",rank:'Сильная альтернатива · 5★',rankEn:'Strong alternative · 5★',note:'Большой ATK-бонус помогает усилению отряда и прочности щита; дополнительный бафф команды срабатывает против врагов с низким HP.',noteEn:'High ATK helps her team buff and shield; its low-HP passive also buffs the party.'},
            {key:'skyward-pride',name:'Небесное величие',nameEn:'Skyward Pride',rank:'ATK и энергия · 5★',rankEn:'ATK and Energy · 5★',note:'Высокая базовая ATK и восстановление энергии одновременно помогают баффу и Q по откату.',noteEn:'High Base ATK and Energy Recharge help both her buff and Burst uptime.'},
            {key:'blazing-lionfang',name:'Пламенный львиный клык',nameEn:'Blazing Lionfang',rank:'Бесплатное оружие версии 7.3 · 4★',rankEn:'Free 7.3 event weapon · 4★',note:'Даёт ВЭ и ATK после нахождения вне поля; хорошо подходит саппорту.',noteEn:'Provides ER and ATK after staying off-field; a strong support option.'},
            {key:'favonius-greatsword',name:'Двуручный меч Фавония',nameEn:'Favonius Greatsword',rank:'Командная энергия · 4★',rankEn:'Team Energy · 4★',note:'Снижает требования к энергии всего отряда, но низкая базовая ATK уменьшает собственный бафф Даники. Нужен крит. шанс для пассивного эффекта.',noteEn:'Lowers the whole team’s Energy needs, but its low Base ATK reduces Danica’s buff. Build CRIT Rate to trigger the passive.'},
            {key:'beacon-of-the-reed-sea',name:'Маяк тростникового моря',nameEn:'Beacon of the Reed Sea',rank:'Сильная ATK-альтернатива · 5★',rankEn:'Strong ATK alternative · 5★',note:'Крит. шанс и ATK после попадания E. Хороший стат-стик, если энергии хватает.',noteEn:'CRIT Rate and ATK after Skill hits. A strong stat stick when Energy is covered.'},
            {key:'forged-by-the-golden-melody',name:'Выкуванный золотой мелодией',nameEn:'Forged by the Golden Melody',rank:'Сильный универсальный вариант · 4★',rankEn:'Strong all-round 4★ option',note:'Крит. шанс и циклические бонусы ATK, МС и Stellar Glimmer; реакции Stellar Glimmer дают дополнительную копию текущего бонуса.',noteEn:'CRIT Rate and rotating ATK, EM and Stellar Glimmer buffs; Stellar Glimmer reactions grant an extra copy of the current buff.'},
            {key:'mailed-flower',name:'Цветок в латах',nameEn:'Mailed Flower',rank:'Урон Anchor · 4★',rankEn:'Anchor damage · 4★',note:'ATK и мастерство стихий полезны для её личного урона из кармана.',noteEn:'ATK and Elemental Mastery improve her off-field Anchor damage.'}
          ],
          artifacts:[
            {key:'heart-of-the-furnace',name:'Heart of the Furnace · 4 предмета',nameEn:'Heart of the Furnace · 4-piece',rank:'Лучший командный набор',rankEn:'Best team set',note:'Даёт команде +50% урона Звёздных реакций и увеличивает ATK Даники, если другой герой не носит этот набор.',noteEn:'Grants the party +50% Stellar Glimmer DMG and increases Danica’s ATK, if no teammate already carries it.'},
            {key:'tenacity-of-the-millelith',name:'Стойкость Миллелита · 4 предмета',nameEn:'Tenacity of the Millelith · 4-piece',rank:'Альтернатива, если Heart уже занят',rankEn:'Alternative when Heart is occupied',note:'Anchor часто попадает по врагам и поддерживает +20% ATK и прочность щита для отряда.',noteEn:'Frequent Anchor hits maintain +20% party ATK and Shield Strength.'},
            {key:'noblesse-oblige',name:'Церемония древней знати · 4 предмета',nameEn:'Noblesse Oblige · 4-piece',rank:'Альтернатива взрыва стихии',rankEn:'Burst support alternative',note:'Даёт команде +20% ATK после Q, если другие поддерживающие наборы уже заняты.',noteEn:'Provides +20% party ATK after Burst if the stronger support sets are already used.'}
          ],
          mainStats:['Пески: ATK% / восстановление энергии','Кубок: ATK%','Корона: ATK% / крит. шанс (для Фавония)'],
          mainStatsEn:['Sands: ATK% / Energy Recharge','Goblet: ATK%','Circlet: ATK% / CRIT Rate (Favonius)'],
          substats:['Восстановление энергии до стабильного Q','ATK%','Крит. шанс (особенно для Фавония)','Крит. урон; МС — вторично, если команда не использует реакции, зависящие от неё'],
          substatsEn:['Energy Recharge until Burst is reliable','ATK%','CRIT Rate (especially for Favonius)','CRIT DMG; EM is secondary unless the team needs it for its reaction setup'],
          targets:'Ориентиры зависят от источника и экипировки. HoyoBuild рекомендует 3 000–4 000 ATK в бою (4 000 закрывают предел бонуса Q: +400 ATK команде на таланте 10); Icy Veins приводит более умеренный ориентир 2 200–2 400 ATK. 2 000 ATK уже закрывают +14% Stellar Jubilee, а 4 000 — цель для максимума баффа Q, не обязательный минимум. ВЭ обычно 140–200% при C0 по HoyoBuild; ориентир Icy Veins — 140–160% при двух Электро, около 180% в одиночном Электро и 105–120% при трёх Электро. Сначала обеспечь Q в каждой ротации. Для Фавония нужен достаточный крит. шанс.',
          targetsEn:'Targets vary by source and equipment. HoyoBuild recommends 3,000–4,000 in-combat ATK (4,000 caps the Burst party buff at +400 ATK at talent level 10), while Icy Veins uses a more moderate 2,200–2,400 ATK benchmark. 2,000 ATK already maxes Stellar Jubilee’s +14%; 4,000 is a Burst-buff ceiling, not a minimum. HoyoBuild gives roughly 140–200% ER at C0; Icy Veins suggests 140–160% with double Electro, around 180% as solo Electro, and 105–120% with triple Electro. Secure Burst uptime every rotation first. Favonius requires enough CRIT Rate to trigger.',
          teams:[
            {name:'Stellar-Conduct · Анастасия',nameEn:'Stellar-Conduct · Anastasya',members:['Анастасия','Даника','Одетта','Яэ Мико'],note:'Анастасия — основной боец; Даника даёт щит, -RES и ATK, Одетта усиливает Звёздное сияние, Яэ Мико добавляет Электро из кармана.',noteEn:'Anastasya carries on-field; Danica shields, shreds RES and buffs ATK, Odette buffs Stellar Glimmer, and Yae Miko supplies off-field Electro.'},
            {name:'Stellar-Conduct · Сандроне',nameEn:'Stellar-Conduct · Sandrone',members:['Сандроне','Даника','Одетта','Яэ Мико'],note:'Сандроне полностью использует ATK-бонус Даники; Storm Anchor снижает сопротивление Крио и Электро.',noteEn:'Sandrone fully benefits from Danica’s ATK buff; Storm Anchor shreds Cryo and Electro RES.'},
            {name:'Бюджетный Stellar-Conduct',nameEn:'Budget Stellar-Conduct',budget:true,members:['Путешественник (Крио)','Даника','Алюша','Ци Ци'],note:'Доступный состав: Крио-Путешественник занимает поле, Алюша добавляет Электро и усиления, Ци Ци лечит и поддерживает Крио.',noteEn:'Accessible team: Cryo Traveler drives on-field, Alyosha adds Electro and buffs, and Qiqi heals while applying Cryo.'}
          ],
          rotation:[
            'Даника: нажми E, чтобы призвать Storm Anchor, затем переключись на активного Крио/Электро-бойца.',
            'Два попадания Крио- или Электро-атаками по врагам заполняют Will to Cleanse.',
            'Вернись на Данику: Will to Protect создаёт щит и переводит её в Royal Guard, обновляя Anchor.',
            'Используй Q внутри Polestar Field для командного ATK-бонуса и переключись на основного бойца.'
          ],
          rotationEn:[
            'Danica: use E to summon Storm Anchor, then switch to an active Cryo/Electro teammate.',
            'Two Cryo or Electro hits against enemies fill Will to Cleanse.',
            'Switch back to Danica: Will to Protect creates the shield and enters Royal Guard, refreshing the Anchor.',
            'Use Q inside a Polestar Field for the party ATK buff, then switch to your main damage dealer.'
          ],
          talent:'В поддержке: взрыв стихии > элементальный навык >>> обычные атаки. Q даёт командный ATK-бонус, E повышает прочность щита и поддерживает Anchor; обычные атаки можно оставить на 1.',
          talentEn:'Support priority: Burst > Skill >>> Normal Attack. Burst provides the party ATK buff; Skill improves shield strength and Anchor damage. Normal Attacks can stay at level 1.',
          usage:'Не пытайся любой ценой добрать 4 000 ATK: это лишь предел бонуса Q (+400 ATK при таланте 10), а не минимальное условие полезности. Сначала добейся готового Q в начале каждой ротации, затем повышай ATK.',
          usageEn:'Do not chase 4,000 ATK at all costs: it is only the cap for her Burst buff (+400 ATK at talent level 10), not the minimum for a useful support build. Secure Burst uptime first, then add ATK.'
        },
        dps:{
          label:'Главный ДД',
          labelEn:'On-field DPS · Cleaner',
          subtitle:'Cleaner · Stellar-Conduct на поле',
          subtitleEn:'Cleaner · on-field Stellar-Conduct',
          intro:'В DPS-режиме Даника использует Maid: Cleaner. После E набирай Will обычными атаками, затем используй Will to Purge; Q внутри Polestar Field заполняет Will и усиливает Will to Purge. Её личный урон масштабируется от ATK, а не от Electro DMG Bonus.',
          introEn:'DPS Danica uses Maid: Cleaner. After E, build Will with Normal Attacks, then use Will to Purge; Q inside a Polestar Field fills Will and boosts Will to Purge. Her key damage scales as ATK, not Electro DMG Bonus.',
          weapons:[
            {key:'torrents-of-spring',name:'Весенние потоки',nameEn:'Torrents of Spring',rank:'Сигнатура · 5★',rankEn:'Signature · 5★',note:'Сильный ATK-бонус и Stellar-Conduct DMG; Will to Purge считается Stellar-Conduct.',noteEn:'Strong ATK and Stellar-Conduct bonuses; Will to Purge counts as Stellar-Conduct DMG.'},
            {key:'a-thousand-blazing-suns',name:'Тысяча пылающих солнц',nameEn:'A Thousand Blazing Suns',rank:'Сильная альтернатива · 5★',rankEn:'Strong alternative · 5★',note:'Крит. шанс, ATK и крит. урон после E/Q; хорошо сочетается с окном Cleaner.',noteEn:'CRIT Rate, ATK and CRIT DMG after Skill/Burst; fits her Cleaner window.'},
            {key:'a-teaspoon-of-transcendence',name:'Чайная ложка преображения',nameEn:'A Teaspoon of Transcendence',rank:'Крит. урон · 5★',rankEn:'CRIT DMG · 5★',note:'ATK и крит. урон; Charged Attack-пассив не используется, это в основном стат-стик.',noteEn:'ATK and CRIT DMG; the Charged Attack passive is not used, so treat it mainly as a stat stick.'},
            {key:'beacon-of-the-reed-sea',name:'Маяк тростникового моря',nameEn:'Beacon of the Reed Sea',rank:'Альтернатива · 5★',rankEn:'Alternative · 5★',note:'Крит. шанс и ATK после попадания E; второй ATK-эффект зависит от получения урона.',noteEn:'CRIT Rate and ATK after Skill hits; the second ATK effect requires taking damage.'},
            {key:'forged-by-the-golden-melody',name:'Выкуванный золотой мелодией',nameEn:'Forged by the Golden Melody',rank:'Лучший 4★ вариант',rankEn:'Best 4★ option',note:'Крит. шанс и периодические ATK, МС и Stellar Glimmer бонусы.',noteEn:'CRIT Rate and rotating ATK, EM and Stellar Glimmer buffs.'},
            {key:'blade-of-atonement',name:'Клинок искупления',nameEn:'Blade of Atonement',rank:'Доступная альтернатива · 4★',rankEn:'Accessible alternative · 4★',note:'ATK%, МС после реакции и дополнительная ATK после Stellar Glimmer.',noteEn:'ATK%, EM after a reaction and additional ATK after Stellar Glimmer.'}
          ],
          artifacts:[
            {key:'disenchantment-in-deep-shadow',name:'Disenchantment in Deep Shadow · 4 предмета',nameEn:'Disenchantment in Deep Shadow · 4-piece',rank:'Лучший набор DPS',rankEn:'Best DPS set',note:'+40% Stellar-Conduct и +16% CRIT Rate по врагам под Superconduct/Stellar-Conduct; Will to Purge получает бонус Stellar-Conduct.',noteEn:'+40% Stellar-Conduct and +16% CRIT Rate against affected enemies; Will to Purge benefits from the Stellar-Conduct bonus.'},
            {key:'heart-of-the-furnace',name:'Heart of the Furnace · 4 предмета',nameEn:'Heart of the Furnace · 4-piece',rank:'Командный вариант',rankEn:'Team option',note:'Если другой член отряда не носит набор, он увеличивает урон Stellar Glimmer всей команды.',noteEn:'If no teammate already carries it, this set boosts the whole party’s Stellar Glimmer damage.'},
            {key:'disenchantment-in-deep-shadow',name:'Disenchantment in Deep Shadow · 2 предмета + Heart of the Furnace · 2 предмета',nameEn:'Disenchantment in Deep Shadow + Heart of the Furnace · 2+2',rank:'Временная сборка',rankEn:'Temporary 2+2 build',note:'Два бонуса ATK% +18% на пути к полноценному набору.',noteEn:'Two ATK% +18% bonuses while farming the full set.'}
          ],
          mainStats:['Пески: ATK%','Кубок: ATK% / Электро урон','Корона: крит. шанс / крит. урон'],
          mainStatsEn:['Sands: ATK%','Goblet: ATK% / Electro DMG Bonus','Circlet: CRIT Rate / CRIT DMG'],
          substats:['Крит. шанс','Крит. урон','ATK%','ВЭ до требования ротации','Мастерство стихий'],
          substatsEn:['CRIT Rate','CRIT DMG','ATK%','Energy Recharge to rotation needs','Elemental Mastery'],
          targets:'Ориентиры Cleaner DPS тоже зависят от источника. HoyoBuild приводит ATK 2 300+, крит. шанс 50–60%, крит. урон 180%+ и ВЭ 110–140%; Icy Veins — ATK 2 300–2 400, крит. шанс 60–70%, крит. урон 140–165% и ВЭ 120–130%. Набор Disenchantment in Deep Shadow дополнительно даёт 16% крит. шанса по врагам под Superconduct/Stellar-Conduct, поэтому учитывай условный бонус и своё оружие, а не гонись за одним числом.',
          targetsEn:'Cleaner targets also vary by source. HoyoBuild gives 2,300+ ATK, 50–60% CRIT Rate, 180%+ CRIT DMG and 110–140% ER; Icy Veins gives 2,300–2,400 ATK, 60–70% CRIT Rate, 140–165% CRIT DMG and 120–130% ER. Disenchantment in Deep Shadow also grants 16% conditional CRIT Rate against enemies affected by Superconduct/Stellar-Conduct, so account for the set and weapon rather than chasing one rigid number.',
          teams:[
            {name:'Cleaner · Звёздный проводник',nameEn:'Cleaner · Stellar-Conduct',members:['Даника','Анастасия','Одетта','Яэ Мико'],note:'Даника занимает поле; Анастасия в Love усиливает Stellar Glimmer, Одетта даёт Крио и бафф, Яэ Мико — дополнительное Электро.',noteEn:'Danica stays on-field; Anastasya in Love buffs Stellar Glimmer, Odette supplies Cryo and buffs, and Yae Miko adds Electro.'},
            {name:'Cleaner · бюджетный вариант',nameEn:'Cleaner · budget team',budget:true,members:['Даника','Путешественник (Крио)','Алюша','Ци Ци'],note:'Крио-Путешественник и Алюша активируют Stellar-Conduct, Ци Ци лечит и поддерживает Крио; Даника играет на поле.',noteEn:'Cryo Traveler and Alyosha enable Stellar-Conduct, Qiqi heals and applies Cryo, and Danica stays on-field.'}
          ],
          rotation:[
            'Подготовь Одэтту и Электро-саппорта до выхода Даники.',
            'Даника: E для призыва Storm Anchor.',
            'Накапливай Will обычными атаками до 100, затем используй E для Will to Purge и входа в Cleaner.',
            'Используй Q внутри Polestar Field; чередуй обычные атаки и Will to Purge до пятого Will to Purge, который завершает форму.'
          ],
          rotationEn:[
            'Set up Odette and the Electro supports before Danica takes the field.',
            'Danica: use E to summon Storm Anchor.',
            'Build Will with Normal Attacks to 100, then use E for Will to Purge and enter Cleaner.',
            'Use Q inside a Polestar Field; alternate Normal Attacks and Will to Purge until the fifth Purge ends the form.'
          ],
          talent:'Для DPS: элементальный навык > взрыв стихии >>> обычные атаки. Will to Purge и атаки Anchor масштабируются уровнем E; обычную атаку можно оставить на 1.',
          talentEn:'DPS priority: Skill > Burst >>> Normal Attack. Will to Purge and Anchor attacks scale with Skill level; Normal Attack can stay at level 1.',
          usage:'Will to Purge считается Stellar-Conduct DMG, поэтому ATK% обычно ценнее Electro DMG Bonus на кубке. Не путай её обычные атаки с талантом Normal Attack: Anchor наносит урон по уровню E.',
          usageEn:'Will to Purge counts as Stellar-Conduct DMG, so ATK% is usually more valuable than an Electro goblet. Anchor attacks scale with Skill level, not the Normal Attack talent.'
        }
      },
      sources:[
        {name:'Icy Veins · Danica Guide',url:'https://www.icy-veins.com/genshin-impact/danica-guide-best-builds',date:'обновлён 16.12.2026'},
        {name:'HoyoBuild · сборка Даники версии 7.3',url:'https://hoyobuild.com/en/genshin/characters/danica',date:'версия 7.3 · игра обновлена 17.12.2026'}
      ]
    }
  };
  const standardBuilds = {
    furina: {
      key:'furina',name:'Фурина',englishName:'Furina',title:'Гидро-урон и усиление отряда',titleEn:'Off-field Hydro damage and team buffs',
      element:'Гидро',weaponType:'Одноручный меч',rarity:'★★★★★',rarityLabel:'5★',image:'',
      summary:'Поддержка и источник Гидро-урона вне поля. Навык призывает салонных участников и расходует HP союзников, а взрыв стихии усиливает отряд по мере изменения HP. Для стабильной ротации нужен надёжный целитель.',
      roles:{support:{
        label:'Поддержка и урон вне поля',subtitle:'Гидро-аппликация и командный бонус',
        intro:'Используй навык в состоянии Усия, затем взрыв стихии. В команде нужен целитель, который помогает набирать фанфары и компенсирует потерю HP.',
        weapons:[
          {key:'splendor-of-tranquil-waters',name:'Блеск тихих вод',nameEn:'Splendor of Tranquil Waters',rank:'Сигнатура · 5★',note:'Крит. урон и бонус личного урона навыка.',noteEn:'CRIT DMG and Skill damage for Furina’s personal damage.'},
          {key:'favonius-sword',name:'Меч Фавония',nameEn:'Favonius Sword',rank:'Поддержка энергии · 4★',note:'Помогает Фурине и союзникам чаще использовать взрывы стихии.',noteEn:'Generates team Energy and helps meet her Burst requirement.'},
          {key:'fleuve-cendre-ferryman',name:'Перевозчик Флёв Сандр',nameEn:'Fleuve Cendre Ferryman',rank:'Бесплатная альтернатива · 4★',note:'Восстановление энергии и крит. шанс навыка помогают закрыть потребность в ВЭ.',noteEn:'Energy Recharge and Skill CRIT Rate help meet her Energy needs.'},
          {key:'festering-desire',name:'Гниющий осколок',nameEn:'Festering Desire',rank:'Сильный ивентовый вариант · 4★',note:'Если он уже есть на аккаунте: ВЭ, урон навыка и крит. шанс навыка.',noteEn:'A strong event weapon if already owned: ER, Skill DMG and Skill CRIT Rate.'}
        ],
        artifacts:[
          {key:'golden-troupe',name:'Золотая труппа',nameEn:'Golden Troupe',rank:'4 предмета · личный урон',note:'Усиливает навык — основной источник её урона вне поля.',noteEn:'Boosts her Skill, the source of most off-field damage.'},
          {key:'tenacity-of-the-millelith',name:'Стойкость Миллелита',nameEn:'Tenacity of the Millelith',rank:'Командная альтернатива',note:'Вариант для ATK-зависимого основного бойца, если Фурине не нужен максимальный личный урон.',noteEn:'A support option for an ATK-scaling carry when Furina’s personal damage is less important.'},
          {key:'noblesse-oblige',name:'Церемония древней знати',nameEn:'Noblesse Oblige',rank:'Командная альтернатива',note:'Подходит, если в отряде ещё нет носителя этого набора.',noteEn:'A team option when no one else carries Noblesse Oblige.'}
        ],
        mainStats:['Пески: HP% / восстановление энергии','Кубок: HP% (обычно лучше) / бонус Гидро урона','Корона: крит. шанс / крит. урон'],
        substats:['Восстановление энергии до потребности отряда','Крит. шанс и крит. урон','HP%'],
        targets:'Ориентиры ВЭ: команда с Невиллетом 110–130%; второй Гидро 140–160%; стандартная команда 160–180%; энергоёмкая команда 180–200%+. C4 снижает потребность примерно на 40%. Кубок HP% обычно немного сильнее Hydro DMG на C0, поскольку Фурина уже получает много бонуса урона.',
        teams:[
          {name:'Невиллет · двойной Гидро',nameEn:'Neuvillette · double Hydro',members:[{key:'neuvillette',name:'Невиллет',nameEn:'Neuvillette'},{key:'furina',name:'Фурина',nameEn:'Furina'},{key:'kazuha',name:'Кадзуха',nameEn:'Kaedehara Kazuha'},{key:'xilonen',name:'Шилонен',nameEn:'Xilonen'}],note:'Невиллет сам меняет HP и получает усиление Фурины; Кадзуха даёт Рассеивание и бонус урона, Шилонен лечит и снижает сопротивления.',noteEn:'Neuvillette naturally changes HP and builds Fanfare; Kazuha buffs and Swirls, while Xilonen heals and shreds RES.'},
          {name:'Пар · стандарт',nameEn:'Vaporize · standard',members:[{key:'furina',name:'Фурина',nameEn:'Furina'},{key:'bennett',name:'Беннет',nameEn:'Bennett'},{key:'xiangling',name:'Сян Лин',nameEn:'Xiangling'},{key:'xingqiu',name:'Син Цю',nameEn:'Xingqiu'}],note:'Беннет лечит и усиливает атаку, Сян Лин наносит Пиро-урон из кармана, Син Цю добавляет Гидро и энергию.',noteEn:'Bennett heals and buffs ATK, Xiangling deals off-field Pyro damage, and Xingqiu adds Hydro and Energy.'},
          {name:'Доступный состав · Гидро',budget:true,members:[{key:'furina',name:'Фурина'},{key:'barbara',name:'Барбара'},{key:'lynette',name:'Линетт'},{key:'xingqiu',name:'Син Цю'}],note:'Без лимитированных 5★ союзников: Барбара лечит весь отряд, Линетт носит Изумрудную тень, Син Цю добавляет Гидро-урон.'}
        ],
        rotation:['Навык Фурины в состоянии Усия → взрыв стихии.','Активируй навыки и взрывы поддержки; не забывай о лечении команды.','Выведи основного бойца и используй его окно урона.','Повторяй взрыв стихии по откату, сохраняя энергию на следующий цикл.'],
        talent:'Взрыв стихии > навык >>> обычные атаки. Взрыв даёт командный бонус урона, а навык остаётся главным источником личного урона и Гидро-аппликации.',
        usage:'Фурина обычно не занимает поле надолго: E в режиме Усия, затем Q и переключение на драйвера. Поддерживай командное лечение, чтобы набирать Фанфары и сохранять HP.',
        usageEn:'Furina usually takes little field time: use Skill in Ousia, cast Burst, then swap to the driver. Keep teamwide healing active to build Fanfare safely.'
      }},
      sources:[{name:'Icy Veins · Furina Guide',url:'https://www.icy-veins.com/genshin-impact/furina-guide-best-builds',date:'обновлено 03.11.2026'}]
    },
    nahida: {
      key:'nahida',name:'Нахида',englishName:'Nahida',title:'Дендро-поддержка и драйвер реакций',titleEn:'Dendro support and reaction driver',
      element:'Дендро',weaponType:'Катализатор',rarity:'★★★★★',rarityLabel:'5★',image:'',
      summary:'Гибкая Дендро-поддержка: навык связывает противников и периодически наносит Дендро-урон, а обычные атаки позволяют играть на поле и запускать реакции. Набор артефактов зависит от того, кто в команде носит Воспоминания дремучего леса.',
      roles:{support:{
        label:'Поддержка / драйвер',subtitle:'Дендро-реакции и усиление команды',
        intro:'Вне поля Нахида накладывает Дендро навыком, на поле использует обычные атаки для поддержания реакции. Важно, чтобы один участник команды носил Воспоминания дремучего леса.',
        weapons:[
          {key:'a-thousand-floating-dreams',name:'Тысяча ночей',nameEn:'A Thousand Floating Dreams',rank:'Сигнатура · 5★',note:'Мастерство стихий и усиления зависят от элементов союзников.',noteEn:'Elemental Mastery and team-dependent bonuses for reaction teams.'},
          {key:'sacrificial-fragments',name:'Жертвенные нефритовые обломки',nameEn:'Sacrificial Fragments',rank:'Доступный вариант · 4★',note:'Даёт много мастерства стихий; сброс навыка может быть полезен.',noteEn:'High Elemental Mastery; the reset can provide another Skill use.'},
          {key:'magic-guide',name:'Руководство по магии',nameEn:'Magic Guide',rank:'Дешёвый вариант · 3★',note:'Доступное мастерство стихий для команд с Гидро и Электро.',noteEn:'A cheap Elemental Mastery option for Hydro/Electro reaction teams.'}
        ],
        artifacts:[
          {key:'deepwood-memories',name:'Воспоминания дремучего леса',nameEn:'Deepwood Memories',rank:'4 предмета · командный выбор',note:'Снижает сопротивление Дендро противников; Нахида поддерживает эффект навыком.',noteEn:'Reduces enemy Dendro RES and is easy for Nahida to maintain.'},
          {key:'gilded-dreams',name:'Позолоченные сны',nameEn:'Gilded Dreams',rank:'Личная альтернатива',note:'Используй, если Воспоминания дремучего леса уже носит союзник.',noteEn:'A personal option when another teammate carries Deepwood.'}
        ],
        mainStats:['Пески: Мастерство стихий / Сила атаки %','Кубок: Мастерство стихий / Бонус Дендро урона','Корона: Мастерство стихий / Крит. шанс / крит. урон'],
        substats:['Мастерство стихий до нужного значения команды','Крит. шанс и крит. урон','Восстановление энергии'],
        targets:'Ориентир — около 1 000 МС для максимума её командного бонуса от пассивного таланта, но не набирай 1 000 любой ценой. Вне поля часто удобны МС/МС/МС; на поле Дендро-кубок и/или крит. корона могут дать больше личного урона. ВЭ обычно 110–150% подбирай по ротации. Воспоминания дремучего леса нужны только одному участнику отряда.',
        teams:[
          {name:'Гиперцветение',members:[{key:'nahida',name:'Нахида'},{key:'xingqiu',name:'Син Цю'},{key:'kuki-shinobu',name:'Куки Синобу'},{key:'fischl',name:'Фишль'}],note:'Син Цю создаёт Дендро-ядра, Куки запускает Гиперцветение и лечит, Фишль добавляет Электро-урон.'},
          {name:'Доступный состав · Гиперцветение',nameEn:'Budget Hyperbloom',budget:true,members:[{key:'nahida',name:'Нахида',nameEn:'Nahida'},{key:'xingqiu',name:'Син Цю',nameEn:'Xingqiu'},{key:'kuki-shinobu',name:'Куки Синобу',nameEn:'Kuki Shinobu'},{key:'collei',name:'Коллеи',nameEn:'Collei'}],note:'Нахида и Коллеи поддерживают Дендро, Син Цю создаёт ядра, Куки запускает Гиперцветение и лечит; Куки нужен уровень 90 и полное МС.',noteEn:'Nahida and Collei maintain Dendro, Xingqiu creates Cores, and level-90 full-EM Kuki triggers Hyperbloom and heals.'}
        ],
        rotation:['Отметь противников удержанием навыка Нахиды.','Используй взрывы стихии и навыки Гидро/Электро союзников.','Переключись на Нахиду для обычных атак либо на другого драйвера.','Повторяй навык, когда метки или эффекты заканчиваются.'],
        talent:'Элементальный навык > взрыв стихии > обычные атаки. Для игры на поле обычные атаки можно поднять выше.',
        usage:'Нахида работает на поле и из кармана. Воспоминания дремучего леса должны быть хотя бы у одного участника: если их носит другой персонаж, Нахиде можно дать Позолоченные сны. На поле чаще выгодны Дендро-кубок и крит. корона.',
        usageEn:'Nahida works on- or off-field. Ensure one teammate carries Deepwood Memories; if another character holds it, Nahida can use Gilded Dreams. On-field builds often benefit more from a Dendro goblet and CRIT circlet.'
      }},
      sources:[{name:'Icy Veins · Nahida Guide',url:'https://www.icy-veins.com/genshin-impact/nahida-guide-best-builds',date:'обновлено 27.09.2025'}]
    },
    bennett: {
      key:'bennett',name:'Беннет',englishName:'Bennett',title:'Лечение и усиление силы атаки',titleEn:'Healing and ATK buff support',
      element:'Пиро',weaponType:'Одноручный меч',rarity:'★★★★',rarityLabel:'4★',image:'',
      summary:'Универсальная 4★ поддержка. Взрыв стихии лечит активного персонажа и даёт фиксированный бонус силы атаки от базовой атаки Беннета и оружия. Короткий откат навыка помогает заряжать взрывы стихии союзников.',
      roles:{support:{
        label:'Поддержка',subtitle:'Лечение, бафф атаки и частицы',
        intro:'Главные задачи Беннета — регулярно использовать взрыв стихии и усиливать союзников с масштабированием от силы атаки. Выбирай меч с высокой базовой атакой, но не забывай о восстановлении энергии.',
        weapons:[
          {key:'sapwood-blade',name:'Деревянный клинок',nameEn:'Sapwood Blade',rank:'Бесплатный вариант · 4★',note:'Высокая базовая атака для баффа и восстановление энергии; крафтовое оружие.',noteEn:'High Base ATK for his buff plus Energy Recharge; craftable.'},
          {key:'favonius-sword',name:'Меч Фавония',nameEn:'Favonius Sword',rank:'Командная энергия · 4★',note:'Выбирай при высоких требованиях к энергии Беннета или союзников.',noteEn:'Useful when Bennett or his teammates have high Energy needs.'},
          {key:'aquila-favonia',name:'Орлиный меч',nameEn:'Aquila Favonia',rank:'Высокая базовая атака · 5★',note:'Сильный бафф от высокой базовой атаки, если энергия уже закрыта.',noteEn:'A strong ATK buff from high Base ATK if Energy needs are met.'},
          {key:'skyward-blade',name:'Небесный меч',nameEn:'Skyward Blade',rank:'Базовая ATK и ВЭ · 5★',note:'Совмещает высокую базовую атаку для баффа и восстановление энергии.',noteEn:'Combines high Base ATK for the buff with Energy Recharge.'},
          {key:'the-alley-flash',name:'Вспышка во тьме',nameEn:'The Alley Flash',rank:'Высокая базовая ATK · 4★',note:'Один из сильнейших 4★ мечей для величины ATK-бонуса; почти не даёт ВЭ.',noteEn:'One of the highest-Base-ATK 4-star swords for his buff, but it provides no ER.'}
        ],
        artifacts:[
          {key:'noblesse-oblige',name:'Церемония древней знати',nameEn:'Noblesse Oblige',rank:'4 предмета · стандарт поддержки',note:'После взрыва стихии усиливает силу атаки всего отряда.',noteEn:'Adds a teamwide ATK buff after Bennett’s Burst.'},
          {key:'instructor',name:'Инструктор',nameEn:'Instructor',rank:'Доступная альтернатива',note:'Вариант для команд, которым важны реакции и мастерство стихий.',noteEn:'A low-rarity option for teams that value Elemental Mastery.'}
        ],
        mainStats:['Пески: Восстановление энергии / HP%','Кубок: HP%','Корона: Бонус лечения / HP%'],
        substats:['Восстановление энергии до стабильного взрыва стихии','HP% для усиления лечения','Крит. шанс для оружия Фавония'],
        targets:'ВЭ зависит от числа применений E и Пиро-партнёров: один E за ротацию — около 280–350% в одиночном Пиро или 180–200% при двух Пиро; два E — около 220–250% в одиночном Пиро или 150–170% при двух Пиро. Прок Фавония в команде снижает потребность примерно на 10–15%. ATK-бафф Беннета зависит от базовой ATK персонажа и оружия, а не от ATK% артефактов.',
        teams:[
          {name:'Классический Пиро-отряд',members:[{key:'bennett',name:'Беннет'},{key:'xiangling',name:'Сян Лин'},{key:'xingqiu',name:'Син Цю'},{key:'sucrose',name:'Сахароза'}],note:'Беннет усиливает и заряжает Сян Лин; Син Цю даёт Гидро, Сахароза помогает с реакциями.'},
          {name:'Доступный состав · Пиро',budget:true,members:[{key:'bennett',name:'Беннет'},{key:'xiangling',name:'Сян Лин'},{key:'kaeya',name:'Кэйа'},{key:'barbara',name:'Барбара'}],note:'Доступная команда из бесплатных и 4★ персонажей. Кэйа даёт дополнительный урон, Барбара закрывает лечение.'}
        ],
        rotation:['Используй навык Беннета, если нужно получить частицы.','Поставь взрыв стихии перед выходом основного бойца.','Наноси урон внутри поля взрыва стихии.','Передавай частицы Сян Лин: навык Беннета → переключение на Сян Лин.'],
        talent:'Взрыв стихии > элементальный навык. Обычные атаки не нужны в стандартной роли поддержки.',
        usage:'Для максимального ATK-баффа выбирай меч с высокой базовой атакой: ATK% артефактов сам бафф не повышает. Если Q не готов по откату, добери ВЭ, используй Фавоний или добавь второе применение E в ротацию.',
        usageEn:'Choose a sword with high Base ATK for the strongest buff: ATK% artifacts do not increase it. If Burst is not ready each rotation, add ER, use Favonius, or fit a second Skill.'
      }},
      sources:[{name:'Icy Veins · Bennett Guide',url:'https://www.icy-veins.com/genshin-impact/bennett-guide-best-builds',date:'обновлено 28.09.2025'}]
    },
    xiangling: {
      key:'xiangling',name:'Сян Лин',englishName:'Xiangling',title:'Пиро-урон вне поля',titleEn:'Off-field Pyro damage',
      element:'Пиро',weaponType:'Копьё',rarity:'★★★★',rarityLabel:'4★',image:'',
      summary:'Бесплатный 4★ персонаж с мощным взрывом стихии, который продолжает наносить Пиро-урон после переключения. Ей требуется много восстановления энергии, а Беннет — один из лучших партнёров для генерации частиц.',
      roles:{dps:{
        label:'Урон вне поля',subtitle:'Взрыв стихии и Пар',
        intro:'Основная часть урона Сян Лин приходится на взрыв стихии. Строй ротацию вокруг его готовности и передачи Пиро-частиц от Беннета.',
        weapons:[
          {key:'the-catch',name:'«Улов»',nameEn:'The Catch',rank:'Бесплатный вариант · 4★',note:'Восстановление энергии и бонус урона/крит. шанса взрыва стихии; можно получить рыбалкой.',noteEn:'Free fishing weapon with Energy Recharge and Burst bonuses.'},
          {key:'favonius-lance',name:'Копьё Фавония',nameEn:'Favonius Lance',rank:'Энергетическая альтернатива · 4★',note:'Помогает Сян Лин и команде чаще использовать дорогие взрывы стихии.',noteEn:'Improves Energy for Xiangling and the whole team.'},
          {key:'staff-of-the-scarlet-sands',name:'Посох алых песков',nameEn:'Staff of the Scarlet Sands',rank:'Сильная альтернатива · 5★',note:'Крит. шанс и высокий личный урон, если команда закрывает энергию.',noteEn:'CRIT Rate and high personal damage when Energy is covered.'},
          {key:'dragons-bane',name:'Гроза драконов',nameEn:"Dragon's Bane",rank:'Сильный 4★ для Паров',rankEn:'Strong 4★ for Vaporize',note:'МС и бонус урона против врагов под Гидро/Пиро-аурой; особенно хороша в реакционных командах.',noteEn:'EM and bonus damage against Hydro/Pyro-affected enemies; strong in reaction teams.'}
        ],
        artifacts:[
          {key:'emblem-of-severed-fate',name:'Эмблема рассечённой судьбы',nameEn:'Emblem of Severed Fate',rank:'4 предмета · универсальный набор',note:'Усиливает взрыв стихии и одновременно помогает с восстановлением энергии.',noteEn:'Boosts Burst damage while rewarding Energy Recharge.'},
          {key:'crimson-witch-of-flames',name:'Горящая алая ведьма',nameEn:'Crimson Witch of Flames',rank:'Реакционная альтернатива',note:'Подходит реакционным командам, но обычно не стоит специально фармить вместо Эмблемы.',noteEn:'A reaction option; usually not worth farming over Emblem.'}
        ],
        mainStats:['Пески: Восстановление энергии / Мастерство стихий / Сила атаки %','Кубок: Бонус Пиро урона','Корона: Крит. шанс / крит. урон'],
        substats:['Восстановление энергии до требования команды','Крит. шанс и крит. урон','Мастерство стихий','Сила атаки %'],
        targets:'Ориентир — около 180–220% ВЭ с Беннетом и обычной ротацией; без Пиро-батарейки или Фавония может потребоваться 200%+. Используй пески ВЭ, пока Q не готов в каждом цикле; после закрытия энергии выбирай ATK% или МС по оружию и реакции.',
        teams:[
          {name:'Пар · стандарт',members:[{key:'xiangling',name:'Сян Лин'},{key:'bennett',name:'Беннет'},{key:'xingqiu',name:'Син Цю'},{key:'sucrose',name:'Сахароза'}],note:'Син Цю поддерживает Гидро-ауру, Беннет усиливает и заряжает Сян Лин, Сахароза помогает с реакциями.'},
          {name:'Доступный состав · Пиро и Крио',budget:true,members:[{key:'xiangling',name:'Сян Лин'},{key:'bennett',name:'Беннет'},{key:'kaeya',name:'Кэйа'},{key:'barbara',name:'Барбара'}],note:'Доступная сборка с Кэйа вместо лимитированных персонажей. Урон ниже оптимальных команд через Пар, зато состав проще собрать.'}
        ],
        rotation:['Используй взрыв стихии Беннета и его навык.','Переключись на Сян Лин, поймай частицы и активируй её взрыв стихии.','Примени Гидро/Крио и выведи основного бойца или драйвера.','В конце ротации снова используй навык Беннета и передай частицы Сян Лин.'],
        talent:'Взрыв стихии > элементальный навык. Обычные атаки не важны для стандартной игры вне поля.',
        usage:'Не активируй Q без подготовки энергии. В команде с Беннетом используй его E и переключайся на Сян Лин, чтобы она поймала Пиро-частицы; это заметно снижает её требования к ВЭ.',
        usageEn:'Do not Burst before preparing Energy. With Bennett, use his Skill and swap to Xiangling so she catches the Pyro particles; this lowers her ER needs.'
      }},
      sources:[{name:'Icy Veins · Xiangling Guide',url:'https://www.icy-veins.com/genshin-impact/xiangling-guide-best-builds',date:'обновлено 02.12.2025'}]
    },
    fischl: {
      key:'fischl',name:'Фишль',englishName:'Fischl',title:'Принцесса осуждения',titleEn:'Prinzessin der Verurteilung',
      element:'Электро',elementEn:'Electro',weaponType:'Лук',weaponTypeEn:'Bow',rarity:'★★★★',rarityLabel:'4★',image:'',
      summary:'Персонаж Электро для урона вне поля. Оз наносит частый урон, создаёт частицы и хорошо сочетается с Гидро, Дендро и другими Электро-персонажами.',
      summaryEn:'Off-field Electro damage dealer. Oz provides frequent damage and particles, pairing well with Hydro, Dendro, and other Electro characters.',
      roles:{offfield:{
        label:'Урон вне поля',labelEn:'Off-field DPS',subtitle:'Оз, Электро-урон и частицы',subtitleEn:'Oz, Electro damage, and Energy particles',
        intro:'Поддерживай Оз на поле через навык и взрыв стихии. В командах Разрастания мастерство стихий полезно, но обычно не нужно жертвовать критами и силой атаки ради полного набора МС.',
        introEn:'Keep Oz active by alternating Fischl’s Skill and Burst. In Aggravate teams, Elemental Mastery helps, but do not sacrifice too much CRIT or ATK to stack EM.',
        weapons:[
          {key:'polar-star',name:'Полярная звезда',nameEn:'Polar Star',rank:'Сильнейший вариант · 5★',rankEn:'Top option · 5★',note:'Крит. шанс, сила атаки и усиление навыка/взрыва стихии.',noteEn:'CRIT Rate, ATK, and Skill/Burst damage.'},
          {key:'the-stringless',name:'Бесструнный',nameEn:'The Stringless',rank:'Отличный 4★ для Разрастания',rankEn:'Excellent 4★ in Aggravate',note:'Мастерство стихий и усиление навыка. Особенно хороша в командах с Дендро.',noteEn:'Elemental Mastery and Skill damage; especially strong in Dendro teams.'},
          {key:'aqua-simulacra',name:'Аква симулякрум',nameEn:'Aqua Simulacra',rank:'Сильная альтернатива · 5★',rankEn:'Strong alternative · 5★',note:'Крит. урон и бонус личного урона по близким противникам.',noteEn:'CRIT DMG and a damage bonus against nearby enemies.'},
          {key:'hunters-path',name:'Охотничья тропа',nameEn:"Hunter's Path",rank:'Альтернатива · 5★',rankEn:'Alternative · 5★',note:'Крит. шанс и бонус урона заряженных атак; ценность пассивного эффекта ниже в стандартном карманном билде.',noteEn:'CRIT Rate and Charged Attack bonuses; its passive is less valuable in standard off-field play.'},
          {key:'song-of-stillness',name:'Песнь недвижности',nameEn:'Song of Stillness',rank:'Крафтовый вариант · 4★',rankEn:'Craftable option · 4★',note:'ATK% и бонус урона после лечения; нужен регулярный хил.',noteEn:'ATK% and a damage bonus after healing; requires periodic healing.'},
          {key:'chain-breaker',name:'Разрушитель цепей',nameEn:'Chain Breaker',rank:'Сильный 4★ вариант',rankEn:'Strong 4★ option',note:'ATK% и бонус за разнообразие элементов команды.',noteEn:'ATK% and a team-element diversity bonus.'},
          {key:'alley-hunter',name:'Охотник во тьме',nameEn:'Alley Hunter',rank:'Сильный 4★ для карманного урона',rankEn:'Strong 4★ off-field option',note:'Хорошо работает, когда Фишль большую часть ротации находится вне поля.',noteEn:'Performs well when Fischl spends most of the rotation off-field.'}
        ],
        artifacts:[
          {key:'golden-troupe',name:'Золотая труппа · 4 предмета',nameEn:'Golden Troupe · 4-piece',rank:'Лучший набор вне поля',rankEn:'Best off-field set',note:'Сильно усиливает урон элементального навыка Оза.',noteEn:'Greatly increases Oz’s Elemental Skill damage.'},
          {key:'thundering-fury',name:'Громогласный рёв ярости · 4 предмета',nameEn:'Thundering Fury · 4-piece',rank:'Ситуативная альтернатива',rankEn:'Situational alternative',note:'Подходит при сильных сабстатах и частом Разрастании; для карманного урона Золотая труппа обычно надёжнее.',noteEn:'Useful with strong substats and frequent Aggravate; Golden Troupe is generally more reliable for off-field damage.'}
        ],
        mainStats:['Пески: ATK% / МС (в Разрастании)','Кубок: бонус Электро урона','Корона: крит. шанс / крит. урон'],
        mainStatsEn:['Sands: ATK%','Goblet: Electro DMG Bonus','Circlet: CRIT Rate / CRIT DMG'],
        substats:['ВЭ до комфортного взрыва стихии','Крит. шанс и крит. урон','Сила атаки %','Мастерство стихий в командах Разрастания'],
        substatsEn:['Energy Recharge until Burst is comfortable','CRIT Rate and CRIT DMG','ATK%','Elemental Mastery in Aggravate teams'],
        targets:'У Фишль нет одной обязательной цели ВЭ: E и Q оба призывают Оза. Чередуй их, чтобы не было пауз в присутствии Оза; добирай ВЭ только если Q не готов к нужному моменту. В Разрастании ATK% и крит. характеристики остаются важны наряду с МС.',
        targetsEn:'There is no fixed ER breakpoint: both Skill and Burst summon Oz. Alternate them to avoid Oz downtime; only add ER if Burst is not ready when needed. In Aggravate, ATK% and CRIT remain important alongside some EM.',
        teams:[
          {name:'Тизер · стандарт',nameEn:'Taser · standard',members:[{key:'fischl',name:'Фишль',nameEn:'Fischl'},{key:'xingqiu',name:'Син Цю',nameEn:'Xingqiu'},{key:'beidou',name:'Бэй Доу',nameEn:'Beidou'},{key:'sucrose',name:'Сахароза',nameEn:'Sucrose'}],note:'Сахароза играет на поле и рассеивает элементы; Фишль помогает заряжать Бэй Доу и наносит урон из кармана.',noteEn:'Sucrose drives on-field Swirls; Fischl batteries Beidou and deals off-field damage.'},
          {name:'Доступный состав · Разрастание',nameEn:'Budget team · Aggravate',budget:true,members:[{key:'fischl',name:'Фишль',nameEn:'Fischl'},{key:'collei',name:'Коллеи',nameEn:'Collei'},{key:'lisa',name:'Лиза',nameEn:'Lisa'},{key:'barbara',name:'Барбара',nameEn:'Barbara'}],note:'Все персонажи 4★ или доступны бесплатно. Коллеи поддерживает Дендро-ауру, Лиза помогает с Электро, Барбара закрывает лечение.',noteEn:'All members are 4-star or freely obtainable. Collei enables Dendro, Lisa adds Electro, and Barbara provides healing.'}
        ],
        rotation:['Призови Оза навыком или взрывом стихии.','Обновляй Оза вторым источником, когда первый заканчивается.','Используй навыки союзников и возвращайся к драйверу команды.','В Разрастании старайся поддерживать Дендро-ауру и не терять время действия Оза.'],
        rotationEn:['Summon Oz with Fischl’s Skill or Burst.','Refresh Oz with the other ability when the first summon ends.','Use support abilities and return to the team’s on-field driver.','In Aggravate teams, maintain Dendro aura and avoid gaps in Oz uptime.'],
        talent:'Элементальный навык > взрыв стихии. Обычные атаки нужны только для отдельной игры Фишль на поле.',
        talentEn:'Skill > Burst. Normal Attacks matter only for dedicated on-field Fischl builds.',
        usage:'Главное — максимально поддерживать Оза на поле. Взрыв стихии используй также как второй способ призыва, чтобы закрывать простой навыка.',
        usageEn:'Prioritize Oz uptime. Use Fischl’s Burst as a second way to summon Oz and cover the Skill cooldown.'
      }},
      sources:[{name:'Icy Veins · Fischl Guide',url:'https://www.icy-veins.com/genshin-impact/fischl-guide-best-builds',date:'обновлено 28.09.2025'},{name:'KeqingMains · Fischl Quick Guide',url:'https://keqingmains.com/q/fischl-quickguide/'}]
    },
    xingqiu: {
      key:'xingqiu',name:'Син Цю',englishName:'Xingqiu',title:'Мастер меча Гухуа',titleEn:'Guhua Geek',
      element:'Гидро',elementEn:'Hydro',weaponType:'Одноручный меч',weaponTypeEn:'Sword',rarity:'★★★★',rarityLabel:'4★',image:'',
      summary:'Один из лучших Гидро-персонажей вне поля. Взрыв стихии поддерживает Гидро-урон и реакции, а навык даёт много частиц и снижает входящий урон.',
      summaryEn:'One of the strongest off-field Hydro supports. His Burst enables Hydro reactions and damage, while his Skill generates particles and provides damage reduction.',
      roles:{offfield:{
        label:'Урон вне поля',labelEn:'Off-field DPS',subtitle:'Гидро-аппликация и поддержка',subtitleEn:'Hydro application and defensive utility',
        intro:'Син Цю почти всегда строится вокруг взрыва стихии. Сначала закрой его потребность в энергии, а затем улучшай критические характеристики и силу атаки.',
        introEn:'Xingqiu is built around his Elemental Burst. Meet his Energy requirements first, then improve CRIT and ATK.',
        weapons:[
          {key:'sacrificial-sword',name:'Церемониальный меч',nameEn:'Sacrificial Sword',rank:'Сильный вариант · 4★',rankEn:'Strong option · 4★',note:'Дополнительное восстановление энергии и шанс повторно использовать навык.',noteEn:'Energy Recharge and a chance to reset his Skill.'},
          {key:'favonius-sword',name:'Меч Фавония',nameEn:'Favonius Sword',rank:'Командная энергия · 4★',rankEn:'Team Energy option · 4★',note:'Даёт частицы всему отряду. Нужен достаточный крит. шанс для активации пассивного эффекта.',noteEn:'Generates particles for the team. Build enough CRIT Rate to trigger its passive.'},
          {key:'fleuve-cendre-ferryman',name:'Перевозчик Флёв Сандр',nameEn:'Fleuve Cendre Ferryman',rank:'Бесплатный вариант за рыбалку',rankEn:'Free fishing option',note:'Восстановление энергии и крит. шанс навыка помогают стабильной ротации.',noteEn:'Energy Recharge and Skill CRIT Rate help stabilize rotations.'},
          {key:'primordial-jade-cutter',name:'Драгоценный омут',nameEn:'Primordial Jade Cutter',rank:'Личный урон · 5★',rankEn:'Personal damage · 5★',note:'Сильный критический меч, но требования к энергии придётся закрывать артефактами и командой.',noteEn:'A strong CRIT weapon, but Energy needs must be covered by artifacts and the team.'}
        ],
        artifacts:[
          {key:'emblem-of-severed-fate',name:'Эмблема рассечённой судьбы · 4 предмета',nameEn:'Emblem of Severed Fate · 4-piece',rank:'Лучший набор',rankEn:'Best set',note:'Даёт восстановление энергии и усиливает взрыв стихии.',noteEn:'Provides Energy Recharge and increases Burst damage.'},
          {key:'noblesse-oblige',name:'Церемония древней знати · 4 предмета',nameEn:'Noblesse Oblige · 4-piece',rank:'Командная альтернатива',rankEn:'Team support option',note:'Подходит, если Син Цю нужен в первую очередь как поддержка, а набор не занят другим персонажем.',noteEn:'Useful for a more supportive build if no teammate already carries the set.'}
        ],
        mainStats:['Пески: Восстановление энергии или сила атаки %','Кубок: Бонус Гидро урона','Корона: Крит. шанс / крит. урон'],
        mainStatsEn:['Sands: Energy Recharge or ATK%','Goblet: Hydro DMG Bonus','Circlet: CRIT Rate / CRIT DMG'],
        substats:['Восстановление энергии до потребности ротации','Крит. шанс и крит. урон','Сила атаки %'],
        substatsEn:['Energy Recharge until rotation needs are met','CRIT Rate and CRIT DMG','ATK%'],
        targets:'Ориентир при C0–C5: около 190–220% ВЭ с Мечом Фавония, 150–180% с Церемониальным мечом R3+ и примерно 220–260% с другим оружием. С C6 требования обычно ниже.',
        targetsEn:'At C0–C5, guide values are about 190–220% ER with Favonius Sword, 150–180% with R3+ Sacrificial Sword, and 220–260% with other weapons. C6 generally lowers requirements.',
        teams:[
          {name:'Национальная команда',nameEn:'National team',members:[{key:'xiangling',name:'Сян Лин',nameEn:'Xiangling'},{key:'xingqiu',name:'Син Цю',nameEn:'Xingqiu'},{key:'bennett',name:'Беннет',nameEn:'Bennett'},{key:'sucrose',name:'Сахароза',nameEn:'Sucrose'}],note:'Син Цю даёт Гидро для Паров, Беннет усиливает и заряжает Сян Лин, Сахароза рассеивает элементы.',noteEn:'Xingqiu enables Vaporize; Bennett buffs and batteries Xiangling, while Sucrose provides Swirl and grouping.'},
          {name:'Доступный состав · Электро-заряжен',nameEn:'Budget team · Electro-Charged',budget:true,members:[{key:'xingqiu',name:'Син Цю',nameEn:'Xingqiu'},{key:'fischl',name:'Фишль',nameEn:'Fischl'},{key:'beidou',name:'Бэй Доу',nameEn:'Beidou'},{key:'barbara',name:'Барбара',nameEn:'Barbara'}],note:'Команда из 4★ персонажей: Фишль заряжает Бэй Доу, Син Цю поддерживает Гидро, Барбара лечит.',noteEn:'A 4-star team: Fischl batteries Beidou, Xingqiu maintains Hydro, and Barbara provides healing.'}
        ],
        rotation:['Используй навык Син Цю и поймай частицы им самим.','Активируй взрыв стихии перед выходом основного бойца.','Переключись на основного бойца и вызывай Гидро-мечи обычными атаками.','По возможности используй навык повторно после сброса Церемониального меча.'],
        rotationEn:['Use Xingqiu’s Skill and catch the particles with him.','Cast his Burst before switching to the on-field character.','Drive the Rain Swords with Normal Attacks from your main character.','Use Skill again when Sacrificial Sword resets it.'],
        talent:'Взрыв стихии > элементальный навык. Обычные атаки не приоритетны для стандартной игры вне поля.',
        talentEn:'Burst > Skill. Normal Attacks are low priority for standard off-field play.',
        usage:'Не переключайся сразу после навыка: Син Цю должен поймать частицы, иначе ему потребуется заметно больше восстановления энергии.',
        usageEn:'Do not swap immediately after his Skill. Let Xingqiu catch the particles or he will need substantially more Energy Recharge.'
      }},
      sources:[{name:'Icy Veins · Xingqiu Guide',url:'https://www.icy-veins.com/genshin-impact/xingqiu-guide-best-builds',date:'обновлено 26.10.2025'},{name:'KeqingMains · Xingqiu Quick Guide',url:'https://keqingmains.com/q/xingqiu-quickguide/'}]
    },
    'kuki-shinobu': {
      key:'kuki-shinobu',name:'Куки Синобу',englishName:'Kuki Shinobu',title:'Священный храм Гёэй',titleEn:'Kukishin',
      element:'Электро',elementEn:'Electro',weaponType:'Одноручный меч',weaponTypeEn:'Sword',rarity:'★★★★',rarityLabel:'4★',image:'',
      summary:'Лучший доступный триггер Гиперцветения для многих аккаунтов: кольцо навыка наносит Электро по Дендро-ядрам и одновременно лечит активного персонажа. Для урона реакции важны уровень 90 и мастерство стихий.',
      summaryEn:'A highly accessible Hyperbloom trigger: her Skill ring hits Dendro Cores with Electro while healing the active character. Level 90 and Elemental Mastery are key for reaction damage.',
      roles:{hyperbloom:{
        label:'Гиперцветение',labelEn:'Hyperbloom',subtitle:'Триггер реакции и лечение',subtitleEn:'Reaction trigger and healing',
        intro:'Собирай максимум мастерства стихий и поднимай Куки до 90 уровня: урон Гиперцветения зависит от уровня персонажа и МС. Не обменивай мастерство на восстановление энергии ради частого взрыва стихии.',
        introEn:'Stack Elemental Mastery and level Kuki to 90: Hyperbloom damage scales with character level and EM. Do not trade EM for Energy Recharge just to Burst more often.',
        weapons:[
          {key:'freedom-sworn',name:'Клятва свободы',nameEn:'Freedom-Sworn',rank:'Сильный вариант · 5★',rankEn:'Strong option · 5★',note:'Даёт много мастерства стихий и командный бонус атаки, хотя сам Гиперцветень не масштабируется от ATK.',noteEn:'Provides substantial EM and a team ATK buff, although Hyperbloom itself does not scale with ATK.'},
          {key:'xiphos-moonlight',name:'Лунное сияние Ксифоса',nameEn:'Xiphos’ Moonlight',rank:'Командная энергия · 4★',rankEn:'Team Energy · 4★',note:'Мастерство стихий повышает личный урон реакции, а пассивный эффект помогает с энергией команды.',noteEn:'EM improves reaction damage while the passive helps the team’s Energy.'},
          {key:'iron-sting',name:'Стальное жало',nameEn:'Iron Sting',rank:'Бесплатный крафтовый вариант · 4★',rankEn:'Free craftable option · 4★',note:'Простой доступный меч на мастерство стихий. Повышения пробуждения не обязательны.',noteEn:'An accessible EM sword. Refinements are not necessary.'}
        ],
        artifacts:[
          {key:'flower-of-paradise-lost',name:'Цветок потерянного рая · 4 предмета',nameEn:'Flower of Paradise Lost · 4-piece',rank:'Максимум урона реакции',rankEn:'Highest reaction damage',note:'Наиболее сильный профиль для личного урона Гиперцветения.',noteEn:'The strongest set profile for Kuki’s personal Hyperbloom damage.'},
          {key:'gilded-dreams',name:'Позолоченные сны · 4 предмета',nameEn:'Gilded Dreams · 4-piece',rank:'Удобный фарм',rankEn:'Efficient to farm',note:'Хорошая альтернатива, особенно если параллельно нужен комплект Воспоминаний дремучего леса.',noteEn:'A strong alternative, especially when farming Deepwood Memories for a Dendro teammate.'},
          {key:'wanderers-troupe',name:'Странствующий ансамбль · 2 предмета + другой набор МС · 2 предмета',nameEn:'Wanderer’s Troupe + another 2-piece EM set',rank:'Бюджетная сборка',rankEn:'Budget build',note:'Используй лучшие предметы с мастерством стихий, пока не соберёшь полный набор.',noteEn:'Use your best Elemental Mastery pieces until a full set is ready.'}
        ],
        mainStats:['Пески: Мастерство стихий','Кубок: Мастерство стихий','Корона: Мастерство стихий'],
        mainStatsEn:['Sands: Elemental Mastery','Goblet: Elemental Mastery','Circlet: Elemental Mastery'],
        substats:['Мастерство стихий','HP% для дополнительного лечения','Восстановление энергии — только если взрыв стихии нужен ротации'],
        substatsEn:['Elemental Mastery','HP% for additional healing','Energy Recharge only if the rotation needs her Burst'],
        targets:'Главная цель — как можно больше МС и 90 уровень. Не существует обязательной цифры ВЭ: в типичной команде Гиперцветения взрыв стихии необязателен. Дендро-сет должен быть на другом союзнике.',
        targetsEn:'Prioritize EM and level 90. There is no universal ER target: Kuki’s Burst is optional in many Hyperbloom teams. Have another teammate hold Deepwood Memories.',
        teams:[
          {name:'Гиперцветение · стандарт',nameEn:'Hyperbloom · standard',members:[{key:'nahida',name:'Нахида',nameEn:'Nahida'},{key:'xingqiu',name:'Син Цю',nameEn:'Xingqiu'},{key:'kuki-shinobu',name:'Куки Синобу',nameEn:'Kuki Shinobu'},{key:'fischl',name:'Фишль',nameEn:'Fischl'}],note:'Нахида даёт Дендро, Син Цю создаёт ядра, Куки запускает Гиперцветение и лечит; Фишль добавляет урон.',noteEn:'Nahida applies Dendro, Xingqiu creates Cores, Kuki triggers Hyperbloom and heals, and Fischl adds damage.'},
          {name:'Доступный состав · Гиперцветение',nameEn:'Budget team · Hyperbloom',budget:true,members:[{key:'collei',name:'Коллеи',nameEn:'Collei'},{key:'xingqiu',name:'Син Цю',nameEn:'Xingqiu'},{key:'kuki-shinobu',name:'Куки Синобу',nameEn:'Kuki Shinobu'},{key:'sucrose',name:'Сахароза',nameEn:'Sucrose'}],note:'Все персонажи 4★. Коллеи накладывает Дендро, Син Цю создаёт ядра, Куки активирует Гиперцветение и лечит, Сахароза усиливает урон и группирует врагов.',noteEn:'All members are 4-star. Collei applies Dendro, Xingqiu creates Cores, Kuki triggers Hyperbloom and heals, and Sucrose buffs and groups enemies.'}
        ],
        rotation:['Примени Дендро и Гидро, чтобы создать ядра.','Активируй навык Куки рядом с противниками и ядрами.','Используй навыки поддержки и атакуй активным персонажем, пока кольцо Куки действует.','Обновляй навык Куки, не теряя время действия реакции.'],
        rotationEn:['Apply Dendro and Hydro to create Dendro Cores.','Activate Kuki’s Skill near enemies and the Cores.','Use support abilities and attack with your on-field character while Kuki’s ring is active.','Refresh Kuki’s Skill without losing Hyperbloom uptime.'],
        talent:'Уровень персонажа 90 > элементальный навык > взрыв стихии. Обычные атаки можно не прокачивать.',
        talentEn:'Character Level 90 > Skill > Burst. Normal Attacks can be left unleveled.',
        usage:'Кольцо навыка должно задевать ядра. Куки не обязана наносить урон на поле и не нуждается в дорогом оружии с пробуждениями.',
        usageEn:'Make sure her Skill ring hits Dendro Cores. Kuki does not need field time or an expensive refined weapon.'
      }},
      sources:[{name:'Icy Veins · Kuki Shinobu Guide',url:'https://www.icy-veins.com/genshin-impact/kuki-shinobu-guide-best-builds',date:'проверено 17.12.2026'},{name:'KeqingMains · Kuki Shinobu Quick Guide',url:'https://keqingmains.com/q/shinobu-quickguide/'}]
    },
    sucrose: {
      key:'sucrose',name:'Сахароза',englishName:'Sucrose',title:'Альбедо алхимии',titleEn:'Harmless Sweetie',
      element:'Анемо',elementEn:'Anemo',weaponType:'Катализатор',weaponTypeEn:'Catalyst',rarity:'★★★★',rarityLabel:'4★',image:'',
      summary:'Анемо-поддержка, которая группирует врагов, рассеивает элементы и раздаёт мастерство стихий. Может играть на поле как драйвер в отрядах Электро-заряжен.',
      summaryEn:'Anemo support who groups enemies, Swirls elements, and shares Elemental Mastery. She can also act as an on-field driver in Electro-Charged teams.',
      roles:{support:{
        label:'Поддержка / драйвер',labelEn:'Support / driver',subtitle:'Рассеивание, контроль и мастерство стихий',subtitleEn:'Swirl, grouping, and Elemental Mastery',
        intro:'В большинстве команд Сахароза носит 4 предмета Изумрудной тени и три главных стата на мастерство стихий. В Электро-заряженных отрядах может проводить много времени на поле и запускать рассеивание.',
        introEn:'In most teams, Sucrose uses 4-piece Viridescent Venerer with triple Elemental Mastery main stats. In Electro-Charged teams she can stay on-field to drive Swirls.',
        weapons:[
          {key:'a-thousand-floating-dreams',name:'Тысяча ночей',nameEn:'A Thousand Floating Dreams',rank:'Сигнатура · лучший вариант · 5★',rankEn:'Signature · Best in Slot · 5★',note:'Мастерство стихий и усиление урона/МС команды в зависимости от её элементов.',noteEn:'Elemental Mastery and team EM/DMG bonuses based on party elements.'},
          {key:'wandering-evenstar',name:'Блуждающая звезда',nameEn:'Wandering Evenstar',rank:'Командный бафф · 4★',rankEn:'Team buff · 4★',note:'Даёт МС и передаёт части команды бонус ATK от МС Сахарозы.',noteEn:'Provides EM and shares an ATK buff based on Sucrose’s EM.'},
          {key:'sacrificial-fragments',name:'Жертвенные фрагменты',nameEn:'Sacrificial Fragments',rank:'Сильный вариант · 4★',rankEn:'Strong option · 4★',note:'Мастерство стихий и шанс сбросить откат навыка.',noteEn:'Elemental Mastery and a chance to reset her Skill cooldown.'},
          {key:'hakushin-ring',name:'Кольцо Хакусин',nameEn:'Hakushin Ring',rank:'Командный бонус · 4★',rankEn:'Team buff · 4★',note:'Хорошо подходит Электро-командам, где Сахароза может запускать реакции.',noteEn:'Useful in Electro teams where Sucrose can trigger reactions.'},
          {key:'thrilling-tales-of-dragon-slayers',name:'Эпос о драконоборцах',nameEn:'Thrilling Tales of Dragon Slayers',rank:'Бесплатный 3★ бафф атаки',rankEn:'Free 3★ ATK buff',note:'Передавай бонус персонажу с масштабированием от силы атаки; не лучший вариант для Гиперцветения.',noteEn:'Pass the buff to an ATK-scaling carry; it is not useful for Hyperbloom damage.'},
          {key:'magic-guide',name:'Руководство по магии',nameEn:'Magic Guide',rank:'Дешёвый 3★ вариант на МС',rankEn:'Cheap 3★ EM option',note:'Даёт мастерство стихий и помогает на раннем этапе.',noteEn:'Provides Elemental Mastery and is easy to obtain early.'}
        ],
        artifacts:[
          {key:'viridescent-venerer',name:'Изумрудная тень · 4 предмета',nameEn:'Viridescent Venerer · 4-piece',rank:'Лучший набор поддержки',rankEn:'Best support set',note:'Снижает сопротивление врагов к элементу, который Сахароза рассеяла.',noteEn:'Shreds enemy RES to the element Sucrose Swirls.'},
          {key:'instructor',name:'Инструктор · 4 предмета',nameEn:'Instructor · 4-piece',rank:'Альтернатива для реакций',rankEn:'Reaction support alternative',note:'Доступный набор для команд, которым особенно важно мастерство стихий.',noteEn:'An accessible set for teams that value Elemental Mastery.'}
        ],
        mainStats:['Пески: Мастерство стихий','Кубок: Мастерство стихий','Корона: Мастерство стихий'],
        mainStatsEn:['Sands: Elemental Mastery','Goblet: Elemental Mastery','Circlet: Elemental Mastery'],
        substats:['Мастерство стихий','Восстановление энергии при необходимости','Крит. шанс, если носит оружие Фавония'],
        substatsEn:['Elemental Mastery','Energy Recharge if needed','CRIT Rate if using a Favonius weapon'],
        targets:'Ориентир ВЭ: около 120% при игре на поле и примерно 160% вне поля. Взрыв стихии не обязателен в каждой команде, поэтому сначала добери МС; повышай ВЭ только если Q нужен в каждой ротации.',
        targetsEn:'ER guide: around 120% on-field and about 160% off-field. Her Burst is not mandatory in every team, so prioritize EM and add ER only when the rotation needs Q every cycle.',
        teams:[
          {name:'Тизер · стандарт',nameEn:'Taser · standard',members:[{key:'sucrose',name:'Сахароза',nameEn:'Sucrose'},{key:'xingqiu',name:'Син Цю',nameEn:'Xingqiu'},{key:'fischl',name:'Фишль',nameEn:'Fischl'},{key:'beidou',name:'Бэй Доу',nameEn:'Beidou'}],note:'Сахароза играет на поле, поддерживает рассеивание и активирует атаки Син Цю; Фишль заряжает Бэй Доу.',noteEn:'Sucrose drives Swirl and Xingqiu’s coordinated attacks; Fischl batteries Beidou.'},
          {name:'Доступный состав · Электро-заряжен',nameEn:'Budget team · Electro-Charged',budget:true,members:[{key:'sucrose',name:'Сахароза',nameEn:'Sucrose'},{key:'fischl',name:'Фишль',nameEn:'Fischl'},{key:'lisa',name:'Лиза',nameEn:'Lisa'},{key:'barbara',name:'Барбара',nameEn:'Barbara'}],note:'Доступный состав из 4★ персонажей: Сахароза наносит урон на поле и рассеивает Электро, Барбара лечит и поддерживает Гидро-ауру.',noteEn:'An accessible 4-star team: Sucrose drives on-field damage and Swirls Electro, while Barbara heals and provides Hydro.'}
        ],
        rotation:['Наложи элемент навыком или взрывом поддержки.','Используй навык Сахарозы для рассеивания и сбора врагов.','В Тизере оставайся на поле и проводи обычные атаки между навыками союзников.','Следи, чтобы Изумрудная тень снижала сопротивление нужному элементу.'],
        rotationEn:['Apply an element with a support Skill or Burst.','Use Sucrose’s Skill to Swirl and group enemies.','In Taser, stay on-field and weave Normal Attacks between teammate abilities.','Make sure Viridescent Venerer shreds the resistance of the element your team deals.'],
        talent:'Элементальный навык и взрыв стихии можно прокачивать по желанию; приоритет у уровня персонажа и мастерства стихий для урона Рассеивания.',
        talentEn:'Skill and Burst can be leveled as desired; character level and Elemental Mastery matter most for Swirl damage.',
        usage:'Сначала вызывай Рассеивание нужного элемента, затем переключайся на основного бойца. В Тизере Сахароза сама может оставаться на поле и наносить частые Анемо-попадания.',
        usageEn:'Swirl the element your carry needs before swapping. In Taser teams, Sucrose can stay on-field and trigger frequent Anemo hits.'
      }},
      sources:[{name:'Icy Veins · Sucrose Guide',url:'https://www.icy-veins.com/genshin-impact/sucrose-guide-best-builds',date:'обновлено 02.12.2025'},{name:'KeqingMains · Sucrose Quick Guide',url:'https://keqingmains.com/q/sucrose-quickguide/'}]
    },
  };
  Object.assign(builds,standardBuilds);
  builds.anastasya.roles.dps.teams.push({name:'Доступный состав · Крио и Электро',budget:true,members:[{key:'anastasya',name:'Анастасия'},{key:'layla',name:'Лайла'},{key:'dori',name:'Дори'},{key:'sucrose',name:'Сахароза'}],note:'Бюджетная команда без дополнительных лимитированных 5★: Лайла даёт щит, Дори — лечение и Электро, Сахароза помогает с контролем.'});
  builds.anastasya.roles.support.teams.push({name:'Доступный состав · поддержка',budget:true,members:[{key:'anastasya',name:'Анастасия'},{key:'layla',name:'Лайла'},{key:'fischl',name:'Фишль'},{key:'sucrose',name:'Сахароза'}],note:'Состав из 4★ партнёров: Лайла защищает, Фишль даёт Электро из кармана, Сахароза помогает с контролем.'});
  builds.danica.roles.support.teams.push({name:'Доступный состав · Электро-поддержка',budget:true,members:[{key:'danica',name:'Даника'},{key:'xiangling',name:'Сян Лин'},{key:'xingqiu',name:'Син Цю'},{key:'sucrose',name:'Сахароза'}],note:'Даника занимает слот Электро-поддержки, остальные участники — доступные 4★ персонажи.'});

  builds.nahida.sources.push({name:'HoyoBuild · Nahida',url:'https://hoyobuild.com/en/genshin/characters/nahida#build'});
  builds.nahida.roles['lunar-bloom'] = {
    label:'Лунная бутонизация',labelEn:'Lunar-Bloom support',
    subtitle:'Дендро-поддержка вне поля',subtitleEn:'Off-field Dendro support',
    intro:'Используй этот вариант с двумя персонажами с Лунным знамением. Нахида отмечает врагов, а основной боец отряда запускает реакции.',
    introEn:'Use this setup with two Moonsign teammates. Nahida marks enemies while your carry triggers the reactions.',
    weapons:[
      {key:'favonius-codex',name:'Кодекс Фавония',nameEn:'Favonius Codex',note:'Подходит, если отряду нужны частицы.',noteEn:'Use it when the team needs particles.'},
      {key:'a-thousand-floating-dreams',name:'Сновидения тысячи ночей',nameEn:'A Thousand Floating Dreams'},
      {key:'sacrificial-fragments',name:'Церемониальные мемуары',nameEn:'Sacrificial Fragments'},
      {key:'etherlight-spindlelute',name:'Лютня ткача света',nameEn:'Etherlight Spindlelute'}
    ],
    artifacts:[
      {key:'silken-moons-serenade',name:'Серенада шёлковой луны',nameEn:"Silken Moon's Serenade",rank:'4 предмета',rankEn:'4-piece'},
      {key:'instructor',name:'Инструктор',nameEn:'Instructor',rank:'4 предмета',rankEn:'4-piece',note:'Подходит, если Серенаду уже носит союзник.',noteEn:'Use it if a teammate already wears Serenade.'},
      {key:'deepwood-memories',name:'Воспоминания дремучего леса',nameEn:'Deepwood Memories',rank:'4 предмета',rankEn:'4-piece',note:'Возьми этот набор, если он ещё не занят в отряде.',noteEn:'Equip this if no one else in the team is using it.'}
    ],
    mainStats:['Часы: МС / ВЭ','Кубок: МС','Корона: МС / крит. шанс для Фавония'],
    mainStatsEn:['Sands: EM / ER','Goblet: EM','Circlet: EM / CRIT Rate for Favonius'],
    substats:['ВЭ под ротацию','Мастерство стихий','Крит. шанс для Фавония'],
    substatsEn:['ER for the rotation','Elemental Mastery','CRIT Rate for Favonius'],
    talent:'Навык → взрыв стихии → обычные атаки.',talentEn:'Skill → Burst → Normal Attack.',
    rotation:['Пометь противников навыком Нахиды.','Используй взрыв стихии, если он готов.','Вернись к основному бойцу. Обновляй метки на новых волнах.'],
    rotationEn:['Mark enemies with Nahida’s Skill.','Cast Burst when available.','Switch to the carry and reapply marks when a new wave spawns.']
  };
  builds.beidou = {
    roles:{'stellar-conduct-support':{
      label:'Поддержка Звёздного проводника (C6)',labelEn:'Stellar-Conduct support (C6)',
      subtitle:'Энергия и усиление отряда',subtitleEn:'Energy and team support',
      intro:'Вариант для Бэй Доу с C6 и союзником, который превращает Сверхпроводник в Звёздный проводник.',
      introEn:'This setup uses Beidou’s C6 alongside a teammate who converts Superconduct into Stellar-Conduct.',
      weapons:[
        {key:'favonius-greatsword',name:'Двуручный меч Фавония',nameEn:'Favonius Greatsword'},
        {key:'katsuragikiri-nagamasa',name:'Кацурагикири Нагамаса',nameEn:'Katsuragikiri Nagamasa'},
        {key:'skyward-pride',name:'Небесное величие',nameEn:'Skyward Pride'},
        {key:'makhaira-aquamarine',name:'Аквамарин Махайры',nameEn:'Makhaira Aquamarine',note:'Вариант, если взрыв стихии готов к каждой ротации.',noteEn:'An option when her Burst is ready every rotation.'}
      ],
      artifacts:[
        {key:'noblesse-oblige',name:'Церемония древней знати',nameEn:'Noblesse Oblige',rank:'4 предмета',rankEn:'4-piece'},
        {key:'heart-of-the-furnace',name:'Сердце горна',nameEn:'Heart of the Furnace',rank:'4 предмета',rankEn:'4-piece',note:'Выбирай, если набор свободен и Бэй Доу может поддерживать его эффект.',noteEn:'Use it if the set is unclaimed and Beidou can maintain its effect.'}
      ],
      mainStats:['Часы: ВЭ / АТК%','Кубок: HP% / бонус Электро-урона','Корона: крит. шанс / крит. урон'],
      mainStatsEn:['Sands: ER / ATK%','Goblet: HP% / Electro DMG','Circlet: CRIT Rate / CRIT DMG'],
      substats:['ВЭ под ротацию','Крит. шанс','Крит. урон','Сила атаки %'],
      substatsEn:['ER for the rotation','CRIT Rate','CRIT DMG','ATK%'],
      talent:'Взрыв стихии → навык → обычные атаки.',talentEn:'Burst → Skill → Normal Attack.',
      rotation:['Создай Поле Полярной звезды с помощью реакции.','Используй взрыв стихии Бэй Доу в поле.','Переключись на бойца, который активирует разряды обычными или заряженными атаками.'],
      rotationEn:['Trigger the reaction to set up a Polestar Field.','Cast Beidou’s Burst inside the field.','Swap to an attacker who triggers discharges with Normal or Charged Attacks.']
    }},
    sources:[{name:'HoyoBuild · Beidou',url:'https://hoyobuild.com/en/genshin/characters/beidou#build'}]
  };
  builds.mitya = {
    roles:{'stellar-conduct-support':{
      label:'Поддержка Звёздного проводника',labelEn:'Stellar-Conduct support',
      subtitle:'Урон и мастерство стихий вне поля',subtitleEn:'Off-field damage and Elemental Mastery',
      intro:'Короткое нажатие навыка оставляет ядро на поле. Оно использует маяки, которые создаёт основной боец.',
      introEn:'Tap the Skill to leave the core on the field. It uses beacons created by your carry.',
      weapons:[
        {key:'a-thousand-floating-dreams',name:'Сновидения тысячи ночей',nameEn:'A Thousand Floating Dreams'},
        {key:'starsealed-edict',name:'Звёздный указ',nameEn:'Starsealed Edict'},
        {key:'wandering-evenstar',name:'Скитающаяся звезда',nameEn:'Wandering Evenstar'},
        {key:'sacrificial-fragments',name:'Церемониальные мемуары',nameEn:'Sacrificial Fragments'},
        {key:'etherlight-spindlelute',name:'Лютня ткача света',nameEn:'Etherlight Spindlelute'}
      ],
      artifacts:[
        {key:'tenacity-of-the-millelith',name:'Стойкость Миллелита',nameEn:'Tenacity of the Millelith',rank:'4 предмета',rankEn:'4-piece'},
        {key:'heart-of-the-furnace',name:'Сердце горна',nameEn:'Heart of the Furnace',rank:'4 предмета',rankEn:'4-piece',note:'Командный набор, если его не носит союзник.',noteEn:'A team set if no other teammate is wearing it.'},
        {key:'gilded-dreams',name:'Позолоченные сны',nameEn:'Gilded Dreams',rank:'4 предмета',rankEn:'4-piece',note:'Вариант для личного урона Мити.',noteEn:'An option for Mitya’s own damage.'}
      ],
      mainStats:['Часы: МС / ВЭ','Кубок: МС','Корона: крит. шанс / крит. урон / МС'],
      mainStatsEn:['Sands: EM / ER','Goblet: EM','Circlet: CRIT Rate / CRIT DMG / EM'],
      substats:['Крит. шанс','Крит. урон','Мастерство стихий','ВЭ под ротацию'],
      substatsEn:['CRIT Rate','CRIT DMG','Elemental Mastery','ER for the rotation'],
      talent:'Навык → взрыв стихии → обычные атаки.',talentEn:'Skill → Burst → Normal Attack.',
      rotation:['Поставь ядро коротким нажатием навыка.','Используй взрыв стихии, когда он готов.','Вернись к бойцу, который создаёт маяки.'],
      rotationEn:['Tap Skill to deploy the core.','Cast Burst when available.','Return to the teammate creating the beacons.']
    }},
    sources:[{name:'HoyoBuild · Mitya',url:'https://hoyobuild.com/en/genshin/characters/mitya#build'}]
  };

  // Reuse the same reviewed build dataset inside each character profile.
  window.AURUM_EDITORIAL_BUILDS = builds;
  if (!document.getElementById('build-detail')) return;

  const $ = (selector) => document.querySelector(selector);
  const characterList = $('#build-character-list');
  const detail = $('#build-detail');
  const count = $('#builds-count');
  const versionList = $('#build-version-list');
  const searchInput = $('#build-character-search');
  const languageSelect = $('#builds-language');
  const params = new URLSearchParams(location.search);
  let buildLanguage = 'ru';
  try { buildLanguage = localStorage.getItem('aurumascend-language') === 'en' ? 'en' : 'ru'; } catch { /* optional */ }
  let searchTerm = '';
  let currentCharacter = builds[params.get('character')] ? params.get('character') : 'anastasya';
  let currentRole = builds[currentCharacter].roles[params.get('role')] ? params.get('role') : Object.keys(builds[currentCharacter].roles)[0];

  const API_BASE = 'https://genshin-api.deve.sh';
  const assetCatalog = {characters:new Map(),weapons:new Map(),artifacts:new Map()};
  const localCharacterIcons = {anastasya:'tsaritsa-icon.png',danica:'danica-icon.webp'};
  const characterNames = {
    'анастасия':['Anastasya','Анастасия'],'даника':['Danica','Даника'],'фурина':['Furina','Фурина'],'нахида':['Nahida','Нахида'],
    'беннет':['Bennett','Беннет'],'сян лин':['Xiangling','Сян Лин'],'син цю':['Xingqiu','Син Цю'],'сахароза':['Sucrose','Сахароза'],
    'лайла':['Layla','Лайла'],'дори':['Dori','Дори'],'фишль':['Fischl','Фишль'],'барбара':['Barbara','Барбара'],
    'линнетт':['Lynette','Линетт'],'куки синобу':['Kuki Shinobu','Куки Синобу'],'лиза':['Lisa','Лиза'],'кэйа':['Kaeya','Кэйа'],
    'одетта':['Odette','Одетта'],'яэ мико':['Yae Miko','Яэ Мико'],'сандроне':['Sandrone','Сандроне'],'алюша c6':['Alyosha','Алёша C6']
  };
  const itemNameMap = {
    'серебряный рассвет':['Silverdawn','Серебряный рассвет'],'нефритовый вид':['Jade Vista','Нефритовый вид'],
    'элегия погибели':['Elegy for the End','Элегия погибели'],'боевой лук фавония':['Favonius Warbow','Боевой лук Фавония'],
    'рождённая ветром мелодия':['Breezeborne Refrain','Рождённая ветром мелодия'],'меч фавония':['Favonius Greatsword','Меч Фавония'],
    '«мега-меч высшего владыки магии»':["Ultimate Overlord's Mega Magic Sword",'«Мега-меч высшего владыки магии»'],
    'пламенный львиный клык':['Flame-Forged Insight','Пламенный львиный клык'],'небесное величие':['Skyward Pride','Небесное величие'],
    'стойкость миллелита':['Tenacity of the Millelith','Стойкость Миллелита'],'инструктор':['Instructor','Инструктор'],
    'церемония древней знати':['Noblesse Oblige','Церемония древней знати'],'золотая труппа':['Golden Troupe','Золотая труппа'],
    'воспоминания дремучего леса':['Deepwood Memories','Воспоминания дремучего леса'],'позолоченные сны':['Gilded Dreams','Позолоченные сны'],
    'эмблема рассечённой судьбы':['Emblem of Severed Fate','Эмблема рассечённой судьбы'],'горящая алая ведьма':['Crimson Witch of Flames','Горящая алая ведьма']
  };
  const normalizeText = value => String(value || '').toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]+/gi,' ').trim();
  const normalizeKey = value => String(value || '').toLowerCase().normalize('NFKD').replace(/[’']/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const translationCache = new Map();
  function baseItemName(item) {
    return String(item.name || item.nameRu || item.nameEn || '')
      .replace(/\s*[·•]\s*(?:2|4)\s*(?:предмета|pieces?)?$/i,'').trim();
  }
  function localizedItem(item) {
    const raw = baseItemName(item);
    const match = itemNameMap[normalizeText(raw)];
    if (buildLanguage === 'en') return item.nameEn || match?.[0] || raw;
    return item.nameRu || match?.[1] || raw;
  }
  function localizedNote(item) { return buildLanguage === 'en' ? (item.noteEn || item.note || '') : (item.note || item.noteEn || ''); }
  function localizedRank(item) { return buildLanguage === 'en' ? (item.rankEn || item.rank || '') : (item.rank || item.rankEn || ''); }
  function localeValue(data, field) { return buildLanguage === 'en' ? (data?.[field + 'En'] || data?.[field] || '') : (data?.[field] || data?.[field + 'En'] || ''); }
  function itemKey(item) {
    if (item.key) return item.key;
    const raw = baseItemName(item);
    const match = itemNameMap[normalizeText(raw)];
    return normalizeKey(item.nameEn || match?.[0] || raw);
  }
  async function remoteBuildItemName(kind,name) {
    const cacheKey=kind+':'+name;
    if(translationCache.has(cacheKey)) return translationCache.get(cacheKey);
    try {
      const url='https://genshin-db-api.vercel.app/api/v5/'+kind+'?query='+encodeURIComponent(name)+'&queryLanguages=English&resultLanguage=Russian&dumpResult=true';
      const response=await fetch(url,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(9000)});
      if(!response.ok) throw new Error('HTTP '+response.status);
      const payload=await response.json();
      let result=payload?.result||payload?.data||payload;
      if(Array.isArray(result)) result=result[0];
      if(result?.result&&typeof result.result==='object') result=result.result;
      const localized=result?.name||result?.Name||result?.title||result?.Title||'';
      const value=/[А-Яа-яЁё]/.test(localized)?localized:'';
      translationCache.set(cacheKey,value);
      return value;
    } catch {
      translationCache.set(cacheKey,'');
      return '';
    }
  }
  async function hydrateItemTranslations() {
    if(buildLanguage!=='ru') return;
    const person=builds[currentCharacter];
    const role=person?.roles?.[currentRole];
    if(!role) return;
    const jobs=[];
    (role.weapons||[]).forEach(item=>{
      if(item.nameRu||itemNameMap[normalizeText(baseItemName(item))]) return;
      const query=item.nameEn||baseItemName(item);
      if(query&&!/[А-Яа-яЁё]/.test(query)) jobs.push(remoteBuildItemName('weapons',query).then(name=>{if(name)item.nameRu=name;}));
    });
    (role.artifacts||[]).forEach(item=>{
      if(item.nameRu||itemNameMap[normalizeText(baseItemName(item))]) return;
      const query=item.nameEn||baseItemName(item);
      if(query&&!/[А-Яа-яЁё]/.test(query)) jobs.push(remoteBuildItemName('artifacts',query).then(name=>{if(name)item.nameRu=name;}));
    });
    if(!jobs.length) return;
    const key=currentCharacter;
    await Promise.all(jobs);
    if(key===currentCharacter&&buildLanguage==='ru') renderDetail();
  }
  function memberKey(member) {
    if (member && typeof member === 'object' && member.key) return member.key;
    const raw = String(member || '').trim();
    return normalizeKey(characterNames[normalizeText(raw)]?.[0] || raw);
  }
  function memberName(member) {
    if (member && typeof member === 'object') {
      if (buildLanguage === 'en') return member.nameEn || characterNames[normalizeText(member.name)]?.[0] || member.name || member.key;
      return member.nameRu || member.name || characterNames[normalizeText(member.nameEn)]?.[1] || member.key;
    }
    const match = characterNames[normalizeText(member)];
    return buildLanguage === 'en' ? (match?.[0] || member) : (match?.[1] || member);
  }
  function selectCharacter(key) {
    if (!builds[key]) return;
    currentCharacter = key;
    if (!builds[key].roles[currentRole]) currentRole = Object.keys(builds[key].roles)[0];
    params.set('character',currentCharacter); params.set('role',currentRole);
    history.replaceState(null,'',location.pathname + '?' + params.toString());
    renderVersionList(); renderCharacterList(); renderDetail(); hydrateItemTranslations();
  }
  function rowsOf(payload, kind) {
    const rows = payload?.[kind] || payload?.data?.[kind] || payload?.result?.[kind] || payload;
    return Array.isArray(rows) ? rows : [];
  }
  function addRecords(kind, rows) {
    rows.forEach(row => {
      if (!row || typeof row !== 'object') return;
      [row.key,row.name,row.slug].filter(Boolean).forEach(key => assetCatalog[kind].set(normalizeKey(key),row));
    });
  }
  function assetFor(kind,key,hero=false) {
    const row = assetCatalog[kind]?.get(normalizeKey(key));
    if (!row) return '';
    const img = row.img || row.images || {};
    if (kind === 'characters') return hero
      ? (img.banner || img.card || img.full || img['icon-big'] || img.icon || img.portrait || '')
      : (img.icon || img.portrait || img['icon-big'] || img.iconBig || '');
    if (kind === 'weapons') return img.icon || img['icon-awaken'] || img.full || row.icon || '';
    if (kind === 'artifacts') return typeof img === 'string' ? img : (img.icon || img.image || img.piece || row.icon || row.image || '');
    return '';
  }
  function renderAssetImage(kind,key,local='') {
    const source = local ? ' src="' + escapeHtml(local) + '"' : '';
    return '<img data-asset-kind="' + kind + '" data-asset-key="' + escapeHtml(key) + '"' + source + ' alt="" loading="lazy" decoding="async">';
  }
  function applyAssetImages(root=document) {
    root.querySelectorAll('img[data-asset-kind]').forEach(img => {
      if (img.getAttribute('src') && (img.dataset.assetKind !== 'character-hero' || img.dataset.assetLocal === 'true')) return;
      const kind = img.dataset.assetKind === 'character-hero' ? 'characters' : img.dataset.assetKind;
      const url = assetFor(kind,img.dataset.assetKey,img.dataset.assetKind === 'character-hero');
      if (url) {
        img.src = url;
        img.hidden = false;
        img.onerror = () => { img.closest('.build-choice-art,.build-option-icon,.build-team-member,.build-hero-art,.build-version-choice-art')?.classList.add('image-unavailable'); img.hidden = true; };
      } else {
        img.hidden = true;
        img.closest('.build-choice-art,.build-option-icon,.build-team-member,.build-hero-art,.build-version-choice-art')?.classList.add('image-unavailable');
      }
    });
  }
  async function loadAssetCatalog() {
    const endpoints = [
      ['characters',API_BASE + '/characters?details=true'],
      ['weapons',API_BASE + '/weapons?details=true'],
      ['artifacts',API_BASE + '/artifacts?details=true']
    ];
    await Promise.allSettled(endpoints.map(async ([kind,url]) => {
      const response = await fetch(url,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(10000)});
      if (!response.ok) throw new Error('HTTP ' + response.status);
      addRecords(kind,rowsOf(await response.json(),kind));
    }));
    applyAssetImages();
  }
  function renderVersionList() {
    versionList.innerHTML = ['anastasya','danica'].filter(key=>builds[key]).map(key => {
      const person = builds[key];
      const label = buildLanguage === 'en' ? person.englishName : person.name;
      return '<button class="build-version-choice ' + (currentCharacter===key?'is-active':'') + '" type="button" data-version-character="' + key + '">' +
        '<span class="build-version-choice-art">' + renderAssetImage('characters',key,localCharacterIcons[key] || '') + '</span>' +
        '<span><b>' + escapeHtml(label) + '</b><small>' + (buildLanguage==='en'?'Featured · Version 7.3':'В баннере · Версия 7.3') + '</small></span><i>↗</i></button>';
    }).join('');
    versionList.querySelectorAll('[data-version-character]').forEach(button=>button.addEventListener('click',()=>selectCharacter(button.dataset.versionCharacter)));
    applyAssetImages(versionList);
  }
  function renderCharacterList() {
    const entries = Object.values(builds).filter(person => {
      const label = buildLanguage === 'en' ? (person.englishName || person.name) : person.name;
      return !searchTerm || normalizeText(label).includes(normalizeText(searchTerm)) || normalizeText(person.englishName).includes(normalizeText(searchTerm));
    });
    count.textContent = entries.length + (buildLanguage==='en'?' builds':' сборок');
    characterList.innerHTML = entries.map(person => {
      const key = person.key;
      const label = buildLanguage==='en'?(person.englishName||person.name):person.name;
      return '<button class="build-character-choice ' + (key===currentCharacter?'is-active':'') + '" type="button" data-character="' + escapeHtml(key) + '">' +
        '<span class="build-choice-art">' + renderAssetImage('characters',key,localCharacterIcons[key] || '') + '</span>' +
        '<span class="build-choice-copy"><b>' + escapeHtml(label) + '</b><small>' + escapeHtml(localeValue(person,'element')) + ' · ' + escapeHtml(localeValue(person,'weaponType')) + ' · ' + escapeHtml(person.rarityLabel || '5★') + '</small></span><span class="build-choice-arrow">↗</span></button>';
    }).join('') || '<p class="build-empty-state">' + (buildLanguage==='en'?'No matching character.':'Персонаж не найден.') + '</p>';
    characterList.querySelectorAll('[data-character]').forEach(button=>button.addEventListener('click',()=>selectCharacter(button.dataset.character)));
    applyAssetImages(characterList);
  }
  function renderList(items,className='',itemsEn=null) {
    const values = buildLanguage === 'en' && Array.isArray(itemsEn) ? itemsEn : (items || []);
    return '<ul class="build-bullet-list ' + className + '">' + values.map(item=>'<li>' + escapeHtml(item) + '</li>').join('') + '</ul>';
  }
  function renderWeapons(items) {
    return '<div class="build-option-list">' + items.map(item => {
      const key = itemKey(item);
      const image = key === 'silverdawn' ? '<img src="Silverdawn-splash-art.webp" alt="" loading="lazy" decoding="async">' : renderAssetImage('weapons',key);
      return '<article class="build-option"><div class="build-option-icon">' + image + '<span aria-hidden="true">⚔</span></div>' +
        '<div><b>' + escapeHtml(localizedItem(item)) + '</b><span class="build-option-tag">' + escapeHtml(localizedRank(item)) + '</span><p>' + escapeHtml(localizedNote(item)) + '</p></div></article>';
    }).join('') + '</div>';
  }
  function renderArtifacts(items) {
    return '<div class="build-option-list">' + items.map(item => {
      const key = itemKey(item);
      return '<article class="build-option build-artifact-option"><div class="build-option-icon build-artifact-icon">' + renderAssetImage('artifacts',key) + '<span aria-hidden="true">✦</span></div>' +
        '<div><b>' + escapeHtml(localizedItem(item)) + '</b><span class="build-option-tag">' + escapeHtml(localizedRank(item)) + '</span><p>' + escapeHtml(localizedNote(item)) + '</p></div></article>';
    }).join('') + '</div>';
  }
  function renderTeams(teams) {
    return '<div class="build-team-list">' + teams.map((team,index) => {
      const members = team.members.map(member => {
        const key = memberKey(member);
        const local = localCharacterIcons[key] || '';
        return '<span class="build-team-member">' + renderAssetImage('characters',key,local) + '<b>' + escapeHtml(memberName(member)) + '</b></span>';
      }).join('');
      const teamName = buildLanguage === 'en' ? (team.nameEn || team.name) : team.name;
      const teamNote = buildLanguage === 'en' ? (team.noteEn || team.note || '') : (team.note || team.noteEn || '');
      return '<article class="build-team-card ' + (team.budget?'is-budget':'') + '"><div class="build-team-header"><span>' +
        (team.budget?(buildLanguage==='en'?'LOW-COST TEAM':'ДОСТУПНЫЙ СОСТАВ'):(buildLanguage==='en'?'TEAM '+(index+1):'ОТРЯД '+(index+1))) +
        '</span><b>' + escapeHtml(teamName) + '</b></div><div class="build-team-members">' + members + '</div><p>' + escapeHtml(teamNote) + '</p></article>';
    }).join('') + '</div>';
  }
  function renderDetail() {
    const person = builds[currentCharacter];
    const roleKeys = Object.keys(person.roles);
    if (!person.roles[currentRole]) currentRole = roleKeys[0];
    const role = person.roles[currentRole];
    const name = buildLanguage==='en'?(person.englishName||person.name):person.name;
    const title = buildLanguage==='en'?(person.titleEn||person.title||''):(person.title||'');
    const local = localCharacterIcons[person.key] || '';
    const heroImg = person.image
      ? '<img src="' + escapeHtml(person.image) + '" alt="" loading="eager" decoding="async">'
      : renderAssetImage('character-hero',person.key,local);
    detail.innerHTML = '<section class="build-hero"><div class="build-hero-art">' + heroImg + '</div><div class="build-hero-copy">' +
      '<p class="eyebrow">' + (buildLanguage==='en'?'CHARACTER BUILD':'СБОРКА ПЕРСОНАЖА') + '</p><div class="build-hero-stars">' + escapeHtml(person.rarity) + '</div>' +
      '<h2>' + escapeHtml(name) + '</h2><p class="build-hero-title">' + escapeHtml(title) + '</p>' +
      '<div class="build-hero-tags"><span>' + escapeHtml(localeValue(person,'element')) + '</span><span>' + escapeHtml(localeValue(person,'weaponType')) + '</span><span>' + escapeHtml(person.rarityLabel||'5★') + '</span></div>' +
      '<p class="build-hero-summary">' + escapeHtml(localeValue(person,'summary')) + '</p></div></section>' +
      '<section class="build-role-section"><div class="build-section-heading"><div><p class="eyebrow">' + (buildLanguage==='en'?'BUILD VARIANT':'ВАРИАНТ СБОРКИ') + '</p><h3>' + (buildLanguage==='en'?'Choose a role':'Выбери роль') + '</h3></div></div>' +
      '<div class="build-role-switch">' + roleKeys.map(key=>'<button type="button" class="build-role-button ' + (key===currentRole?'is-active':'') + '" data-role="' + escapeHtml(key) + '">' + escapeHtml(localeValue(person.roles[key],'label')) + '</button>').join('') + '</div>' +
      '<div class="build-role-summary"><b>' + escapeHtml(localeValue(role,'subtitle')) + '</b><p>' + escapeHtml(localeValue(role,'intro')) + '</p></div></section>' +
      '<div class="build-content-grid"><section class="build-info-panel"><p class="eyebrow">' + (buildLanguage==='en'?'WEAPONS':'ОРУЖИЕ') + '</p><h3>' + (buildLanguage==='en'?'Best options':'Лучшие варианты') + '</h3>' + renderWeapons(role.weapons) + '</section>' +
      '<section class="build-info-panel"><p class="eyebrow">' + (buildLanguage==='en'?'ARTIFACTS':'АРТЕФАКТЫ') + '</p><h3>' + (buildLanguage==='en'?'Sets and alternatives':'Наборы и альтернативы') + '</h3>' + renderArtifacts(role.artifacts) + '</section>' +
      '<section class="build-info-panel"><p class="eyebrow">' + (buildLanguage==='en'?'STATS':'ХАРАКТЕРИСТИКИ') + '</p><h3>' + (buildLanguage==='en'?'Main stats':'Главные статы') + '</h3>' + renderList(role.mainStats,'',role.mainStatsEn) +
      '<h4>' + (buildLanguage==='en'?'Substat priority':'Приоритет дополнительных характеристик') + '</h4>' + renderList(role.substats,'',role.substatsEn) + '<p class="build-target-note">' + escapeHtml(localeValue(role,'targets')) + '</p></section>' +
      '<section class="build-info-panel"><p class="eyebrow">' + (buildLanguage==='en'?'TALENTS':'ТАЛАНТЫ') + '</p><h3>' + (buildLanguage==='en'?'Upgrade priority':'Приоритет прокачки') + '</h3>' +
      '<p class="build-talent-priority">' + escapeHtml(localeValue(role,'talent')) + '</p><h4>' + (buildLanguage==='en'?'Combat rotation':'Что делать в бою') + '</h4>' +
      '<p class="build-rotation-intro">' + escapeHtml(localeValue(role,'usage')) + '</p>' + renderList(role.rotation,'build-rotation-list',role.rotationEn) + '</section></div>' +
      '<section class="build-teams-section"><div class="build-section-heading"><div><p class="eyebrow">' + (buildLanguage==='en'?'TEAMS':'КОМАНДЫ') + '</p><h3>' + (buildLanguage==='en'?'Recommended teams':'Лучшие отряды') + '</h3></div></div>' + renderTeams(role.teams) + '</section>';
    detail.querySelectorAll('[data-role]').forEach(button=>button.addEventListener('click',()=>{
      currentRole=button.dataset.role; params.set('character',currentCharacter);params.set('role',currentRole);
      history.replaceState(null,'',location.pathname+'?'+params.toString());renderDetail();hydrateItemTranslations();
    }));
    detail.querySelectorAll('.build-hero-art img').forEach(img=>img.addEventListener('error',()=>img.closest('.build-hero-art')?.classList.add('image-unavailable'),{once:true}));
    applyAssetImages(detail);
  }
  function refreshLanguage() {
    if (languageSelect) languageSelect.value=buildLanguage;
    try { localStorage.setItem('aurumascend-language',buildLanguage); } catch { /* optional */ }
    renderVersionList();renderCharacterList();renderDetail();hydrateItemTranslations();
  }
  if (languageSelect) {
    languageSelect.value=buildLanguage;
    languageSelect.addEventListener('change',()=>{buildLanguage=languageSelect.value==='en'?'en':'ru';refreshLanguage();});
  }
  if (searchInput) searchInput.addEventListener('input',()=>{searchTerm=searchInput.value||'';renderCharacterList();});
  document.addEventListener('aurum-language-change',event=>{buildLanguage=event.detail?.language==='en'?'en':'ru';refreshLanguage();});
  renderVersionList();renderCharacterList();renderDetail();hydrateItemTranslations();
  loadAssetCatalog().catch(()=>{ /* API images are progressive enhancement; text remains available. */ });
})();
