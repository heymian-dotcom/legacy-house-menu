// Run with node test.mjs. No modules to install.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = ['menu', 'calculation', 'storage', 'export']
  .map((name) => readFileSync(new URL(`js/${name}.js`, import.meta.url), 'utf8'))
  .join('\n');

const local = new Map();
const app = runInNewContext(
  source +
    '\n({state,MENU_ITEMS,DRINK_PRESETS,calcTotals,readPlan,computeSummaryData,buildCurrentTextSummary,importFiles})',
  {
    L: (zh) => zh,
    showToast() {},
    renderAll() {},
    localStorage: { setItem: (key, value) => local.set(key, value) },
  },
);
const { state, calcTotals, readPlan, computeSummaryData } = app;
assert.equal(app.MENU_ITEMS.length, 91);
assert.equal(app.DRINK_PRESETS.length, 6);
assert.equal(calcTotals().grandTotal, 555);
assert.equal(calcTotals().capTotal, 13000);
assert.equal(readPlan({ quantities: { m06: 1 } }).quantities.m06, 2);
assert.throws(() => readPlan({ quantities: { m01: -1 } }));
assert.throws(() => readPlan({ quantities: { unknown: 4 } }));
assert.throws(() => readPlan({ quantities: { m01: 1 }, config: { guests: 0 } }));

state.draft.drinks = [{ id: 'd', name: 'Tea', unit: '杯', price: 50.5, qty: 1 }];
assert.equal(calcTotals().mainFee, 60.56);
assert.equal(calcTotals().grandTotal, 611.06);
state.draft.quantities = { d01: 1, m36: 2 };
assert.equal(calcTotals().remaining, 12388.94);
assert.equal(calcTotals().tbdCount, 1);
assert.equal(calcTotals().grandTotal, 719.84);
state.draft.customPrices.m36 = 100;
assert.equal(calcTotals().tbdCount, 0);
assert.equal(calcTotals().grandTotal, 941.84);

const plan = { id: 'same', author: 'A', quantities: { m01: 2 } };
const other = { ...plan, author: 'B', quantities: { m01: 1, d01: 2 } };
const file = { text: async () => JSON.stringify({ version: 1, plans: [plan, other] }) };
await app.importFiles([file, file]);
assert.equal(state.savedPlans.length, 2);
assert.notEqual(state.savedPlans[0].id, state.savedPlans[1].id);
assert.equal(computeSummaryData().mainStats[0].votes, 2);
assert.equal(computeSummaryData().mainStats[0].totalQty, 3);
state.summaryExcludedIds[state.savedPlans[1].id] = true;
assert.equal(computeSummaryData().dessertStats.length, 0);
state.lang = 'ja';
assert.ok(app.buildCurrentTextSummary().includes('翡翠日本吉品鮑魚'));
console.log('Planner checks passed.');
const { photos, rooms, albums, pictures } = runInNewContext(
  readFileSync(new URL('js/photos.js', import.meta.url), 'utf8') + '\n({photos,rooms,albums,pictures})',
);
const ids = new Set(app.MENU_ITEMS.map((i) => i.id));
for (const id of Object.keys(photos)) assert.ok(ids.has(id), id);
for (const i of app.MENU_ITEMS.filter((i) => i.cat === '主廚推介')) assert.ok(photos[i.id], i.id);
assert.deepEqual(Object.keys(rooms).sort(), ['hall', 'private', 'suite']);
const assets = [...Object.values(rooms), ...Object.values(pictures)];
const used = new Set();
for (const [id, keys] of Object.entries(albums)) {
  assert.ok(keys.length > 0);
  assert.equal(new Set(keys).size, keys.length);
  for (const key of keys) {
    assert.ok(pictures[key], id);
    used.add(key);
  }
}
assert.equal(used.size, Object.keys(pictures).length);
assert.deepEqual(
  readdirSync(new URL('images/', import.meta.url)).sort(),
  assets.map((p) => p.file.slice('images/'.length)).sort(),
);
for (const p of assets) {
  assert.equal(new URL(p.source).protocol, 'https:');
  assert.ok(p.credit.trim() && p.evidence.trim(), p.file);
  if (p.note) assert.ok(p.ja, p.file);
  const bytes = readFileSync(new URL(p.file, import.meta.url));
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
}
console.log(
  `Checked ${Object.keys(photos).length} selections with ${Object.keys(pictures).length} unique dish photos and ${Object.keys(rooms).length} room photos.`,
);
