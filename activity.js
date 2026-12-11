import { h, sheet, toast, num, fmtInt, fmt1, pbar, pct, unitInput, field, confirmSheet, seg } from '../ui.js';
import * as store from '../store.js';
import * as D from '../dates.js';
import { walkEstimate, EXERCISES, exerciseKcal } from '../calc.js';
import { barChart } from '../charts.js';
import { parseShortcutText, confirmImport, shortcutHelp } from './stepimport.js';

async function currentKg(profile) {
  const w = await store.latestWeight();
  return w ? w.kg : profile.startWeightKg;
}

export async function renderActivity(ctx) {
  const { date, profile: p } = ctx.state;
  const sub = ctx.state.sub.activity || 'steps';
  const tabs = seg([{ value: 'steps', label: 'Steps' }, { value: 'exercise', label: 'Exercise' }, { value: 'water', label: 'Water' }], sub, (v) => { ctx.state.sub.activity = v; ctx.render(); });
  let content;
  if (sub === 'exercise') content = await exerciseSection(ctx);
  else if (sub === 'water') content = await waterSection(ctx);
  else content = await stepsSection(ctx);
  return h('div', null, h('div', { style: { margin: '8px 0 4px' } }, tabs), content);
}

// ---------------- Steps ----------------
async function stepsSection(ctx) {
  const { date, profile: p } = ctx.state;
  const kg = await currentKg(p);
  const rec = await store.getSteps(date);
  const steps = rec ? rec.steps : 0;
  const goal = p.stepGoal || 5000;
  const w = walkEstimate({ steps, kg, heightCm: p.heightCm, distanceKm: rec?.distanceKm, minutes: rec?.minutes, cadence: p.cadence });

  const weekStart = D.addDays(date, -6);
  const weekRecs = await store.stepsRange(weekStart, date);
  const byDay = Object.fromEntries(weekRecs.map((r) => [r.date, r.steps]));
  const days = D.rangeKeys(weekStart, date);
  const logged = days.filter((d) => byDay[d] != null);
  const total = days.reduce((s, d) => s + (byDay[d] || 0), 0);
  const avg = logged.length ? total / logged.length : 0;
  const metDays = days.filter((d) => (byDay[d] || 0) >= goal).length;

  // last 4 weeks averages
  const monthRecs = await store.stepsRange(D.addDays(date, -27), date);
  const weeks = [0, 1, 2, 3].map((i) => {
    const end = D.addDays(date, -7 * i);
    const start = D.addDays(end, -6);
    const r = monthRecs.filter((x) => x.date >= start && x.date <= end);
    return { start, end, avg: r.length ? r.reduce((s, x) => s + x.steps, 0) / r.length : null, n: r.length };
  }).reverse();

  const suggestIncrease = logged.length >= 5 && metDays >= 5;

  return h('div', null,
    h('div', { class: 'card sage' },
      h('div', { class: 'eyebrow' }, D.relativeLabel(date)),
      h('div', { style: { display: 'flex', alignItems: 'baseline', gap: '6px' } },
        h('span', { style: { fontFamily: 'var(--serif)', fontSize: '40px' } }, fmtInt(steps)),
        h('span', { class: 'mid' }, `/ ${fmtInt(goal)} steps`),
        h('span', { class: 'muted', style: { marginLeft: 'auto' } }, `${Math.round(pct(steps, goal))}%`)),
      pbar(pct(steps, goal), 'sage'),
      h('div', { class: 'grid3', style: { marginTop: '12px' } },
        h('div', { class: 'stat' }, h('div', { class: 'v' }, steps ? fmt1(w.km) : '–'), h('div', { class: 'k' }, w.distanceEstimated ? 'km (est.)' : 'km (entered)')),
        h('div', { class: 'stat' }, h('div', { class: 'v' }, steps ? fmtInt(w.minutes) : '–'), h('div', { class: 'k' }, w.minutesEstimated ? 'min (est.)' : 'min (entered)')),
        h('div', { class: 'stat' }, h('div', { class: 'v' }, steps ? fmtInt(w.kcal) : '–'), h('div', { class: 'k' }, 'kcal (est.)'))),
      rec && rec.source === 'apple-health-shortcut' ? h('p', { class: 'small muted', style: { margin: '8px 0 0' } }, 'Imported from Apple Health via Shortcut') : null,
      h('p', { class: 'small muted', style: { margin: '8px 0 0' } }, 'Walking calories are an estimate above resting burn. They are shown for interest only and never added to your food budget.'),
      h('div', { class: 'btnrow', style: { marginTop: '12px' } },
        h('button', { class: 'btn sage', onclick: () => openStepsSheet(ctx, date) }, rec ? 'Edit steps' : 'Add steps'),
        h('button', { class: 'btn ghost', onclick: () => pasteFromShortcut(ctx, date) }, 'Paste from Shortcut'))),

    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('h2', null, 'Last 7 days')),
      barChart(days.map((d) => ({ label: D.fmtDow(d).slice(0, 2), full: D.fmtShort(d), value: byDay[d] || 0, highlight: d === date })), { target: goal, unit: 'steps' }),
      h('div', { class: 'grid3', style: { marginTop: '10px' } },
        h('div', { class: 'stat' }, h('div', { class: 'v' }, fmtInt(avg)), h('div', { class: 'k' }, 'daily average*')),
        h('div', { class: 'stat' }, h('div', { class: 'v' }, fmtInt(total)), h('div', { class: 'k' }, 'weekly total')),
        h('div', { class: 'stat sage' }, h('div', { class: 'v' }, `${metDays}/7`), h('div', { class: 'k' }, 'days at goal'))),
      h('p', { class: 'small muted', style: { margin: '8px 0 0' } }, '*Average of days with steps recorded. Rest days are part of a healthy routine.')),

    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('h3', null, 'Weekly averages (4 weeks)')),
      h('ul', { class: 'list' }, weeks.map((wk) => h('li', null,
        h('div', { class: 'grow' }, h('div', { class: 't' }, `${D.fmtShort(wk.start)} – ${D.fmtShort(wk.end)}`), h('div', { class: 's' }, `${wk.n} day${wk.n === 1 ? '' : 's'} recorded`)),
        h('div', { class: 'k' }, wk.avg != null ? `${fmtInt(wk.avg)} / day` : '–'))))),

    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('h3', null, 'Daily step goal'), h('span', { class: 'mid' }, `${fmtInt(goal)} steps`)),
      suggestIncrease ? h('div', { class: 'note ok' }, `You reached your goal on ${metDays} of the last 7 days. If you feel ready, a small step up (for example +500) is an option. There’s no rush.`) : null,
      h('div', { class: 'btnrow' },
        h('button', { class: 'btn soft', disabled: goal <= 1000, onclick: () => setGoal(ctx, goal - 500) }, '− 500'),
        h('button', { class: 'btn soft', onclick: () => setGoal(ctx, goal + 500) }, '+ 500'))),

    h('div', { class: 'card flat' },
      h('h3', null, 'Apple Health'),
      h('p', { class: 'small mid', style: { marginTop: '6px' } }, 'Automatic Apple Health sync isn’t possible for web apps. Manual entry always works, and an optional iPhone Shortcut can copy today’s steps from Health in one tap.'),
      h('button', { class: 'btn small ghost', onclick: () => sheet({ title: 'Steps from Apple Health', body: shortcutHelp() }) }, 'Set up the Shortcut')));
}

async function setGoal(ctx, goal) {
  const np = { ...ctx.state.profile, stepGoal: Math.max(1000, goal) };
  await store.saveProfile(np);
  toast(`Step goal: ${fmtInt(np.stepGoal)}`);
  ctx.refresh();
}

async function pasteFromShortcut(ctx, date) {
  try {
    if (!navigator.clipboard || !navigator.clipboard.readText) throw new Error('no-clipboard');
    const text = await navigator.clipboard.readText();
    const data = parseShortcutText(text);
    if (!data) { toast('No step data found on the clipboard'); return; }
    confirmImport(ctx, data, date, () => ctx.render());
  } catch (e) {
    // Fallback: let the user paste manually
    const ta = h('textarea', { class: 'input', rows: 2, placeholder: 'Paste here, e.g. steps=8234;km=5.6' });
    const s = sheet({
      title: 'Paste from Shortcut',
      body: h('div', null, h('p', { class: 'small mid' }, 'Long-press the box and choose Paste.'), ta),
      footer: h('button', {
        class: 'btn block', onclick: () => {
          const data = parseShortcutText(ta.value);
          if (!data) { toast('Couldn’t read step data from that text'); return; }
          s.close(); confirmImport(ctx, data, date, () => ctx.render());
        },
      }, 'Continue'),
    });
  }
}

export async function openStepsSheet(ctx, date) {
  const p = ctx.state.profile;
  const rec = await store.getSteps(date);
  const kg = await currentKg(p);
  const stepsIn = unitInput({ type: 'number', inputmode: 'numeric', value: rec?.steps ?? '', placeholder: '0', min: 0 }, 'steps');
  const kmIn = unitInput({ type: 'number', inputmode: 'decimal', value: rec?.distanceKm ?? '', placeholder: 'auto', step: '0.01' }, 'km');
  const minIn = unitInput({ type: 'number', inputmode: 'numeric', value: rec?.minutes ?? '', placeholder: 'auto' }, 'min');
  const preview = h('div', { class: 'note info small' });
  const upd = () => {
    const s = num(stepsIn.querySelector('input')) || 0;
    const w = walkEstimate({ steps: s, kg, heightCm: p.heightCm, distanceKm: num(kmIn.querySelector('input')), minutes: num(minIn.querySelector('input')), cadence: p.cadence });
    preview.textContent = s ? `≈ ${fmt1(w.km)} km · ${fmtInt(w.minutes)} min · ${fmtInt(w.kcal)} kcal burned (est.). Leave distance or minutes blank to estimate from your height and a typical pace.` : 'Enter your step count from your phone, watch or pedometer.';
  };
  [stepsIn, kmIn, minIn].forEach((x) => x.querySelector('input').addEventListener('input', upd));
  upd();
  const s = sheet({
    title: `Steps · ${D.relativeLabel(date)}`,
    body: h('div', null,
      field('Steps', stepsIn),
      h('div', { class: 'grid2' }, field('Distance (optional)', kmIn), field('Walking time (optional)', minIn)),
      preview,
      h('div', { class: 'btnrow' }, h('button', { class: 'btn ghost small', onclick: () => { s.close(); pasteFromShortcut(ctx, date); } }, 'Paste from Shortcut'),
        rec ? h('button', {
          class: 'btn ghost small', onclick: async () => {
            if (await confirmSheet({ title: 'Remove steps?', message: `Remove the step record for ${D.fmtLong(date)}?`, confirm: 'Remove', danger: true })) { await store.deleteSteps(date); s.close(); ctx.render(); }
          },
        }, 'Remove') : null)),
    footer: h('button', {
      class: 'btn block sage', onclick: async () => {
        const steps = num(stepsIn.querySelector('input'));
        if (steps == null || steps < 0 || steps > 200000) { toast('Please enter a valid step count'); return; }
        await store.setSteps(date, { steps: Math.round(steps), distanceKm: num(kmIn.querySelector('input')), minutes: num(minIn.querySelector('input')), source: 'manual' });
        s.close(); toast('Steps saved'); ctx.render();
      },
    }, 'Save steps'),
  });
  setTimeout(() => stepsIn.querySelector('input').focus(), 300);
}

// ---------------- Exercise ----------------
async function exerciseSection(ctx) {
  const { date } = ctx.state;
  const list = await store.exerciseForDay(date);
  const weekList = await store.exerciseRange(D.addDays(date, -6), date);
  const weekMin = weekList.reduce((s, e) => s + (e.minutes || 0), 0);
  const weekDays = new Set(weekList.map((e) => e.date)).size;
  return h('div', null,
    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('h2', null, D.relativeLabel(date)), h('span', { class: 'mid' }, `${fmtInt(list.reduce((s, e) => s + (e.kcal || 0), 0))} kcal est.`)),
      list.length
        ? h('ul', { class: 'list' }, list.map((e) => h('li', { class: 'tap', onclick: () => openExerciseSheet(ctx, date, e) },
          h('div', { class: 'grow' }, h('div', { class: 't' }, e.label || EXERCISES[e.type]?.label || e.type), h('div', { class: 's' }, `${e.minutes} min · ${e.intensity || 'moderate'}${e.note ? ' · ' + e.note : ''}`)),
          h('div', { class: 'k' }, `${fmtInt(e.kcal)} kcal`))))
        : h('div', { class: 'empty-state' }, h('div', { class: 'art' }, '○'), h('p', null, 'No exercise logged. Rest days count too.')),
      h('button', { class: 'btn block', onclick: () => openExerciseSheet(ctx, date) }, '+ Add exercise')),
    h('div', { class: 'card' },
      h('h3', null, 'This week'),
      h('div', { class: 'grid2', style: { marginTop: '10px' } },
        h('div', { class: 'stat' }, h('div', { class: 'v' }, fmtInt(weekMin)), h('div', { class: 'k' }, 'minutes')),
        h('div', { class: 'stat' }, h('div', { class: 'v' }, `${weekDays}`), h('div', { class: 'k' }, 'active days'))),
      h('p', { class: 'small muted', style: { margin: '10px 0 0' } }, 'Exercise is recorded separately from food. There’s no need to “earn” meals or burn off what you eat. Move in ways that feel good.')));
}

export async function openExerciseSheet(ctx, date, existing) {
  const p = ctx.state.profile;
  const kg = await currentKg(p);
  const ex = existing || { type: 'walking', minutes: 30, intensity: 'moderate', date };
  const typeSel = h('select', { class: 'input' }, Object.entries(EXERCISES).map(([k, v]) => h('option', { value: k, selected: ex.type === k }, v.label)));
  const label = h('input', { class: 'input', value: ex.type === 'other' ? (ex.label || '') : '', placeholder: 'Activity name' });
  const labelField = field('Activity name', label);
  const minIn = unitInput({ type: 'number', inputmode: 'numeric', value: ex.minutes, min: 1 }, 'min');
  let intensity = ex.intensity || 'moderate';
  const intSeg = seg([{ value: 'light', label: 'Light' }, { value: 'moderate', label: 'Moderate' }, { value: 'vigorous', label: 'Vigorous' }], intensity, (v) => { intensity = v; recompute(); });
  const kcalIn = unitInput({ type: 'number', inputmode: 'numeric', value: ex.kcal != null ? Math.round(ex.kcal) : '' }, 'kcal');
  let kcalTouched = !!(existing && existing.kcalManual);
  kcalIn.querySelector('input').addEventListener('input', () => { kcalTouched = true; });
  const note = h('input', { class: 'input', value: ex.note || '', placeholder: 'Optional' });
  const dateIn = h('input', { class: 'input', type: 'date', value: ex.date || date, max: D.todayKey() });
  function recompute() {
    labelField.classList.toggle('hidden', typeSel.value !== 'other');
    if (!kcalTouched) kcalIn.querySelector('input').value = Math.round(exerciseKcal(typeSel.value, intensity, num(minIn.querySelector('input')) || 0, kg));
  }
  typeSel.addEventListener('change', recompute);
  minIn.querySelector('input').addEventListener('input', recompute);
  recompute();
  const s = sheet({
    title: existing ? 'Edit exercise' : 'Add exercise',
    body: h('div', null,
      field('Type', typeSel), labelField,
      h('div', { class: 'grid2' }, field('Duration', minIn), field('Date', dateIn)),
      h('label', { class: 'field' }, h('span', null, 'Intensity (optional)'), intSeg),
      field('Estimated calories burned', kcalIn, 'Auto-estimated from MET values, your weight and duration (net of resting). Edit if your watch gives a figure.'),
      field('Note', note),
      existing ? h('button', {
        class: 'btn ghost small', onclick: async () => {
          if (await confirmSheet({ title: 'Delete exercise?', message: 'This cannot be undone.', confirm: 'Delete', danger: true })) { await store.deleteExercise(existing.id); s.close(); ctx.render(); }
        },
      }, 'Delete') : null),
    footer: h('button', {
      class: 'btn block', onclick: async () => {
        const minutes = num(minIn.querySelector('input'));
        if (!(minutes > 0)) { toast('Please enter a duration'); return; }
        const type = typeSel.value;
        await store.saveExercise({
          ...(existing || {}), date: D.isValidKey(dateIn.value) ? dateIn.value : date, type,
          label: type === 'other' ? (label.value.trim() || 'Other') : EXERCISES[type].label,
          minutes, intensity, kcal: num(kcalIn.querySelector('input')) || 0, kcalManual: kcalTouched, note: note.value.trim(),
        });
        s.close(); toast('Exercise saved'); ctx.render();
      },
    }, 'Save'),
  });
}

// ---------------- Water ----------------
async function waterSection(ctx) {
  const { date, profile: p } = ctx.state;
  const list = (await store.waterForDay(date)).sort((a, b) => a.createdAt - b.createdAt);
  const total = list.reduce((s, w) => s + w.ml, 0);
  const goal = p.waterGoalMl || 2000;
  const weekStart = D.addDays(date, -6);
  const wk = await store.waterRange(weekStart, date);
  const byDay = {};
  for (const r of wk) byDay[r.date] = (byDay[r.date] || 0) + r.ml;
  const days = D.rangeKeys(weekStart, date);
  const met = days.filter((d) => (byDay[d] || 0) >= goal).length;
  const loggedDays = days.filter((d) => byDay[d]).length;
  const avg = loggedDays ? days.reduce((s, d) => s + (byDay[d] || 0), 0) / loggedDays : 0;
  const add = async (ml) => {
    const rec = await store.addWater(date, ml);
    toast(`+${ml} ml`, { label: 'Undo', fn: async () => { await store.deleteWater(rec.id); ctx.render(); } });
    ctx.render();
  };
  const custom = unitInput({ type: 'number', inputmode: 'numeric', placeholder: 'Custom amount' }, 'ml');
  const time = (ms) => new Intl.DateTimeFormat('en-GB', { timeZone: D.getTimeZone(), hour: '2-digit', minute: '2-digit' }).format(new Date(ms));
  return h('div', null,
    h('div', { class: 'card' },
      h('div', { class: 'eyebrow' }, D.relativeLabel(date)),
      h('div', { style: { display: 'flex', alignItems: 'baseline', gap: '6px' } },
        h('span', { style: { fontFamily: 'var(--serif)', fontSize: '40px' } }, fmtInt(total)),
        h('span', { class: 'mid' }, `/ ${fmtInt(goal)} ml`),
        h('span', { class: 'muted', style: { marginLeft: 'auto' } }, `${Math.round(pct(total, goal))}%`)),
      pbar(pct(total, goal), 'water'),
      h('div', { class: 'quick', style: { marginTop: '12px' } }, [250, 500, 750].map((a) => h('button', { class: 'btn soft', onclick: () => add(a) }, `+${a} ml`))),
      h('div', { class: 'inline', style: { marginTop: '10px' } }, custom,
        h('button', { class: 'btn', style: { flex: '0 0 auto' }, onclick: () => { const v = num(custom.querySelector('input')); if (v > 0 && v <= 5000) add(Math.round(v)); else toast('Enter an amount in ml'); } }, 'Add')),
      list.length ? h('ul', { class: 'list', style: { marginTop: '8px' } }, list.map((w) => h('li', null,
        h('div', { class: 'grow' }, h('div', { class: 't' }, `${w.ml} ml`), h('div', { class: 's' }, time(w.createdAt))),
        h('button', { class: 'iconbtn', 'aria-label': 'Remove', onclick: async () => { await store.deleteWater(w.id); toast('Removed'); ctx.render(); } }, '×')))) : null),
    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('h2', null, 'Last 7 days')),
      barChart(days.map((d) => ({ label: D.fmtDow(d).slice(0, 2), full: D.fmtShort(d), value: byDay[d] || 0, highlight: d === date })), { target: goal, unit: 'ml', color: '#C9D8DC', metColor: '#94A886' }),
      h('div', { class: 'grid2', style: { marginTop: '10px' } },
        h('div', { class: 'stat' }, h('div', { class: 'v' }, fmtInt(avg)), h('div', { class: 'k' }, 'ml daily average')),
        h('div', { class: 'stat sage' }, h('div', { class: 'v' }, `${met}/7`), h('div', { class: 'k' }, 'days at goal')))),
    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('h3', null, 'Daily water goal'), h('span', { class: 'mid' }, `${fmtInt(goal)} ml`)),
      h('div', { class: 'btnrow' },
        h('button', { class: 'btn soft', disabled: goal <= 500, onclick: () => setWater(ctx, goal - 250) }, '− 250'),
        h('button', { class: 'btn soft', onclick: () => setWater(ctx, goal + 250) }, '+ 250')),
      h('p', { class: 'help' }, 'Adjust to suit you. Needs vary with climate, activity, food and health. Malaysia’s heat may mean you want more on active days. Drinks like tea and milk also hydrate. Log them in the Food diary for calories.')));
}
async function setWater(ctx, ml) {
  await store.saveProfile({ ...ctx.state.profile, waterGoalMl: Math.max(500, ml) });
  ctx.refresh();
}
