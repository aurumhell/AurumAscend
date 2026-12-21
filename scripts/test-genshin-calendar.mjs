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
