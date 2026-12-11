import { h, sheet, toast, num, fmtInt, fmt1, unitInput, field, confirmSheet, download, downloadMany } from '../ui.js';
import * as store from '../store.js';
import * as D from '../dates.js';
import * as ai from '../ai.js';
import { ACTIVITY_LEVELS, PACES, rollingAverage, energyPlan } from '../calc.js';
import { planSummary, sexEquationExplainer } from './shared.js';
import { del as dbDel, put as dbPut, all as dbAll, uid } from '../db.js';

export const APP_VERSION = '1.0.0';

export async function renderProfile(ctx) {
  const p = ctx.state.profile;
  const plan = ctx.state.plan;
  const weights = await store.weights();
  const avg7 = rollingAverage(weights, D.todayKey(), D.addDays, 7);
  const aiCfg = await ai.getConfig();
  const customs = await dbAll('customFoods');

  // ---------- Plan ----------
  const paces = h('div', { class: 'chips' }, PACES.map((x) => h('button', {
    class: 'chip' + (!plan.manual && p.paceKgPerWeek === x.kgPerWeek ? ' on' : ''),
    onclick: async () => { await store.saveProfile({ ...p, paceKgPerWeek: x.kgPerWeek, manualTarget: null }); ctx.refresh(); },
  }, `${x.label} · ${x.hint}`)));
  const manualIn = unitInput({ type: 'number', inputmode: 'numeric', value: p.manualTarget || '', placeholder: plan.ready ? String(Math.round(plan.suggested)) : '' }, 'kcal');

  const planCard = h('div', null,
    h('div', { class: 'section-title' }, 'Calorie plan'),
    plan.ready ? planSummary(plan, p) : h('div', { class: 'note warn' }, 'Choose the BMR equation setting below to calculate your plan.'),
    h('div', { class: 'card' },
      h('h3', null, 'Pace'),
      h('p', { class: 'small muted' }, 'A sustainable planning range is roughly 0.25–0.5 kg per week. Slower is often easier to maintain.'),
      paces,
      h('div', { class: 'divider' }),
      h('h3', null, 'Set your own budget (optional)'),
      h('p', { class: 'small muted' }, 'For example, if a dietitian gave you a number. Leave empty to use the calculated budget.'),
      h('div', { class: 'inline' }, manualIn,
        h('button', {
          class: 'btn', style: { flex: '0 0 auto' }, onclick: async () => {
            const v = num(manualIn.querySelector('input'));
            if (v != null && (v < 500 || v > 6000)) { toast('Please enter a value between 500 and 6000'); return; }
            const preview = energyPlan({ ...p, manualTarget: v });
            await store.saveProfile({ ...p, manualTarget: v || null });
            toast(v ? 'Manual budget saved' : 'Using calculated budget');
            if (preview.flags.some((f) => f.level === 'warn')) toast('Note: this budget is flagged as possibly too restrictive. See details.');
            ctx.refresh();
          },
        }, 'Save')),
      h('div', { class: 'divider' }),
      h('h3', null, 'Weight used for this plan'),
      h('p', { class: 'small mid' }, `${fmt1(p.calcWeightKg)} kg${p.calcDate ? ` · set ${D.fmtDayMonthYear(p.calcDate)}` : ''}. ` + (avg7 != null ? `Your current 7-day average is ${fmt1(avg7)} kg.` : '')),
      h('p', { class: 'small muted' }, 'The plan uses this saved weight rather than each day’s reading, so it isn’t thrown off by normal fluctuations. You’ll be prompted on the Home screen when your 7-day average has moved by 1 kg or more.'),
      avg7 != null ? h('button', {
        class: 'btn small soft', onclick: async () => { await store.saveProfile({ ...p, calcWeightKg: Math.round(avg7 * 10) / 10, calcDate: D.todayKey() }); toast('Plan recalculated'); ctx.refresh(); },
      }, 'Recalculate with 7-day average') : null));

  // ---------- Profile details ----------
  const f = { ...p };
  const inp = (key, attrs, unit) => {
    const w = unitInput({ type: 'number', inputmode: 'decimal', value: f[key] ?? '', ...attrs }, unit);
    w.querySelector('input').addEventListener('input', (e) => { f[key] = num(e.target); });
    return w;
  };
  const nameIn = h('input', { class: 'input', value: f.name || '', placeholder: 'Optional' });
  nameIn.addEventListener('input', () => { f.name = nameIn.value.trim(); });
  const actSel = h('select', { class: 'input' }, Object.entries(ACTIVITY_LEVELS).map(([k, v]) => h('option', { value: k, selected: f.activity === k }, `${v.label} (× ${v.factor})`)));
  actSel.addEventListener('change', () => { f.activity = actSel.value; });
  const sexSel = h('select', { class: 'input' },
    h('option', { value: '', selected: !f.sexEquation, disabled: true }, 'Please choose…'),
    h('option', { value: 'female', selected: f.sexEquation === 'female' }, 'Female equation (−161)'),
    h('option', { value: 'male', selected: f.sexEquation === 'male' }, 'Male equation (+5)'));
  sexSel.addEventListener('change', () => { f.sexEquation = sexSel.value; });
  const tzIn = h('input', { class: 'input', value: f.timeZone });
  tzIn.addEventListener('input', () => { f.timeZone = tzIn.value.trim(); });
  const dietIn = h('input', { class: 'input', value: f.dietary || '' });
  dietIn.addEventListener('input', () => { f.dietary = dietIn.value.trim(); });

  const detailsCard = h('div', null,
    h('div', { class: 'section-title' }, 'Your details'),
    h('div', { class: 'card' },
      field('Name', nameIn),
      h('div', { class: 'grid2' }, field('Age', inp('age', { min: 14, max: 100 }, 'yrs')), field('Height', inp('heightCm', { step: '0.1' }, 'cm'))),
      h('div', { class: 'grid2' }, field('Starting weight', inp('startWeightKg', { step: '0.1' }, 'kg')), field('Goal weight', inp('goalWeightKg', { step: '0.1' }, 'kg'))),
      field('Weight used for plan', inp('calcWeightKg', { step: '0.1' }, 'kg')),
      field('Activity level (excluding planned exercise)', actSel),
      field('BMR equation setting', sexSel),
      h('details', { class: 'explain' }, h('summary', null, 'Why this matters'), sexEquationExplainer()),
      h('div', { class: 'grid2' }, field('Dietary preference', dietIn), field('Time zone', tzIn, 'Days reset at midnight here.')),
      h('button', {
        class: 'btn block', onclick: async () => {
          if (!(f.age > 0 && f.heightCm > 80 && f.startWeightKg > 25 && f.goalWeightKg > 25 && f.calcWeightKg > 25)) { toast('Please check the numbers'); return; }
          try { new Intl.DateTimeFormat('en', { timeZone: f.timeZone }); } catch { toast('Unknown time zone, e.g. Asia/Kuala_Lumpur'); return; }
          if (f.calcWeightKg !== p.calcWeightKg) f.calcDate = D.todayKey();
          await store.saveProfile({ ...p, ...f });
          toast('Profile saved'); ctx.refresh();
        },
      }, 'Save details')));

  // ---------- Custom foods ----------
  const myFoods = h('div', null,
    h('div', { class: 'section-title' }, 'My foods'),
    h('div', { class: 'card' },
      customs.length ? h('ul', { class: 'list' }, customs.map((c) => h('li', { class: 'tap', onclick: () => openCustomFood(ctx, c) },
        h('div', { class: 'grow' }, h('div', { class: 't' }, c.name), h('div', { class: 's' }, `${c.servingLabel} · P ${c.p} · C ${c.c} · F ${c.f}`)),
        h('div', { class: 'k' }, `${fmtInt(c.kcal)}`)))) : h('p', { class: 'small muted' }, 'Foods you create appear here and in search.'),
      h('button', { class: 'btn small soft', onclick: () => openCustomFood(ctx, null) }, '+ New custom food'),
      h('p', { class: 'help' }, `The built-in database has 131 Malaysian and international foods with editable estimates. You can override values for any single entry when logging.`)));

  // ---------- Cycle ----------
  const cycleCard = h('div', null,
    h('div', { class: 'section-title' }, 'Cycle tracking'),
    h('div', { class: 'card' },
      h('label', { class: 'check' },
        h('input', { type: 'checkbox', checked: p.cycleEnabled, onchange: async (e) => { await store.saveProfile({ ...p, cycleEnabled: e.target.checked }); ctx.refresh(); } }),
        h('div', null, h('b', null, 'Enable private cycle tracking'), h('div', { class: 'small muted' }, 'Optional. Data stays on this device and is excluded from backups unless you include it.'))),
      p.cycleEnabled ? h('a', { class: 'btn block soft', href: '#/cycle' }, 'Open cycle tracker') : null));

  // ---------- AI ----------
  const epIn = h('input', { class: 'input', value: aiCfg.endpoint, placeholder: 'https://my-balance-ai.yourname.workers.dev', autocapitalize: 'off', autocomplete: 'off', inputmode: 'url' });
  const tokIn = h('input', { class: 'input', value: aiCfg.token, placeholder: 'Access token you set on the proxy', type: 'password', autocomplete: 'off' });
  const aiMsg = h('div');
  const aiCard = h('div', null,
    h('div', { class: 'section-title' }, 'AI photo recognition (optional)'),
    h('div', { class: 'card' },
      h('div', { class: 'note ' + (aiCfg.endpoint ? 'ok' : 'info') }, aiCfg.endpoint ? h('span', null, h('b', null, 'Connected to your proxy. '), 'Photo and text AI estimates are available. Results are always approximate.') : h('span', null, h('b', null, 'Not connected. '), 'Photo logging works with manual estimation. AI recognition is off.')),
      h('p', { class: 'small mid' }, 'To enable recognition, deploy the small proxy included with the app (worker/ai-proxy.js) to Cloudflare Workers’ free tier. It holds your AI provider API key as a server secret. The app only stores the proxy address and an access token you choose, never the API key. Photos are sent only when you tap “Identify with AI”.'),
      field('Proxy URL', epIn),
      field('Access token', tokIn),
      aiMsg,
      h('div', { class: 'btnrow' },
        h('button', {
          class: 'btn', onclick: async () => {
            try { await ai.setConfig({ endpoint: epIn.value, token: tokIn.value }); toast('AI settings saved'); ctx.render(); } catch (e) { aiMsg.replaceChildren(h('div', { class: 'note warn' }, e.message)); }
          },
        }, 'Save'),
        h('button', {
          class: 'btn ghost', onclick: async () => {
            try { await ai.setConfig({ endpoint: epIn.value, token: tokIn.value }); const r = await ai.testConnection(); aiMsg.replaceChildren(h('div', { class: 'note ok' }, `Connected. Model: ${r.model || 'unknown'}.`)); } catch (e) { aiMsg.replaceChildren(h('div', { class: 'note warn' }, e.message || 'Connection failed')); }
          },
        }, 'Test')),
      aiCfg.endpoint ? h('button', { class: 'btn small ghost', style: { marginTop: '10px' }, onclick: async () => { await ai.setConfig({ endpoint: '', token: '' }); toast('AI disconnected'); ctx.render(); } }, 'Disconnect') : null));

  // ---------- Data ----------
  const incPhotos = h('input', { type: 'checkbox', checked: true });
  const incCycle = h('input', { type: 'checkbox' });
  const restoreIn = h('input', { type: 'file', accept: 'application/json,.json', class: 'sr', id: 'restore-in' });
  restoreIn.addEventListener('change', async () => {
    const file = restoreIn.files[0]; if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      store.validateBackup(data);
      const counts = Object.entries(data.stores).map(([k, v]) => `${k}: ${v.length}`).join(', ');
      if (await confirmSheet({ title: 'Restore backup?', message: h('div', null, h('p', null, `Backup from ${new Date(data.exportedAt).toLocaleString('en-MY')}.`), h('p', { class: 'small mid' }, counts), h('p', { class: 'mid' }, 'This replaces the current data in each section included in the backup. Consider exporting a backup of your current data first.')), confirm: 'Restore', danger: true })) {
        await store.importAll(data);
        toast('Backup restored');
        await ctx.refresh();
      }
    } catch (e) { toast(e.message || 'Could not read that file'); }
    restoreIn.value = '';
  });
  const stamp = () => D.todayKey();
  const dataCard = h('div', null,
    h('div', { class: 'section-title' }, 'Your data'),
    h('div', { class: 'card' },
      h('h3', null, 'Backup'),
      h('p', { class: 'small muted' }, 'A complete JSON file you can save to Files or iCloud Drive and restore later, on this or another device. Back up regularly: if Safari website data is cleared, local data is lost.'),
      h('label', { class: 'check' }, incPhotos, h('span', null, 'Include meal photos (larger file)')),
      h('label', { class: 'check' }, incCycle, h('span', null, 'Include cycle tracking data')),
      h('button', {
        class: 'btn block', onclick: async () => {
          const data = await store.exportAll({ includePhotos: incPhotos.checked, includeCycle: incCycle.checked });
          await download(`my-balance-backup-${stamp()}.json`, JSON.stringify(data), 'application/json');
          await store.saveProfile({ ...(await store.getProfile()), lastBackup: new Date().toISOString() });
        },
      }, 'Export backup (JSON)'),
      p.lastBackup ? h('p', { class: 'help center' }, `Last backup: ${new Date(p.lastBackup).toLocaleDateString('en-MY')}`) : null,
      h('div', { class: 'divider' }),
      h('h3', null, 'Spreadsheet export (CSV)'),
      h('p', { class: 'small muted' }, 'Food diary, weights, steps, water and exercise as separate CSV files. Cycle data is never included in CSV.'),
      h('div', { class: 'chips' }, h('button', {
        class: 'chip', onclick: async () => {
          const files = await store.csvExports();
          await downloadMany(Object.entries(files).map(([name, csv]) => ({ name: `${stamp()}-${name}`, content: '\ufeff' + csv, type: 'text/csv' })));
        },
      }, 'Export all CSVs'),
      ...['food-diary.csv', 'weights.csv', 'steps.csv', 'water.csv', 'exercise.csv'].map((n) => h('button', { class: 'chip', onclick: async () => { const files = await store.csvExports(); await download(`${stamp()}-${n}`, '\ufeff' + files[n], 'text/csv'); } }, n.replace('.csv', '')))),
      h('div', { class: 'divider' }),
      h('h3', null, 'Restore'),
      h('label', { class: 'btn block ghost', for: 'restore-in', style: { marginTop: '8px' } }, 'Restore from backup file'), restoreIn,
      h('div', { class: 'divider' }),
      h('h3', null, 'Delete'),
      p.cycleEnabled ? h('button', { class: 'btn block ghost', style: { marginTop: '8px' }, onclick: async () => { if (await confirmSheet({ title: 'Delete cycle data?', message: 'Permanently delete all cycle tracking entries from this device? This cannot be undone.', confirm: 'Delete cycle data', danger: true })) { await store.deleteAllCycleData(); toast('Cycle data deleted'); } } }, 'Delete cycle data only') : null,
      h('button', {
        class: 'btn block danger', style: { marginTop: '8px' }, onclick: async () => {
          if (!(await confirmSheet({ title: 'Delete all data?', message: 'This permanently deletes your profile, food diary, photos, steps, water, exercise, weights, favourites, custom foods and cycle data from this device. It cannot be undone. Export a backup first if you might want it later.', confirm: 'Continue', danger: true }))) return;
          if (!(await confirmSheet({ title: 'Are you sure?', message: 'Last check: everything will be erased.', confirm: 'Delete everything', danger: true }))) return;
          await store.deleteAllData();
          toast('All data deleted');
          location.hash = '#/home';
          await ctx.refresh();
        },
      }, 'Delete all personal data')));

  // ---------- Privacy & about ----------
  const privacy = h('div', null,
    h('div', { class: 'section-title' }, 'Privacy & about'),
    h('div', { class: 'card' },
      h('p', { class: 'small mid' }, h('b', null, 'Where your data lives. '), 'Everything is stored in this browser’s IndexedDB on your iPhone. There are no accounts, analytics, ads or trackers, and the app makes no network requests except to load its own files and, only if you configure it, your AI proxy.'),
      h('p', { class: 'small mid' }, h('b', null, 'Installed app vs Safari. '), 'On iPhone, the home-screen app and Safari keep separate storage. Use one consistently, and use Backup/Restore to move data.'),
      h('p', { class: 'small mid' }, h('b', null, 'Device security. '), 'Your data is as private as your phone. Keep a passcode/Face ID on it. Cycle data is hidden unless enabled and excluded from exports by default.'),
      h('p', { class: 'small mid' }, h('b', null, 'Not medical advice. '), 'My Balance is a personal wellness tracker, not a medical device. Calorie, nutrition, activity and cycle figures are estimates. Speak to a doctor or registered dietitian for personal advice, especially if you have a medical condition, are pregnant or breastfeeding, or have a history of disordered eating.'),
      h('p', { class: 'small muted' }, `Version ${APP_VERSION} · ${navigator.onLine ? 'online' : 'offline'} · ${matchMedia('(display-mode: standalone)').matches || navigator.standalone ? 'installed app' : 'browser'}`),
      !(matchMedia('(display-mode: standalone)').matches || navigator.standalone) ? h('div', { class: 'note info' }, 'To install: in Safari tap the Share button, then “Add to Home Screen”.') : null));

  const goalsCard = h('div', null,
    h('div', { class: 'section-title' }, 'Daily goals'),
    h('div', { class: 'card' },
      h('div', { class: 'kv' }, h('span', null, 'Steps'), h('b', null, fmtInt(p.stepGoal))),
      h('div', { class: 'kv' }, h('span', null, 'Water'), h('b', null, `${fmtInt(p.waterGoalMl)} ml`)),
      h('p', { class: 'help' }, 'Adjust these on the Activity screen.')));

  return h('div', null, planCard, goalsCard, detailsCard, myFoods, cycleCard, aiCard, dataCard, privacy);
}

function openCustomFood(ctx, existing) {
  const c = existing || { name: '', servingLabel: '1 serving', kcal: '', p: '', c: '', f: '', estimate: true };
  const name = h('input', { class: 'input', value: c.name });
  const serving = h('input', { class: 'input', value: c.servingLabel });
  const n = (v) => h('input', { class: 'input', type: 'number', inputmode: 'decimal', value: v ?? '' });
  const kcal = n(c.kcal), pr = n(c.p), cb = n(c.c), ft = n(c.f);
  const label = h('input', { type: 'checkbox', checked: c.estimate === false });
  const s = sheet({
    title: existing ? 'Edit custom food' : 'New custom food',
    body: h('div', null,
      field('Name', name), field('Serving', serving),
      h('div', { class: 'grid2' }, field('Calories (kcal)', kcal), field('Protein (g)', pr)),
      h('div', { class: 'grid2' }, field('Carbs (g)', cb), field('Fat (g)', ft)),
      h('label', { class: 'check' }, label, h('span', null, 'Values are from a nutrition label')),
      existing ? h('button', { class: 'btn ghost small', onclick: async () => { if (await confirmSheet({ title: 'Delete custom food?', message: 'Past diary entries keep their values.', confirm: 'Delete', danger: true })) { await dbDel('customFoods', existing.id); store.invalidateFoods(); s.close(); ctx.render(); } } }, 'Delete') : null),
    footer: h('button', {
      class: 'btn block', onclick: async () => {
        if (!name.value.trim() || num(kcal) == null) { toast('Name and calories are required'); return; }
        await dbPut('customFoods', { ...(existing || {}), id: existing ? existing.id : 'my-' + uid(), name: name.value.trim(), servingLabel: serving.value.trim() || '1 serving', kcal: num(kcal), p: num(pr) ?? 0, c: num(cb) ?? 0, f: num(ft) ?? 0, estimate: !label.checked, createdAt: c.createdAt || Date.now() });
        store.invalidateFoods(); s.close(); toast('Saved'); ctx.render();
      },
    }, 'Save'),
  });
}
