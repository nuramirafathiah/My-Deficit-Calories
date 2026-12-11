import { h, sheet, toast, num, fmtInt, fmt1, fmtKg, pbar, pct, unitInput, field, confirmSheet, seg } from '../ui.js';
import * as store from '../store.js';
import * as D from '../dates.js';
import { rollingAverage, weeklyAverages, monthlyAverages } from '../calc.js';
import { weightChart, barChart } from '../charts.js';
import { MEALS } from '../foods.js';

export async function renderProgress(ctx) {
  const sub = ctx.state.route === 'report' ? 'report' : (ctx.state.sub.progress || 'weight');
  const tabs = seg([{ value: 'weight', label: 'Weight' }, { value: 'report', label: 'Weekly & monthly' }], sub, (v) => {
    ctx.state.sub.progress = v;
    if (ctx.state.route === 'report' && v === 'weight') location.hash = '#/progress'; else ctx.render();
  });
  const content = sub === 'report' ? await reportSection(ctx) : await weightSection(ctx);
  return h('div', null, h('div', { style: { margin: '8px 0 4px' } }, tabs), content);
}

export function milestonesFor(start, goal) {
  const out = [];
  const startR = Math.round(start);
  if (start > goal) {
    for (let m = startR - 5; m > goal; m -= 5) out.push(m);
  }
  out.push(goal);
  return out;
}

// ---------------- Weight ----------------
async function weightSection(ctx) {
  const p = ctx.state.profile;
  const weights = await store.weights();
  const today = D.todayKey();
  const latest = weights.length ? weights[weights.length - 1] : null;
  const avg7 = rollingAverage(weights, today, D.addDays, 7);
  const ref = avg7 ?? (latest ? latest.kg : p.startWeightKg);
  const lost = p.startWeightKg - ref;
  const toLose = p.startWeightKg - p.goalWeightKg;
  const ms = milestonesFor(p.startWeightKg, p.goalWeightKg);
  const firstDate = weights.length ? weights[0].date : today;
  const range = ctx.state.sub.weightRange || (D.diffDays(firstDate, today) <= 30 ? '1M' : '3M');
  const days = { '1M': 30, '3M': 91, '6M': 182 }[range];
  const from = days ? D.addDays(today, -(days - 1)) : (firstDate < today ? firstDate : D.addDays(today, -6));

  // weekly trend
  const thisWeek = rollingAverage(weights, today, D.addDays, 7);
  const lastWeek = rollingAverage(weights, D.addDays(today, -7), D.addDays, 7);
  const weekly = weeklyAverages(weights, D.startOfWeek).slice(-8).reverse();
  const monthly = monthlyAverages(weights).slice(-6).reverse();

  let trendText = 'Log a few weigh-ins across two weeks to see your trend.';
  if (thisWeek != null && lastWeek != null) {
    const d = thisWeek - lastWeek;
    if (d <= -0.1) trendText = `Your 7-day average is ${fmt1(-d)} kg lower than the week before. Your trend is moving gradually towards your goal.`;
    else if (d < 0.1) trendText = 'Your 7-day average is about the same as last week. Plateaus are a normal part of progress.';
    else trendText = `Your 7-day average is ${fmt1(d)} kg higher than last week. Water, salt, carbohydrates, hormones and digestion all cause short-term swings, so look at the trend over several weeks.`;
  }

  return h('div', null,
    h('div', { class: 'card blush' },
      h('div', { class: 'grid2' },
        h('div', { class: 'stat blush' }, h('div', { class: 'v' }, latest ? fmtKg(latest.kg) : '–'), h('div', { class: 'k' }, latest ? `Latest · ${D.fmtShort(latest.date)}` : 'No weigh-ins yet')),
        h('div', { class: 'stat' }, h('div', { class: 'v' }, avg7 != null ? fmtKg(avg7) : '–'), h('div', { class: 'k' }, '7-day average'))),
      h('div', { class: 'grid3', style: { marginTop: '10px' } },
        h('div', { class: 'stat' }, h('div', { class: 'v', style: { fontSize: '18px' } }, fmtKg(p.startWeightKg)), h('div', { class: 'k' }, 'Start')),
        h('div', { class: 'stat' }, h('div', { class: 'v', style: { fontSize: '18px' } }, `${lost >= 0 ? '−' : '+'}${fmt1(Math.abs(lost))}`), h('div', { class: 'k' }, 'kg change (avg)')),
        h('div', { class: 'stat sage' }, h('div', { class: 'v', style: { fontSize: '18px' } }, fmtKg(Math.max(0, ref - p.goalWeightKg))), h('div', { class: 'k' }, `to ${p.goalWeightKg} kg`))),
      h('div', { style: { marginTop: '12px' } },
        h('div', { class: 'small mid', style: { display: 'flex', justifyContent: 'space-between', marginBottom: '6px' } }, h('span', null, 'Progress to goal'), h('span', null, `${Math.round(pct(lost, toLose))}%`)),
        pbar(pct(lost, toLose))),
      h('div', { class: 'milestones' },
        [p.startWeightKg, ...ms].map((m, i) => {
          const reached = i === 0 || ref <= m;
          const isNext = !reached && (i === 1 || ref <= [p.startWeightKg, ...ms][i - 1]);
          return h('div', { class: 'milestone' + (reached ? ' done' : isNext ? ' next' : '') }, h('div', { class: 'm' }, String(Math.round(m * 10) / 10)), i === 0 ? 'Start' : m === p.goalWeightKg ? 'Goal' : 'kg');
        })),
      h('button', { class: 'btn block', style: { marginTop: '12px' }, onclick: () => openWeightSheet(ctx, null) }, '+ Log weight')),

    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('h2', null, 'Trend')),
      seg(['1M', '3M', '6M', 'All'].map((r) => ({ value: r, label: r })), range, (v) => { ctx.state.sub.weightRange = v; ctx.render(); }),
      h('div', { style: { marginTop: '10px' } }, weightChart(weights, { goal: p.goalWeightKg, milestones: ms.filter((m) => m !== p.goalWeightKg), from, to: today })),
      h('p', { class: 'small mid', style: { marginTop: '10px' } }, trendText),
      h('details', { class: 'explain' }, h('summary', null, 'Why daily weight jumps around'),
        h('p', { class: 'small mid' }, 'Day-to-day weight can shift 0.5–1.5 kg from water, salt, carbohydrate stores, digestion and your menstrual cycle. A single higher reading is not fat gain. That’s why My Balance highlights the 7-day average and weekly averages, and only suggests recalculating your plan when the average moves by 1 kg or more.'))),

    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('h3', null, 'Weekly averages')),
      weekly.length ? h('ul', { class: 'list' }, weekly.map((w, i) => {
        const prev = weekly[i + 1];
        const d = prev ? w.avg - prev.avg : null;
        return h('li', null, h('div', { class: 'grow' }, h('div', { class: 't' }, `Week of ${D.fmtShort(w.week)}`), h('div', { class: 's' }, `${w.n} weigh-in${w.n > 1 ? 's' : ''}`)),
          h('div', { class: 'right' }, h('div', { class: 'k' }, fmtKg(w.avg)), d != null ? h('div', { class: 's', style: { fontSize: '12px', color: 'var(--muted)' } }, `${d <= 0 ? '−' : '+'}${fmt1(Math.abs(d))} kg`) : null));
      })) : h('p', { class: 'muted small' }, 'No data yet.'),
      monthly.length > 1 ? h('div', null, h('h3', { style: { marginTop: '14px' } }, 'Monthly averages'),
        h('ul', { class: 'list' }, monthly.map((m) => h('li', null, h('div', { class: 'grow t' }, D.fmtMonth(m.month + '-01')), h('div', { class: 'k' }, fmtKg(m.avg)))))) : null),

    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('h3', null, 'All weigh-ins'), h('span', { class: 'muted small' }, `${weights.length}`)),
      weights.length ? h('ul', { class: 'list' }, [...weights].reverse().slice(0, ctx.state.sub.allWeights ? 9999 : 12).map((w) => h('li', { class: 'tap', onclick: () => openWeightSheet(ctx, w) },
        h('div', { class: 'grow' }, h('div', { class: 't' }, D.fmtDayMonthYear(w.date)), w.note ? h('div', { class: 's' }, w.note) : null),
        h('div', { class: 'k' }, fmtKg(w.kg))))) : h('p', { class: 'muted small' }, 'Your weigh-ins will appear here.'),
      weights.length > 12 && !ctx.state.sub.allWeights ? h('button', { class: 'btn small soft', onclick: () => { ctx.state.sub.allWeights = true; ctx.render(); } }, `Show all ${weights.length}`) : null));
}

export async function openWeightSheet(ctx, existing) {
  const today = D.todayKey();
  const latest = await store.latestWeight();
  const kgIn = unitInput({ type: 'number', inputmode: 'decimal', step: '0.1', value: existing ? existing.kg : '', placeholder: latest ? String(latest.kg) : '' }, 'kg');
  const dateIn = h('input', { class: 'input', type: 'date', value: existing ? existing.date : today, max: today });
  const note = h('input', { class: 'input', value: existing?.note || '', placeholder: 'Optional, e.g. after breakfast' });
  const s = sheet({
    title: existing ? 'Edit weigh-in' : 'Log weight',
    body: h('div', null,
      h('div', { class: 'grid2' }, field('Weight', kgIn), field('Date', dateIn)),
      field('Note', note),
      h('p', { class: 'help' }, 'For the most comparable readings, weigh at a similar time of day, for example in the morning after using the bathroom.'),
      existing ? h('button', {
        class: 'btn ghost small', onclick: async () => {
          if (await confirmSheet({ title: 'Delete weigh-in?', message: `Delete ${fmtKg(existing.kg)} on ${D.fmtDayMonthYear(existing.date)}?`, confirm: 'Delete', danger: true })) {
            await store.deleteWeight(existing.id); s.close(); toast('Deleted', { label: 'Undo', fn: async () => { await store.saveWeight(existing); ctx.render(); } }); ctx.render();
          }
        },
      }, 'Delete') : null),
    footer: h('button', {
      class: 'btn block', onclick: async () => {
        const kg = num(kgIn.querySelector('input'));
        if (!(kg >= 25 && kg <= 300)) { toast('Please enter a weight in kg'); return; }
        if (!D.isValidKey(dateIn.value)) { toast('Please choose a date'); return; }
        await store.saveWeight({ ...(existing || {}), date: dateIn.value, kg: Math.round(kg * 10) / 10, note: note.value.trim() });
        s.close(); toast('Weight saved'); ctx.refresh();
      },
    }, 'Save'),
  });
  setTimeout(() => kgIn.querySelector('input').focus(), 300);
}

// ---------------- Reports ----------------
async function reportSection(ctx) {
  const p = ctx.state.profile;
  const plan = ctx.state.plan;
  const mode = ctx.state.sub.reportMode || 'week';
  const today = D.todayKey();
  const anchor = ctx.state.sub.reportAnchor || today;
  let from, to, label;
  if (mode === 'week') { from = D.startOfWeek(anchor); to = D.addDays(from, 6); label = `${D.fmtShort(from)} – ${D.fmtShort(to)}`; }
  else { from = D.startOfMonth(anchor); to = D.endOfMonth(anchor); label = D.fmtMonth(from); }
  const effectiveTo = to > today ? today : to;
  const nav = (dir) => {
    const next = mode === 'week' ? D.addDays(from, dir * 7) : D.addDays(dir > 0 ? D.addDays(to, 1) : D.addDays(from, -1), 0);
    ctx.state.sub.reportAnchor = next > today ? today : next; ctx.render();
  };

  const data = await store.periodData(from, effectiveTo);
  const target = plan.ready ? plan.target : 0;
  const logged = data.days.filter((d) => d.count > 0);
  const avgKcal = logged.length ? logged.reduce((s, d) => s + d.kcal, 0) / logged.length : null;
  const avgP = logged.length ? logged.reduce((s, d) => s + d.p, 0) / logged.length : null;
  const within = logged.filter((d) => d.kcal >= target * 0.85 && d.kcal <= target * 1.05).length;
  const under = logged.filter((d) => d.kcal < target * 0.85).length;
  const over = logged.filter((d) => d.kcal > target * 1.05).length;
  const top = await store.frequentFoods(from, effectiveTo, 5);
  const mealTotals = {};
  for (const d of logged) for (const [m, v] of Object.entries(d.byMeal)) mealTotals[m] = (mealTotals[m] || 0) + v;
  const mealSum = Object.values(mealTotals).reduce((s, v) => s + v, 0) || 1;
  const biggestMeal = Object.entries(mealTotals).sort((a, b) => b[1] - a[1])[0];
  const breakfastDays = logged.filter((d) => d.byMeal.breakfast > 0).length;

  const periodDays = D.rangeKeys(from, effectiveTo);
  const stepsBy = Object.fromEntries(data.steps.map((s) => [s.date, s.steps]));
  const stepDays = periodDays.filter((d) => stepsBy[d] != null);
  const totalSteps = periodDays.reduce((s, d) => s + (stepsBy[d] || 0), 0);
  const avgSteps = stepDays.length ? totalSteps / stepDays.length : null;
  const goalDays = periodDays.filter((d) => (stepsBy[d] || 0) >= p.stepGoal).length;
  const exSessions = data.exercise.length;
  const exMinutes = data.exercise.reduce((s, e) => s + (e.minutes || 0), 0);

  const waterDays = periodDays.filter((d) => data.waterByDay[d]);
  const avgWater = waterDays.length ? waterDays.reduce((s, d) => s + data.waterByDay[d], 0) / waterDays.length : null;
  const waterGoalDays = periodDays.filter((d) => (data.waterByDay[d] || 0) >= p.waterGoalMl).length;

  const wIn = data.weights.filter((w) => w.date >= from && w.date <= effectiveTo);
  const startAvg = rollingAverage(data.weights, D.addDays(from, -1), D.addDays, 7) ?? (wIn[0]?.kg ?? null);
  const endAvg = rollingAverage(data.weights, effectiveTo, D.addDays, 7);
  const periodAvg = wIn.length ? wIn.reduce((s, w) => s + w.kg, 0) / wIn.length : null;
  const latestW = wIn.length ? wIn[wIn.length - 1].kg : null;

  // previous period for comparison
  const prevFrom = mode === 'week' ? D.addDays(from, -7) : D.startOfMonth(D.addDays(from, -1));
  const prevTo = mode === 'week' ? D.addDays(from, -1) : D.addDays(from, -1);
  const prevSteps = await store.stepsRange(prevFrom, prevTo);
  const prevStepDays = prevSteps.length;
  const prevGoalDays = prevSteps.filter((s) => s.steps >= p.stepGoal).length;

  // reflections: supportive, never punitive
  const refl = [];
  if (logged.length === 0) refl.push('No meals logged in this period yet. Whenever you’re ready, even logging one meal a day builds the habit.');
  if (stepDays.length && prevStepDays && goalDays > prevGoalDays) refl.push('You walked more consistently than the previous period. Lovely work.');
  else if (goalDays >= Math.ceil(periodDays.length * 0.6) && stepDays.length) refl.push(`You reached your step goal on ${goalDays} of ${periodDays.length} days. A steady rhythm.`);
  else if (stepDays.length) refl.push('Every walk counts. Even short ones add up across the week.');
  if (avgKcal != null && target) {
    if (avgKcal >= target * 0.85 && avgKcal <= target * 1.05) refl.push('Your average calorie intake was within your planned range.');
    else if (avgKcal > target * 1.05) refl.push('Your average intake was a little above plan this period. That’s okay: a week is one small part of a long journey, and every meal is a fresh start.');
    else refl.push('Your logged intake averaged well below your budget. If that’s from missed logging, no worries. If not, please make sure you’re eating enough to feel well.');
  }
  if (startAvg != null && endAvg != null) {
    const d = endAvg - startAvg;
    if (d <= -0.1) refl.push('Your weight trend is moving gradually towards your goal.');
    else if (Math.abs(d) < 0.1) refl.push('Your weight trend held steady. Plateaus are normal and often temporary.');
    else refl.push('Your weight average rose slightly. Short-term changes are often water, not fat. Keep looking at the bigger picture.');
  }
  if (waterGoalDays >= Math.ceil(periodDays.length * 0.6) && waterDays.length) refl.push('Great hydration consistency.');
  if (exSessions) refl.push(`You fitted in ${exSessions} exercise session${exSessions > 1 ? 's' : ''} (${exMinutes} min).`);

  const calBars = periodDays.map((d) => {
    const day = data.days.find((x) => x.date === d);
    const v = day ? day.kcal : 0;
    const color = !v ? null : v < target * 0.85 ? '#E4D5C5' : v <= target * 1.05 ? '#94A886' : '#E0AFA9';
    return { label: mode === 'week' ? D.fmtDow(d).slice(0, 2) : (Number(d.slice(8)) % 5 === 1 ? String(Number(d.slice(8))) : ''), full: D.fmtShort(d), value: v, color };
  });
  const stepBars = periodDays.map((d) => ({ label: mode === 'week' ? D.fmtDow(d).slice(0, 2) : (Number(d.slice(8)) % 5 === 1 ? String(Number(d.slice(8))) : ''), value: stepsBy[d] || 0 }));

  return h('div', null,
    h('div', { style: { margin: '10px 0' } }, seg([{ value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }], mode, (v) => { ctx.state.sub.reportMode = v; ctx.render(); })),
    h('div', { class: 'row', style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' } },
      h('button', { class: 'iconbtn', 'aria-label': 'Previous period', onclick: () => nav(-1) }, '‹'),
      h('h2', null, label),
      h('button', { class: 'iconbtn', 'aria-label': 'Next period', disabled: to >= today, onclick: () => nav(1) }, '›')),

    h('div', { class: 'card blush' }, h('div', { class: 'eyebrow' }, 'Reflections'), refl.map((r) => h('div', { class: 'reflection' }, r))),

    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('h2', null, 'Nutrition')),
      barChart(calBars, { target, unit: 'kcal' }),
      h('div', { class: 'legend' }, h('span', null, h('i', { style: { background: '#94A886' } }), 'within plan'), h('span', null, h('i', { style: { background: '#E0AFA9' } }), 'above'), h('span', null, h('i', { style: { background: '#E4D5C5' } }), 'well below'), h('span', null, '– – budget')),
      h('div', { class: 'grid2', style: { marginTop: '12px' } },
        h('div', { class: 'stat' }, h('div', { class: 'v' }, avgKcal != null ? fmtInt(avgKcal) : '–'), h('div', { class: 'k' }, 'avg kcal / logged day')),
        h('div', { class: 'stat' }, h('div', { class: 'v' }, avgP != null ? `${fmtInt(avgP)} g` : '–'), h('div', { class: 'k' }, 'avg protein')),
        h('div', { class: 'stat sage' }, h('div', { class: 'v' }, `${within}/${logged.length}`), h('div', { class: 'k' }, 'logged days within plan')),
        h('div', { class: 'stat' }, h('div', { class: 'v' }, `${logged.length}/${periodDays.length}`), h('div', { class: 'k' }, 'days logged'))),
      logged.length ? h('p', { class: 'small mid', style: { marginTop: '10px' } },
        `${under ? `${under} day${under > 1 ? 's' : ''} well below budget · ` : ''}${over ? `${over} above · ` : ''}`,
        biggestMeal ? `${MEALS.find((m) => m.k === biggestMeal[0])?.l || biggestMeal[0]} was your largest meal on average (${Math.round((biggestMeal[1] / mealSum) * 100)}% of calories). ` : '',
        `Breakfast logged on ${breakfastDays} of ${logged.length} days.`) : null,
      top.length ? h('div', null, h('h3', { style: { marginTop: '12px' } }, 'Most logged'), h('ul', { class: 'list' }, top.map(([n, c]) => h('li', null, h('div', { class: 'grow t' }, n), h('div', { class: 'k' }, `${c}×`))))) : null),

    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('h2', null, 'Activity')),
      barChart(stepBars, { target: p.stepGoal, unit: 'steps' }),
      h('div', { class: 'grid2', style: { marginTop: '12px' } },
        h('div', { class: 'stat' }, h('div', { class: 'v' }, avgSteps != null ? fmtInt(avgSteps) : '–'), h('div', { class: 'k' }, 'avg steps / recorded day')),
        h('div', { class: 'stat' }, h('div', { class: 'v' }, fmtInt(totalSteps)), h('div', { class: 'k' }, 'total steps')),
        h('div', { class: 'stat sage' }, h('div', { class: 'v' }, `${goalDays}/${periodDays.length}`), h('div', { class: 'k' }, 'days at step goal')),
        h('div', { class: 'stat' }, h('div', { class: 'v' }, `${exSessions}`), h('div', { class: 'k' }, `exercise sessions · ${exMinutes} min`)))),

    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('h2', null, 'Weight')),
      h('div', { class: 'grid2' },
        h('div', { class: 'stat' }, h('div', { class: 'v' }, startAvg != null ? fmtKg(startAvg) : '–'), h('div', { class: 'k' }, 'avg at period start')),
        h('div', { class: 'stat' }, h('div', { class: 'v' }, endAvg != null ? fmtKg(endAvg) : '–'), h('div', { class: 'k' }, 'avg at period end')),
        h('div', { class: 'stat' }, h('div', { class: 'v' }, latestW != null ? fmtKg(latestW) : '–'), h('div', { class: 'k' }, 'latest in period')),
        h('div', { class: 'stat' }, h('div', { class: 'v' }, periodAvg != null ? fmtKg(periodAvg) : '–'), h('div', { class: 'k' }, `period average (${wIn.length})`))),
      h('div', { style: { marginTop: '12px' } },
        h('div', { class: 'small mid', style: { display: 'flex', justifyContent: 'space-between', marginBottom: '6px' } }, h('span', null, `Towards ${p.goalWeightKg} kg`), h('span', null, `${Math.round(pct(p.startWeightKg - (endAvg ?? p.startWeightKg), p.startWeightKg - p.goalWeightKg))}%`)),
        pbar(pct(p.startWeightKg - (endAvg ?? p.startWeightKg), p.startWeightKg - p.goalWeightKg)))),

    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('h2', null, 'Hydration')),
      h('div', { class: 'grid2' },
        h('div', { class: 'stat' }, h('div', { class: 'v' }, avgWater != null ? `${fmtInt(avgWater)} ml` : '–'), h('div', { class: 'k' }, 'avg / recorded day')),
        h('div', { class: 'stat sage' }, h('div', { class: 'v' }, `${waterGoalDays}/${periodDays.length}`), h('div', { class: 'k' }, 'days at water goal')))));
}
