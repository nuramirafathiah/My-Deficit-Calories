// Domain layer on top of IndexedDB.
import * as db from './db.js';
import { FOODS } from './foods.js';
import { addDays, rangeKeys, todayKey } from './dates.js';

export const DEFAULT_PROFILE = {
  name: '',
  age: 27,
  heightCm: 151,
  startWeightKg: 70,
  startDate: null,
  goalWeightKg: 55,
  activity: 'sedentary',
  sexEquation: null,          // 'female' | 'male' — must be chosen by the user
  paceKgPerWeek: 0.25,
  manualTarget: null,
  calcWeightKg: 70,           // weight used for the current energy plan
  calcDate: null,
  stepGoal: 5000,
  cadence: 100,               // steps per minute for duration estimate
  strideCm: null,             // optional override
  waterGoalMl: 2000,
  dietary: 'Halal',
  cycleEnabled: false,
  timeZone: 'Asia/Kuala_Lumpur',
  onboarded: false,
};

export async function getProfile() {
  const p = await db.getKV('profile');
  return { ...DEFAULT_PROFILE, ...(p || {}) };
}
export async function saveProfile(p) {
  await db.setKV('profile', p);
  return p;
}

// ---------- Foods ----------
export async function customFoodsAsItems() {
  const list = await db.all('customFoods');
  return list.map(customToItem);
}
export function customToItem(c) {
  return {
    id: c.id,
    name: c.name,
    cat: 'My foods',
    al: [c.name.toLowerCase(), ...(c.aliases || [])],
    v: [{ k: 'std', l: c.servingLabel || '1 serving', kcal: c.kcal, p: c.p || 0, c: c.c || 0, f: c.f || 0, kw: [] }],
    ps: [{ k: 'serving', l: c.servingLabel || '1 serving', m: 1, u: ['serving', 'servings', 'portion', 'piece', 'pieces', 'plate', 'bowl', 'cup', 'glass'] }],
    g: c.grams || null,
    unit: c.unit || 'g',
    est: c.estimate !== false,
    custom: true,
  };
}
let foodsCache = null;
export async function allFoods() {
  if (!foodsCache) foodsCache = [...(await customFoodsAsItems()), ...FOODS];
  return foodsCache;
}
export function invalidateFoods() { foodsCache = null; }
export async function findFood(id) {
  return (await allFoods()).find((f) => f.id === id) || null;
}

// ---------- Food entries ----------
export const foodForDay = (date) => db.byIndex('food', 'date', date);
export async function addFood(entry) {
  const e = { id: db.uid(), createdAt: Date.now(), ...entry };
  await db.put('food', e);
  return e;
}
export const updateFood = (e) => db.put('food', { ...e, updatedAt: Date.now() });
// Photos are kept when an entry is deleted (so "Undo" can restore it); unused photos
// are cleaned up later by cleanupPhotos().
export const deleteFood = (e) => db.del('food', e.id);
export async function cleanupPhotos(minAgeMs = 10 * 60 * 1000) {
  const [photos, food] = await Promise.all([db.all('photos'), db.all('food')]);
  const used = new Set(food.map((f) => f.photoId).filter(Boolean));
  let n = 0;
  for (const p of photos) {
    if (!used.has(p.id) && Date.now() - (p.createdAt || 0) > minAgeMs) { await db.del('photos', p.id); n++; }
  }
  return n;
}

export function totals(entries) {
  const t = { kcal: 0, p: 0, c: 0, f: 0, byMeal: {} };
  for (const e of entries) {
    t.kcal += e.kcal || 0; t.p += e.p || 0; t.c += e.c || 0; t.f += e.f || 0;
    t.byMeal[e.meal] = (t.byMeal[e.meal] || 0) + (e.kcal || 0);
  }
  return t;
}
export async function foodRange(from, to) {
  return db.range('food', 'date', from, to);
}
/** Map date -> totals for every date in range (zeros for empty days). */
export async function dailyTotals(from, to) {
  const all = await foodRange(from, to);
  const map = {};
  for (const k of rangeKeys(from, to)) map[k] = { date: k, entries: [] };
  for (const e of all) if (map[e.date]) map[e.date].entries.push(e);
  return Object.values(map).map((d) => ({ date: d.date, count: d.entries.length, ...totals(d.entries) }));
}

// ---------- Photos ----------
export async function savePhoto(blob) {
  const id = db.uid();
  await db.put('photos', { id, blob, createdAt: Date.now() });
  return id;
}
export async function getPhotoURL(id) {
  if (!id) return null;
  const r = await db.get('photos', id);
  return r && r.blob ? URL.createObjectURL(r.blob) : null;
}
export async function getPhotoBlob(id) {
  const r = await db.get('photos', id);
  return r ? r.blob : null;
}

/** Resize & compress an image file to keep storage small (max 1024 px, JPEG). */
export function compressImage(file, maxDim = 1024, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.round(img.naturalWidth * scale);
      const hgt = Math.round(img.naturalHeight * scale);
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = hgt;
      canvas.getContext('2d').drawImage(img, 0, 0, w, hgt);
      URL.revokeObjectURL(url);
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not process image'))), 'image/jpeg', quality);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('This image format could not be read. Try a JPEG or PNG, or set the iPhone camera to "Most Compatible".')); };
    img.src = url;
  });
}

// ---------- Favourites ----------
export const favourites = () => db.all('favourites');
export async function saveFavourite(name, entries) {
  const items = entries.map(({ name: n, foodId, variant, portion, qty, grams, kcal, p, c, f, source, estimate, portionLabel, variantLabel }) =>
    ({ name: n, foodId, variant, portion, qty, grams, kcal, p, c, f, source, estimate, portionLabel, variantLabel }));
  const fav = { id: db.uid(), name, items, createdAt: Date.now() };
  await db.put('favourites', fav);
  return fav;
}
export const deleteFavourite = (id) => db.del('favourites', id);

/** Recent distinct foods (by name) for quick re-add. */
export async function recentFoods(limit = 20) {
  const all = await db.all('food');
  all.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  const seen = new Set();
  const out = [];
  for (const e of all) {
    const key = `${e.name}|${e.portionLabel || ''}|${e.qty || ''}`;
    if (seen.has(key)) continue;
    seen.add(key); out.push(e);
    if (out.length >= limit) break;
  }
  return out;
}
export async function frequentFoods(from, to, limit = 5) {
  const all = await foodRange(from, to);
  const counts = new Map();
  for (const e of all) {
    const k = e.name;
    counts.set(k, (counts.get(k) || 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit);
}

// ---------- Steps ----------
export const getSteps = (date) => db.get('steps', date);
export async function setSteps(date, data) {
  const rec = { date, ...data, updatedAt: Date.now() };
  await db.put('steps', rec);
  return rec;
}
export const deleteSteps = (date) => db.del('steps', date);
export const stepsRange = (from, to) => db.range('steps', null, from, to);

// ---------- Water ----------
export const waterForDay = (date) => db.byIndex('water', 'date', date);
export async function addWater(date, ml) {
  const rec = { id: db.uid(), date, ml, createdAt: Date.now() };
  await db.put('water', rec);
  return rec;
}
export const deleteWater = (id) => db.del('water', id);
export const waterRange = (from, to) => db.range('water', 'date', from, to);

// ---------- Exercise ----------
export const exerciseForDay = (date) => db.byIndex('exercise', 'date', date);
export async function saveExercise(rec) {
  const r = { id: rec.id || db.uid(), createdAt: rec.createdAt || Date.now(), ...rec };
  await db.put('exercise', r);
  return r;
}
export const deleteExercise = (id) => db.del('exercise', id);
export const exerciseRange = (from, to) => db.range('exercise', 'date', from, to);

// ---------- Weights ----------
export async function weights() {
  const all = await db.all('weights');
  return all.sort((a, b) => a.date.localeCompare(b.date) || (a.createdAt || 0) - (b.createdAt || 0));
}
export async function saveWeight(rec) {
  const r = { id: rec.id || db.uid(), createdAt: rec.createdAt || Date.now(), ...rec };
  await db.put('weights', r);
  return r;
}
export const deleteWeight = (id) => db.del('weights', id);
export async function latestWeight() {
  const w = await weights();
  return w.length ? w[w.length - 1] : null;
}

// ---------- Cycle (sensitive) ----------
export async function cycles() {
  const all = await db.all('cycles');
  return all.sort((a, b) => a.start.localeCompare(b.start));
}
export async function saveCycle(rec) {
  const r = { id: rec.id || db.uid(), ...rec };
  await db.put('cycles', r);
  return r;
}
export const deleteCycle = (id) => db.del('cycles', id);
export const getCycleDay = (date) => db.get('cycleDays', date);
export const saveCycleDay = (rec) => db.put('cycleDays', rec);
export const cycleDays = () => db.all('cycleDays');
export async function deleteAllCycleData() {
  await db.clear('cycles');
  await db.clear('cycleDays');
}

// ---------- Backup / restore ----------
const blobToDataURL = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
const dataURLToBlob = async (url) => (await fetch(url)).blob();

export async function exportAll({ includePhotos = true, includeCycle = false } = {}) {
  const data = { app: 'my-balance', version: 1, exportedAt: new Date().toISOString(), stores: {} };
  for (const name of Object.keys(db.STORES)) {
    if (!includeCycle && (name === 'cycles' || name === 'cycleDays')) continue;
    if (name === 'photos') {
      if (!includePhotos) continue;
      const photos = await db.all('photos');
      data.stores.photos = await Promise.all(photos.map(async (p) => ({ id: p.id, createdAt: p.createdAt, dataURL: await blobToDataURL(p.blob) })));
      continue;
    }
    data.stores[name] = await db.all(name);
  }
  return data;
}

export function validateBackup(data) {
  if (!data || data.app !== 'my-balance' || !data.stores || typeof data.stores !== 'object') {
    throw new Error('This file is not a My Balance backup.');
  }
  for (const name of Object.keys(data.stores)) {
    if (!db.STORES[name]) throw new Error(`Unknown section "${name}" in backup.`);
    if (!Array.isArray(data.stores[name])) throw new Error(`Section "${name}" is malformed.`);
  }
  return true;
}

/** Replace all data with the backup's contents (sections not in the backup are left as they are). */
export async function importAll(data) {
  validateBackup(data);
  for (const [name, rows] of Object.entries(data.stores)) {
    await db.clear(name);
    if (name === 'photos') {
      const photos = [];
      for (const p of rows) photos.push({ id: p.id, createdAt: p.createdAt, blob: await dataURLToBlob(p.dataURL) });
      await db.putMany('photos', photos);
    } else {
      await db.putMany(name, rows);
    }
  }
  invalidateFoods();
}

function csvEscape(v) {
  if (v == null) return '';
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
export function toCSV(rows, columns) {
  return [columns.join(','), ...rows.map((r) => columns.map((c) => csvEscape(r[c])).join(','))].join('\n');
}

export async function csvExports() {
  const food = (await db.all('food')).sort((a, b) => a.date.localeCompare(b.date) || (a.createdAt || 0) - (b.createdAt || 0));
  const weightsList = await weights();
  const steps = (await db.all('steps')).sort((a, b) => a.date.localeCompare(b.date));
  const water = (await db.all('water')).sort((a, b) => a.date.localeCompare(b.date));
  const ex = (await db.all('exercise')).sort((a, b) => a.date.localeCompare(b.date));
  return {
    'food-diary.csv': toCSV(food.map((e) => ({ ...e, estimate: e.estimate ? 'estimate' : 'entered' })), ['date', 'meal', 'name', 'variantLabel', 'portionLabel', 'qty', 'grams', 'kcal', 'p', 'c', 'f', 'source', 'estimate', 'note']),
    'weights.csv': toCSV(weightsList, ['date', 'kg', 'note']),
    'steps.csv': toCSV(steps, ['date', 'steps', 'distanceKm', 'minutes', 'source']),
    'water.csv': toCSV(water, ['date', 'ml']),
    'exercise.csv': toCSV(ex, ['date', 'type', 'minutes', 'intensity', 'kcal', 'note']),
  };
}

export async function deleteAllData() {
  await db.deleteEverything();
  invalidateFoods();
}

// ---------- Range helpers for reports ----------
export async function periodData(from, to) {
  const [days, steps, water, ex, w] = await Promise.all([
    dailyTotals(from, to), stepsRange(from, to), waterRange(from, to), exerciseRange(from, to), weights(),
  ]);
  const waterByDay = {};
  for (const r of water) waterByDay[r.date] = (waterByDay[r.date] || 0) + r.ml;
  return { days, steps, waterByDay, exercise: ex, weights: w };
}

export { todayKey, addDays };
