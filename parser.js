// Offline natural-language food parser.
// "2 pieces roti canai with dhal" -> [{item: roti canai, qty 2, portion piece}, {item: dhal, needsPortion}]

import { portionsFor } from './foods.js';

const NUM_WORDS = {
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  half: 0.5, quarter: 0.25, couple: 2, few: 3, satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, setengah: 0.5, separuh: 0.5,
  double: 2,
};

// Unit vocabulary — these words are stripped before matching food names.
const UNIT_WORDS = [
  'plates', 'plate', 'pieces', 'piece', 'pcs', 'pc', 'bowls', 'bowl', 'cups', 'cup', 'glasses', 'glass', 'servings', 'serving',
  'slices', 'slice', 'sticks', 'stick', 'skewers', 'skewer', 'tablespoons', 'tablespoon', 'tbsp', 'teaspoons', 'teaspoon', 'tsp',
  'scoops', 'scoop', 'cans', 'can', 'bottles', 'bottle', 'packets', 'packet', 'pack', 'bungkus', 'mugs', 'mug', 'handfuls', 'handful',
  'portion', 'portions', 'ladle', 'side', 'pot', 'tub', 'bar', 'bars', 'squares', 'square', 'roll', 'rolls', 'set', 'order', 'fillet', 'breast',
  'ketul', 'keping', 'biji', 'pinggan', 'mangkuk', 'gelas', 'cawan', 'cucuk', 'senduk', 'seed', 'seeds', 'ulas', 'wedge', 'drumstick', 'thigh', 'wing',
  'small', 'medium', 'regular', 'large', 'big', 'tall', 'grande', 'venti', 'kecil', 'besar', 'whole', 'jug',
];
const FILLER = ['of', 'with', 'and', 'some', 'my', 'the', 'had', 'ate', 'drank', 'i', 'just', 'about', 'around', 'approx', 'roughly', 'dengan', 'dan', 'x'];

const SIZE_WORDS = new Set(['small', 'medium', 'regular', 'large', 'big', 'tall', 'grande', 'venti', 'kecil', 'besar', 'whole', 'double']);

export function normalize(s) {
  return ' ' + String(s)
    .toLowerCase()
    .replace(/½/g, ' half ').replace(/¼/g, ' quarter ').replace(/¾/g, ' 0.75 ')
    .replace(/[’']/g, '\'')
    .replace(/[\n\r]+/g, ' , ')
    .replace(/(\d)\s*x\b/g, '$1 ')            // "2x" -> "2"
    .replace(/(\d)(g|gm|grams?|ml)\b/g, '$1 $2')  // "150g" -> "150 g"
    .replace(/[^a-z0-9.\/&+,;\-' ]+/g, ' ')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim() + ' ';
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Build alias index once per food list.
function buildIndex(foods) {
  const entries = [];
  for (const item of foods) {
    const aliases = new Set([...(item.al || []), item.name.toLowerCase()]);
    for (const raw of aliases) {
      const [text, variant] = raw.split('|');
      const norm = normalize(text).trim();
      if (!norm) continue;
      entries.push({ text: norm, variant: variant || null, item, re: new RegExp(`(^| )${esc(norm)}(?= |$)`, 'g') });
    }
  }
  entries.sort((a, b) => b.text.length - a.text.length);
  return entries;
}

let cache = { foods: null, index: null, andAliases: [] };
function indexFor(foods) {
  if (cache.foods !== foods) {
    const index = buildIndex(foods);
    cache = { foods, index, andAliases: index.filter((e) => / and | & /.test(` ${e.text} `)).map((e) => e.text) };
  }
  return cache;
}

function lev(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 99;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return dp[a.length][b.length];
}

function parseNumberToken(tok) {
  if (/^\d+(\.\d+)?$/.test(tok)) return parseFloat(tok);
  if (/^\d+\/\d+$/.test(tok)) { const [a, b] = tok.split('/').map(Number); return b ? a / b : null; }
  if (tok in NUM_WORDS) return NUM_WORDS[tok];
  return null;
}

/** Split free text into segments (one per food mention group). */
export function splitSegments(text, foods) {
  const { andAliases } = indexFor(foods);
  let s = normalize(text);
  // protect names that contain "and"/"&" (e.g. "fish and chips")
  const protectedMap = [];
  andAliases.forEach((a, i) => {
    const token = ` __p${i}__ `;
    if (s.includes(` ${a} `)) { s = s.split(` ${a} `).join(token); protectedMap.push([token.trim(), a]); }
  });
  let parts = s.split(/,|;|\+| and | & | dan | then | also /);
  parts = parts.map((p) => {
    for (const [tok, a] of protectedMap) p = p.split(tok).join(a);
    return p.trim();
  }).filter(Boolean);
  return parts;
}

function chooseVariantByKeywords(item, segText, exclude = '') {
  const seg = ` ${segText} `;
  let best = null;
  let bestLen = 0;
  for (const v of item.v) {
    for (const kw of v.kw || []) {
      const k = normalize(kw).trim();
      if (!k || (exclude && exclude.includes(k))) continue;
      if (new RegExp(`(^| )${esc(k)}(?= |$)`).test(seg) && k.length > bestLen) { best = v.k; bestLen = k.length; }
    }
  }
  return best;
}

/**
 * Parse free text into candidate food lines.
 * Returns [{ text, item?, variant, portion, qty, grams, needsPortion, matched, unmatched? }]
 */
export function parseFoodText(text, foods) {
  const { index } = indexFor(foods);
  const out = [];
  for (const seg of splitSegments(text, foods)) {
    out.push(...parseSegment(seg, index));
  }
  return out;
}

function parseSegment(seg, index) {
  const s = ` ${seg} `;
  // 1) find alias matches, longest first, non-overlapping
  const taken = new Array(s.length).fill(false);
  const matches = [];
  for (const e of index) {
    e.re.lastIndex = 0;
    let m;
    while ((m = e.re.exec(s))) {
      const start = m.index + m[1].length;
      const end = start + e.text.length;
      let free = true;
      for (let i = start; i < end; i++) if (taken[i]) { free = false; break; }
      if (free) {
        for (let i = start; i < end; i++) taken[i] = true;
        matches.push({ start, end, entry: e });
      }
    }
  }
  matches.sort((a, b) => a.start - b.start);

  // 2) merge: a later match whose text is a variant keyword of an earlier item becomes that variant
  const kept = [];
  for (const m of matches) {
    const prev = kept[kept.length - 1];
    if (prev && prev.entry.item.id !== m.entry.item.id) {
      const kwHit = prev.entry.item.v.find((v) => (v.kw || []).some((k) => normalize(k).trim() === m.entry.text));
      if (kwHit && !prev.variantFromAlias) { prev.variant = kwHit.k; prev.mergedText = m.entry.text; continue; }
    }
    kept.push({ ...m, variant: m.entry.variant, variantFromAlias: !!m.entry.variant });
  }

  // 3) quantities & units: tokens outside matched spans
  let rest = '';
  for (let i = 0; i < s.length; i++) rest += taken[i] ? ' ' : s[i];
  const tokens = rest.trim().split(/\s+/).filter(Boolean);

  let qty = null;
  let grams = null;
  let unit = null;
  let size = null;
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    const next = tokens[i + 1];
    if ((next === 'g' || next === 'gm' || next === 'gram' || next === 'grams' || next === 'ml') && /^\d+(\.\d+)?$/.test(t)) {
      grams = parseFloat(t); i++; continue;
    }
    const n = parseNumberToken(t);
    if (n != null && qty == null && !(t === 'a' && qty != null)) {
      // "half a plate": half then "a" -> keep 0.5
      qty = n;
      if (t === 'half' && (next === 'a' || next === 'an')) i++;
      continue;
    }
    if (n != null && qty != null && (t === 'a' || t === 'an')) continue;
    if (UNIT_WORDS.includes(t)) {
      if (SIZE_WORDS.has(t)) size = size || t; else unit = unit || t;
    }
  }
  // two-word units like "half plate" handled by qty=0.5 + unit plate

  const leftoverWords = tokens.filter((t) => parseNumberToken(t) == null && !UNIT_WORDS.includes(t) && !FILLER.includes(t) && !['g', 'gm', 'gram', 'grams', 'ml'].includes(t));

  if (!kept.length) {
    // fuzzy fallback for small typos on the whole leftover phrase
    const phrase = leftoverWords.join(' ');
    if (phrase.length >= 4) {
      let best = null;
      for (const e of index) {
        if (e.text.length < 4) continue;
        const d = lev(phrase, e.text);
        const allowed = e.text.length >= 9 ? 2 : 1;
        if (d <= allowed && (!best || d < best.d)) best = { d, e };
      }
      if (best) {
        return [buildLine(seg, best.e.item, best.e.variant, qty, unit, size, grams, true, seg)];
      }
    }
    return [{ text: seg, unmatched: true, guess: phrase || seg }];
  }

  // If words are left over next to a match, a longer alias may fit better with a small typo
  // (e.g. "nasi lemk" should be nasi lemak, not plain rice).
  if (kept.length === 1 && leftoverWords.length) {
    const phrase = seg.split(' ').filter((w) => parseNumberToken(w) == null && !UNIT_WORDS.includes(w) && !FILLER.includes(w)).join(' ');
    let best = null;
    for (const e of index) {
      if (e.text.length <= kept[0].entry.text.length || e.text.length < 6) continue;
      const d = lev(phrase, e.text);
      const allowed = e.text.length >= 9 ? 2 : 1;
      if (d <= allowed && (!best || d < best.d)) best = { d, e };
    }
    if (best) return [buildLine(seg, best.e.item, best.e.variant, qty, unit, size, grams, true, best.e.text)];
  }

  const lines = [];
  kept.forEach((m, i) => {
    const item = m.entry.item;
    let variant = m.variant || chooseVariantByKeywords(item, seg, m.entry.text);
    const isFirst = i === 0;
    lines.push(buildLine(seg, item, variant, isFirst ? qty : null, isFirst ? unit : null, isFirst ? size : null, isFirst ? grams : null, false, m.entry.text));
  });

  // leftover words that look like a food we couldn't identify
  const meaningful = leftoverWords.filter((w) => w.length > 2 && !lines.some((l) => (l.item.v || []).some((v) => (v.kw || []).some((k) => normalize(k).includes(` ${w} `)))));
  if (meaningful.length >= 2) {
    lines.push({ text: meaningful.join(' '), unmatched: true, guess: meaningful.join(' ') });
  }
  return lines;
}

function buildLine(seg, item, variantKey, qty, unit, size, grams, fuzzy, matchedText) {
  const portions = portionsFor(item);
  const realPortions = portions.filter((p) => !p.grams);
  let portion = null;
  let needsPortion = false;

  if (grams && item.g) {
    portion = portions.find((p) => p.grams);
  } else {
    const want = [unit, size].filter(Boolean);
    for (const w of want) {
      portion = realPortions.find((p) => (p.u || []).includes(w));
      if (portion) break;
    }
    if (!portion) {
      // default to standard (m = 1) or first
      portion = realPortions.find((p) => p.m === 1) || realPortions[0];
      if (realPortions.length > 1 && !unit && !size) needsPortion = true;
      if (unit && !realPortions.some((p) => (p.u || []).includes(unit))) needsPortion = true;
    }
  }
  const variant = item.v.find((v) => v.k === variantKey) || item.v[0];
  return {
    text: seg,
    matched: matchedText,
    item,
    variant: variant.k,
    portion: portion.k,
    qty: qty != null ? qty : 1,
    grams: grams || null,
    needsPortion,
    fuzzy,
  };
}

/** Nutrition for a resolved line. */
export function lineNutrition(item, variantKey, portionKey, qty, grams) {
  const v = item.v.find((x) => x.k === variantKey) || item.v[0];
  const portions = portionsFor(item);
  const p = portions.find((x) => x.k === portionKey) || portions[0];
  let mult;
  if (p.grams) mult = item.g ? (Number(grams) || 0) / item.g : 0;
  else mult = (p.m || 1) * (Number(qty) || 0);
  const r = (x) => Math.round(x * 10) / 10;
  return { kcal: Math.round(v.kcal * mult), p: r(v.p * mult), c: r(v.c * mult), f: r(v.f * mult), mult };
}

/** Plain search for the database browser. */
export function searchFoods(query, foods, limit = 30) {
  const q = normalize(query).trim();
  if (!q) return foods.slice(0, limit);
  const words = q.split(' ');
  const scored = [];
  for (const item of foods) {
    const hay = [item.name.toLowerCase(), ...(item.al || []).map((a) => a.split('|')[0]), ...item.v.map((v) => v.l.toLowerCase())].join(' · ');
    let score = 0;
    if (item.name.toLowerCase().startsWith(q)) score += 50;
    if (hay.includes(q)) score += 30;
    for (const w of words) if (hay.includes(w)) score += 5;
    if (score > 0) scored.push({ item, score });
  }
  scored.sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name));
  return scored.slice(0, limit).map((s) => s.item);
}
