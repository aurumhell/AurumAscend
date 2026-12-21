import assert from 'node:assert/strict';
import fs from 'node:fs';

const calendar = JSON.parse(fs.readFileSync('data/genshin-calendar.json', 'utf8'));
assert.equal(calendar.schemaVersion, 1, 'Calendar schema version must be 1');
for (const key of ['events', 'challenges', 'banners', 'news', 'sources']) {
  assert.ok(Array.isArray(calendar[key]), key + ' must be an array');
}
for (const key of ['events', 'challenges', 'banners', 'news']) {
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
assert.ok(schedule.some(item => (item.sources || []).some(source => /paimon\.moe\/timeline/.test(source.url))),
  'The published schedule must retain its Paimon timeline date reference.');
assert.ok(calendar.sources.some(source => /hoyolab\.com/.test(source.url)),
  'The source registry must include official HoYoLAB.');
const page = fs.readFileSync('events.html', 'utf8');
assert.match(page, /data-page="events"/);
assert.match(page, /id="daily-report"/);
assert.match(page, /data-filter="banner"/);
assert.match(page, /js\/events\.js/);
const worker = fs.readFileSync('service-worker.js', 'utf8');
for (const path of ['events.html', 'css/events.css', 'js/events.js', 'data/genshin-calendar.json']) {
  assert.ok(worker.includes(path), 'Service worker shell is missing ' + path);
}
console.log('Genshin calendar data, page, and offline shell checks passed.');
