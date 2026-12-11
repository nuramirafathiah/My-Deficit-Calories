import { h, field, unitInput, num, toast } from '../ui.js';
import * as store from '../store.js';
import * as D from '../dates.js';
import { energyPlan, ACTIVITY_LEVELS, PACES, weeksToGoal } from '../calc.js';
import { planSummary, sexEquationExplainer } from './shared.js';

export async function renderOnboarding(ctx) {
  const p = { ...ctx.state.profile };
  let step = 0;
  let recordWeighIn = true;
  const root = h('div', { class: 'onb' });

  const steps = [
    () => h('div', null,
      h('div', { class: 'eyebrow' }, 'Welcome'),
      h('h1', null, 'My Balance'),
      h('p', { class: 'mid', style: { fontSize: '18px', marginTop: '10px' } }, 'A calm, private journal for steady progress: food, water, steps and weight, all in one place.'),
      h('div', { class: 'card flat' },
        h('h3', null, 'Your data stays on this phone'),
        h('p', { class: 'mid small', style: { marginTop: '6px' } }, 'Everything is stored locally in this browser’s database. There are no accounts and no tracking. Nothing is sent anywhere unless you set up the optional AI photo service later. Make regular backups from Profile → Your data.')),
      h('div', { class: 'card flat' },
        h('h3', null, 'Estimates, not prescriptions'),
        h('p', { class: 'mid small', style: { marginTop: '6px' } }, 'Calorie needs, food values and activity burn are estimates. This app is a personal wellness tracker, not a medical device. Please talk to a doctor or dietitian for personal medical advice.'))),

    () => {
      const age = unitInput({ type: 'number', inputmode: 'numeric', value: p.age, min: 14, max: 100 }, 'years');
      const ht = unitInput({ type: 'number', inputmode: 'decimal', value: p.heightCm, step: '0.1' }, 'cm');
      const wt = unitInput({ type: 'number', inputmode: 'decimal', value: p.startWeightKg, step: '0.1' }, 'kg');
      const goal = unitInput({ type: 'number', inputmode: 'decimal', value: p.goalWeightKg, step: '0.1' }, 'kg');
      const name = h('input', { class: 'input', value: p.name, placeholder: 'Optional', autocomplete: 'given-name' });
      const bind = (wrap, key, fn = num) => wrap.querySelector('input').addEventListener('input', (e) => { p[key] = fn(e.target); });
      bind(age, 'age'); bind(ht, 'heightCm'); bind(wt, 'startWeightKg'); bind(goal, 'goalWeightKg');
      name.addEventListener('input', () => { p.name = name.value.trim(); });
      return h('div', null,
        h('h1', null, 'About you'),
        h('p', { class: 'mid' }, 'Prefilled from your brief. Change anything that isn’t right.'),
        field('Name', name),
        h('div', { class: 'grid2' }, field('Age', age), field('Height', ht)),
        h('div', { class: 'grid2' }, field('Current weight', wt), field('Goal weight', goal)));
    },

    () => {
      const choice = (val, title, sub) => h('button', {
        type: 'button', class: 'card', style: { width: '100%', textAlign: 'left', cursor: 'pointer', border: p.sexEquation === val ? '2px solid var(--blush-deep)' : '2px solid transparent' },
        onclick: () => { p.sexEquation = val; draw(); },
      }, h('h3', null, title), h('div', { class: 'small mid' }, sub));
      const act = h('select', { class: 'input' }, Object.entries(ACTIVITY_LEVELS).map(([k, v]) => h('option', { value: k, selected: p.activity === k }, `${v.label}: ${v.hint}`)));
      act.addEventListener('change', () => { p.activity = act.value; });
      return h('div', null,
        h('h1', null, 'Energy estimate'),
        h('p', { class: 'mid' }, 'One more detail I need before calculating anything.'),
        sexEquationExplainer(),
        choice('female', 'Female equation (−161)', 'Mifflin-St Jeor constant for female physiology'),
        choice('male', 'Male equation (+5)', 'Mifflin-St Jeor constant for male physiology'),
        field('Activity level (excluding planned exercise)', act, 'Your brief says mostly sedentary. Walking you log is tracked separately and is not added back to your food budget.'));
    },

    () => {
      const plan = energyPlan({ ...p, calcWeightKg: p.startWeightKg });
      const paces = h('div', { class: 'chips' }, PACES.map((x) => h('button', {
        type: 'button', class: 'chip' + (p.paceKgPerWeek === x.kgPerWeek ? ' on' : ''),
        onclick: () => { p.paceKgPerWeek = x.kgPerWeek; draw(); },
      }, `${x.label} · ${x.hint}`)));
      const steps = unitInput({ type: 'number', inputmode: 'numeric', value: p.stepGoal, step: 500 }, 'steps');
      steps.querySelector('input').addEventListener('input', (e) => { p.stepGoal = num(e.target) || 5000; });
      const water = unitInput({ type: 'number', inputmode: 'numeric', value: p.waterGoalMl, step: 250 }, 'ml');
      water.querySelector('input').addEventListener('input', (e) => { p.waterGoalMl = num(e.target) || 2000; });
      const weeks = weeksToGoal(p.startWeightKg, p.goalWeightKg, p.paceKgPerWeek);
      return h('div', null,
        h('h1', null, 'Your plan'),
        h('p', { class: 'mid' }, 'Pick a pace. You can change it any time, and the plan updates when your weekly average weight changes meaningfully.'),
        paces,
        plan.ready ? planSummary(plan, p) : h('div', { class: 'note warn' }, 'Please go back and complete your details.'),
        plan.ready ? h('p', { class: 'small muted' }, `At this pace, ${p.startWeightKg} → ${p.goalWeightKg} kg is roughly ${weeks} weeks (about ${Math.round(weeks / 4.35)} months). Real progress is rarely a straight line, and that’s normal.`) : null,
        h('div', { class: 'grid2' }, field('Daily step goal', steps), field('Daily water goal', water)),
        h('p', { class: 'help' }, 'A water goal of around 2 L is a common starting point, not a medical rule. Needs vary with heat, activity and food, so adjust it to suit you.'));
    },

    () => h('div', null,
      h('h1', null, 'Almost done'),
      h('label', { class: 'check card' }, h('input', { type: 'checkbox', checked: recordWeighIn, onchange: (e) => { recordWeighIn = e.target.checked; } }),
        h('div', null, h('b', null, `Record ${p.startWeightKg} kg as today’s weigh-in`), h('div', { class: 'small muted' }, 'Your starting point on the progress chart.'))),
      h('label', { class: 'check card' }, h('input', { type: 'checkbox', checked: p.cycleEnabled, onchange: (e) => { p.cycleEnabled = e.target.checked; } }),
        h('div', null, h('b', null, 'Enable private cycle tracking'), h('div', { class: 'small muted' }, 'Optional. Kept on this device, hidden unless enabled, and left out of backups unless you choose to include it.'))),
      h('div', { class: 'note info' }, 'Tip: in Safari, tap Share → “Add to Home Screen” to install My Balance like an app. Your data then stays with the home-screen app.')),
  ];

  const valid = () => {
    if (step === 1) return p.age > 0 && p.heightCm > 80 && p.startWeightKg > 25 && p.goalWeightKg > 25;
    if (step === 2) return p.sexEquation === 'female' || p.sexEquation === 'male';
    return true;
  };

  async function finish() {
    const today = D.todayKey();
    const profile = { ...p, onboarded: true, startDate: today, calcWeightKg: p.startWeightKg, calcDate: today };
    await store.saveProfile(profile);
    if (recordWeighIn) await store.saveWeight({ date: today, kg: p.startWeightKg, note: 'Starting weight' });
    toast('Welcome to My Balance');
    location.hash = '#/home';
    await ctx.refresh();
  }

  function draw() {
    const back = step > 0 ? h('button', { class: 'btn ghost', onclick: () => { step--; draw(); } }, 'Back') : null;
    const next = h('button', { class: 'btn blush', disabled: !valid(), onclick: () => { if (step < steps.length - 1) { step++; draw(); } else finish(); } }, step < steps.length - 1 ? 'Continue' : 'Start my journal');
    root.replaceChildren(
      h('div', { class: 'steps' }, steps.map((_, i) => h('i', { class: i <= step ? 'on' : '' }))),
      steps[step](),
      h('div', { class: 'btnrow', style: { marginTop: '22px' } }, back, next));
    // live-validate inputs
    root.querySelectorAll('input').forEach((i) => i.addEventListener('input', () => { next.disabled = !valid(); }));
    window.scrollTo(0, 0);
  }
  draw();
  return root;
}
