import assert from 'node:assert/strict';
import {
  GACHABASE_EXTRA_MEDIA,
  GACHABASE_EXTRA_PLANS
} from './gachabase-extra-data.mjs';

const expected = {
  anastasya: [5377500,168,1,9,9,6,3,9,63,114,36,96,129,46,18],
  danica:    [5377500,168,1,9,9,6,3,9,63,114,36,96,129,18,46],
  qingping:  [5377500,168,1,9,9,6,9,63,114,3,36,96,129,18,46],
  pingmo:    [5377500,168,1,9,9,6,9,63,114,3,36,96,129,18,46]
};

assert.deepEqual(Object.keys(GACHABASE_EXTRA_PLANS).sort(), Object.keys(expected).sort());
assert.deepEqual(Object.keys(GACHABASE_EXTRA_MEDIA).sort(), Object.keys(expected).sort());

for (const [key, quantities] of Object.entries(expected)) {
  const plan = GACHABASE_EXTRA_PLANS[key];
  assert.equal(plan.mora, 5377500, `${key}: total Mora`);
  assert.equal(plan.level.from, 1, `${key}: plan start`);
  assert.equal(plan.level.to, 90, `${key}: plan target`);
  assert.deepEqual(plan.talents, { normal:10, skill:10, burst:10 }, `${key}: triple crown`);
  assert.equal(plan.materials.length, 15, `${key}: named material count`);
  assert.deepEqual(plan.materials.map(item => item.quantity), quantities, `${key}: GachaBase totals/order`);
  assert.equal(new Set(plan.materials.map(item => item.key)).size, plan.materials.length, `${key}: duplicate material keys`);
  for (const material of plan.materials) {
    assert.ok(material.key && material.name && material.category, `${key}: missing material identity`);
    assert.ok(Number.isInteger(material.quantity) && material.quantity > 0, `${key}: invalid quantity for ${material.key}`);
  }
  for (const [kind, url] of Object.entries(GACHABASE_EXTRA_MEDIA[key])) {
    const parsed = new URL(url);
    assert.equal(parsed.hostname, 'i.gachabase.net', `${key}: ${kind} must use GachaBase CDN`);
    assert.ok(parsed.pathname.includes('/f:webp/'), `${key}: ${kind} must be WebP`);
  }
  assert.notEqual(GACHABASE_EXTRA_MEDIA[key].portrait, GACHABASE_EXTRA_MEDIA[key].namecard);
}

console.log('GachaBase manifest verified: 4 characters, 4 full plans (15 named materials each), 8 image URLs.');
