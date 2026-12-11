// Tiny DOM helpers — no framework.

// Make replaceChildren ignore null/false/undefined (used for conditional children throughout).
if (typeof Element !== 'undefined' && !Element.prototype.__mbPatched) {
  const orig = Element.prototype.replaceChildren;
  Element.prototype.replaceChildren = function (...kids) {
    return orig.apply(this, kids.flat().filter((k) => k != null && k !== false && k !== ''));
  };
  Element.prototype.__mbPatched = true;
}

export function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'value') el.value = v;
      else if (k === 'checked') el.checked = !!v;
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, v);
    }
  }
  append(el, children);
  return el;
}
function append(el, children) {
  for (const c of children) {
    if (c == null || c === false) continue;
    if (Array.isArray(c)) append(el, c);
    else if (c instanceof Node) el.appendChild(c);
    else el.appendChild(document.createTextNode(String(c)));
  }
}

export function svg(tag, attrs = {}, ...children) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, v);
  for (const c of children.flat()) if (c != null) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  return el;
}

const ICONS = {
  home: '<path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
  food: '<path d="M7 3v8m-2.5-8v5a2.5 2.5 0 0 0 5 0V3M7 11v10M16.5 21V3c-2 1.2-3 3.6-3 7v3h3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
  activity: '<path d="M8.5 20.5c-1.5 0-2.5-1.1-2.5-2.6 0-1.8 1.3-3 2.8-2.7 1.3.3 1.9 1.6 1.7 2.9-.2 1.4-1 2.4-2 2.4zM15.5 13.5c-1.2 0-2-1-2-2.3 0-1.6 1-3 2.3-2.9 1.3.1 2 1.4 1.8 2.9-.2 1.3-1 2.3-2.1 2.3zM7 12.5c-.4-1.8.2-3.4 1.4-3.6s2.1 1 2.3 2.6M16 7c-.3-1.6.4-3 1.5-3.2 1.1-.1 1.9 1 2 2.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  progress: '<path d="M4 19h16M6 16l4-5 3.5 3L19 7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="19" cy="7" r="1.4" fill="currentColor"/>',
  profile: '<circle cx="12" cy="8.5" r="3.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  left: '<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  right: '<path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  close: '<path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  calendar: '<rect x="4" y="5.5" width="16" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  camera: '<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2h6l1.5 2h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="13" r="3.5" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  star: '<path d="m12 4 2.4 5 5.4.6-4 3.7 1.1 5.3L12 16l-4.9 2.6 1.1-5.3-4-3.7 5.4-.6z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
  more: '<circle cx="6" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="18" cy="12" r="1.6" fill="currentColor"/>',
};
export function icon(name) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('aria-hidden', 'true');
  s.innerHTML = ICONS[name] || '';
  return s;
}

// ---------- Sheet (bottom modal) ----------
let openSheets = [];
export function sheet({ title, body, footer, onClose }) {
  const scrim = h('div', { class: 'scrim' });
  const closeBtn = h('button', { class: 'iconbtn', 'aria-label': 'Close' }, icon('close'));
  const bodyEl = h('div', { class: 'sheet-b' }, body);
  const footEl = footer ? h('div', { class: 'sheet-f' }, footer) : null;
  const el = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
    h('div', { class: 'grab' }),
    h('div', { class: 'sheet-h' }, h('h2', null, title), closeBtn),
    bodyEl, footEl);
  document.body.append(scrim, el);
  document.body.style.overflow = 'hidden';
  requestAnimationFrame(() => { scrim.classList.add('show'); el.classList.add('show'); });
  let closed = false;
  const api = {
    el, body: bodyEl, footer: footEl,
    close() {
      if (closed) return;
      closed = true;
      scrim.classList.remove('show'); el.classList.remove('show');
      openSheets = openSheets.filter((s) => s !== api);
      if (!openSheets.length) document.body.style.overflow = '';
      setTimeout(() => { scrim.remove(); el.remove(); }, 260);
      onClose && onClose();
    },
    setBody(node) { bodyEl.replaceChildren(node); },
    setFooter(node) { if (footEl) footEl.replaceChildren(node); },
  };
  scrim.addEventListener('click', api.close);
  closeBtn.addEventListener('click', api.close);
  openSheets.push(api);
  return api;
}
export function closeAllSheets() { [...openSheets].forEach((s) => s.close()); }

export function confirmSheet({ title, message, confirm = 'Confirm', danger = false, cancel = 'Cancel' }) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (v) => { if (!done) { done = true; resolve(v); s.close(); } };
    const s = sheet({
      title,
      body: h('div', null, typeof message === 'string' ? h('p', { class: 'mid' }, message) : message),
      footer: h('div', { class: 'btnrow' },
        h('button', { class: 'btn ghost', onclick: () => finish(false) }, cancel),
        h('button', { class: 'btn ' + (danger ? 'danger' : ''), onclick: () => finish(true) }, confirm)),
      onClose: () => { if (!done) { done = true; resolve(false); } },
    });
  });
}

// ---------- Toast ----------
let toastEl = null;
let toastTimer = null;
export function toast(msg, action) {
  if (!toastEl) { toastEl = h('div', { class: 'toast', role: 'status', 'aria-live': 'polite' }); document.body.appendChild(toastEl); }
  toastEl.replaceChildren(msg);
  if (action) toastEl.appendChild(h('button', { onclick: () => { action.fn(); toastEl.classList.remove('show'); } }, action.label));
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), action ? 5000 : 2400);
}

// ---------- Formatting ----------
export const fmtInt = (n) => (n == null || isNaN(n) ? '–' : Math.round(n).toLocaleString('en-MY'));
export const fmt1 = (n) => (n == null || isNaN(n) ? '–' : (Math.round(n * 10) / 10).toLocaleString('en-MY', { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
export const fmtKg = (n) => (n == null || isNaN(n) ? '–' : `${fmt1(n)} kg`);
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const pct = (a, b) => (b > 0 ? clamp((a / b) * 100, 0, 100) : 0);

export function ring({ value, max, size = 150, stroke = 12, color = 'var(--blush-mid)', track = 'var(--beige)', over = 'var(--amber)' }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const frac = max > 0 ? Math.min(value / max, 1) : 0;
  const isOver = max > 0 && value > max;
  const s = svg('svg', { viewBox: `0 0 ${size} ${size}`, role: 'img', 'aria-label': `${Math.round(frac * 100)}%` },
    svg('circle', { cx: size / 2, cy: size / 2, r, fill: 'none', stroke: track, 'stroke-width': stroke }),
    frac <= 0 ? null : svg('circle', {
      cx: size / 2, cy: size / 2, r, fill: 'none', stroke: isOver ? over : color, 'stroke-width': stroke,
      'stroke-linecap': 'round', 'stroke-dasharray': `${c * frac} ${c}`,
    }));
  return s;
}

export function pbar(percent, cls = '') {
  return h('div', { class: 'pbar ' + cls, role: 'progressbar', 'aria-valuenow': Math.round(percent), 'aria-valuemin': 0, 'aria-valuemax': 100 },
    h('i', { style: { width: `${clamp(percent, 0, 100)}%` } }));
}

export function field(label, input, help) {
  return h('label', { class: 'field' }, h('span', null, label), input, help ? h('div', { class: 'help' }, help) : null);
}
export function unitInput(attrs, unit) {
  return h('div', { class: 'unit-input' }, h('input', { class: 'input', ...attrs }), h('span', { class: 'u' }, unit));
}
export function seg(options, value, onChange) {
  const wrap = h('div', { class: 'seg', role: 'tablist' });
  for (const o of options) {
    const b = h('button', { type: 'button', class: o.value === value ? 'on' : '', role: 'tab', 'aria-selected': o.value === value ? 'true' : 'false' }, o.label);
    b.addEventListener('click', () => {
      wrap.querySelectorAll('button').forEach((x) => { x.classList.remove('on'); x.setAttribute('aria-selected', 'false'); });
      b.classList.add('on'); b.setAttribute('aria-selected', 'true');
      onChange(o.value);
    });
    wrap.appendChild(b);
  }
  return wrap;
}

/** Read a number from an input; returns null for empty/invalid. */
export function num(el) {
  const v = String(el.value).replace(',', '.').trim();
  if (v === '') return null;
  const n = Number(v);
  return isFinite(n) ? n : null;
}

export function download(filename, content, type) {
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const file = new File([blob], filename, { type: blob.type || type });
  // Prefer the iOS share sheet ("Save to Files") when available
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    return navigator.share({ files: [file], title: filename }).catch((e) => {
      if (e && e.name === 'AbortError') return;
      anchorDownload(filename, blob);
    });
  }
  anchorDownload(filename, blob);
  return Promise.resolve();
}
function anchorDownload(filename, blob) {
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: filename });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** Share/save several files at once (one share sheet on iOS), falling back to individual downloads. */
export async function downloadMany(list) {
  const files = list.map(({ name, content, type }) => new File([content], name, { type }));
  if (navigator.canShare && navigator.canShare({ files })) {
    try { await navigator.share({ files }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
  }
  for (const f of files) anchorDownload(f.name, f);
}
