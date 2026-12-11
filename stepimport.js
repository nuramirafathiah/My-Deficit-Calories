// Semi-automatic step import from an iOS Shortcut (Apple Health → My Balance).
// PWAs cannot read HealthKit. The Shortcut reads Health and hands the numbers over via
// the clipboard (works with the installed home-screen app) or a URL (works in Safari).
import { h, sheet, toast, fmtInt, fmt1 } from '../ui.js';
import * as store from '../store.js';
import * as D from '../dates.js';

/** Accepts "8234", "steps=8234;km=5.1;min=70;date=2026-12-11", JSON, or "8234 steps 5.1 km". */
export function parseShortcutText(text) {
  if (!text) return null;
  const s = String(text).trim();
  try {
    const j = JSON.parse(s);
    if (j && typeof j === 'object') {
      const steps = Number(j.steps);
      if (steps >= 0) return clean({ steps, km: Number(j.km ?? j.distance), minutes: Number(j.min ?? j.minutes), date: j.date });
    } else if (typeof j === 'number') return clean({ steps: j });
  } catch { /* not JSON */ }
  const kv = {};
  s.split(/[;&\n]/).forEach((part) => { const m = part.match(/^\s*([a-z]+)\s*[=:]\s*([\d.,\-]+)\s*$/i); if (m) kv[m[1].toLowerCase()] = m[1].toLowerCase() === 'date' ? m[2] : m[2].replace(/,/g, ''); });
  if (kv.steps) return clean({ steps: Number(kv.steps), km: Number(kv.km || kv.distance), minutes: Number(kv.min || kv.minutes), date: kv.date });
  const stepsM = s.replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*(?:steps?)?/i);
  const kmM = s.match(/(\d+(?:\.\d+)?)\s*km/i);
  if (stepsM && (!kmM || stepsM.index !== kmM.index)) return clean({ steps: Number(stepsM[1]), km: kmM ? Number(kmM[1]) : null });
  return null;
}
function clean({ steps, km, minutes, date }) {
  if (!(steps >= 0) || steps > 200000) return null;
  return {
    steps: Math.round(steps),
    km: km > 0 && km < 200 ? Math.round(km * 100) / 100 : null,
    minutes: minutes > 0 && minutes < 1440 ? Math.round(minutes) : null,
    date: D.isValidKey(date) ? date : null,
  };
}

export function confirmImport(ctx, data, fallbackDate, after) {
  const date = data.date || fallbackDate || D.todayKey();
  const s = sheet({
    title: 'Import steps',
    body: h('div', null,
      h('p', null, `From your Shortcut, for ${D.fmtLong(date)}:`),
      h('div', { class: 'grid3' },
        h('div', { class: 'stat sage' }, h('div', { class: 'v' }, fmtInt(data.steps)), h('div', { class: 'k' }, 'steps')),
        h('div', { class: 'stat' }, h('div', { class: 'v' }, data.km ? fmt1(data.km) : '–'), h('div', { class: 'k' }, 'km')),
        h('div', { class: 'stat' }, h('div', { class: 'v' }, data.minutes ? fmtInt(data.minutes) : '–'), h('div', { class: 'k' }, 'min'))),
      h('p', { class: 'help' }, 'This replaces any steps already saved for that day. Values come from Apple Health via your Shortcut.')),
    footer: h('button', {
      class: 'btn block sage', onclick: async () => {
        await store.setSteps(date, { steps: data.steps, distanceKm: data.km, minutes: data.minutes, source: 'apple-health-shortcut' });
        s.close(); toast('Steps imported'); after && after();
      },
    }, 'Save steps'),
  });
}

export async function handleImportRoute(ctx, params) {
  const data = clean({ steps: Number(params.get('steps')), km: Number(params.get('km')), minutes: Number(params.get('min')), date: params.get('date') });
  location.replace('#/activity');
  await ctx.render();
  if (data) confirmImport(ctx, data, null, () => ctx.render());
  else toast('No valid step data in that link');
}

export function shortcutHelp() {
  const origin = location.origin + location.pathname;
  return h('div', null,
    h('div', { class: 'note warn' }, h('b', null, 'Honest limitation: '), 'Web apps on iPhone (including installed PWAs) cannot read Apple Health. True automatic background sync would need a native iOS app. The Shortcut below is the closest working option: one tap copies today’s steps from Health, then you paste them here.'),
    h('h3', { style: { marginTop: '12px' } }, 'Create the Shortcut (about 3 minutes)'),
    h('ol', { class: 'mid', style: { paddingLeft: '20px', fontSize: '15px' } },
      h('li', null, 'Open the ', h('b', null, 'Shortcuts'), ' app → tap ', h('b', null, '+'), '. Name it “My Balance steps”.'),
      h('li', null, 'Add action ', h('b', null, 'Find Health Samples'), ': Type ', h('b', null, 'Steps'), ', filter ', h('b', null, 'Start Date is Today'), '. Allow Health access when asked.'),
      h('li', null, 'Add ', h('b', null, 'Calculate Statistics'), ' → ', h('b', null, 'Sum'), ' of Health Samples.'),
      h('li', null, 'Add ', h('b', null, 'Text'), ' and type: ', h('code', null, 'steps='), ' then insert the ', h('i', null, 'Statistics Result'), ' variable.'),
      h('li', null, 'Optional distance: add another Find Health Samples for ', h('b', null, 'Walking + Running Distance'), ' (today, unit km), sum it, and extend the text to ', h('code', null, 'steps=[Steps];km=[Distance]'), '.'),
      h('li', null, 'Add ', h('b', null, 'Copy to Clipboard'), ' (input: the Text).'),
      h('li', null, 'Optional: add ', h('b', null, 'Open App'), ' and choose My Balance if it appears, or add it to your Home Screen next to the app.')),
    h('p', { class: 'mid small' }, 'Then run the Shortcut, open My Balance → Activity → ', h('b', null, 'Paste from Shortcut'), '. iOS will ask to allow pasting.'),
    h('details', { class: 'explain' }, h('summary', null, 'Alternative for Safari (not the home-screen app)'),
      h('p', { class: 'small mid' }, 'Replace “Copy to Clipboard” with ', h('b', null, 'Open URLs'), ' using:'),
      h('div', { class: 'formula' }, `${origin}#/import?steps=[Steps]&km=[Distance]`),
      h('p', { class: 'small mid', style: { marginTop: '8px' } }, 'Note: on iPhone, the home-screen app and Safari keep separate storage. URLs from Shortcuts open in Safari, so use this only if you use My Balance in Safari.')));
}
