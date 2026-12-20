(() => {
  'use strict';
  const header = document.querySelector('.topbar');
  if (!header) return;
  const links = [
    {href:'index.html', key:'home', ru:'Главная', en:'Home'},
    {href:'card.html', key:'card', ru:'Карточка', en:'Planner'},
    {href:'weapons.html', key:'weapons', ru:'Оружие', en:'Weapons'},
    {href:'banners.html', key:'banners', ru:'Баннеры', en:'Banners'},
    {href:'banner-studio.html', key:'banner-studio', ru:'Конструктор баннеров', en:'Banner Studio'},
    {href:'wish-history.html', key:'wish-history', ru:'История круток', en:'Wish History'},
    {href:'my-teyvat.html', key:'my-teyvat', ru:'Мой Тейват', en:'My Teyvat'},
    {href:'characters.html', key:'characters', ru:'Персонажи', en:'Characters'},
    {href:'tier-list.html', key:'tier-list', ru:'Тир-лист', en:'Tier List'},
    {href:'account.html', key:'account', ru:'Аккаунт', en:'Account'}
  ];
  const page = document.body?.dataset.page || 'home';
  const active = page === 'weapon' ? 'weapons' : page === 'character-detail' ? 'characters' : page;
  const readLanguage = () => {
    try {
      const saved = localStorage.getItem('aurumascend-language');
      if (saved === 'en' || saved === 'ru') return saved;
    } catch {}
    return window.AurumI18n?.getLanguage?.() === 'en' ? 'en' : 'ru';
  };
  let language = readLanguage() === 'en' ? 'en' : 'ru';
  header.className = 'topbar aurum-topbar';
  header.innerHTML = `
    <a class="brand" href="index.html" aria-label="AurumAscend — главная">
      <span class="brand-mark brand-mark-image"><img src="assets/aurum-symbol.svg" alt="" width="38" height="38" decoding="async"></span>
      <span>AurumAscend</span><small>проект AurumHell</small>
    </a>
    <nav class="site-nav" aria-label="Основная навигация"></nav>
    <div class="topbar-right">
      <label class="language-picker" for="language-select"><span class="language-glyph">文</span>
        <select id="language-select" class="language-select" aria-label="Язык">
          <option value="ru">Русский</option><option value="en">English</option>
        </select>
      </label>
    </div>`;
  const desktopNav = header.querySelector('.site-nav');
  const picker = header.querySelector('#language-select');
  let mobileLinks = null;

  function renderLinks(target, mobile = false) {
    target.innerHTML = links.map(item => {
      const isAccount = item.key === 'account';
      const label = language === 'en' ? item.en : item.ru;
      const content = isAccount
        ? '<svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4.25"></circle><path d="M4.5 21a7.5 7.5 0 0 1 15 0"></path></svg>'
        : label;
      const accessibility = isAccount
        ? ' aria-label="' + label + '" title="' + label + '"'
        : '';
      return '<a class="site-nav-link' + (item.key === active ? ' is-active' : '') +
        (isAccount ? ' site-nav-link-account' : '') + '" href="' + item.href + '"' + accessibility + '>' +
        content + '</a>';
    }).join('');
    if (mobile) target.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setOpen(false)));
  }
  function renderProjectFooter() {
    const existing = document.querySelector('.site-footer, .home-footer');
    const footer = existing || document.createElement('footer');
    footer.className = 'site-footer site-footer-project';
    const english = language === 'en';
    footer.innerHTML = '<span>' + (english ? 'AurumAscend — independent fan project.' : 'AurumAscend — независимый фанатский проект.') + '</span>' +
      '<nav aria-label="' + (english ? 'Project links' : 'Ссылки проекта') + '">' +
      '<a href="https://t.me/aurumhell" target="_blank" rel="noopener noreferrer">' + (english ? 'Author' : 'Автор') + ': AurumHell</a>' +
      '<a href="https://github.com/aurumhell/AurumAscend" target="_blank" rel="noopener noreferrer">' + (english ? 'Repository' : 'Репозиторий') + '</a>' +
      '<a href="privacy-policy.html">' + (english ? 'Privacy policy' : 'Политика конфиденциальности') + '</a>' +
      '<a href="https://www.donationalerts.com/r/aurumhell" target="_blank" rel="noopener noreferrer">' + (english ? 'Support development' : 'Пожертвовать на развитие проекта') + '</a>' +
      '</nav><span>' + (english ? 'Not affiliated with HoYoverse.' : 'Не связан с HoYoverse.') + '</span>';
    if (!existing) document.body.append(footer);
  }

  function renderNav() {
    renderLinks(desktopNav);
    picker.value = language;
    picker.setAttribute('aria-label', language === 'en' ? 'Language' : 'Язык');
    document.documentElement.lang = language;
    const sub = header.querySelector('.brand small');
    if (sub) sub.textContent = language === 'en' ? 'AurumHell project' : 'проект AurumHell';
    renderProjectFooter();
    if (mobileLinks) renderLinks(mobileLinks, true);
  }

  let drawer, toggle;
  const setOpen = open => {
    if (!drawer || !toggle) return;
    drawer.classList.toggle('is-open', open);
    toggle.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? (language === 'en' ? 'Close menu' : 'Закрыть меню') : (language === 'en' ? 'Open menu' : 'Открыть меню'));
    document.body.classList.toggle('mobile-menu-open', open);
  };
  function buildMobileMenu() {
    toggle = document.createElement('button');
    toggle.type = 'button'; toggle.className = 'mobile-menu-toggle';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', language === 'en' ? 'Open menu' : 'Открыть меню');
    toggle.setAttribute('aria-controls', 'mobile-site-menu');
    toggle.innerHTML = '<span></span><span></span><span></span>';
    drawer = document.createElement('div');
    drawer.className = 'mobile-menu-layer'; drawer.id = 'mobile-site-menu';
    drawer.innerHTML = '<button class="mobile-menu-backdrop" type="button" aria-label="' + (language === 'en' ? 'Close menu' : 'Закрыть меню') + '"></button>';
    const panel = document.createElement('nav');
    panel.className = 'mobile-menu-panel';
    panel.setAttribute('aria-label', language === 'en' ? 'Mobile navigation' : 'Мобильная навигация');
    mobileLinks = document.createElement('div');
    mobileLinks.className = 'mobile-menu-links';
    renderLinks(mobileLinks, true);
    panel.append(mobileLinks);
    const close = document.createElement('button');
    close.type = 'button'; close.className = 'mobile-menu-close'; close.textContent = '×';
    close.setAttribute('aria-label', language === 'en' ? 'Close menu' : 'Закрыть меню');
    panel.append(close); drawer.append(panel);
    header.append(toggle); document.body.append(drawer);
    toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
    drawer.querySelector('.mobile-menu-backdrop').addEventListener('click', () => setOpen(false));
    close.addEventListener('click', () => setOpen(false));
    document.addEventListener('keydown', event => { if (event.key === 'Escape') setOpen(false); });
    window.addEventListener('resize', () => { if (window.innerWidth > 960) setOpen(false); });
  }

  picker.addEventListener('change', () => {
    language = picker.value === 'en' ? 'en' : 'ru';
    try { localStorage.setItem('aurumascend-language', language); } catch {}
    if (window.AurumI18n?.setLanguage) window.AurumI18n.setLanguage(language);
    if (window.AurumSiteI18n?.getLanguage?.() !== language) {
      if (window.AurumSiteI18n?.setLanguage) window.AurumSiteI18n.setLanguage(language);
      else if (!window.AurumI18n?.setLanguage) {
        document.dispatchEvent(new CustomEvent('aurum-language-change', {detail:{language}}));
      }
    }
    renderNav();
  });
  document.addEventListener('aurum-language-change', event => {
    language = event.detail?.language === 'en' ? 'en' : 'ru';
    renderNav();
  });
  renderNav();
  buildMobileMenu();
})();