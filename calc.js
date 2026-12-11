// Energy, activity and trend calculations. All outputs are ESTIMATES.

export const KCAL_PER_KG = 7700; // common planning approximation for body-fat energy

export const ACTIVITY_LEVELS = {
  sedentary: { factor: 1.2, label: 'Mostly sedentary', hint: 'Desk-based day, little planned exercise' },
  light: { factor: 1.375, label: 'Lightly active', hint: 'Light exercise or lots of walking 1–3 days/week' },
  moderate: { factor: 1.55, label: 'Moderately active', hint: 'Moderate exercise 3–5 days/week' },
  active: { factor: 1.725, label: 'Very active', hint: 'Hard exercise 6–7 days/week or physical job' },
};

export const PACES = [
  { kgPerWeek: 0.25, label: 'Gentle', hint: '≈0.25 kg/week' },
  { kgPerWeek: 0.35, label: 'Steady', hint: '≈0.35 kg/week' },
  { kgPerWeek: 0.5, label: 'Upper end', hint: '≈0.5 kg/week' },
];

/**
 * Mifflin-St Jeor (1990):
 *   10 × weight(kg) + 6.25 × height(cm) − 5 × age(y) + s
 *   s = +5 (male equation) or −161 (female equation)
 */
export function bmr({ kg, cm, age, sexEquation }) {
  if (!(kg > 0 && cm > 0 && age > 0)) return null;
  if (sexEquation !== 'female' && sexEquation !== 'male') return null;
  const s = sexEquation === 'male' ? 5 : -161;
  return 10 * kg + 6.25 * cm - 5 * age + s;
}

export function tdee(bmrValue, activity) {
  const lvl = ACTIVITY_LEVELS[activity] || ACTIVITY_LEVELS.sedentary;
  return bmrValue * lvl.factor;
}

export const dailyDeficitFor = (kgPerWeek) => (kgPerWeek * KCAL_PER_KG) / 7;

/**
 * Build the full energy plan from a profile.
 * profile: { age, heightCm, calcWeightKg, sexEquation, activity, paceKgPerWeek, manualTarget? }
 */
export function energyPlan(profile) {
  const b = bmr({ kg: profile.calcWeightKg, cm: profile.heightCm, age: profile.age, sexEquation: profile.sexEquation });
  if (b == null) return { ready: false };
  const t = tdee(b, profile.activity);
  const pace = profile.paceKgPerWeek || 0.25;
  const deficit = dailyDeficitFor(pace);
  const suggested = t - deficit;
  const useManual = profile.manualTarget && profile.manualTarget > 0;
  const target = useManual ? profile.manualTarget : suggested;
  const actualDeficit = t - target;
  const flags = [];
  if (target < b && target >= b * 0.95) {
    flags.push({
      level: 'info',
      text: `Your budget (${Math.round(target)} kcal) is about the same as your estimated BMR (${Math.round(b)} kcal), the energy your body uses at complete rest. That’s common for a shorter, mostly sedentary person and is still a modest deficit. If you often feel tired, unwell or very hungry, a slower pace or advice from a doctor or dietitian may suit you better.`,
    });
  } else if (target < b) {
    flags.push({
      level: 'warn',
      text: `This target (${Math.round(target)} kcal) is below your estimated BMR (${Math.round(b)} kcal) — the energy your body uses at complete rest. That may be more restrictive than you need. A slower pace, or guidance from a doctor or dietitian, is worth considering.`,
    });
  }
  if (actualDeficit > 0.25 * t) {
    flags.push({
      level: 'warn',
      text: `This is a deficit of about ${Math.round((actualDeficit / t) * 100)}% below your estimated maintenance. Large deficits are harder to sustain and may not be suitable for everyone. Consider professional guidance before using it.`,
    });
  }
  if (actualDeficit < 0) {
    flags.push({ level: 'info', text: 'This target is above your estimated maintenance, so it would not create a deficit.' });
  }
  const impliedKgPerWeek = (actualDeficit * 7) / KCAL_PER_KG;
  return {
    ready: true,
    bmr: b,
    tdee: t,
    factor: (ACTIVITY_LEVELS[profile.activity] || ACTIVITY_LEVELS.sedentary).factor,
    pace,
    deficit,
    suggested,
    target: Math.round(target),
    manual: !!useManual,
    actualDeficit,
    impliedKgPerWeek,
    flags,
  };
}

/** Rough weeks to goal at a given weekly pace (planning only). */
export function weeksToGoal(currentKg, goalKg, kgPerWeek) {
  if (!(kgPerWeek > 0) || currentKg <= goalKg) return 0;
  return Math.ceil((currentKg - goalKg) / kgPerWeek);
}

// ---------- Activity ----------

/** Average stride estimate from height (≈0.414 × height for walking). */
export const strideMetres = (heightCm) => (heightCm * 0.414) / 100;

// Compendium of Physical Activities walking METs by speed (km/h)
const WALK_METS = [[2.7, 2.3], [3.2, 2.8], [4.0, 3.0], [4.8, 3.5], [5.6, 4.3], [6.4, 5.0]];
export function walkingMET(kmh) {
  if (kmh <= WALK_METS[0][0]) return WALK_METS[0][1];
  for (let i = 1; i < WALK_METS.length; i++) {
    const [s1, m1] = WALK_METS[i - 1];
    const [s2, m2] = WALK_METS[i];
    if (kmh <= s2) return m1 + ((kmh - s1) / (s2 - s1)) * (m2 - m1);
  }
  return WALK_METS[WALK_METS.length - 1][1];
}

/**
 * Walking estimate from steps. Uses entered distance/minutes when given.
 * Returns NET calories (above resting), shown separately from the food budget.
 */
export function walkEstimate({ steps, kg, heightCm, distanceKm, minutes, cadence = 100 }) {
  steps = Number(steps) || 0;
  const km = distanceKm > 0 ? distanceKm : (steps * strideMetres(heightCm)) / 1000;
  const mins = minutes > 0 ? minutes : steps / cadence;
  if (!(km > 0) || !(mins > 0)) return { km: 0, minutes: 0, kcal: 0, distanceEstimated: !(distanceKm > 0), minutesEstimated: !(minutes > 0) };
  const kmh = km / (mins / 60);
  const met = walkingMET(kmh);
  const kcal = (met - 1) * kg * (mins / 60);
  return { km, minutes: mins, kcal, met, distanceEstimated: !(distanceKm > 0), minutesEstimated: !(minutes > 0) };
}

export const EXERCISES = {
  walking: { label: 'Walking', mets: { light: 2.8, moderate: 3.5, vigorous: 4.3 } },
  swimming: { label: 'Swimming', mets: { light: 5.0, moderate: 6.0, vigorous: 8.3 } },
  cycling: { label: 'Cycling', mets: { light: 4.0, moderate: 6.8, vigorous: 8.0 } },
  pilates: { label: 'Pilates', mets: { light: 2.8, moderate: 3.0, vigorous: 3.8 } },
  strength: { label: 'Strength training', mets: { light: 3.5, moderate: 5.0, vigorous: 6.0 } },
  yoga: { label: 'Yoga', mets: { light: 2.3, moderate: 2.5, vigorous: 4.0 } },
  home: { label: 'Home workout', mets: { light: 3.8, moderate: 5.0, vigorous: 8.0 } },
  tennis: { label: 'Tennis', mets: { light: 5.0, moderate: 7.3, vigorous: 8.0 } },
  dancing: { label: 'Dancing', mets: { light: 3.5, moderate: 5.0, vigorous: 7.3 } },
  hiking: { label: 'Hiking', mets: { light: 5.3, moderate: 6.0, vigorous: 7.8 } },
  badminton: { label: 'Badminton', mets: { light: 4.5, moderate: 5.5, vigorous: 7.0 } },
  stretching: { label: 'Stretching', mets: { light: 2.3, moderate: 2.3, vigorous: 2.8 } },
  other: { label: 'Other', mets: { light: 3.0, moderate: 4.5, vigorous: 6.5 } },
};

/** Net exercise calories: (MET − 1) × kg × hours. */
export function exerciseKcal(type, intensity, minutes, kg) {
  const ex = EXERCISES[type] || EXERCISES.other;
  const met = ex.mets[intensity || 'moderate'] || ex.mets.moderate;
  if (!(minutes > 0 && kg > 0)) return 0;
  return (met - 1) * kg * (minutes / 60);
}

// ---------- Weight trend ----------

/** Average of entries dated within the 7 days ending at `key` (inclusive). */
export function rollingAverage(weights, key, addDays, days = 7) {
  const from = addDays(key, -(days - 1));
  const pts = weights.filter((w) => w.date >= from && w.date <= key);
  if (!pts.length) return null;
  return pts.reduce((s, w) => s + w.kg, 0) / pts.length;
}

/** Group weights into Monday-based weeks with averages. */
export function weeklyAverages(weights, startOfWeek) {
  const map = new Map();
  for (const w of weights) {
    const wk = startOfWeek(w.date);
    if (!map.has(wk)) map.set(wk, []);
    map.get(wk).push(w.kg);
  }
  return [...map.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([week, arr]) => ({ week, avg: arr.reduce((s, x) => s + x, 0) / arr.length, n: arr.length }));
}

export function monthlyAverages(weights) {
  const map = new Map();
  for (const w of weights) {
    const m = w.date.slice(0, 7);
    if (!map.has(m)) map.set(m, []);
    map.get(m).push(w.kg);
  }
  return [...map.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([month, arr]) => ({ month, avg: arr.reduce((s, x) => s + x, 0) / arr.length, n: arr.length }));
}

/** Whether the 7-day average has moved enough (≥ threshold kg) from the weight used in the plan. */
export function shouldRecalculate(avg7, calcWeightKg, threshold = 1) {
  if (avg7 == null || !calcWeightKg) return false;
  return Math.abs(avg7 - calcWeightKg) >= threshold;
}

/**
 * Low-intake check over logged days. Days with no entries are ignored
 * (unlogged ≠ not eaten). Flags when most recent logged days sit well under target or under BMR.
 */
export function lowIntakeCheck(dailyTotals, target, bmrValue) {
  const logged = dailyTotals.filter((d) => d.kcal > 0);
  if (logged.length < 4 || !target) return null;
  const veryLow = logged.filter((d) => d.kcal < Math.min(target * 0.8, bmrValue || Infinity));
  if (veryLow.length >= 4 && veryLow.length / logged.length >= 0.6) {
    const avg = logged.reduce((s, d) => s + d.kcal, 0) / logged.length;
    return { days: veryLow.length, of: logged.length, avg };
  }
  return null;
}

export const round1 = (x) => Math.round(x * 10) / 10;
