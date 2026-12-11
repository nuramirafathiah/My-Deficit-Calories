import { h, fmtInt, fmt1 } from '../ui.js';
import { ACTIVITY_LEVELS } from '../calc.js';

export function sexEquationExplainer() {
  return h('div', { class: 'note info' },
    h('b', null, 'Why I’m asking: '),
    'The Mifflin-St Jeor equation estimates your resting energy use (BMR) from weight, height and age, then adds a constant that differs by sex: +5 in the male equation and −161 in the female equation. That’s a gap of about 166 kcal a day, so I won’t guess it. Choose the one that best matches your physiology. If you’re unsure, for example because of hormone therapy, a doctor or dietitian can advise. You can change this later.');
}

export function planSummary(plan, profile) {
  const lvl = ACTIVITY_LEVELS[profile.activity] || ACTIVITY_LEVELS.sedentary;
  const s = profile.sexEquation === 'male' ? '+ 5' : '− 161';
  return h('div', { class: 'card blush' },
    h('div', { class: 'eyebrow' }, 'Daily calorie budget'),
    h('div', { style: { display: 'flex', alignItems: 'baseline', gap: '8px' } },
      h('h1', { style: { fontSize: '40px' } }, fmtInt(plan.target)),
      h('span', { class: 'mid' }, 'kcal / day'), plan.manual ? h('span', { class: 'tag' }, 'set manually') : h('span', { class: 'tag est' }, 'estimate')),
    h('div', { class: 'divider' }),
    h('div', { class: 'kv' }, h('span', null, 'BMR (at rest)'), h('b', null, `${fmtInt(plan.bmr)} kcal`)),
    h('div', { class: 'kv' }, h('span', null, `TDEE (× ${plan.factor}, ${lvl.label.toLowerCase()})`), h('b', null, `${fmtInt(plan.tdee)} kcal`)),
    plan.manual
      ? h('div', { class: 'kv' }, h('span', null, 'Difference from TDEE'), h('b', null, `${fmtInt(plan.actualDeficit)} kcal`))
      : h('div', { class: 'kv' }, h('span', null, `Planned deficit (${plan.pace} kg/week)`), h('b', null, `− ${fmtInt(plan.deficit)} kcal`)),
    h('div', { class: 'kv' }, h('span', null, 'Implied pace'), h('b', null, `${fmt1(Math.max(0, plan.impliedKgPerWeek))} kg / week`)),
    plan.flags.map((f) => h('div', { class: 'note ' + (f.level === 'warn' ? 'warn' : 'info') }, f.text)),
    h('details', { class: 'explain' },
      h('summary', null, 'How this is calculated'),
      h('div', { class: 'formula' },
        `BMR = 10 × ${profile.calcWeightKg ?? profile.startWeightKg} kg + 6.25 × ${profile.heightCm} cm − 5 × ${profile.age} ${s}\n    = ${fmtInt(plan.bmr)} kcal\n` +
        `TDEE = BMR × ${plan.factor} = ${fmtInt(plan.tdee)} kcal\n` +
        (plan.manual ? `Target = ${fmtInt(plan.target)} kcal (your manual setting)` : `Deficit = ${plan.pace} kg × 7,700 kcal ÷ 7 = ${fmtInt(plan.deficit)} kcal\nTarget = TDEE − deficit = ${fmtInt(plan.target)} kcal`)),
      h('p', { class: 'small mid', style: { marginTop: '10px' } },
        'BMR is the estimated energy you use at complete rest. TDEE is your estimated total daily use including normal daily movement. Your calorie budget is what you plan to eat. All three are population-based estimates and can be off by 10% or more for any individual. Your weekly average weight trend over several weeks is the best guide to whether the budget suits you.'),
      h('p', { class: 'small mid' }, 'Logged walks and exercise are shown separately and are not added to your food budget.')));
}

export function estTag(e) {
  if (e.source === 'ai') return h('span', { class: 'tag ai' }, 'AI est.');
  if (e.estimate === false) return h('span', { class: 'tag measured' }, 'label');
  return h('span', { class: 'tag est' }, 'est.');
}

/** Gentle, non-judgemental status line for the calorie budget. */
export function budgetMessage(consumed, target) {
  if (!target) return '';
  const rem = target - consumed;
  if (consumed === 0) return 'Nothing logged yet today. Log meals whenever suits you.';
  if (rem > target * 0.5) return 'Plenty of room left today. Regular meals help keep energy steady.';
  if (rem >= 0) return 'You’re within your planned range.';
  if (rem > -200) return 'Slightly over plan today, which is completely normal. One day doesn’t define a week.';
  return 'Above plan today. That’s okay: weekly averages matter far more than any single day.';
}
