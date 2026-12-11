// Lightweight SVG charts (no library).
import { svg, h } from './ui.js';
import { addDays, diffDays, fmtShort } from './dates.js';
import { rollingAverage } from './calc.js';

/**
 * Weight chart: daily points, 7-day average line, goal line and milestone guides.
 * Tap/drag to inspect.
 */
export function weightChart(weights, { goal, milestones = [], from, to }) {
  const W = 340, H = 210, padL = 34, padR = 12, padT = 14, padB = 24;
  const pts = weights.filter((w) => w.date >= from && w.date <= to);
  const wrap = h('div');
  if (!pts.length) {
    wrap.appendChild(h('div', { class: 'empty-state' }, h('div', { class: 'art' }, '∿'), h('p', null, 'No weigh-ins in this period yet.')));
    return wrap;
  }
  const span = Math.max(1, diffDays(from, to));
  const avgPts = [];
  for (let k = from; k <= to; k = addDays(k, 1)) {
    if (!pts.some((p) => p.date <= k)) continue;
    const a = rollingAverage(weights, k, addDays, 7);
    if (a != null) avgPts.push({ date: k, kg: a });
  }
  const vals = [...pts.map((p) => p.kg), ...avgPts.map((p) => p.kg)];
  const relevantMilestones = milestones.filter((m) => m >= Math.min(...vals) - 3 && m <= Math.max(...vals) + 3);
  if (goal != null && goal >= Math.min(...vals) - 3) vals.push(goal);
  relevantMilestones.forEach((m) => vals.push(m));
  let min = Math.floor(Math.min(...vals) - 0.5);
  let max = Math.ceil(Math.max(...vals) + 0.5);
  if (max - min < 4) { const mid = (max + min) / 2; min = Math.floor(mid - 2); max = Math.ceil(mid + 2); }
  const x = (k) => padL + (diffDays(from, k) / span) * (W - padL - padR);
  const y = (kg) => padT + ((max - kg) / (max - min)) * (H - padT - padB);

  const g = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': 'Weight chart' });
  // grid
  const step = (max - min) > 12 ? 4 : (max - min) > 6 ? 2 : 1;
  for (let v = Math.ceil(min / step) * step; v <= max; v += step) {
    g.appendChild(svg('line', { x1: padL, x2: W - padR, y1: y(v), y2: y(v), stroke: '#EEE4DA', 'stroke-width': 1 }));
    g.appendChild(svg('text', { x: padL - 6, y: y(v) + 3, 'text-anchor': 'end' }, String(v)));
  }
  // milestones
  for (const m of relevantMilestones) {
    if (m < min || m > max) continue;
    g.appendChild(svg('line', { x1: padL, x2: W - padR, y1: y(m), y2: y(m), stroke: '#B7C5AB', 'stroke-width': 1, 'stroke-dasharray': '2 4' }));
    g.appendChild(svg('text', { x: W - padR, y: y(m) - 3, 'text-anchor': 'end', fill: '#6D8460' }, `${m} kg`));
  }
  if (goal != null && goal >= min && goal <= max) {
    g.appendChild(svg('line', { x1: padL, x2: W - padR, y1: y(goal), y2: y(goal), stroke: '#C4847D', 'stroke-width': 1.2, 'stroke-dasharray': '5 4' }));
    g.appendChild(svg('text', { x: padL + 4, y: y(goal) - 4, fill: '#C4847D' }, `Goal ${goal} kg`));
  }
  // x labels
  const labelCount = 4;
  for (let i = 0; i <= labelCount; i++) {
    const k = addDays(from, Math.round((span * i) / labelCount));
    g.appendChild(svg('text', { x: x(k), y: H - 6, 'text-anchor': i === 0 ? 'start' : i === labelCount ? 'end' : 'middle' }, fmtShort(k)));
  }
  // avg line
  if (avgPts.length > 1) {
    const d = avgPts.map((p, i) => `${i ? 'L' : 'M'}${x(p.date).toFixed(1)},${y(p.kg).toFixed(1)}`).join(' ');
    g.appendChild(svg('path', { d, fill: 'none', stroke: '#7F685C', 'stroke-width': 2.2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
  }
  // points
  for (const p of pts) {
    g.appendChild(svg('circle', { cx: x(p.date), cy: y(p.kg), r: 3.6, fill: '#E0AFA9', stroke: '#fff', 'stroke-width': 1.2 }));
  }
  // interaction
  const cursor = svg('line', { y1: padT, y2: H - padB, stroke: '#A1907F', 'stroke-width': 1, opacity: 0 });
  const tipG = svg('g', { opacity: 0 });
  const tipBg = svg('rect', { rx: 8, class: 'tip-bg', height: 34, width: 118 });
  const tip1 = svg('text', { class: 'tip-tx', x: 8, y: 14 });
  const tip2 = svg('text', { class: 'tip-tx', x: 8, y: 27, opacity: 0.85 });
  tipG.append(tipBg, tip1, tip2);
  g.append(cursor, tipG);
  const show = (evt) => {
    const rect = g.getBoundingClientRect();
    const cx = ((evt.touches ? evt.touches[0].clientX : evt.clientX) - rect.left) * (W / rect.width);
    let best = null;
    for (const p of pts) { const d = Math.abs(x(p.date) - cx); if (!best || d < best.d) best = { d, p }; }
    if (!best) return;
    const p = best.p;
    const avg = rollingAverage(weights, p.date, addDays, 7);
    cursor.setAttribute('x1', x(p.date)); cursor.setAttribute('x2', x(p.date)); cursor.setAttribute('opacity', 0.5);
    tip1.textContent = `${fmtShort(p.date)} · ${p.kg.toFixed(1)} kg`;
    tip2.textContent = `7-day avg ${avg.toFixed(1)} kg`;
    const tx = Math.min(Math.max(x(p.date) - 59, padL), W - padR - 118);
    tipG.setAttribute('transform', `translate(${tx},${padT})`);
    tipG.setAttribute('opacity', 1);
  };
  g.addEventListener('pointerdown', show);
  g.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') show(e); });
  g.addEventListener('pointerleave', () => { tipG.setAttribute('opacity', 0); cursor.setAttribute('opacity', 0); });
  wrap.appendChild(g);
  wrap.appendChild(h('div', { class: 'legend' },
    h('span', null, h('i', { style: { background: '#E0AFA9', borderRadius: '50%' } }), 'Weigh-ins'),
    h('span', null, h('i', { style: { background: '#7F685C', height: '3px', verticalAlign: '3px' } }), '7-day average'),
    h('span', null, h('i', { style: { background: '#C4847D', height: '2px', verticalAlign: '3px' } }), 'Goal')));
  return wrap;
}

/** Simple bar chart with an optional target line. bars: [{label, value, sub?, highlight?}] */
export function barChart(bars, { target, color = '#E0AFA9', metColor = '#94A886', unit = '', metWhen = 'gte', height = 170 } = {}) {
  const W = 340, H = height, padL = 34, padR = 8, padT = 12, padB = 22;
  const maxV = Math.max(target || 0, ...bars.map((b) => b.value || 0), 1) * 1.1;
  const bw = (W - padL - padR) / bars.length;
  const y = (v) => padT + (1 - v / maxV) * (H - padT - padB);
  const g = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img' });
  const ticks = 3;
  for (let i = 0; i <= ticks; i++) {
    const v = (maxV / 1.1) * (i / ticks);
    g.appendChild(svg('line', { x1: padL, x2: W - padR, y1: y(v), y2: y(v), stroke: '#EEE4DA' }));
    g.appendChild(svg('text', { x: padL - 5, y: y(v) + 3, 'text-anchor': 'end' }, v >= 1000 ? `${(v / 1000).toFixed(v >= 10000 ? 0 : 1)}k` : String(Math.round(v))));
  }
  bars.forEach((b, i) => {
    const v = b.value || 0;
    const met = target != null && v > 0 && (metWhen === 'gte' ? v >= target : v <= target);
    const bx = padL + i * bw + bw * 0.18;
    const bwid = bw * 0.64;
    if (v > 0) {
      g.appendChild(svg('rect', { x: bx, y: y(v), width: bwid, height: Math.max(2, H - padB - y(v)), rx: Math.min(6, bwid / 3), fill: b.color || (met ? metColor : color), opacity: b.dim ? 0.45 : 1 }));
    }
    g.appendChild(svg('text', { x: bx + bwid / 2, y: H - 7, 'text-anchor': 'middle', 'font-weight': b.highlight ? '700' : '400', fill: b.highlight ? '#5E4A40' : undefined }, b.label));
    const t = svg('title'); t.textContent = `${b.full || b.label}: ${Math.round(v).toLocaleString()} ${unit}`; g.lastChild.appendChild(t);
  });
  if (target) {
    g.appendChild(svg('line', { x1: padL, x2: W - padR, y1: y(target), y2: y(target), stroke: '#7F685C', 'stroke-dasharray': '4 4', 'stroke-width': 1.2 }));
  }
  return g;
}
