import { h, sheet, toast, fmtInt, fmt1, pbar, pct } from '../ui.js';
import * as store from '../store.js';
import * as D from '../dates.js';
import { MEALS } from '../foods.js';
import { putMany, uid } from '../db.js';
import { openAddFood, openEditFood } from './addfood.js';
import { estTag } from './shared.js';

export async function renderDiary(ctx) {
  const { date, plan } = ctx.state;
  const entries = (await store.foodForDay(date)).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  const t = store.totals(entries);
  const target = plan.ready ? plan.target : 0;

  const urls = [];
  const thumbs = {};
  for (const e of entries) {
    if (e.photoId && !thumbs[e.photoId]) { thumbs[e.photoId] = await store.getPhotoURL(e.photoId); urls.push(thumbs[e.photoId]); }
  }

  const summary = h('div', { class: 'card' },
    h('div', { class: 'grid3' },
      h('div', { class: 'stat' }, h('div', { class: 'v num' }, fmtInt(t.kcal)), h('div', { class: 'k' }, 'eaten')),
      h('div', { class: 'stat' }, h('div', { class: 'v num' }, fmtInt(target)), h('div', { class: 'k' }, 'budget')),
      h('div', { class: 'stat ' + (target - t.kcal >= 0 ? 'sage' : 'blush') }, h('div', { class: 'v num' }, fmtInt(Math.abs(target - t.kcal))), h('div', { class: 'k' }, target - t.kcal >= 0 ? 'remaining' : 'over plan'))),
    h('div', { style: { marginTop: '10px' } }, pbar(pct(t.kcal, target))),
    h('p', { class: 'small muted', style: { margin: '8px 0 0' } }, `Protein ${fmt1(t.p)} g · Carbs ${fmt1(t.c)} g · Fat ${fmt1(t.f)} g · all values estimated`));

  const sections = MEALS.map((m) => {
    const list = entries.filter((e) => e.meal === m.k);
    const kc = list.reduce((s, e) => s + (e.kcal || 0), 0);
    return h('div', { class: 'card meal' },
      h('div', { class: 'meal-h' },
        h('h3', null, m.l),
        h('span', { class: 'kc' }, list.length ? `${fmtInt(kc)} kcal` : ''),
        h('button', { class: 'add', 'aria-label': `Add to ${m.l}`, onclick: () => openAddFood(ctx, { date, meal: m.k }) }, '+')),
      list.length
        ? h('ul', { class: 'list' }, list.map((e) => h('li', { class: 'tap', onclick: () => openEditFood(ctx, e) },
          e.photoId && thumbs[e.photoId] ? h('img', { class: 'thumb', src: thumbs[e.photoId], alt: '' }) : null,
          h('div', { class: 'grow' },
            h('div', { class: 't' }, e.name, estTag(e)),
            h('div', { class: 's' }, [e.variantLabel, e.portionLabel].filter(Boolean).join(' · '))),
          h('div', { class: 'k' }, fmtInt(e.kcal)))))
        : h('div', { class: 'empty' }, 'Nothing logged'),
      h('div', { class: 'tools' },
        h('button', { onclick: () => openCopyMeal(ctx, date, m) }, 'Copy from another day'),
        list.length ? h('button', { onclick: () => openSaveFavourite(ctx, list, m) }, '★ Save as favourite') : null));
  });

  const wrap = h('div', null,
    summary,
    h('div', { class: 'btnrow' }, h('button', { class: 'btn', onclick: () => openAddFood(ctx, { date }) }, '+ Log food or drink'),
      h('button', { class: 'btn ghost', style: { flex: '0 0 auto' }, onclick: () => openAddFood(ctx, { date, tab: 'photo' }) }, 'Photo')),
    sections,
    h('p', { class: 'small muted center', style: { marginTop: '16px' } }, 'Tap any entry to edit, copy or delete it.'));
  // revoke thumbnail URLs when the view is replaced
  setTimeout(() => { const obs = new MutationObserver(() => { if (!document.body.contains(wrap)) { urls.forEach((u) => URL.revokeObjectURL(u)); obs.disconnect(); } }); obs.observe(document.getElementById('app'), { childList: true }); }, 0);
  return wrap;
}

async function openCopyMeal(ctx, toDate, meal) {
  let from = D.addDays(toDate, -1);
  const listEl = h('div');
  const dateIn = h('input', { class: 'input', type: 'date', value: from, max: D.todayKey() });
  let selected = [];
  const footerBtn = h('button', { class: 'btn block', disabled: true }, 'Copy');
  async function load() {
    const all = (await store.foodForDay(from)).filter((e) => e.meal === meal.k);
    selected = all.map((e) => e.id);
    if (!all.length) {
      // offer other meals from that day too
      const any = await store.foodForDay(from);
      listEl.replaceChildren(h('p', { class: 'muted' }, `No ${meal.l.toLowerCase()} logged on ${D.fmtLong(from)}.`),
        any.length ? h('p', { class: 'small mid' }, `That day has ${any.length} other entr${any.length > 1 ? 'ies' : 'y'}. Choose below to copy them into ${meal.l.toLowerCase()}.`) : null,
        any.length ? checklist(any) : null);
      if (any.length) selected = [];
    } else listEl.replaceChildren(checklist(all));
    update();
  }
  function checklist(items) {
    return h('ul', { class: 'list' }, items.map((e) => h('li', null,
      h('label', { class: 'check', style: { flex: 1 } },
        h('input', { type: 'checkbox', checked: selected.includes(e.id), onchange: (ev) => { selected = ev.target.checked ? [...selected, e.id] : selected.filter((x) => x !== e.id); update(); } }),
        h('div', { class: 'grow' }, h('div', { class: 't' }, e.name), h('div', { class: 's' }, `${MEALS.find((m) => m.k === e.meal)?.l || ''} · ${e.portionLabel || ''}`))),
      h('div', { class: 'k' }, fmtInt(e.kcal)))));
  }
  function update() {
    footerBtn.disabled = !selected.length;
    footerBtn.textContent = selected.length ? `Copy ${selected.length} item${selected.length > 1 ? 's' : ''} to ${meal.l}` : 'Select items to copy';
  }
  dateIn.addEventListener('change', () => { if (D.isValidKey(dateIn.value)) { from = dateIn.value; load(); } });
  footerBtn.addEventListener('click', async () => {
    const src = (await store.foodForDay(from)).filter((e) => selected.includes(e.id));
    const copies = src.map((e) => ({ ...e, id: uid(), date: toDate, meal: meal.k, createdAt: Date.now() }));
    await putMany('food', copies);
    s.close(); toast(`Copied ${copies.length} item${copies.length > 1 ? 's' : ''}`); ctx.render();
  });
  const s = sheet({ title: `Copy into ${meal.l}`, body: h('div', null, h('label', { class: 'field' }, h('span', null, 'Copy from'), dateIn), listEl), footer: footerBtn });
  load();
}

function openSaveFavourite(ctx, list, meal) {
  const name = h('input', { class: 'input', value: `My ${meal.l.toLowerCase()}`, maxlength: 60 });
  const s = sheet({
    title: 'Save as favourite',
    body: h('div', null,
      h('label', { class: 'field' }, h('span', null, 'Name'), name),
      h('p', { class: 'small mid' }, list.map((e) => `${e.name} (${fmtInt(e.kcal)} kcal)`).join(', '))),
    footer: h('button', {
      class: 'btn block', onclick: async () => {
        await store.saveFavourite(name.value.trim() || meal.l, list);
        s.close(); toast('Saved to favourites');
      },
    }, 'Save favourite'),
  });
}
