import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const helperBytes = await readFile(new URL('./get-genshin-wish-url.ps1', import.meta.url));
assert.deepEqual(
  [...helperBytes.subarray(0, 3)],
  [0xef, 0xbb, 0xbf],
  'The downloaded PowerShell helper must include a UTF-8 BOM for Windows PowerShell 5.1.'
);
assert.ok(
  helperBytes.toString('utf8').includes('Не удалось прочитать лог игры:'),
  'The PowerShell helper must preserve its Russian diagnostic text as UTF-8.'
);
const helperSource = helperBytes.toString('utf8');
assert.ok(helperSource.includes('Copy-Item -LiteralPath $cacheFile.FullName'), 'The helper should snapshot the cache before scanning it.');
assert.ok(helperSource.includes('[System.IO.FileShare]([int][System.IO.FileShare]::ReadWrite -bor [int][System.IO.FileShare]::Delete)'), 'The fallback reader should allow the game cache sharing modes.');
assert.ok(helperSource.includes('Кеш игры сейчас занят Genshin Impact.'), 'The helper should explain how to recover from an exclusive cache lock.');

const source = await readFile(new URL('../js/my-teyvat-core.js', import.meta.url), 'utf8');
const sandbox = { Date, JSON, Set, Map, Object, String, Number, Boolean, Math };
runInNewContext(source, sandbox);
const core = sandbox.AurumMyTeyvatCore;
assert.ok(core, 'My Teyvat core must be exported.');

const characters = [
  {key:'kazuha', name:'Kaedehara Kazuha', nameRu:'Кадзуха'},
  {key:'bennett', name:'Bennett', nameRu:'Беннет'},
  {key:'furina', name:'Furina', nameRu:'Фурина'},
  {key:'danica', name:'Danica', nameRu:'Даника'}
];
const start = core.updateCharacter(core.defaultState(), 'furina', {
  planned:true, constellation:4, level:40, targetLevel:80
}, '2026-12-18T10:00:00.000Z');
const pulls = [
  {name:'Kaedehara Kazuha', item_type:'Character', rank_type:'5'},
  {name:'Кадзуха', item_type:'Character', rank_type:'5'},
  {name:'Беннет', item_type:'Character', rank_type:'4'},
  {name:'Furina', item_type:'Character', rank_type:'5'},
  {name:'Furina', item_type:'Character', rank_type:'5'},
  {name:'Furina', item_type:'Character', rank_type:'5'},
  {name:'Кадзуха', item_type:'Weapon', rank_type:'5'},
  {name:'Кадзуха', item_type:'Character', rank_type:'3'},
  {name:'Unknown character', item_type:'Character', rank_type:'5'}
];

const result = core.applyWishHistoryToRoster(start, characters, pulls, '2026-12-18T12:00:00.000Z');
assert.equal(result.matched, 3, 'Only catalogued character names should be imported.');
assert.equal(result.state.roster.kazuha.owned, true);
assert.equal(result.state.roster.kazuha.constellation, 1, 'Two copies should become C1.');
assert.equal(result.state.roster.kazuha.wishHistoryCopies, 2);
assert.equal(result.state.roster.bennett.owned, true);
assert.equal(result.state.roster.bennett.constellation, 0, 'One copy should become C0.');
assert.equal(result.state.roster.furina.owned, true);
assert.equal(result.state.roster.furina.planned, false, 'Wish history should move a planned character to owned.');
assert.equal(result.state.roster.furina.constellation, 4, 'A higher manually set constellation must not be reduced.');
assert.equal(result.state.roster.furina.level, 40, 'Wish history must not alter progression levels.');
assert.equal(result.state.roster.furina.targetLevel, 80);
assert.equal(result.state.roster.danica, undefined, 'Characters absent from the history must stay unchanged.');

const repeated = core.applyWishHistoryToRoster(
  result.state, characters, pulls, '2026-12-18T12:00:00.000Z'
);
assert.equal(repeated.changed.length, 0, 'Re-reading the same history must be idempotent.');

const sevenCopies = Array.from({length:8}, () => ({
  name:'Danica', item_type:'Character', rank_type:'5'
}));
const capped = core.applyWishHistoryToRoster(core.defaultState(), characters, sevenCopies);
assert.equal(capped.state.roster.danica.constellation, 6, 'Constellations must cap at C6.');

console.log('My Teyvat wish-history mapping, ownership, constellation and idempotency checks passed.');
