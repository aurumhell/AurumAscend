import assert from 'node:assert/strict';
import fs from 'node:fs';

const calendar = JSON.parse(fs.readFileSync('data/genshin-calendar.json', 'utf8'));
assert.equal(calendar.schemaVersion, 1, 'Calendar schema version must be 1');
for (const key of ['events', 'challenges', 'banners', 'news', 'sources']) {
  assert.ok(Array.isArray(calendar[key]), key + ' must be an array');
}
for (const key of ['events', 'challenges', 'banners', 'news', 'history']) {
  for (const item of calendar[key]) {
    assert.ok(item.id && item.name, key + ' records need stable ids and names');
    for (const dateKey of ['startTime', 'endTime', 'publishedAt']) {
      if (item[dateKey]) assert.ok(Number.isFinite(Date.parse(item[dateKey])), key + ' has an invalid ' + dateKey);
    }
    for (const source of item.sources || []) {
      assert.ok(source.url && /^https?:/.test(source.url), 'Source links must use http(s)');
    }
  }
}
const schedule = [...calendar.events, ...calendar.challenges, ...calendar.banners];
const scheduleKeys = new Set();
const schedulePostIds = new Set();
for (const item of schedule) {
  const title = String(item.name).normalize('NFKC').toLowerCase().replace(/[^a-zа-яё0-9]+/gi, ' ').trim();
  const key = [item.kind, title, item.startTime || '', item.endTime || ''].join('|');
  assert.ok(!scheduleKeys.has(key), 'The same schedule period must not appear twice: ' + item.name);
  scheduleKeys.add(key);
  if (item.officialPostId) schedulePostIds.add(String(item.officialPostId));
}
const newsKeys = new Set();
for (const item of calendar.news) {
  const title = String(item.name).normalize('NFKC').toLowerCase().replace(/[^a-zа-яё0-9]+/gi, ' ').trim();
  assert.ok(!newsKeys.has(title), 'Repeated HoYoLAB notices should be collapsed: ' + item.name);
  newsKeys.add(title);
  assert.ok(!item.officialPostId || !schedulePostIds.has(String(item.officialPostId)),
    'A notice already represented by a scheduled event must not be repeated in news: ' + item.name);
}
const now = Date.parse(calendar.generatedAt);
const historyCutoff = now - 14 * 24 * 60 * 60 * 1000;
assert.ok(Array.isArray(calendar.history), 'Historical events must be persisted in a separate history array.');
assert.ok(calendar.history.length > 0, 'The historical archive should retain completed records.');
for (const item of schedule) {
  assert.ok((item.startTime || /^\d{4}-\d{2}-\d{2}$/.test(item.startDate || '')) && item.endTime,
    'Active schedule items need dates or a published date without an exact start time: ' + item.name);
  if (item.startAfterUpdate) assert.equal(item.startTime, null, 'Maintenance time must not be used as event start');
  assert.ok(Date.parse(item.endTime) >= now,
    'Completed schedule items must be moved out of the active calendar: ' + item.name);
  assert.ok((item.sources || []).length, 'Each current schedule item must include its source: ' + item.name);
  if (item.dateVerification === 'official') assert.ok(item.sources.some(source => source.kind === 'official'));
}
const stygian = [...calendar.challenges, ...calendar.history].find(item => item.officialPostId === '47893012');
assert.ok(stygian, 'The official Stygian Onslaught challenge must be present in the calendar.');
assert.equal(stygian.startTime, '2026-12-23T02:00:00Z');
assert.equal(stygian.endTime, '2027-01-25T19:59:59Z');
assert.equal(stygian.dateSource, 'HoYoLAB announcement body',
  'An explicit official HoYoLAB date range must be promoted onto the matching schedule item.');
assert.ok(Array.isArray(stygian.phases) && stygian.phases.length >= 2,
  'The scheduled event should retain phase windows parsed from the HoYoLAB body.');
assert.ok(!calendar.news.some(item => item.officialPostId === '47893012'), 'The reviewed Stygian event must not also appear as a notice.');
for (const item of calendar.news.filter(item => item.dateSource === 'HoYoLAB announcement body')) {
  assert.ok(item.startTime && item.endTime, 'Date-parsed HoYoLAB posts must expose their main event interval.');
  assert.equal(item.dateTimeZone, 'Asia/Shanghai (Genshin server time, UTC+8)');
  assert.ok(Array.isArray(item.phases) && item.phases.length > 0, 'Date-parsed HoYoLAB posts must preserve their named phases.');
}
const isWallpaper = item => /(?:\bwallpapers?\b|обои|обоев|обоями)/i.test(
  [item.name,item.nameRu,item.nameEn,item.officialTitle].filter(Boolean).join(' ')
);
for (const item of calendar.news) {
  assert.ok(!item.publishedAt || Date.parse(item.publishedAt) >= historyCutoff,
    'Older notices must be moved to the history tab: ' + item.name);
  assert.ok(!isWallpaper(item), 'Event wallpaper announcements must be moved to history: ' + item.name);
}
assert.ok(calendar.history.some(isWallpaper),
  'Event wallpaper announcements must be preserved in the history archive.');
assert.ok(calendar.sources.some(source => /hoyolab\.com/.test(source.url)),
  'The source registry must include official HoYoLAB.');
assert.ok(calendar.sources.every(source => !/paimon\.moe/i.test(source.url + source.name)),
  'Visible source registry must not advertise Paimon.moe.');
const page = fs.readFileSync('events.html', 'utf8');
assert.match(page, /data-page="events"/);
assert.match(page, /id="daily-report"/);
assert.match(page, /data-filter="banner"/);
assert.match(page, /data-calendar-view="current"/);
assert.match(page, /data-calendar-view="history"/);
assert.doesNotMatch(page, /paimon\.moe/i, 'The calendar page must not display Paimon.moe references.');
assert.doesNotMatch(page, /events-sources|events-disclaimer/);
const calendarScript = fs.readFileSync('js/events.js', 'utf8');
assert.match(calendarScript, /ACTIVE_NOTICE_DAYS\s*=\s*14/);
assert.match(calendarScript, /state\.data\?\.history/);
assert.match(calendarScript, /function setView/);
const syncScript = fs.readFileSync('scripts/sync-genshin-calendar.py', 'utf8');
assert.match(syncScript, /HISTORY_NOTICE_DAYS\s*=\s*14/);
assert.match(syncScript, /timeline_history/);
assert.match(syncScript, /"history": history/);
assert.match(syncScript, /HoYoLAB — официальные объявления/);
const worker = fs.readFileSync('service-worker.js', 'utf8');
for (const path of ['events.html', 'css/events.css', 'js/events.js', 'data/genshin-calendar.json']) {
  assert.ok(worker.includes(path), 'Service worker shell is missing ' + path);
}
console.log('Genshin calendar data, page, and offline shell checks passed.');
