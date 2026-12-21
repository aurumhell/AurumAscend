(() => {
  'use strict';

  const DATA_URL = 'data/genshin-calendar.json';
  const REFRESH_MS = 5 * 60 * 1000;
  const state = { data: null, filter: 'all', view: 'current', language: 'ru', error: false };
  const ACTIVE_NOTICE_DAYS = 14;
  const $ = selector => document.querySelector(selector);
  const copy = {
    ru: {
      eyebrow:'AURUMASCEND · КАЛЕНДАРЬ ТЕЙВАТА',
      title:'Календарь событий',
      lead:'События, молитвы, баннеры и обновления Genshin Impact — с обратным отсчётом и ежедневной сводкой.',
      updatedLabel:'Обновлено',dailyLabel:'Ежедневная проверка',
      dailyEyebrow:'СВОДКА НА СЕГОДНЯ',dailyTitle:'Что происходит в Тейвате',
      loading:'Загружаем календарь…',calendarEyebrow:'РАСПИСАНИЕ',calendarTitle:'Активные и предстоящие',
      currentView:'Активные и предстоящие',historyView:'История событий',historyTitle:'История событий',
      noHistory:'История пока пуста',noHistoryBody:'Завершённые события появятся здесь после обновления календаря.',
      filterAll:'Все',filterEvents:'События',filterBanners:'Баннеры',filterChallenges:'Испытания',filterNews:'Объявления',
      loadingTitle:'Получаем данные Тейвата',loadingBody:'Календарь загружается. Это может занять несколько секунд.',
      startsToday:'Начинаются сегодня',endsToday:'Заканчиваются сегодня',activeNow:'Идут сейчас',
      noStarts:'Новых запусков не ожидается',noEnds:'Завершений на сегодня нет',activeCount:'активных событий и активностей',
      reportStarts:'Старт сегодня',reportEnds:'Финиш сегодня',noCalendar:'Пока нет записей календаря',
      noCalendarBody:'Автоматическая синхронизация ещё не опубликовала данные. Попробуй обновить страницу позже.',
      retry:'Повторить загрузку',countItems:'записей',upcoming:'Скоро',active:'Идёт сейчас',ended:'Завершено',unknown:'Дата уточняется',
      event:'Событие',banner:'Баннер',challenge:'Испытание',news:'Объявление',
      untilStart:'До начала',elapsed:'Прошло',remaining:'Осталось',finished:'Завершено',
      noEnd:'Дата окончания не опубликована',published:'Опубликовано',version:'Версия',
      characters:'Персонажи',weapons:'Оружие',rewards:'Награды',details:'Источник',
      day:'д',hour:'ч',minute:'м',second:'с',today:'сегодня',
      updatedEmpty:'Нет данных',noDate:'Дата не опубликована'
    },
    en: {
      eyebrow:'AURUMASCEND · TEYVAT CALENDAR',
      title:'Event calendar',
      lead:'Genshin Impact events, wishes, banners and updates — with countdowns and a daily report.',
      updatedLabel:'Last updated',dailyLabel:'Daily check',
      dailyEyebrow:'TODAY AT A GLANCE',dailyTitle:'What is happening in Teyvat',
      loading:'Loading calendar…',calendarEyebrow:'SCHEDULE',calendarTitle:'Active and upcoming',
      currentView:'Active and upcoming',historyView:'Event history',historyTitle:'Event history',
      noHistory:'No event history yet',noHistoryBody:'Completed events will appear here after the calendar syncs.',
      filterAll:'All',filterEvents:'Events',filterBanners:'Banners',filterChallenges:'Challenges',filterNews:'Notices',
      loadingTitle:'Fetching Teyvat data',loadingBody:'The calendar is loading. This may take a few seconds.',
      startsToday:'Starting today',endsToday:'Ending today',activeNow:'Active now',
      noStarts:'No new starts expected',noEnds:'Nothing ends today',activeCount:'active events and activities',
      reportStarts:'Starts today',reportEnds:'Ends today',noCalendar:'No calendar entries yet',
      noCalendarBody:'The automatic sync has not published data yet. Please refresh later.',
      retry:'Retry loading',countItems:'entries',upcoming:'Upcoming',active:'Live now',ended:'Ended',unknown:'Date unconfirmed',
      event:'Event',banner:'Banner',challenge:'Challenge',news:'Notice',
      untilStart:'Starts in',elapsed:'Elapsed',remaining:'Remaining',finished:'Ended',
      noEnd:'End date not published',published:'Published',version:'Version',
      characters:'Characters',weapons:'Weapons',rewards:'Rewards',details:'Source',
      day:'d',hour:'h',minute:'m',second:'s',today:'today',
      updatedEmpty:'No data',noDate:'Date not published'
    }
  };

  function language() {
    try {
      const current = window.AurumI18n && window.AurumI18n.getLanguage ? window.AurumI18n.getLanguage() : localStorage.getItem('aurumascend-language');
      return current === 'en' ? 'en' : 'ru';
    } catch { return 'ru'; }
  }
  function t(key) { return copy[state.language][key] || copy.ru[key] || key; }
  function itemName(item) {
    return state.language === 'en'
      ? (item?.nameEn || item?.name || '')
      : (item?.nameRu || item?.name || '');
  }
  function escapeText(value) { return String(value == null ? '' : value); }
  function parseDate(value) {
    if (value == null || value === '') return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.getTime();
  }
  function safeUrl(value) {
    try {
      const url = new URL(String(value || ''), window.location.href);
      return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
    } catch { return ''; }
  }
  function formatDate(value, withTime) {
    const timestamp = parseDate(value);
    if (timestamp == null) return t('noDate');
    return new Intl.DateTimeFormat(state.language === 'en' ? 'en-GB' : 'ru-RU', withTime
      ? { dateStyle:'medium', timeStyle:'short' }
      : { dateStyle:'medium' }).format(new Date(timestamp));
  }
  function localDay(timestamp) {
    const parts = new Intl.DateTimeFormat('en-CA', { year:'numeric', month:'2-digit', day:'2-digit' }).formatToParts(new Date(timestamp));
    const values = {};
    parts.forEach(part => { values[part.type] = part.value; });
    return values.year + '-' + values.month + '-' + values.day;
  }
  function duration(milliseconds) {
    const seconds = Math.max(0, Math.floor(milliseconds / 1000));
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    const d = t('day'), h = t('hour'), m = t('minute'), s = t('second');
    return (days ? days + d + ' ' : '') +
      String(hours).padStart(2,'0') + h + ' ' +
      String(minutes).padStart(2,'0') + m + ' ' +
      String(secs).padStart(2,'0') + s;
  }
  function getStatus(item, now) {
    const start = parseDate(item.startTime);
    const end = parseDate(item.endTime);
    if (end != null && now > end) return 'ended';
    if (start != null && now < start) return 'upcoming';
    if (start != null && now >= start && (end == null || now <= end)) return 'active';
    return 'unknown';
  }
  function categoryLabel(kind) { return t(kind === 'banner' ? 'banner' : kind === 'challenge' ? 'challenge' : kind === 'news' ? 'news' : 'event'); }
  function make(tag, className, value) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (value != null) element.textContent = value;
    return element;
  }
  function participantList(list, label) {
    if (!Array.isArray(list) || !list.length) return null;
    const wrap = make('div','calendar-participants');
    list.slice(0,8).forEach(item => {
      const record = typeof item === 'string' ? { name:item } : (item || {});
      const name = record.name || record.title || record.full_name || '';
      if (!name) return;
      const chip = make('span','calendar-participant');
      const icon = safeUrl(record.icon || record.image || record.icon_url);
      if (icon) {
        const image = document.createElement('img');
        image.src = icon;
        image.alt = '';
        image.loading = 'lazy';
        image.decoding = 'async';
        chip.append(image);
      }
      chip.append(make('span','',name + (record.rarity ? ' · ' + record.rarity + '★' : '')));
      wrap.append(chip);
    });
    if (!wrap.childElementCount) return null;
    wrap.setAttribute('aria-label', label);
    return wrap;
  }
  function createCard(item, now) {
    const status = getStatus(item, now);
    const card = make('article','calendar-card');
    const imageUrl = safeUrl(item.imageUrl);
    const title = escapeText(itemName(item) || 'Genshin Impact');
    if (imageUrl) {
      const art = make('div','calendar-card-art');
      const image = document.createElement('img');
      image.src = imageUrl;
      image.alt = title;
      image.loading = 'lazy';
      image.decoding = 'async';
      image.referrerPolicy = 'no-referrer';
      image.addEventListener('error', () => { art.replaceChildren(make('div','calendar-card-art-fallback','✦')); });
      art.append(image);
      card.append(art);
    } else {
      card.append(make('div','calendar-card-art-fallback','✦'));
    }

    const body = make('div','calendar-card-body');
    const meta = make('div','calendar-card-meta');
    meta.append(make('span','calendar-kind',categoryLabel(item.kind)));
    const statusNode = make('span','calendar-status' + (status === 'active' ? ' is-active' : status === 'ended' ? ' is-ended' : ''),t(status));
    meta.append(statusNode);
    body.append(meta);
    body.append(make('h3','',title));
    if (item.description) body.append(make('p','calendar-card-description',item.description));
    if (item.version) body.append(make('p','calendar-rewards',t('version') + ' ' + item.version));

    if (item.kind === 'banner') {
      const characters = participantList(item.characters,t('characters'));
      const weapons = participantList(item.weapons,t('weapons'));
      if (characters) body.append(characters);
      if (weapons) body.append(weapons);
    }
    if (Array.isArray(item.rewards) && item.rewards.length) {
      const rewards = item.rewards.slice(0,6).map(reward => {
        if (typeof reward === 'string') return reward;
        return [reward.name || reward.title, reward.amount ? '×' + reward.amount : ''].filter(Boolean).join(' ');
      }).filter(Boolean).join(' · ');
      if (rewards) body.append(make('p','calendar-rewards',t('rewards') + ': ' + rewards));
    }

    const timing = make('div','calendar-timing');
    const timingStrong = make('strong','');
    timingStrong.dataset.countdown = 'true';
    timingStrong.dataset.start = item.startTime || '';
    timingStrong.dataset.end = item.endTime || '';
    const timingText = make('span','');
    if (item.startTime || item.endTime) {
      timingText.textContent = (item.startTime ? formatDate(item.startTime,true) : t('noDate')) +
        (item.endTime ? ' — ' + formatDate(item.endTime,true) : ' · ' + t('noEnd'));
    } else if (item.publishedAt) {
      timingText.textContent = t('published') + ': ' + formatDate(item.publishedAt,true);
    } else {
      timingText.textContent = t('noDate');
    }
    timing.append(timingStrong,timingText);
    const start = parseDate(item.startTime), end = parseDate(item.endTime);
    if (start != null && end != null && end > start) {
      const progress = make('div','calendar-progress');
      const fill = make('i','');
      fill.dataset.progress = 'true';
      fill.dataset.start = item.startTime;
      fill.dataset.end = item.endTime;
      progress.append(fill);
      timing.append(progress);
    }
    body.append(timing);

    const footer = make('div','calendar-card-footer');
    const sourceList = Array.isArray(item.sources) ? item.sources : [];
    const source = sourceList.find(entry => entry.kind === 'official' && safeUrl(entry.url)) ||
      sourceList.find(entry => safeUrl(entry.url)) || null;
    if (source) {
      const label = String(source.name || 'HoYoLAB').trim();
      const link = make('a','',(label || 'HoYoLAB') + ' ↗');
      link.href = safeUrl(source.url);
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      footer.append(link);
    }
    if (item.version || item.publishedAt) footer.append(make('time','',item.version ? t('version') + ' ' + item.version : formatDate(item.publishedAt,false)));
    body.append(footer);
    card.append(body);
    return card;
  }
  function allItems() {
    const data = state.data || {};
    return []
      .concat((data.events || []).map(item => Object.assign({kind:'event'},item)))
      .concat((data.banners || []).map(item => Object.assign({kind:'banner'},item)))
      .concat((data.challenges || []).map(item => Object.assign({kind:'challenge'},item)))
      .concat((data.news || []).map(item => Object.assign({kind:'news'},item)));
  }
  function renderReport(items, now) {
    const day = localDay(now);
    const scheduled = items.filter(item => item.kind !== 'news');
    const starts = scheduled.filter(item => item.startTime && localDay(parseDate(item.startTime)) === day);
    const ends = scheduled.filter(item => item.endTime && localDay(parseDate(item.endTime)) === day);
    const active = scheduled.filter(item => getStatus(item,now) === 'active');
    const grid = $('#daily-report');
    grid.replaceChildren();
    const tiles = [
      {value:String(starts.length),label:starts.length ? t('startsToday') : t('noStarts'),detail:starts.slice(0,2).map(itemName).join(' · ')},
      {value:String(ends.length),label:ends.length ? t('endsToday') : t('noEnds'),detail:ends.slice(0,2).map(item=>item.name).join(' · ')},
      {value:String(active.length),label:t('activeNow'),detail:t('activeCount')}
    ];
    tiles.forEach(tile => {
      const node = make('article','events-report-tile');
      node.append(make('strong','',tile.value),make('span','',tile.label));
      if (tile.detail) node.append(make('small','',tile.detail));
      grid.append(node);
    });
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'local';
    $('#local-timezone').textContent = zone + ' · ' + new Intl.DateTimeFormat(state.language === 'en' ? 'en-GB' : 'ru-RU',{dateStyle:'medium'}).format(new Date(now));
  }
  function renderCards() {
    const grid = $('#calendar-grid');
    const all = allItems();
    const now = Date.now();
    const history = (state.data?.history || []).map(item =>
      item.kind ? item : Object.assign({kind:'event'},item)
    );
    const current = all.filter(item => {
      if (item.kind === 'news') {
        const title = [item.name,item.nameRu,item.nameEn].filter(Boolean).join(' ');
        if (/(?:\\bwallpapers?\\b|обои|обоев|обоями)/i.test(title)) return false;
        const published = parseDate(item.publishedAt);
        return published == null || published >= now - ACTIVE_NOTICE_DAYS * 24 * 60 * 60 * 1000;
      }
      const start = parseDate(item.startTime), end = parseDate(item.endTime);
      return start != null && end != null && getStatus(item,now) !== 'ended';
    });
    const viewItems = state.view === 'history' ? history : current;
    const visible = viewItems.filter(item => state.filter === 'all' || item.kind === state.filter);
    grid.replaceChildren();
    if (!visible.length) {
      const empty = make('article','events-empty');
      empty.append(make('span','events-empty-mark','✦'));
      empty.append(make('h3','',state.view === 'history' ? t('noHistory') : t('noCalendar')));
      empty.append(make('p','',state.view === 'history' ? t('noHistoryBody') : t('noCalendarBody')));
      if (state.view === 'current') {
        const retry = make('button','',t('retry'));
        retry.type = 'button';
        retry.addEventListener('click',load);
        empty.append(retry);
      }
      grid.append(empty);
    } else {
      visible.sort((a,b) => {
        if (state.view === 'history') {
          const aTime = parseDate(a.endTime || a.publishedAt || a.startTime) ?? 0;
          const bTime = parseDate(b.endTime || b.publishedAt || b.startTime) ?? 0;
          return bTime - aTime;
        }
        if (a.kind === 'news' && b.kind === 'news') {
          return (parseDate(b.publishedAt) || 0) - (parseDate(a.publishedAt) || 0);
        }
        if (a.kind === 'news') return 1;
        if (b.kind === 'news') return -1;
        const aTime = parseDate(a.startTime) ?? Number.MAX_SAFE_INTEGER;
        const bTime = parseDate(b.startTime) ?? Number.MAX_SAFE_INTEGER;
        return aTime - bTime;
      });
      visible.forEach(item => grid.append(createCard(item,now)));
    }
    $('#calendar-total').textContent = visible.length + ' ' + t('countItems');
    const title = $('#calendar-section-title');
    if (title) title.textContent = t(state.view === 'history' ? 'historyTitle' : 'calendarTitle');
    renderReport(all,now);
    updateTimers();
  }
  function updateTimers() {
    const now = Date.now();
    document.querySelectorAll('[data-countdown]').forEach(node => {
      const start = parseDate(node.dataset.start), end = parseDate(node.dataset.end);
      if (start != null && now < start) node.textContent = t('untilStart') + ': ' + duration(start - now);
      else if (start != null && end != null && now <= end) node.textContent = t('elapsed') + ': ' + duration(now - start) + ' · ' + t('remaining') + ': ' + duration(end - now);
      else if (end != null && now > end) node.textContent = t('finished');
      else if (start != null && now >= start) node.textContent = t('active');
      else node.textContent = t('unknown');
    });
    document.querySelectorAll('[data-progress]').forEach(node => {
      const start = parseDate(node.dataset.start), end = parseDate(node.dataset.end);
      const progress = start == null || end == null || end <= start ? 0 : Math.min(100,Math.max(0,(now-start)/(end-start)*100));
      node.style.width = progress.toFixed(2) + '%';
    });
  }
  function applyCopy() {
    document.querySelectorAll('[data-copy]').forEach(node => {
      const key = node.dataset.copy;
      if (copy[state.language][key]) node.textContent = copy[state.language][key];
    });
    const labels = document.querySelector('.events-filters');
    if (labels) labels.setAttribute('aria-label',state.language === 'en' ? 'Calendar category filter' : 'Фильтр категорий календаря');
    const tabs = document.querySelector('.events-view-tabs');
    if (tabs) tabs.setAttribute('aria-label',state.language === 'en' ? 'Calendar section' : 'Раздел календаря');
    const title = $('#calendar-section-title');
    if (title) title.textContent = t(state.view === 'history' ? 'historyTitle' : 'calendarTitle');
    $('#calendar-updated').textContent = state.data && state.data.generatedAt ? formatDate(state.data.generatedAt,true) : t('updatedEmpty');
  }
  async function load() {
    const grid = $('#calendar-grid');
    try {
      const response = await fetch(DATA_URL + '?v=' + Date.now(),{cache:'no-store'});
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const data = await response.json();
      if (!data || Number(data.schemaVersion) !== 1) throw new Error('Unsupported calendar data');
      state.data = data;
      state.error = false;
      applyCopy();
      renderCards();
    } catch (error) {
      state.error = true;
      state.data = {events:[],banners:[],challenges:[],news:[]};
      applyCopy();
      grid.replaceChildren();
      const empty = make('article','events-empty');
      empty.append(make('span','events-empty-mark','✦'));
      empty.append(make('h3','',state.language === 'en' ? 'Calendar data unavailable' : 'Не удалось загрузить календарь'));
      empty.append(make('p','',state.language === 'en'
        ? 'The published data file could not be loaded. Check your connection or try again later.'
        : 'Не удалось получить опубликованный файл календаря. Проверь соединение или повтори попытку позже.'));
      const retry = make('button','',t('retry'));
      retry.type = 'button';
      retry.addEventListener('click',load);
      empty.append(retry);
      grid.append(empty);
      $('#calendar-total').textContent = '';
      renderReport([],Date.now());
      console.warn('AurumAscend calendar:',error);
    }
  }
  function setFilter(filter) {
    state.filter = filter;
    document.querySelectorAll('[data-filter]').forEach(button => {
      const active = button.dataset.filter === filter;
      button.classList.toggle('is-active',active);
      button.setAttribute('aria-pressed',String(active));
    });
    renderCards();
  }

  function setView(view) {
    state.view = view === 'history' ? 'history' : 'current';
    document.querySelectorAll('[data-calendar-view]').forEach(button => {
      const active = button.dataset.calendarView === state.view;
      button.classList.toggle('is-active',active);
      button.setAttribute('aria-selected',String(active));
    });
    applyCopy();
    renderCards();
  }

  document.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click',() => setFilter(button.dataset.filter)));
  document.querySelectorAll('[data-calendar-view]').forEach(button =>
    button.addEventListener('click',() => setView(button.dataset.calendarView))
  );
  document.addEventListener('aurum-language-change',() => {
    state.language = language();
    applyCopy();
    if (state.data) renderCards();
  });
  state.language = language();
  applyCopy();
  load();
  window.setInterval(updateTimers,1000);
  window.setInterval(load,REFRESH_MS);
})();
