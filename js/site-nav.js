(() => {
  'use strict';
  const header = document.querySelector('.topbar');
  if (!header) return;

  document.querySelectorAll('.brand-mark').forEach(mark => {
    mark.innerHTML = '<img src="assets/aurum-symbol.svg" alt="" width="38" height="38" decoding="async">';
    mark.classList.add('brand-mark-image');
  });

  const desktopNav = header.querySelector('.site-nav');
  if (!desktopNav || header.querySelector('.mobile-menu-toggle')) return;

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'mobile-menu-toggle';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-label', 'Открыть меню');
  toggle.setAttribute('aria-controls', 'mobile-site-menu');
  toggle.innerHTML = '<span></span><span></span><span></span>';

  const drawer = document.createElement('div');
  drawer.className = 'mobile-menu-layer';
  drawer.id = 'mobile-site-menu';
  drawer.innerHTML = '<button class="mobile-menu-backdrop" type="button" aria-label="Закрыть меню"></button>';
  const panel = document.createElement('nav');
  panel.className = 'mobile-menu-panel';
  panel.setAttribute('aria-label', 'Мобильная навигация');
  const cloned = desktopNav.cloneNode(true);
  cloned.className = 'mobile-menu-links';
  panel.append(cloned);
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'mobile-menu-close';
  close.textContent = '×';
  close.setAttribute('aria-label', 'Закрыть меню');
  panel.append(close);
  drawer.append(panel);
  header.append(toggle);
  document.body.append(drawer);

  const setOpen = open => {
    drawer.classList.toggle('is-open', open);
    toggle.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    document.body.classList.toggle('mobile-menu-open', open);
  };
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  drawer.querySelector('.mobile-menu-backdrop').addEventListener('click', () => setOpen(false));
  close.addEventListener('click', () => setOpen(false));
  cloned.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', event => { if (event.key === 'Escape') setOpen(false); });
  window.addEventListener('resize', () => { if (window.innerWidth > 960) setOpen(false); });
})();