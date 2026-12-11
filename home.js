import { h, ring, pbar, pct, fmtInt, fmt1, fmtKg, toast } from '../ui.js';
import * as store from '../store.js';
import * as D from '../dates.js';
import { MEALS } from '../foods.js';
import { walkEstimate, exerciseKcal, rollingAverage, shouldRecalculate, lowIntakeCheck } from '../calc.js';
import { budgetMessage } from './shared.js';
import { openAddFood } from './addfood.js';
import { openStepsSheet } from './activity.js';
import { openWeightSheet } from './progress.js';

export async function renderHome(ctx) {
  const { state } = ctx;
  const { profile: p, plan, date } = state;
  const [entries, stepsRec, water, exercise, weights, last7] = await Promise.all([
    store.foodForDay(date), store.getSteps(date), store.waterForDay(date), store.exerciseForDay(date), store.weights(),
    store.dailyTotals(D.addDays(D.todayKey(), -7), D.addDays(D.todayKey(), -1)),
  ]);
  const t = store.totals(entries);
  const target = plan.ready ? plan.target : 0;
  const remaining = target - t.kcal;

  const out = [];

  // Greeting
  const hour = Number(D.timeNow().split(':')[0]);
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  if (date === D.todayKey()) out.push(h('p', { class: 'mid', style: { margin: '4px 4px 0' } }, `${greet}${p.name ? ', ' + p.name : ''}.`));

  // ----- Calorie card
  const center = h('div', { class: 'ring-center' },
    h('div', { class: 'big num' }, fmtInt(Math.abs(remaining))),
    h('div', { class: 'lbl' }, remaining >= 0 ? 'kcal remaining' : 'kcal over plan'));
  const mealMini = h('div', { class: 'meal-mini' }, [
    ['Breakfast', (t.byMeal.breakfast || 0)],
    ['Lunch', (t.byMeal.lunch || 0)],
    ['Dinner', (t.byMeal.dinner || 0)],
    ['Snacks', (t.byMeal.morning_snack || 0) + (t.byMeal.afternoon_snack || 0)],
    ['Drinks', (t.byMeal.drinks || 0)],
  ].map(([l, v]) => h('div', null, h('b', null, fmtInt(v)), l)));
  mealMini.style.gridTemplateColumns = 'repeat(5, 1fr)';
  mealMini.querySelectorAll('div').forEach((d) => { d.style.padding = '8px 6px'; d.style.fontSize = '11px'; d.style.textAlign = 'center'; });

  const macroKcal = t.p * 4 + t.c * 4 + t.f * 9 || 1;
  const macro = (k, v, color) => h('div', { class: 'macro' },
    h('div', { class: 'v' }, `${fmt1(v)} g`), h('div', { class: 'k' }, k),
    h('div', { class: 'bar' }, h('i', { style: { width: `${pct((k === 'Fat' ? v * 9 : v * 4), macroKcal)}%`, background: color } })));

  out.push(h('div', { class: 'card blush' },
    h('div', { class: 'hero' },
      h('div', { class: 'ring-wrap' }, ring({ value: t.kcal, max: target }), center),
      h('div', null,
        h('div', { class: 'kv' }, h('span', null, 'Budget'), h('b', null, fmtInt(target))),
        h('div', { class: 'kv' }, h('span', null, 'Eaten'), h('b', null, fmtInt(t.kcal))),
        h('div', { class: 'kv' }, h('span', null, remaining >= 0 ? 'Remaining' : 'Over'), h('b', null, fmtInt(Math.abs(remaining)))),
        h('div', { class: 'small muted', style: { marginTop: '6px' } }, 'Food estimates · exercise not added'))),
    h('p', { class: 'small mid', style: { margin: '12px 0 0' } }, budgetMessage(t.kcal, target)),
    mealMini,
    h('div', { class: 'macros' }, macro('Protein', t.p, '#C4847D'), macro('Carbs', t.c, '#C99A5B'), macro('Fat', t.f, '#94A886')),
    h('div', { class: 'btnrow', style: { marginTop: '14px' } },
      h('button', { class: 'btn', onclick: () => openAddFood(ctx, { date }) }, '+ Log food or drink'))));

  // ----- Gentle flags
  const recentWeightsAvg = rollingAverage(weights, D.todayKey(), D.addDays, 7);
  if (plan.ready && shouldRecalculate(recentWeightsAvg, p.calcWeightKg)) {
    out.push(h('div', { class: 'note info' },
      h('b', null, 'Time to refresh your plan? '),
      `Your 7-day average weight is ${fmt1(recentWeightsAvg)} kg, compared with ${fmt1(p.calcWeightKg)} kg when your budget was last calculated.`,
      h('div', { style: { marginTop: '8px' } }, h('button', {
        class: 'btn small soft', onclick: async () => {
          const np = { ...p, calcWeightKg: Math.round(recentWeightsAvg * 10) / 10, calcDate: D.todayKey() };
          await store.saveProfile(np); toast('Plan recalculated'); ctx.refresh();
        },
      }, 'Recalculate with 7-day average'))));
  }
  const low = plan.ready ? lowIntakeCheck(last7, plan.target, plan.bmr) : null;
  if (low) {
    out.push(h('div', { class: 'note warn' },
      h('b', null, 'A gentle check-in: '),
      `On ${low.days} of your last ${low.of} logged days, intake was well below your planned budget (average ${fmtInt(low.avg)} kcal). If you just didn’t log everything, ignore this. Otherwise, eating too little can leave you tired and is harder to sustain. Please consider eating closer to your budget, and talk to a doctor or dietitian if this continues.`));
  }

  // ----- Activity card
  const steps = stepsRec ? stepsRec.steps : 0;
  const goal = p.stepGoal || 5000;
  const latestKg = weights.length ? weights[weights.length - 1].kg : p.startWeightKg;
  const walk = walkEstimate({ steps, kg: latestKg, heightCm: p.heightCm, distanceKm: stepsRec?.distanceKm, minutes: stepsRec?.minutes, cadence: p.cadence });
  const exKcal = exercise.reduce((s, e) => s + (e.kcal || 0), 0);
  const exMin = exercise.reduce((s, e) => s + (e.minutes || 0), 0);
  out.push(h('div', { class: 'card sage' },
    h('div', { class: 'card-h' }, h('h2', null, 'Activity'), h('a', { class: 'link', href: '#/activity' }, 'Details')),
    h('div', { style: { display: 'flex', alignItems: 'baseline', gap: '6px' } },
      h('span', { style: { fontFamily: 'var(--serif)', fontSize: '32px' } }, fmtInt(steps)),
      h('span', { class: 'mid' }, `/ ${fmtInt(goal)} steps`),
      h('span', { class: 'muted small', style: { marginLeft: 'auto' } }, `${Math.round(pct(steps, goal))}%`)),
    pbar(pct(steps, goal), 'sage'),
    h('div', { class: 'grid3', style: { marginTop: '12px' } },
      h('div', { class: 'stat' }, h('div', { class: 'v num' }, steps ? fmt1(walk.km) : '–'), h('div', { class: 'k' }, `km${walk.distanceEstimated && steps ? ' (est.)' : ''}`)),
      h('div', { class: 'stat' }, h('div', { class: 'v num' }, steps ? fmtInt(walk.minutes) : '–'), h('div', { class: 'k' }, `min walking${walk.minutesEstimated && steps ? ' (est.)' : ''}`)),
      h('div', { class: 'stat' }, h('div', { class: 'v num' }, fmtInt(walk.kcal + exKcal)), h('div', { class: 'k' }, 'kcal burned (est.)'))),
    exercise.length ? h('p', { class: 'small mid', style: { margin: '10px 0 0' } }, `Exercise: ${exercise.map((e) => `${e.label || e.type} ${e.minutes} min`).join(', ')} · ${exMin} min total`) : null,
    h('p', { class: 'small muted', style: { margin: '8px 0 0' } }, 'Burned calories are shown separately and not added to your food budget.'),
    h('div', { class: 'btnrow', style: { marginTop: '12px' } },
      h('button', { class: 'btn sage', onclick: () => openStepsSheet(ctx, date) }, stepsRec ? 'Update steps' : 'Add steps'))));

  // ----- Water card
  const ml = water.reduce((s, w) => s + w.ml, 0);
  const wgoal = p.waterGoalMl || 2000;
  const addW = async (amount) => {
    const rec = await store.addWater(date, amount);
    toast(`+${amount} ml water`, { label: 'Undo', fn: async () => { await store.deleteWater(rec.id); ctx.render(); } });
    ctx.render();
  };
  out.push(h('div', { class: 'card' },
    h('div', { class: 'card-h' }, h('h2', null, 'Water'), h('a', { class: 'link', href: '#/activity' }, 'History')),
    h('div', { style: { display: 'flex', alignItems: 'baseline', gap: '6px' } },
      h('span', { style: { fontFamily: 'var(--serif)', fontSize: '32px' } }, fmtInt(ml)),
      h('span', { class: 'mid' }, `/ ${fmtInt(wgoal)} ml`),
      h('span', { class: 'muted small', style: { marginLeft: 'auto' } }, `${Math.round(pct(ml, wgoal))}%`)),
    pbar(pct(ml, wgoal), 'water'),
    h('div', { class: 'quick', style: { marginTop: '12px' } },
      [250, 500, 750].map((a) => h('button', { class: 'btn soft', onclick: () => addW(a) }, `+${a} ml`)))));

  // ----- Weight card
  const latest = weights.length ? weights[weights.length - 1] : null;
  const current = latest ? latest.kg : p.startWeightKg;
  const lost = p.startWeightKg - current;
  const totalToLose = p.startWeightKg - p.goalWeightKg;
  const avg7 = rollingAverage(weights, D.todayKey(), D.addDays, 7);
  out.push(h('div', { class: 'card' },
    h('div', { class: 'card-h' }, h('h2', null, 'Weight'), h('a', { class: 'link', href: '#/progress' }, 'Progress')),
    h('div', { class: 'grid2' },
      h('div', { class: 'stat blush' }, h('div', { class: 'v' }, latest ? fmtKg(latest.kg) : '–'), h('div', { class: 'k' }, latest ? `Latest · ${D.fmtShort(latest.date)}` : 'No weigh-ins yet')),
      h('div', { class: 'stat' }, h('div', { class: 'v' }, avg7 != null ? fmtKg(avg7) : '–'), h('div', { class: 'k' }, '7-day average'))),
    h('div', { class: 'grid3', style: { marginTop: '10px' } },
      h('div', { class: 'stat' }, h('div', { class: 'v', style: { fontSize: '18px' } }, fmtKg(p.startWeightKg)), h('div', { class: 'k' }, 'Start')),
      h('div', { class: 'stat' }, h('div', { class: 'v', style: { fontSize: '18px' } }, fmtKg(p.goalWeightKg)), h('div', { class: 'k' }, 'Goal')),
      h('div', { class: 'stat sage' }, h('div', { class: 'v', style: { fontSize: '18px' } }, fmtKg(Math.max(0, current - p.goalWeightKg))), h('div', { class: 'k' }, 'To go'))),
    h('div', { style: { marginTop: '12px' } },
      h('div', { class: 'small mid', style: { display: 'flex', justifyContent: 'space-between', marginBottom: '6px' } },
        h('span', null, lost >= 0 ? `${fmt1(lost)} kg lost` : `${fmt1(-lost)} kg above start`),
        h('span', null, `${Math.round(pct(lost, totalToLose))}% of goal`)),
      pbar(pct(lost, totalToLose))),
    h('div', { class: 'btnrow', style: { marginTop: '12px' } },
      h('button', { class: 'btn ghost', onclick: () => openWeightSheet(ctx, null) }, '+ Log weight'))));

  return h('div', null, out);
}

export { MEALS };
