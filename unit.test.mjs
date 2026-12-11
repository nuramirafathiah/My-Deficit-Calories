// Run: node tests/unit.test.mjs
import assert from 'node:assert/strict';
import { FOODS } from '../js/foods.js';
import { parseFoodText, lineNutrition, searchFoods } from '../js/parser.js';
import * as calc from '../js/calc.js';
import * as D from '../js/dates.js';

let pass = 0;
const t = (name, fn) => { try { fn(); pass++; console.log('✓', name); } catch (e) { console.error('✗', name, '\n ', e.message); process.exitCode = 1; } };

// ---------- Calculations ----------
t('BMR female equation (70 kg, 151 cm, 27 y)', () => {
  assert.equal(calc.bmr({ kg: 70, cm: 151, age: 27, sexEquation: 'female' }), 1347.75);
});
t('BMR male equation', () => {
  assert.equal(calc.bmr({ kg: 70, cm: 151, age: 27, sexEquation: 'male' }), 1513.75);
});
t('BMR requires the sex equation choice', () => {
  assert.equal(calc.bmr({ kg: 70, cm: 151, age: 27 }), null);
});
t('Plan: sedentary, 0.25 kg/week', () => {
  const p = calc.energyPlan({ age: 27, heightCm: 151, calcWeightKg: 70, sexEquation: 'female', activity: 'sedentary', paceKgPerWeek: 0.25 });
  assert.equal(Math.round(p.tdee), 1617);
  assert.equal(Math.round(p.deficit), 275);
  assert.equal(p.target, 1342);
  // 1342 is within 5% of BMR 1348 -> gentle info note, not a warning
  assert.equal(p.flags.length, 1);
  assert.equal(p.flags[0].level, 'info');
});
t('Plan: 0.5 kg/week flags large deficit', () => {
  const p = calc.energyPlan({ age: 27, heightCm: 151, calcWeightKg: 70, sexEquation: 'female', activity: 'sedentary', paceKgPerWeek: 0.5 });
  assert.equal(p.target, 1067);
  assert.equal(p.flags.length, 2);
  assert.ok(p.flags.every((f) => f.level === 'warn'));
  assert.ok(p.flags.some((f) => f.text.includes('below your estimated BMR')));
});
t('Plan: manual target overrides', () => {
  const p = calc.energyPlan({ age: 27, heightCm: 151, calcWeightKg: 70, sexEquation: 'female', activity: 'light', paceKgPerWeek: 0.25, manualTarget: 1500 });
  assert.equal(p.target, 1500);
  assert.equal(p.manual, true);
  assert.equal(p.flags.length, 0);
});
t('Walking estimate 5000 steps', () => {
  const w = calc.walkEstimate({ steps: 5000, kg: 70, heightCm: 151 });
  assert.ok(Math.abs(w.km - 3.13) < 0.02, `km ${w.km}`);
  assert.equal(Math.round(w.minutes), 50);
  assert.ok(w.kcal > 90 && w.kcal < 140, `kcal ${w.kcal}`);
});
t('Exercise kcal net of resting', () => {
  assert.equal(Math.round(calc.exerciseKcal('yoga', 'moderate', 60, 70)), 105);
});
t('Recalculate only on ≥1 kg change of 7-day average', () => {
  assert.equal(calc.shouldRecalculate(69.4, 70), false);
  assert.equal(calc.shouldRecalculate(68.9, 70), true);
});
t('Low intake check ignores unlogged days', () => {
  const days = [1000, 0, 900, 950, 0, 1000, 980].map((kcal) => ({ kcal }));
  assert.ok(calc.lowIntakeCheck(days, 1342, 1348));
  assert.equal(calc.lowIntakeCheck([1300, 1350, 1400, 1200].map((kcal) => ({ kcal })), 1342, 1348), null);
});

// ---------- Dates ----------
t('KL date key across UTC midnight', () => {
  D.setTimeZone('Asia/Kuala_Lumpur');
  assert.equal(D.dateKey(new Date('2026-12-10T16:30:00Z')), '2026-12-11'); // 00:30 KL
  assert.equal(D.dateKey(new Date('2026-12-10T15:59:00Z')), '2026-12-10'); // 23:59 KL
});
t('Date arithmetic', () => {
  assert.equal(D.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(D.startOfWeek('2026-12-11'), '2026-12-07');
  assert.equal(D.endOfMonth('2028-02-03'), '2028-02-29');
  assert.equal(D.diffDays('2026-12-01', '2026-12-11'), 10);
});

// ---------- Parser ----------
const P = (s) => parseFoodText(s, FOODS);
const one = (s) => { const r = P(s); return r; };

t('1 plate nasi lemak with fried chicken', () => {
  const r = one('1 plate nasi lemak with fried chicken');
  assert.equal(r.length, 1);
  assert.equal(r[0].item.id, 'nasi_lemak');
  assert.equal(r[0].variant, 'ayam');
  assert.equal(r[0].portion, 'std');
  assert.equal(r[0].needsPortion, false);
});
t('2 pieces roti canai with dhal', () => {
  const r = one('2 pieces roti canai with dhal');
  assert.equal(r.length, 2);
  assert.equal(r[0].item.id, 'roti_canai'); assert.equal(r[0].qty, 2);
  assert.equal(r[1].item.id, 'dhal'); assert.equal(r[1].needsPortion, true);
  assert.equal(lineNutrition(r[0].item, r[0].variant, r[0].portion, r[0].qty).kcal, 600);
});
t('1 bowl chicken soup', () => {
  const r = one('1 bowl chicken soup');
  assert.equal(r[0].item.id, 'sup_ayam'); assert.equal(r[0].portion, 'std'); assert.equal(r[0].needsPortion, false);
});
t('1 cup iced latte', () => {
  const r = one('1 cup iced latte');
  assert.equal(r[0].item.id, 'latte'); assert.equal(r[0].variant, 'iced'); assert.equal(r[0].needsPortion, false);
});
t('1 glass orange juice', () => {
  const r = one('1 glass orange juice');
  assert.equal(r[0].item.id, 'juice'); assert.equal(r[0].variant, 'orange'); assert.equal(r[0].portion, 'cup');
});
t('1 serving grilled salmon', () => {
  const r = one('1 serving grilled salmon');
  assert.equal(r[0].item.id, 'salmon'); assert.equal(r[0].variant, 'grilled'); assert.equal(r[0].portion, 'std');
});
t('Half a plate of rice', () => {
  const r = one('Half a plate of rice');
  assert.equal(r[0].item.id, 'nasi_putih'); assert.equal(r[0].qty, 0.5); assert.equal(r[0].portion, 'plate');
  assert.equal(lineNutrition(r[0].item, r[0].variant, r[0].portion, r[0].qty).kcal, 163);
});
t('Nasi lemak (no portion) asks for portion', () => {
  const r = one('nasi lemak');
  assert.equal(r[0].needsPortion, true);
});
t('Multiple items with commas and "and"', () => {
  const r = one('teh tarik kurang manis, 3 sticks satay ayam and fish and chips');
  assert.deepEqual(r.map((x) => x.item.id), ['teh_tarik', 'satay', 'fish_chips']);
  assert.equal(r[0].variant, 'kurang');
  assert.equal(r[1].qty, 3); assert.equal(r[1].variant, 'ayam');
});
t('Grams', () => {
  const r = one('150g white rice');
  assert.equal(r[0].portion, 'g'); assert.equal(r[0].grams, 150);
  assert.equal(lineNutrition(r[0].item, r[0].variant, r[0].portion, 1, 150).kcal, 195);
});
t('Small typo fuzzy match', () => {
  const r = one('nasi lemk');
  assert.equal(r[0].item.id, 'nasi_lemak'); assert.equal(r[0].fuzzy, true);
});
t('Unknown food is reported, not invented', () => {
  const r = one('2 pieces zorblax cake thing');
  assert.ok(r.some((x) => x.unmatched));
});
t('Fried chicken alone', () => {
  const r = one('fried chicken');
  assert.equal(r[0].item.id, 'chicken'); assert.equal(r[0].variant, 'fried');
});
t('Kopi O kosong', () => {
  const r = one('kopi o kosong');
  assert.equal(r[0].item.id, 'kopi_o'); assert.equal(r[0].variant, 'kosong');
});
t('Milo ais', () => {
  const r = one('1 milo ais');
  assert.equal(r[0].item.id, 'milo'); assert.equal(r[0].variant, 'ais');
});
t('Search', () => {
  assert.equal(searchFoods('laksa', FOODS)[0].id, 'laksa');
  assert.equal(searchFoods('roti', FOODS)[0].id.startsWith('roti'), true);
});
t('All foods well-formed', () => {
  const ids = new Set();
  for (const f of FOODS) {
    assert.ok(!ids.has(f.id), 'dup ' + f.id); ids.add(f.id);
    assert.ok(f.v.length && f.ps && f.ps.length, f.id);
    for (const v of f.v) {
      assert.ok(v.kcal >= 0 && v.p >= 0 && v.c >= 0 && v.f >= 0, f.id);
      const est = v.p * 4 + v.c * 4 + v.f * 9;
      if (v.kcal > 30) assert.ok(Math.abs(est - v.kcal) / v.kcal < 0.3, `${f.id}/${v.k} macros ${Math.round(est)} vs ${v.kcal}`);
    }
  }
});

console.log(`\n${pass} passed`);
