import { h, icon, toast, closeAllSheets } from './ui.js';
import * as D from './dates.js';
import * as store from './store.js';
import { requestPersistence, openDB } from './db.js';
import { energyPlan } from './calc.js';

import { renderHome } from './views/home.js';
import { renderDiary } from './views/diary.js';
import { renderActivity } from './views/activity.js';
import { renderProgress } from './views/progress.js';
import { renderProfile } from './views/profile.js';
import { renderCycle } from './views/cycle.js';
import { renderOnboarding } from './views/onboarding.js';
import { handleImportRoute } from './views/stepimport.js';

const app = document.getElementById('app');

const state = {
  date: null,          // selected day key
  followToday: true,   // whether the selected day should roll forward at midnight
  route: 'home',
  params: new URLSearchParams(),
  profile: null,
  plan: null,
  sub: {},             // per-view UI state (tabs etc.)
};

const NAV = [
  { r: 'home', l: 'Home', i: 'home' },
  { r: 'food', l: 'Food', i: 'food' },
  { r: 'activity', l: 'Activity', i: 'activity' },
  { r: 'progress', l: 'Progress', i: 'progress' },
  { r: 'profile', l: 'Profile', i: 'profile' },
];
const DATED = new Set(['home', 'food', 'activity']);

function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [path, query] = raw.split('?');
  return { route: path || 'home', params: new URLSearchParams(query || '') };
}

export function go(route) {
  if (location.hash === `#/${route}`) render();
  else location.hash = `#/${route}`;
}

export function setDate(key) {
  if (!D.isValidKey(key)) return;
  const t = D.todayKey();
  if (key > t) key = t;
  state.date = key;
  state.followToday = key === t;
  render();
}

async function loadProfile() {
  state.profile = await store.getProfile();
  D.setTimeZone(state.profile.timeZone);
  state.plan = energyPlan(state.profile);
}

const ctx = {
  state,
  go,
  setDate,
  async refresh() { await loadProfile(); await render(); },
  render: () => render(),
};

function topbar() {
  const showDate = DATED.has(state.route);
  const today = D.todayKey();
  const offline = !navigator.onLine;
  const left = h('div', null,
    h('div', { class: 'brand' }, 'My Balance', offline ? h('span', { class: 'offline-pill', style: { marginLeft: '8px' } }, 'offline') : null));
  if (!showDate) {
    const titles = { progress: 'Progress', profile: 'Profile', cycle: 'Cycle', report: 'Reports' };
    return h('header', { class: 'topbar' }, left, h('div', { class: 'row' }, h('h1', null, titles[state.route] || '')));
  }
  const dateInput = h('input', { type: 'date', class: 'sr', value: state.date, max: today, 'aria-label': 'Choose date' });
  dateInput.addEventListener('change', () => dateInput.value && setDate(dateInput.value));
  const pickBtn = h('button', { class: 'iconbtn', 'aria-label': 'Pick a date', onclick: () => { try { dateInput.showPicker ? dateInput.showPicker() : dateInput.click(); } catch { dateInput.focus(); dateInput.click(); } } }, icon('calendar'));
  return h('header', { class: 'topbar' },
    left,
    h('div', { class: 'row' },
      h('button', { class: 'iconbtn', 'aria-label': 'Previous day', onclick: () => setDate(D.addDays(state.date, -1)) }, icon('left')),
      h('div', { style: { flex: 1, minWidth: 0 } },
        h('div', { class: 'datenav', style: { justifyContent: 'center' } }, h('div', { class: 'label' }, D.relativeLabel(state.date))),
        h('div', { class: 'sub' }, state.date === today ? D.fmtLong(state.date) : (h('button', { class: 'link', style: { background: 'none', border: 0, color: 'var(--blush-deep)', fontSize: '12px', padding: 0, cursor: 'pointer' }, onclick: () => setDate(today) }, 'Back to today')))),
      h('button', { class: 'iconbtn', 'aria-label': 'Next day', disabled: state.date >= today, onclick: () => setDate(D.addDays(state.date, 1)) }, icon('right')),
      pickBtn, dateInput));
}

function bottomnav() {
  const active = state.route === 'cycle' ? 'profile' : state.route === 'report' ? 'progress' : state.route;
  return h('nav', { class: 'bottomnav', 'aria-label': 'Main' },
    h('div', { class: 'inner' }, NAV.map((n) =>
      h('a', { href: `#/${n.r}`, class: active === n.r ? 'active' : '', 'aria-current': active === n.r ? 'page' : null }, icon(n.i), h('span', null, n.l)))));
}

let renderSeq = 0;
async function render() {
  const seq = ++renderSeq;
  const { route, params } = parseHash();
  state.route = route;
  state.params = params;

  if (!state.profile.onboarded) {
    const node = await renderOnboarding(ctx);
    if (seq !== renderSeq) return;
    app.replaceChildren(node);
    return;
  }
  if (route === 'import') {
    await handleImportRoute(ctx, params);
    return;
  }

  let content;
  try {
    switch (route) {
      case 'food': content = await renderDiary(ctx); break;
      case 'activity': content = await renderActivity(ctx); break;
      case 'progress': case 'report': content = await renderProgress(ctx); break;
      case 'profile': content = await renderProfile(ctx); break;
      case 'cycle': content = await renderCycle(ctx); break;
      default: state.route = 'home'; content = await renderHome(ctx);
    }
  } catch (err) {
    console.error(err);
    content = h('div', { class: 'card' }, h('h3', null, 'Something went wrong'), h('p', { class: 'mid' }, String(err.message || err)));
  }
  if (seq !== renderSeq) return;
  const scrollY = window.scrollY;
  const sameView = app.dataset.view === state.route + state.date;
  app.replaceChildren(topbar(), h('main', null, content), bottomnav());
  app.dataset.view = state.route + state.date;
  window.scrollTo(0, sameView ? scrollY : 0);
}

// Day rollover: if the user is following "today", move with the clock at local midnight.
function checkRollover() {
  const t = D.todayKey();
  if (state.followToday && state.date !== t) { state.date = t; render(); }
  else if (state.date > t) { state.date = t; render(); }
}

async function boot() {
  try {
    await openDB();
  } catch (e) {
    app.replaceChildren(h('div', { class: 'onb' }, h('h1', null, 'Storage unavailable'), h('p', null, e.message),
      h('p', { class: 'mid' }, 'If you are in Private Browsing, switch to a normal tab. My Balance stores your data only on this device.')));
    return;
  }
  await loadProfile();
  state.date = D.todayKey();
  window.addEventListener('hashchange', () => { closeAllSheets(); render(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkRollover(); });
  setInterval(checkRollover, 60 * 1000);
  window.addEventListener('online', render);
  window.addEventListener('offline', render);
  await render();
  requestPersistence();
  store.cleanupPhotos().catch(() => {});

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        nw && nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) {
            toast('A new version is ready', { label: 'Reload', fn: () => location.reload() });
          }
        });
      });
    }).catch((e) => console.warn('Service worker not registered:', e.message));
  }
}

window.__mb = { state, store, D }; // handy for debugging in the console
boot();
