// Optional, private menstrual cycle tracker. Sensitive data: stored only on device,
// hidden unless enabled, excluded from backups by default and never included in CSV.
import { h, sheet, toast, field, confirmSheet, fmtInt } from '../ui.js';
import * as store from '../store.js';
import * as D from '../dates.js';

const SYMPTOMS = ['Cramps', 'Bloating', 'Headache', 'Tender breasts', 'Back pain', 'Acne', 'Cravings', 'Fatigue', 'Nausea', 'Trouble sleeping'];
const MOODS = ['Calm', 'Happy', 'Low', 'Anxious', 'Irritable', 'Sensitive'];
const FLOWS = ['None', 'Spotting', 'Light', 'Medium', 'Heavy'];

/** Cycle statistics from period start dates. */
export function cycleStats(cycles) {
  const starts = cycles.map((c) => c.start).sort();
  const lengths = [];
  for (let i = 1; i < starts.length; i++) {
    const L = D.diffDays(starts[i - 1], starts[i]);
    if (L >= 15 && L <= 60) lengths.push(L); // ignore implausible gaps (e.g. missed logging)
  }
  const recent = lengths.slice(-6);
  const avg = recent.length ? recent.reduce((s, x) => s + x, 0) / recent.length : null;
  const sd = recent.length > 1 ? Math.sqrt(recent.reduce((s, x) => s + (x - avg) ** 2, 0) / (recent.length - 1)) : null;
  const periodLens = cycles.filter((c) => c.end).map((c) => D.diffDays(c.start, c.end) + 1).filter((x) => x > 0 && x < 15);
  const avgPeriod = periodLens.length ? periodLens.reduce((s, x) => s + x, 0) / periodLens.length : null;
  return { lengths, avg, sd, avgPeriod, n: recent.length };
}

export function predictions(cycles, count = 3) {
  if (!cycles.length) return [];
  const st = cycleStats(cycles);
  const len = Math.round(st.avg || 28);
  const spread = Math.max(2, Math.round(st.sd || 3));
  const last = cycles.map((c) => c.start).sort().pop();
  const out = [];
  let next = D.addDays(last, len);
  const today = D.todayKey();
  while (next < today) next = D.addDays(next, len); // skip past predictions if logging lapsed
  for (let i = 0; i < count; i++) {
    out.push({ date: next, from: D.addDays(next, -spread), to: D.addDays(next, spread) });
    next = D.addDays(next, len);
  }
  return out;
}

export async function renderCycle(ctx) {
  const p = ctx.state.profile;
  if (!p.cycleEnabled) {
    return h('div', { class: 'card' }, h('h3', null, 'Cycle tracking is off'), h('p', { class: 'mid small' }, 'Turn it on in Profile if you’d like to use it.'), h('a', { class: 'btn soft', href: '#/profile' }, 'Go to Profile'));
  }
  const cycles = await store.cycles();
  const st = cycleStats(cycles);
  const preds = predictions(cycles);
  const today = D.todayKey();
  const last = cycles.length ? cycles[cycles.length - 1] : null;
  const dayOfCycle = last ? D.diffDays(last.start, today) + 1 : null;
  const ongoing = last && !last.end && dayOfCycle <= 10;
  const dayRec = (await store.getCycleDay(today)) || { date: today, symptoms: [], mood: [], energy: null, flow: null, notes: '' };

  const chips = (opts, selected, multi, onChange) => h('div', { class: 'chips' }, opts.map((o) => {
    const on = multi ? selected.includes(o) : selected === o;
    return h('button', {
      type: 'button', class: 'chip' + (on ? ' on' : ''), onclick: (e) => {
        if (multi) { const i = selected.indexOf(o); if (i >= 0) selected.splice(i, 1); else selected.push(o); }
        onChange(multi ? selected : (on ? null : o));
        e.currentTarget.classList.toggle('on');
        if (!multi) e.currentTarget.parentElement.querySelectorAll('.chip').forEach((c) => { if (c !== e.currentTarget) c.classList.remove('on'); });
      },
    }, o);
  }));
  const notes = h('textarea', { class: 'input', rows: 2, value: dayRec.notes || '', placeholder: 'Optional notes' });

  return h('div', null,
    h('div', { class: 'note info small' }, h('b', null, 'Private & approximate. '), 'Predictions are estimates based on your past entries. They must not be used as contraception or to diagnose any condition. Cycles naturally vary. See a doctor about anything that worries you. This section is never used to adjust your calorie budget.'),

    h('div', { class: 'card blush' },
      h('div', { class: 'eyebrow' }, 'Today'),
      last ? h('h2', null, ongoing ? `Period · day ${dayOfCycle}` : `Cycle day ${dayOfCycle}`) : h('h2', null, 'No periods logged yet'),
      preds.length ? h('p', { class: 'mid', style: { marginTop: '6px' } }, `Next period estimated around ${D.fmtLong(preds[0].date)} (likely ${D.fmtShort(preds[0].from)} – ${D.fmtShort(preds[0].to)}).`) : null,
      h('p', { class: 'small muted' }, st.n ? `Based on ${st.n} cycle${st.n > 1 ? 's' : ''}: average ${Math.round(st.avg)} days${st.sd != null ? ` (±${Math.round(st.sd)})` : ''}.` : 'Uses a typical 28-day cycle until you’ve logged at least two period start dates.'),
      h('div', { class: 'btnrow', style: { marginTop: '10px' } },
        ongoing ? h('button', { class: 'btn', onclick: async () => { await store.saveCycle({ ...last, end: today }); toast('Period end logged'); ctx.render(); } }, 'Period ended today') : h('button', { class: 'btn blush', onclick: () => openPeriodSheet(ctx, null) }, 'Log period start'),
        h('button', { class: 'btn ghost', onclick: () => openPeriodSheet(ctx, null) }, 'Add past period'))),

    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('h3', null, `How you feel today`), h('span', { class: 'muted small' }, D.fmtShort(today))),
      h('div', { class: 'small mid', style: { margin: '6px 0' } }, 'Flow'), chips(FLOWS, dayRec.flow, false, (v) => { dayRec.flow = v; }),
      h('div', { class: 'small mid', style: { margin: '12px 0 6px' } }, 'Energy'), chips(['Very low', 'Low', 'Okay', 'Good', 'High'], dayRec.energy, false, (v) => { dayRec.energy = v; }),
      h('div', { class: 'small mid', style: { margin: '12px 0 6px' } }, 'Mood'), chips(MOODS, dayRec.mood || [], true, (v) => { dayRec.mood = v; }),
      h('div', { class: 'small mid', style: { margin: '12px 0 6px' } }, 'Symptoms'), chips(SYMPTOMS, dayRec.symptoms || [], true, (v) => { dayRec.symptoms = v; }),
      h('div', { style: { marginTop: '12px' } }, notes),
      h('button', { class: 'btn block', style: { marginTop: '10px' }, onclick: async () => { dayRec.notes = notes.value.trim(); await store.saveCycleDay(dayRec); toast('Saved privately'); } }, 'Save today')),

    preds.length ? h('div', { class: 'card' }, h('h3', null, 'Estimated upcoming periods'),
      h('ul', { class: 'list' }, preds.map((pr) => h('li', null, h('div', { class: 'grow' }, h('div', { class: 't' }, D.fmtLong(pr.date)), h('div', { class: 's' }, `likely window ${D.fmtShort(pr.from)} – ${D.fmtShort(pr.to)}`)), h('span', { class: 'tag est' }, 'estimate'))))) : null,

    h('div', { class: 'card' }, h('h3', null, 'History'),
      cycles.length ? h('ul', { class: 'list' }, [...cycles].reverse().map((c, i, arr) => {
        const nextStart = i > 0 ? arr[i - 1].start : null;
        const len = nextStart ? D.diffDays(c.start, nextStart) : null;
        const plen = c.end ? D.diffDays(c.start, c.end) + 1 : null;
        return h('li', { class: 'tap', onclick: () => openPeriodSheet(ctx, c) },
          h('div', { class: 'grow' }, h('div', { class: 't' }, D.fmtDayMonthYear(c.start)), h('div', { class: 's' }, [plen ? `${plen}-day period` : 'end not logged', c.notes].filter(Boolean).join(' · '))),
          h('div', { class: 'k' }, len ? `${len}-day cycle` : 'current'));
      })) : h('p', { class: 'small muted' }, 'Your logged periods will appear here.')));
}

function openPeriodSheet(ctx, existing) {
  const start = h('input', { class: 'input', type: 'date', value: existing ? existing.start : D.todayKey(), max: D.todayKey() });
  const end = h('input', { class: 'input', type: 'date', value: existing?.end || '', max: D.todayKey() });
  const notes = h('input', { class: 'input', value: existing?.notes || '', placeholder: 'Optional' });
  const s = sheet({
    title: existing ? 'Edit period' : 'Log period',
    body: h('div', null,
      h('div', { class: 'grid2' }, field('Start date', start), field('End date (optional)', end)),
      field('Notes', notes),
      existing ? h('button', { class: 'btn ghost small', onclick: async () => { if (await confirmSheet({ title: 'Delete this period?', message: 'This cannot be undone.', confirm: 'Delete', danger: true })) { await store.deleteCycle(existing.id); s.close(); ctx.render(); } } }, 'Delete') : null),
    footer: h('button', {
      class: 'btn block', onclick: async () => {
        if (!D.isValidKey(start.value)) { toast('Please choose a start date'); return; }
        if (end.value && end.value < start.value) { toast('End date is before start date'); return; }
        await store.saveCycle({ ...(existing || {}), start: start.value, end: end.value || null, notes: notes.value.trim() });
        s.close(); toast('Saved privately'); ctx.render();
      },
    }, 'Save'),
  });
}
