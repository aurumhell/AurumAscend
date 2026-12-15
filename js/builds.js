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
      summary: 'Гибкий Крио-персонаж для Звёздного проводника и Звёздного рассеивания. Долгое нажатие навыка включает атакующий стиль «Слава», короткое — стиль поддержки «Любовь». За пределами Звёздных реакций значительная часть её усилений теряется.',
      roles: {
        dps: {
          label: 'Главный боец',
          subtitle: 'Анастасия на поле',
          intro: 'Сборка для личного урона через Звёздный проводник. Серебряный рассвет усиливает собственный урон Анастасии и упрощает восстановление энергии.',
          weapons: [
            {name:'Серебряный рассвет',rank:'Лучший вариант · 5★',note:'Сигнатурный лук: крит. урон, сила атаки, усиление Звёздного сияния и возврат энергии.'},
            {name:'Нефритовый вид',rank:'Лучший альтернативный лук · 4★',note:'Сильный вариант для атакующего стиля, если энергия уже закрыта отрядом.'},
            {name:'Элегия погибели',rank:'Командный вариант · 5★',note:'Выбирай, если важнее усилить всю группу, чем личный урон Анастасии.'},
            {name:'Боевой лук Фавония',rank:'Энергетическая альтернатива · 4★',note:'Помогает чаще использовать взрыв стихии, но уменьшает личный урон.'}
          ],
          artifacts: [
            {name:'Epochal Advent · 4 предмета',rank:'Универсальный набор',note:'Стабильный вариант для атакующей сборки.'},
            {name:'Disenchantment in Deep Shadow · 4 предмета',rank:'Для Звёздного проводника',note:'Сильный профиль именно для Звёздного проводника; ценен бонус урона реакции и более удобный набор крит. шанса.'}
          ],
          mainStats: ['Пески: Сила атаки %','Кубок: Сила атаки %','Корона: Крит. шанс / крит. урон'],
          substats: ['Восстановление энергии до потребности отряда','Крит. шанс и крит. урон','Сила атаки %','Мастерство стихий'],
          targets: 'Ориентир по восстановлению энергии: примерно 100–140% на поле. Точное значение зависит от второго Крио-персонажа, оружия и частоты использования взрыва стихии.',
          teams: [
            {name:'Звёздный проводник · основной отряд',members:['Анастасия','Одэтта','Даника','Яэ Мико'],note:'Сбалансированный вариант с Анастасией на поле: Одэтта и Даника дают поддержку, Яэ Мико обеспечивает Электро и дополнительный урон.'},
            {name:'Звёздный проводник · замена',members:['Анастасия','Одэтта','Даника','Алюша C6'],note:'Алюша C6 — сильная замена Электро-слота; без C6 можно рассмотреть Фишль, Куки Синобу или Бэй Доу.'}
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
          intro: 'Сборка для усиления отряда и периодического Крио-урона. В режиме «Любовь» Анастасия оставляет Корону Полярной звезды на поле, усиливает Звёздные реакции и после взрыва стихии может безопасно уйти в карман.',
          weapons: [
            {name:'Рождённая ветром мелодия',rank:'Командный выбор · 4★',note:'На высоком пробуждении даёт команде сильный бонус Звёздного сияния; часто предпочтительнее сигнатуры именно по общему урону группы.'},
            {name:'Элегия погибели',rank:'Командный выбор · 5★',note:'Восстановление энергии и усиление всей команды.'},
            {name:'Серебряный рассвет',rank:'Личный урон и энергия · 5★',note:'Сильная сигнатура, но в роли поддержки командный лук может дать больше общего урона.'},
            {name:'Боевой лук Фавония',rank:'Энергетическая альтернатива · 4★',note:'Выбирай, если самой Анастасии или союзникам не хватает энергии для ротации.'}
          ],
          artifacts: [
            {name:'Heart of the Furnace · 4 предмета',rank:'Поддержка Звёздных реакций',note:'Приоритетный командный набор, если его не носит другой персонаж отряда.'},
            {name:'Стойкость Миллелита · 4 предмета',rank:'Альтернатива поддержки',note:'Используй, когда в команде нет другого удобного носителя набора.'},
            {name:'Epochal Advent · 4 предмета',rank:'Универсальный вариант',note:'Подойдёт, если важнее личный урон, чем максимальное усиление группы.'}
          ],
          mainStats: ['Пески: Сила атаки %','Кубок: Сила атаки %','Корона: Крит. шанс / крит. урон'],
          substats: ['Восстановление энергии','Крит. шанс / крит. урон','Сила атаки %','Мастерство стихий'],
          targets: 'Ориентир по восстановлению энергии: около 130–150% в типичной команде; расчётный диапазон руководства — 130–180% в зависимости от союзников и оружия.',
          teams: [
            {name:'Звёздный проводник · поддержка',members:['Сандроне','Анастасия','Даника','Яэ Мико'],note:'Сандроне занимает поле, Анастасия усиливает Звёздный проводник и наносит урон из кармана.'},
            {name:'Звёздное рассеивание · пример команды',members:['Сандроне','Анастасия','Одэтта','Яэ Мико'],note:'Пример команды с Анастасией вне поля: Сандроне занимает поле, а Одэтта и Яэ Мико поддерживают Звёздные реакции. Последний слот можно менять под нужную реакцию.'}
          ],
          rotation: [
            'Включи коротким нажатием элементального навыка режим «Любовь» и призови Коронy Полярной звезды.',
            'Активируй навыки остальных саппортов и подготовь основного бойца.',
            'Используй взрыв стихии Анастасии, затем переключись на основного бойца.',
            'Наноси Звёздный урон, чтобы поддерживать механику и сокращать период запечатывания Анастасии.'
          ],
          talent: 'Приоритет — элементальный навык и взрыв стихии. Обычные атаки почти не нужны в поддерживающей роли.',
          usage: 'Короткое нажатие навыка, затем взрыв стихии и уход с поля. В этой роли ценность Анастасии — командные усиления и поддержка Звёздных реакций, а не длительное пребывание на поле.'
        }
      },
      sources: [
        {name:'Mobalytics · сборка и отряды',url:'https://mobalytics.gg/genshin-impact/characters/anastasya-build-guide',date:'обновлено 12.12.2026'},
        {name:'Icy Veins · оружие и варианты ролей',url:'https://www.icy-veins.com/genshin-impact/anastasya-guide-best-builds',date:'обновлено 28.11.2026'}
      ]
    },
    danica: {
      key: 'danica',
      name: 'Даника',
      englishName: 'Danica',
      title: 'Тень служанки Зимнего дворца',
      element: 'Электро',
      weaponType: 'Двуручный меч',
      rarity: '★★★★★',
      image: 'https://hoyobuild.com/assets/img/games/genshin/splash/danica.webp',
      summary: 'В первую очередь Электро-саппорт для Звёздного проводника: даёт щит, срез сопротивления, координированные Электро-атаки и усиление силы атаки от собственной характеристики. Её атакующий режим существует, но при обычных вложениях уступает основной поддерживающей роли.',
      roles: {
        support: {
          label: 'Поддержка',
          subtitle: 'Основная сборка Даники',
          intro: 'Сборка ориентирована на постоянную доступность взрыва стихии и высокий показатель силы атаки. Не жертвуй восстановлением энергии ради формальной цели в 4000 силы атаки: 4000 — потолок её бонуса, а не обязательное условие для полезной сборки.',
          weapons: [
            {name:'Весенние потоки',rank:'Сигнатура · 5★',note:'Упрощает достижение высокой силы атаки и усиливает урон Звёздного проводника активного персонажа.'},
            {name:'Меч Фавония',rank:'Лучший вариант для энергии · 4★',note:'Выбирай, если Даника или команда не успевают заряжать взрывы стихии. Командная стабильность важнее максимальной силы атаки.'},
            {name:'«Мега-меч высшего владыки магии»',rank:'Сильная альтернатива · 4★',note:'Даёт много силы атаки и немного восстановления энергии.'},
            {name:'Пламенный львиный клык',rank:'Бесплатная альтернатива события · 4★',note:'Хороший вариант, если нет сигнатуры и мелюзинского меча.'},
            {name:'Небесное величие',rank:'Альтернатива · 5★',note:'Высокая базовая атака и восстановление энергии.'}
          ],
          artifacts: [
            {name:'Стойкость Миллелита · 4 предмета',rank:'Обычно лучший выбор поддержки',note:'Даёт отряду силу атаки и щитовую прочность; Даника способна поддерживать эффект из кармана.'},
            {name:'Heart of the Furnace · 4 предмета',rank:'Альтернатива, если набор свободен',note:'Особенно полезен, если другой участник команды не носит этот набор.'},
            {name:'Инструктор · 4 предмета',rank:'Командная альтернатива',note:'Может быть сильным вариантом в составах с Митей.'}
          ],
          mainStats: ['Пески: Восстановление энергии или сила атаки %','Кубок: Сила атаки %','Корона: Сила атаки %'],
          substats: ['Восстановление энергии до потребности команды','Сила атаки %','Плоская сила атаки','Крит. шанс для Меча Фавония'],
          targets: 'Ориентир восстановления энергии для поддержки — примерно 160–250%. Разброс зависит от второго Электро-персонажа, Меча Фавония у Даники и оружия союзников.',
          teams: [
            {name:'Звёздный проводник · основной отряд',members:['Анастасия','Одэтта','Даника','Яэ Мико'],note:'Даника даёт усиление и щит; Анастасия и Одэтта поддерживают Звёздную реакцию, Яэ Мико обеспечивает дополнительный Электро-урон.'},
            {name:'Звёздный проводник · другой основной боец',members:['Сандроне','Даника','Анастасия','Яэ Мико'],note:'Сандроне занимает поле, Даника и Анастасия дают усиления и урон из кармана.'}
          ],
          rotation: [
            'Поставь щит и Электро-метку элементальным навыком Даники.',
            'Используй взрыв стихии, чтобы включить командный бонус силы атаки.',
            'Переключись на основного бойца и поддерживай Звёздный проводник.',
            'Возвращайся на Данику по готовности навыка и взрыва стихии; не задерживай её на поле без причины.'
          ],
          talent: 'В поддержке: взрыв стихии > элементальный навык. Обычные атаки можно почти не прокачивать. Навык важен для прочности щита и Электро-приложения.',
          usage: 'Держи Данику вне поля большую часть ротации: навык для щита и Электро, взрыв стихии для командного усиления, затем передавай поле основному бойцу. Не пытайся любой ценой добрать 4000 ATK, если из-за этого не заряжается взрыв стихии.'
        }
      },
      sources: [
        {name:'Mobalytics · сборка, требования к статам и команды',url:'https://mobalytics.gg/genshin-impact/characters/danica-build-guide',date:'обновлено 12.12.2026'},
        {name:'Icy Veins · оружие, артефакты и таланты',url:'https://www.icy-veins.com/genshin-impact/danica-guide-best-builds',date:'обновлено 10.11.2026'}
      ]
    }
  };

  const $ = (selector) => document.querySelector(selector);
  const characterList = $('#build-character-list');
  const detail = $('#build-detail');
  const count = $('#builds-count');
  const params = new URLSearchParams(location.search);
  let currentCharacter = builds[params.get('character')] ? params.get('character') : 'anastasya';
  let currentRole = 'dps';

  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  })[char]);

  function renderCharacterList() {
    const entries = Object.values(builds);
    count.textContent = entries.length + ' подробные сборки';
    characterList.innerHTML = entries.map((character) => `
      <button class="build-character-choice ${character.key === currentCharacter ? 'is-active' : ''}" type="button" data-character="${escapeHtml(character.key)}">
        <span class="build-choice-art"><img src="${escapeHtml(character.image)}" alt="" loading="lazy" decoding="async"></span>
        <span class="build-choice-copy"><b>${escapeHtml(character.name)}</b><small>${escapeHtml(character.element)} · ${escapeHtml(character.weaponType)} · 5★</small></span>
        <span class="build-choice-arrow" aria-hidden="true">↗</span>
      </button>`).join('');
    characterList.querySelectorAll('[data-character]').forEach((button) => {
      button.addEventListener('click', () => {
        currentCharacter = button.dataset.character;
        const character = builds[currentCharacter];
        currentRole = character.roles[currentRole] ? currentRole : Object.keys(character.roles)[0];
        params.set('character', currentCharacter);
        params.set('role', currentRole);
        history.replaceState(null, '', location.pathname + '?' + params.toString());
        renderCharacterList();
        renderDetail();
      });
    });
  }

  function renderList(items, className = '') {
    return '<ul class="build-bullet-list ' + className + '">' + (items || []).map((item) => '<li>' + escapeHtml(item) + '</li>').join('') + '</ul>';
  }

  function renderWeapons(items) {
    return '<div class="build-option-list">' + items.map((item, index) => `
      <article class="build-option">
        <div class="build-option-rank">${index + 1}</div>
        <div><b>${escapeHtml(item.name)}</b><span class="build-option-tag">${escapeHtml(item.rank)}</span><p>${escapeHtml(item.note)}</p></div>
      </article>`).join('') + '</div>';
  }

  function renderArtifacts(items) {
    return '<div class="build-option-list">' + items.map((item) => `
      <article class="build-option build-artifact-option">
        <div class="build-artifact-mark" aria-hidden="true">✦</div>
        <div><b>${escapeHtml(item.name)}</b><span class="build-option-tag">${escapeHtml(item.rank)}</span><p>${escapeHtml(item.note)}</p></div>
      </article>`).join('') + '</div>';
  }

  function renderTeams(teams) {
    return '<div class="build-team-list">' + teams.map((team, index) => `
      <article class="build-team-card">
        <div class="build-team-header"><span>ОТРЯД ${index + 1}</span><b>${escapeHtml(team.name)}</b></div>
        <div class="build-team-members">${team.members.map((member, slot) => `<span class="build-team-member"><i>${slot + 1}</i>${escapeHtml(member)}</span>`).join('')}</div>
        <p>${escapeHtml(team.note)}</p>
      </article>`).join('') + '</div>';
  }

  function renderDetail() {
    const character = builds[currentCharacter];
    const role = character.roles[currentRole] || character.roles[Object.keys(character.roles)[0]];
    const roleKeys = Object.keys(character.roles);
    detail.innerHTML = `
      <section class="build-hero">
        <div class="build-hero-art"><img src="${escapeHtml(character.image)}" alt="Splash art: ${escapeHtml(character.name)}" loading="eager" decoding="async"></div>
        <div class="build-hero-copy">
          <p class="eyebrow">ПЕРСОНАЖ · ВЕРСИЯ 7.3</p>
          <div class="build-hero-stars">${character.rarity}</div>
          <h2>${escapeHtml(character.name)}</h2>
          <p class="build-hero-title">${escapeHtml(character.title)}</p>
          <div class="build-hero-tags"><span>${escapeHtml(character.element)}</span><span>${escapeHtml(character.weaponType)}</span><span>5★</span></div>
          <p class="build-hero-summary">${escapeHtml(character.summary)}</p>
        </div>
      </section>

      <section class="build-role-section">
        <div class="build-section-heading"><div><p class="eyebrow">ВАРИАНТ СБОРКИ</p><h3>Выбери роль</h3></div></div>
        <div class="build-role-switch">${roleKeys.map((key) => `<button type="button" class="build-role-button ${key === currentRole ? 'is-active' : ''}" data-role="${escapeHtml(key)}">${escapeHtml(character.roles[key].label)}</button>`).join('')}</div>
        <div class="build-role-summary"><b>${escapeHtml(role.subtitle)}</b><p>${escapeHtml(role.intro)}</p></div>
      </section>

      <div class="build-content-grid">
        <section class="build-info-panel">
          <p class="eyebrow">ОРУЖИЕ</p><h3>Лучшие варианты</h3>
          ${renderWeapons(role.weapons)}
        </section>
        <section class="build-info-panel">
          <p class="eyebrow">АРТЕФАКТЫ</p><h3>Наборы и альтернативы</h3>
          ${renderArtifacts(role.artifacts)}
        </section>
        <section class="build-info-panel">
          <p class="eyebrow">ХАРАКТЕРИСТИКИ</p><h3>Главные статы</h3>
          ${renderList(role.mainStats)}
          <h4>Приоритет дополнительных характеристик</h4>
          ${renderList(role.substats)}
          <p class="build-target-note">${escapeHtml(role.targets)}</p>
        </section>
        <section class="build-info-panel">
          <p class="eyebrow">ТАЛАНТЫ</p><h3>Приоритет прокачки</h3>
          <p class="build-talent-priority">${escapeHtml(role.talent)}</p>
          <h4>Что делать в бою</h4>
          <p class="build-rotation-intro">${escapeHtml(role.usage)}</p>
          ${renderList(role.rotation,'build-rotation-list')}
        </section>
      </div>

      <section class="build-teams-section">
        <div class="build-section-heading"><div><p class="eyebrow">КОМАНДЫ</p><h3>Лучшие отряды</h3></div></div>
        ${renderTeams(role.teams)}
      </section>

      <section class="build-sources">
        <div><p class="eyebrow">ПРОВЕРКА ДАННЫХ</p><h3>Источники сборки</h3><p>Роли, наборы и приоритеты сверены по независимым руководствам версии 7.3. Рекомендации могут отличаться при смене команды, оружия и требований к энергии.</p></div>
        <div class="build-source-links">${character.sources.map((source) => `<a href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer"><b>${escapeHtml(source.name)}</b><small>${escapeHtml(source.date)}</small></a>`).join('')}</div>
      </section>`;

    detail.querySelectorAll('[data-role]').forEach((button) => {
      button.addEventListener('click', () => {
        currentRole = button.dataset.role;
        params.set('character', currentCharacter);
        params.set('role', currentRole);
        history.replaceState(null, '', location.pathname + '?' + params.toString());
        renderDetail();
      });
    });
    detail.querySelectorAll('.build-hero-art img').forEach((img) => {
      img.addEventListener('error', () => { img.closest('.build-hero-art')?.classList.add('image-unavailable'); }, { once: true });
    });
  }

  if (params.get('role') && builds[currentCharacter]?.roles[params.get('role')]) currentRole = params.get('role');
  renderCharacterList();
  renderDetail();
})();