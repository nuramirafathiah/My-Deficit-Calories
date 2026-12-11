import { h, sheet, seg, toast, num, fmtInt, fmt1, confirmSheet } from '../ui.js';
import * as store from '../store.js';
import * as D from '../dates.js';
import { MEALS, portionsFor, suggestMeal } from '../foods.js';
import { parseFoodText, lineNutrition, searchFoods } from '../parser.js';
import * as ai from '../ai.js';
import { putMany, uid, put } from '../db.js';

// ---------- line model ----------
function lineFromItem(item, opts = {}) {
  const portions = portionsFor(item);
  const def = portions.find((p) => p.m === 1 && !p.grams) || portions[0];
  return {
    key: uid(),
    item,
    name: opts.name || item.name,
    variant: opts.variant || item.v[0].k,
    portion: opts.portion || def.k,
    qty: opts.qty ?? 1,
    grams: opts.grams ?? (item.g || null),
    needsPortion: !!opts.needsPortion,
    override: opts.override || null,
    source: opts.source || 'search',
    fuzzy: !!opts.fuzzy,
    matchedFrom: opts.matchedFrom || null,
  };
}
function manualLine(opts = {}) {
  return {
    key: uid(), item: null, name: opts.name || '', portionLabel: opts.portionLabel || '1 serving',
    qty: 1, override: { kcal: opts.kcal ?? null, p: opts.p ?? null, c: opts.c ?? null, f: opts.f ?? null },
    source: opts.source || 'manual', estimate: opts.estimate !== false, needsPortion: false,
    aiConfidence: opts.aiConfidence || null,
  };
}
function nutritionOf(line) {
  if (!line.item) {
    const o = line.override || {};
    const q = Number(line.qty) || 0;
    return { kcal: Math.round((Number(o.kcal) || 0) * q), p: (Number(o.p) || 0) * q, c: (Number(o.c) || 0) * q, f: (Number(o.f) || 0) * q };
  }
  if (line.override) {
    const o = line.override;
    return { kcal: Math.round(Number(o.kcal) || 0), p: Number(o.p) || 0, c: Number(o.c) || 0, f: Number(o.f) || 0 };
  }
  return lineNutrition(line.item, line.variant, line.portion, line.qty, line.grams);
}
function labelsOf(line) {
  if (!line.item) return { variantLabel: null, portionLabel: line.portionLabel || '' };
  const v = line.item.v.find((x) => x.k === line.variant) || line.item.v[0];
  const p = portionsFor(line.item).find((x) => x.k === line.portion);
  const portionLabel = p && p.grams ? `${line.grams || 0} ${line.item.unit || 'g'}` : `${line.qty} × ${p ? p.l : ''}`;
  return { variantLabel: line.item.v.length > 1 ? v.l : null, portionLabel };
}
export function entryFromLine(line, { date, meal, photoId }) {
  const n = nutritionOf(line);
  const { variantLabel, portionLabel } = labelsOf(line);
  return {
    date, meal,
    name: (line.name || (line.item && line.item.name) || 'Food').trim(),
    foodId: line.item ? line.item.id : null,
    variant: line.item ? line.variant : null,
    variantLabel,
    portion: line.item ? line.portion : null,
    portionLabel,
    qty: Number(line.qty) || 0,
    grams: line.item && portionsFor(line.item).find((x) => x.k === line.portion)?.grams ? Number(line.grams) || 0 : null,
    kcal: n.kcal, p: Math.round(n.p * 10) / 10, c: Math.round(n.c * 10) / 10, f: Math.round(n.f * 10) / 10,
    overridden: !!(line.item && line.override),
    manualValues: line.item ? null : { ...(line.override || {}) },
    source: line.source,
    estimate: line.estimate !== false,
    photoId: photoId || null,
    aiConfidence: line.aiConfidence || null,
  };
}

// ---------- line editor UI ----------
function lineCard(line, onChange, onRemove) {
  const wrap = h('div', { class: 'result-line' + (line.needsPortion ? ' attention' : '') });
  const draw = () => {
    wrap.className = 'result-line' + (line.needsPortion ? ' attention' : '');
    const n = nutritionOf(line);
    const nameInput = h('input', { class: 'input', value: line.name, 'aria-label': 'Food name', placeholder: 'Food name' });
    nameInput.addEventListener('input', () => { line.name = nameInput.value; onChange(false); });
    const controls = [];
    if (line.item) {
      if (line.item.v.length > 1) {
        const vs = h('select', { class: 'input full', 'aria-label': 'Type / cooking method' }, line.item.v.map((v) => h('option', { value: v.k, selected: v.k === line.variant }, v.l)));
        vs.addEventListener('change', () => { line.variant = vs.value; line.override = null; draw(); onChange(true); });
        controls.push(vs);
      }
      const portions = portionsFor(line.item);
      const ps = h('select', { class: 'input' + (line.needsPortion ? ' invalid' : ''), 'aria-label': 'Portion' },
        line.needsPortion ? h('option', { value: '', selected: true, disabled: true }, 'Choose portion…') : null,
        portions.map((p) => h('option', { value: p.k, selected: !line.needsPortion && p.k === line.portion }, p.l)));
      ps.addEventListener('change', () => { line.portion = ps.value; line.needsPortion = false; line.override = null; draw(); onChange(true); });
      const isGrams = portions.find((p) => p.k === line.portion)?.grams && !line.needsPortion;
      const q = isGrams
        ? h('input', { class: 'input', type: 'number', inputmode: 'decimal', value: line.grams ?? '', 'aria-label': `Amount in ${line.item.unit}`, placeholder: line.item.unit })
        : h('input', { class: 'input', type: 'number', inputmode: 'decimal', step: '0.25', min: '0', value: line.qty, 'aria-label': 'Quantity' });
      q.addEventListener('input', () => { if (isGrams) line.grams = num(q); else line.qty = num(q) ?? 0; line.override = null; refreshNums(); onChange(false); });
      controls.push(ps, h('div', { class: 'unit-input' }, q, h('span', { class: 'u' }, isGrams ? line.item.unit : 'qty')));
    } else {
      const pl = h('input', { class: 'input full', value: line.portionLabel, placeholder: 'Portion description, e.g. 1 bowl', 'aria-label': 'Portion description' });
      pl.addEventListener('input', () => { line.portionLabel = pl.value; onChange(false); });
      controls.push(pl);
    }
    const kcalEl = h('div', { class: 'kcal num' }, `${fmtInt(n.kcal)}`, h('span', { class: 'small muted' }, ' kcal'));
    const macroEl = h('div', { class: 'macros-s' }, `P ${fmt1(n.p)} g · C ${fmt1(n.c)} g · F ${fmt1(n.f)} g`);
    function refreshNums() {
      const m = nutritionOf(line);
      kcalEl.firstChild.textContent = fmtInt(m.kcal);
      macroEl.textContent = `P ${fmt1(m.p)} g · C ${fmt1(m.c)} g · F ${fmt1(m.f)} g`;
    }
    // value editor
    const showValues = !line.item || !!line.override;
    const valuesBox = h('div', { class: showValues ? '' : 'hidden', style: { marginTop: '8px' } });
    const vals = line.item ? (line.override || { ...n }) : line.override;
    const vin = (k, label) => {
      const i = h('input', { class: 'input', type: 'number', inputmode: 'decimal', value: vals[k] ?? '', placeholder: label, 'aria-label': label });
      i.addEventListener('input', () => {
        if (line.item && !line.override) line.override = { ...nutritionOf(line) };
        (line.item ? line.override : line.override)[k] = num(i);
        refreshNums(); onChange(false);
      });
      return h('label', { class: 'field', style: { margin: '4px 0' } }, h('span', null, label), i);
    };
    valuesBox.append(
      h('div', { class: 'grid2' }, vin('kcal', line.item ? 'Calories (kcal)' : 'Calories per portion'), vin('p', 'Protein (g)')),
      h('div', { class: 'grid2' }, vin('c', 'Carbs (g)'), vin('f', 'Fat (g)')),
      line.item && line.override ? h('button', { class: 'btn small soft', type: 'button', onclick: () => { line.override = null; draw(); onChange(true); } }, 'Reset to database estimate') : null);

    const meta = [];
    if (line.item) {
      meta.push(h('span', { class: 'tag est' }, line.item.custom ? 'my food' : 'est.'));
      if (line.fuzzy) meta.push(h('span', { class: 'tag' }, 'closest match'));
      if (line.matchedFrom) meta.push(h('span', { class: 'small muted' }, ` from “${line.matchedFrom}”`));
    } else if (line.source === 'ai') {
      meta.push(h('span', { class: 'tag ai' }, 'AI estimate · approximate'));
      if (line.aiConfidence) meta.push(h('span', { class: 'small muted' }, ` confidence: ${line.aiConfidence}`));
    } else meta.push(h('span', { class: 'tag est' }, 'your estimate'));

    wrap.replaceChildren(
      h('div', { class: 'top' },
        h('div', { class: 'grow' }, nameInput, h('div', { style: { marginTop: '4px' } }, meta)),
        h('div', { class: 'right' }, kcalEl), h('button', { class: 'rm', type: 'button', 'aria-label': 'Remove', onclick: onRemove }, '×')),
      line.needsPortion ? h('div', { class: 'small', style: { color: 'var(--blush-deep)', marginTop: '6px' } }, 'How much was it? Please choose a portion.') : null,
      h('div', { class: 'controls' }, controls),
      macroEl,
      line.item && !line.override ? h('button', { class: 'btn small soft', type: 'button', style: { marginTop: '8px' }, onclick: () => { line.override = { ...nutritionOf(line) }; draw(); } }, 'Edit values') : null,
      valuesBox);
  };
  draw();
  return wrap;
}

// ---------- main add sheet ----------
export async function openAddFood(ctx, { date, meal, tab, lines: initialLines } = {}) {
  const foods = await store.allFoods();
  savedFoodsCache = foods;
  const aiCfg = await ai.getConfig();
  const st = {
    date: date || ctx.state.date,
    meal: meal || (date === D.todayKey() || !date ? suggestMeal(D.timeNow()) : 'lunch'),
    tab: tab || 'describe',
    lines: initialLines || [],
    photoBlob: null, photoURL: null,
  };

  const review = h('div');
  const tabBody = h('div');
  const footer = h('div');
  const body = h('div', null,
    seg([{ value: 'describe', label: 'Describe' }, { value: 'search', label: 'Search' }, { value: 'photo', label: 'Photo' }, { value: 'saved', label: 'Saved' }, { value: 'manual', label: 'Manual' }], st.tab, (v) => { st.tab = v; drawTab(); }),
    tabBody,
    review);
  const s = sheet({ title: 'Log food & drink', body, footer, onClose: () => { if (st.photoURL) URL.revokeObjectURL(st.photoURL); } });

  function addLines(newLines) {
    st.lines.push(...newLines);
    drawReview();
    requestAnimationFrame(() => review.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }

  // ----- tabs
  function drawTab() {
    if (st.tab === 'describe') tabBody.replaceChildren(describeTab());
    if (st.tab === 'search') tabBody.replaceChildren(searchTab());
    if (st.tab === 'photo') tabBody.replaceChildren(photoTab());
    if (st.tab === 'saved') { tabBody.replaceChildren(h('p', { class: 'muted' }, 'Loading…')); savedTab().then((n) => tabBody.replaceChildren(n)); }
    if (st.tab === 'manual') tabBody.replaceChildren(manualTab());
  }

  function parseInto(text, source, extra = {}) {
    const res = parseFoodText(text, foods);
    const newLines = [];
    const unmatched = [];
    for (const r of res) {
      if (r.unmatched) { unmatched.push(r.guess || r.text); continue; }
      newLines.push(lineFromItem(r.item, { variant: r.variant, portion: r.portion, qty: r.qty, grams: r.grams, needsPortion: r.needsPortion, source, fuzzy: r.fuzzy, matchedFrom: r.text, ...extra }));
    }
    return { newLines, unmatched };
  }

  function unmatchedNote(unmatched, source) {
    if (!unmatched.length) return null;
    return h('div', { class: 'note warn' },
      h('b', null, 'Not found in the database: '), unmatched.map((u) => `“${u}”`).join(', '),
      h('div', { class: 'small', style: { margin: '6px 0' } }, 'I won’t guess values for these. Search for a similar food, or add it with your own estimate.'),
      h('div', { class: 'btnrow' }, unmatched.map((u) => h('button', { class: 'btn small soft', onclick: () => { addLines([manualLine({ name: u, source })]); } }, `Estimate “${u.slice(0, 18)}”`))));
  }

  function describeTab() {
    const ta = h('textarea', { class: 'input', placeholder: 'e.g. 2 pieces roti canai with dhal, teh tarik kurang manis', rows: 3, autocapitalize: 'off' });
    const msg = h('div');
    const go = () => {
      const text = ta.value.trim();
      if (!text) return;
      const { newLines, unmatched } = parseInto(text, 'text');
      msg.replaceChildren(unmatchedNote(unmatched, 'manual') || '');
      if (newLines.length) { addLines(newLines); ta.value = ''; }
    };
    ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go(); } });
    const aiBtn = aiCfg.endpoint ? h('button', {
      class: 'btn ghost', onclick: async () => {
        const text = ta.value.trim(); if (!text) return;
        aiBtn.disabled = true; aiBtn.textContent = 'Asking AI…';
        try {
          const r = await ai.estimateText(text);
          addLines(r.items.map((it) => manualLine({ name: it.name, portionLabel: it.portion, kcal: it.kcal, p: it.protein, c: it.carbs, f: it.fat, source: 'ai', aiConfidence: it.confidence })));
          msg.replaceChildren(r.notes ? h('div', { class: 'note info small' }, r.notes) : '');
        } catch (e) { msg.replaceChildren(h('div', { class: 'note warn' }, e.message)); }
        aiBtn.disabled = false; aiBtn.textContent = 'Estimate with AI instead';
      },
    }, 'Estimate with AI instead') : null;
    return h('div', { style: { marginTop: '14px' } },
      h('label', { class: 'field' }, h('span', null, 'What did you have?'), ta),
      h('div', { class: 'btnrow' }, h('button', { class: 'btn', onclick: go }, 'Find foods'), aiBtn),
      h('p', { class: 'help' }, 'Works offline using the built-in database. Separate items with commas. Include amounts like “half plate”, “2 pieces”, “1 glass” or “150 g”.'),
      msg);
  }

  function searchTab() {
    const q = h('input', { class: 'input', type: 'search', placeholder: 'Search foods, e.g. laksa, latte, kuih', autocapitalize: 'off', autocomplete: 'off' });
    const list = h('ul', { class: 'list' });
    const draw = () => {
      const results = searchFoods(q.value, foods, 40);
      list.replaceChildren(...results.map((item) => {
        const v = item.v[0];
        return h('li', { class: 'tap', onclick: () => addLines([lineFromItem(item, { source: 'search', needsPortion: portionsFor(item).filter((p) => !p.grams).length > 1 })]) },
          h('div', { class: 'grow' }, h('div', { class: 't' }, item.name), h('div', { class: 's' }, `${item.cat} · ${item.v.length > 1 ? item.v.length + ' types' : v.l}`)),
          h('div', { class: 'k' }, `${fmtInt(v.kcal)}`, h('span', { class: 'small muted' }, ' kcal')));
      }));
      if (!results.length) list.replaceChildren(h('li', null, h('div', { class: 'grow muted' }, 'No matches. Use the Manual tab to add your own estimate.')));
    };
    q.addEventListener('input', draw);
    draw();
    setTimeout(() => q.focus(), 300);
    return h('div', { style: { marginTop: '14px' } }, q, h('p', { class: 'help' }, 'Values are typical-serving estimates. Pick the portion and type after adding.'), list);
  }

  function photoTab() {
    const input = h('input', { type: 'file', accept: 'image/*', class: 'sr', id: 'photo-in' });
    const wrap = h('div', { style: { marginTop: '14px' } });
    const msg = h('div');
    input.addEventListener('change', async () => {
      const f = input.files && input.files[0];
      if (!f) return;
      try {
        st.photoBlob = await store.compressImage(f);
        if (st.photoURL) URL.revokeObjectURL(st.photoURL);
        st.photoURL = URL.createObjectURL(st.photoBlob);
        draw();
      } catch (e) { msg.replaceChildren(h('div', { class: 'note warn' }, e.message)); }
    });
    const draw = () => {
      const ta = h('textarea', { class: 'input', rows: 2, placeholder: 'What’s in the photo? e.g. nasi campur with fried fish and cabbage' });
      const parseBtn = h('button', {
        class: 'btn', onclick: () => {
          const text = ta.value.trim(); if (!text) return;
          const { newLines, unmatched } = parseInto(text, 'photo');
          msg.replaceChildren(unmatchedNote(unmatched, 'photo') || '');
          if (newLines.length) { addLines(newLines); ta.value = ''; }
        },
      }, 'Estimate from description');
      let aiSection;
      if (aiCfg.endpoint) {
        const aiBtn = h('button', {
          class: 'btn blush', onclick: async () => {
            aiBtn.disabled = true; aiBtn.textContent = 'Analysing photo…';
            try {
              const r = await ai.analyzePhoto(st.photoBlob, ta.value.trim());
              if (!r.items.length) msg.replaceChildren(h('div', { class: 'note info' }, 'The AI could not identify food in this photo. Please describe it instead.'));
              addLines(r.items.map((it) => manualLine({ name: it.name, portionLabel: it.portion, kcal: it.kcal, p: it.protein, c: it.carbs, f: it.fat, source: 'ai', aiConfidence: it.confidence })));
              if (r.notes) msg.replaceChildren(h('div', { class: 'note info small' }, r.notes));
            } catch (e) { msg.replaceChildren(h('div', { class: 'note warn' }, e.message)); }
            aiBtn.disabled = false; aiBtn.textContent = 'Identify with AI';
          },
        }, 'Identify with AI');
        aiSection = h('div', null, h('div', { class: 'btnrow', style: { marginTop: '10px' } }, aiBtn),
          h('p', { class: 'help' }, 'Sends this photo to your own AI proxy. Results are approximate. Please check and correct each item.'));
      } else {
        aiSection = h('div', { class: 'note info', style: { marginTop: '10px' } },
          h('b', null, 'AI photo recognition is not connected. '),
          'Your photo is saved with the meal, and you estimate it by describing it below, searching, or entering values manually. To enable recognition, see Profile → AI photo recognition.');
      }
      wrap.replaceChildren(
        st.photoURL
          ? h('div', null, h('img', { class: 'photo-preview', src: st.photoURL, alt: 'Meal photo' }),
            h('div', { class: 'btnrow', style: { marginTop: '8px' } }, h('label', { class: 'btn small soft', for: 'photo-in' }, 'Change photo')),
            aiSection,
            h('label', { class: 'field' }, h('span', null, 'Describe it (works offline)'), ta),
            h('div', { class: 'btnrow' }, parseBtn,
              h('button', { class: 'btn ghost', onclick: () => addLines([manualLine({ name: '', source: 'photo' })]) }, 'Enter values')),
            h('p', { class: 'help' }, 'All photo-based calories are approximate. The photo is attached to every item you add from this tab.'))
          : h('div', { class: 'center', style: { padding: '18px 0' } },
            h('label', { class: 'btn blush', for: 'photo-in', style: { width: '100%' } }, 'Take or choose a photo'),
            h('p', { class: 'help' }, 'On iPhone you can use the camera or pick from your Photo Library. Images are resized and stored only on this device.')),
        input, msg);
    };
    draw();
    return wrap;
  }

  async function savedTab() {
    const [favs, recent] = await Promise.all([store.favourites(), store.recentFoods(25)]);
    const favList = favs.length
      ? h('ul', { class: 'list' }, favs.map((f) => h('li', { class: 'tap' },
        h('div', { class: 'grow', onclick: () => addLines(f.items.map(lineFromSaved)) },
          h('div', { class: 't' }, '★ ', f.name), h('div', { class: 's' }, f.items.map((i) => i.name).join(', '))),
        h('div', { class: 'k' }, fmtInt(f.items.reduce((s, i) => s + (i.kcal || 0), 0))),
        h('button', {
          class: 'iconbtn', 'aria-label': 'Delete favourite', onclick: async (e) => {
            e.stopPropagation();
            if (await confirmSheet({ title: 'Delete favourite?', message: `Remove “${f.name}” from favourites? Diary entries are not affected.`, confirm: 'Delete', danger: true })) {
              await store.deleteFavourite(f.id); drawTab();
            }
          },
        }, '×'))))
      : h('p', { class: 'muted small' }, 'No favourites yet. In the Food diary, use “Save as favourite” on any meal.');
    const recentList = recent.length
      ? h('ul', { class: 'list' }, recent.map((e) => h('li', { class: 'tap', onclick: () => addLines([lineFromSaved(e)]) },
        h('div', { class: 'grow' }, h('div', { class: 't' }, e.name), h('div', { class: 's' }, [e.variantLabel, e.portionLabel].filter(Boolean).join(' · '))),
        h('div', { class: 'k' }, fmtInt(e.kcal)))))
      : h('p', { class: 'muted small' }, 'Foods you log will appear here for quick re-adding.');
    return h('div', { style: { marginTop: '14px' } }, h('h3', null, 'Favourite meals'), favList, h('h3', { style: { marginTop: '16px' } }, 'Recent'), recentList);
  }

  function manualTab() {
    const name = h('input', { class: 'input', placeholder: 'e.g. Homemade sambal tumis ikan' });
    const portion = h('input', { class: 'input', placeholder: 'e.g. 1 bowl', value: '1 serving' });
    const n = (ph) => h('input', { class: 'input', type: 'number', inputmode: 'decimal', placeholder: ph });
    const kcal = n('kcal'); const p = n('g'); const c = n('g'); const f = n('g');
    const saveCustom = h('input', { type: 'checkbox' });
    const fromLabel = h('input', { type: 'checkbox' });
    const msg = h('div');
    return h('div', { style: { marginTop: '14px' } },
      h('label', { class: 'field' }, h('span', null, 'Food or drink name'), name),
      h('label', { class: 'field' }, h('span', null, 'Portion'), portion),
      h('div', { class: 'grid2' }, h('label', { class: 'field' }, h('span', null, 'Calories (kcal)'), kcal), h('label', { class: 'field' }, h('span', null, 'Protein (g)'), p)),
      h('div', { class: 'grid2' }, h('label', { class: 'field' }, h('span', null, 'Carbs (g)'), c), h('label', { class: 'field' }, h('span', null, 'Fat (g)'), f)),
      h('label', { class: 'check' }, fromLabel, h('span', null, 'Values are from a nutrition label (not an estimate)')),
      h('label', { class: 'check' }, saveCustom, h('span', null, 'Also save to “My foods” for next time')),
      msg,
      h('button', {
        class: 'btn block', onclick: async () => {
          if (!name.value.trim() || num(kcal) == null) { msg.replaceChildren(h('div', { class: 'note warn' }, 'Please enter a name and calories.')); return; }
          const vals = { name: name.value.trim(), portionLabel: portion.value.trim() || '1 serving', kcal: num(kcal), p: num(p) ?? 0, c: num(c) ?? 0, f: num(f) ?? 0, estimate: !fromLabel.checked };
          if (saveCustom.checked) {
            await put('customFoods', { id: 'my-' + uid(), name: vals.name, servingLabel: vals.portionLabel, kcal: vals.kcal, p: vals.p, c: vals.c, f: vals.f, estimate: vals.estimate, createdAt: Date.now() });
            store.invalidateFoods();
            toast('Saved to My foods');
          }
          addLines([manualLine({ ...vals, source: 'manual' })]);
          [name, kcal, p, c, f].forEach((i) => { i.value = ''; });
          msg.replaceChildren();
        },
      }, 'Add to list'));
  }

  // ----- review & save
  function drawReview() {
    if (!st.lines.length) { review.replaceChildren(); footer.replaceChildren(h('p', { class: 'small muted center', style: { margin: '4px 0' } }, 'Add items above, then review and confirm.')); return; }
    const mealSel = h('select', { class: 'input', 'aria-label': 'Meal' }, MEALS.map((m) => h('option', { value: m.k, selected: m.k === st.meal }, m.l)));
    mealSel.addEventListener('change', () => { st.meal = mealSel.value; });
    const dateIn = h('input', { class: 'input', type: 'date', value: st.date, max: D.todayKey() });
    dateIn.addEventListener('change', () => { if (D.isValidKey(dateIn.value)) st.date = dateIn.value; });
    review.replaceChildren(
      h('div', { class: 'divider' }),
      h('h3', null, `Review (${st.lines.length})`),
      h('p', { class: 'small muted' }, 'Check names, portions and values before saving. All values are estimates.'),
      ...st.lines.map((line) => lineCard(line, (structural) => { if (structural) drawFooter(); else drawFooter(); }, () => { st.lines = st.lines.filter((l) => l !== line); drawReview(); })),
      h('div', { class: 'grid2' }, h('label', { class: 'field' }, h('span', null, 'Meal'), mealSel), h('label', { class: 'field' }, h('span', null, 'Date'), dateIn)));
    drawFooter();
  }
  function drawFooter() {
    if (!st.lines.length) return;
    const total = st.lines.reduce((s, l) => s + nutritionOf(l).kcal, 0);
    const blocked = st.lines.some((l) => l.needsPortion || (!l.item && (l.override?.kcal == null || !String(l.name).trim())));
    footer.replaceChildren(
      blocked ? h('p', { class: 'small center', style: { color: 'var(--blush-deep)', margin: '0 0 8px' } }, 'Choose portions (and fill in calories for your own estimates) to continue.') : null,
      h('button', { class: 'btn block blush', disabled: blocked, onclick: save }, `Add ${st.lines.length} item${st.lines.length > 1 ? 's' : ''} · ${fmtInt(total)} kcal`));
  }
  async function save() {
    // A photo taken in this session belongs to the meal being logged, so attach it to every item.
    const photoId = st.photoBlob ? await store.savePhoto(st.photoBlob) : null;
    const entries = st.lines.map((l) => ({ id: uid(), createdAt: Date.now(), ...entryFromLine(l, { date: st.date, meal: st.meal, photoId }) }));
    await putMany('food', entries);
    s.close();
    toast(`Added ${entries.length} item${entries.length > 1 ? 's' : ''}`);
    if (st.date !== ctx.state.date) ctx.setDate(st.date); else ctx.render();
  }

  drawTab();
  drawReview();
  return s;
}

function lineFromSaved(e) {
  const foods = savedFoodsCache;
  const item = e.foodId && foods ? foods.find((f) => f.id === e.foodId) : null;
  if (item) {
    const l = lineFromItem(item, { name: e.name, variant: e.variant, portion: e.portion, qty: e.qty, grams: e.grams, source: e.source === 'ai' ? 'ai' : 'favourite' });
    if (e.overridden) l.override = { kcal: e.kcal, p: e.p, c: e.c, f: e.f };
    return l;
  }
  const mv = e.manualValues;
  if (mv && mv.kcal != null) {
    const l = manualLine({ name: e.name, portionLabel: e.portionLabel, kcal: mv.kcal, p: mv.p, c: mv.c, f: mv.f, source: e.source, estimate: e.estimate });
    l.qty = e.qty || 1;
    return l;
  }
  return manualLine({ name: e.name, portionLabel: e.portionLabel, kcal: e.kcal, p: e.p, c: e.c, f: e.f, source: e.source || 'manual', estimate: e.estimate });
}
let savedFoodsCache = null;
store.allFoods().then((f) => { savedFoodsCache = f; });
export async function primeFoods() { savedFoodsCache = await store.allFoods(); }

// ---------- edit existing entry ----------
export async function openEditFood(ctx, entry) {
  await primeFoods();
  const line = lineFromSaved(entry);
  line.needsPortion = false;
  let meal = entry.meal;
  let date = entry.date;
  const photoURL = entry.photoId ? await store.getPhotoURL(entry.photoId) : null;
  const totalEl = h('span');
  const body = h('div', null,
    photoURL ? h('img', { class: 'photo-preview', src: photoURL, alt: 'Meal photo', style: { marginBottom: '10px' } }) : null,
    photoURL ? h('p', { class: 'help' }, 'Photo-based values are approximate.') : null,
    lineCard(line, () => { totalEl.textContent = `${fmtInt(nutritionOf(line).kcal)} kcal`; }, () => remove()),
    h('div', { class: 'grid2' },
      h('label', { class: 'field' }, h('span', null, 'Meal'), (() => { const s = h('select', { class: 'input' }, MEALS.map((m) => h('option', { value: m.k, selected: m.k === meal }, m.l))); s.addEventListener('change', () => { meal = s.value; }); return s; })()),
      h('label', { class: 'field' }, h('span', null, 'Date'), (() => { const i = h('input', { class: 'input', type: 'date', value: date, max: D.todayKey() }); i.addEventListener('change', () => { if (D.isValidKey(i.value)) date = i.value; }); return i; })())),
    h('div', { class: 'btnrow', style: { marginTop: '6px' } },
      h('button', {
        class: 'btn soft small', onclick: async () => {
          const copy = { ...entry, id: uid(), createdAt: Date.now(), date: D.todayKey() };
          await put('food', copy);
          toast('Copied to today'); s.close(); ctx.render();
        },
      }, 'Copy to today'),
      h('button', { class: 'btn ghost small', onclick: () => remove() }, 'Delete')));
  totalEl.textContent = `${fmtInt(nutritionOf(line).kcal)} kcal`;
  const s = sheet({
    title: 'Edit entry', body,
    footer: h('button', {
      class: 'btn block', onclick: async () => {
        const upd = { ...entry, ...entryFromLine(line, { date, meal, photoId: entry.photoId }), id: entry.id, createdAt: entry.createdAt };
        if (!upd.name) { toast('Please enter a name'); return; }
        await store.updateFood(upd);
        s.close(); toast('Saved'); ctx.render();
      },
    }, 'Save changes · ', totalEl),
    onClose: () => { if (photoURL) URL.revokeObjectURL(photoURL); },
  });
  async function remove() {
    if (await confirmSheet({ title: 'Delete entry?', message: `Delete “${entry.name}” (${fmtInt(entry.kcal)} kcal)?`, confirm: 'Delete', danger: true })) {
      await store.deleteFood(entry);
      s.close();
      toast('Entry deleted', { label: 'Undo', fn: async () => { await put('food', entry); ctx.render(); } });
      ctx.render();
    }
  }
}
