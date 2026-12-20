// Kom igång: tre korta frågor (går att hoppa över) och sedan "Din plan" med
// spår, dagsmål och vad som händer första veckan. Inget sparas utanför profilen.
import { h, esc, on, announce, toast } from '../dom.js';
import { miloSvg } from '../milo-moods.js';
import { TRACKS, trackById } from '../../content/index.js';
import { pref, setPref } from '../../state/model.js';
import { availableLessons } from '../../state/progression.js';
import { TRACK_BADGE } from './learn.js';
import { demoTrack } from '../../state/demo.js';
import { safeStorage } from '../../state/store.js';
import { AIMS, EXPERIENCE, GOALS, suggestTrack, weekPlan } from '../../state/plan.js';

export function render(ctx) {
  const { store } = ctx;
  const p0 = store.state;
  const answers = {
    aim: pref(p0, 'aim') || null,
    exp: pref(p0, 'exp') || null,
    goal: p0.prefs.goal ? pref(p0, 'goal') : 5,
  };
  let step = 0;
  // Demons spår, om demon inte hunnit tas emot av profilen än.
  const demo = demoTrack(safeStorage('localStorage'));
  let track = suggestTrack(p0, answers.aim, demo);
  let trackChosen = false;
  let picking = false; // spårvalet i planen är ihopfällt tills man trycker Byt

  const el = h(`<div class="welcome onboarding">
    <header class="welcome-top">
      <a class="brand" href="#/lar"><span class="brand-mark" aria-hidden="true">▙</span><span>Kodstig</span></a>
      <button class="btn ghost" type="button" data-skip-all>Hoppa över</button>
    </header>
    <main class="welcome-main narrow" id="main">
      <h1>Kom igång</h1>
      <p class="muted">Tre snabba frågor, sedan får du en plan. Du kan ändra allt senare under Inställningar.</p>
      <div class="steps-bar" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
      <p class="sr-only" aria-live="polite" data-step-label></p>
      <section class="card demo-card" data-stage></section>
    </main>
  </div>`);
  const stage = el.querySelector('[data-stage]');
  const label = el.querySelector('[data-step-label]');
  const bars = [...el.querySelectorAll('.steps-bar span')];

  const opts = (name, list, cur, key = 'id') => `<div class="demo-pick" role="group">${list.map((o, i) => {
    const v = String(o[key]);
    return `<button class="demo-opt${String(cur) === v ? ' is-on' : ''}" type="button" data-${name}="${esc(v)}" aria-pressed="${String(cur) === v}" ${i === 0 ? 'data-focus' : ''}><span><strong>${esc(o.label)}</strong><small>${esc(o.small)}</small></span></button>`;
  }).join('')}</div>`;
  const skip = '<div class="row end"><button class="btn ghost" type="button" data-next>Hoppa över frågan</button></div>';

  const STAGES = [
    () => `<div class="ob-milo">${miloSvg('wave')}<p>Hej! Jag är Milo. Vad vill du kunna göra med kod?</p></div>
      <h2>Vad vill du göra?</h2>${opts('aim', AIMS, answers.aim)}${skip}`,
    () => `<h2>Har du kodat förut?</h2>${opts('exp', EXPERIENCE, answers.exp)}${skip}`,
    () => `<h2>Hur mycket tid per dag?</h2>
      <p>Lite varje dag slår mycket ibland. Du kan alltid göra mer.</p>${opts('goal', GOALS, answers.goal, 'min')}${skip}`,
    () => {
      // Demons spår kan ha sparats efter att vyn öppnades.
      if (!trackChosen) track = suggestTrack(store.state, answers.aim, demo);
      const t = trackById(track);
      const next = availableLessons(store.state, track)[0];
      const placement = answers.exp === 'some' || answers.exp === 'yes';
      return `<div class="ob-milo">${miloSvg('cheer')}<p>Här är din plan. Den är din, och du kan ändra den när du vill.</p></div>
        <h2>Din plan</h2>
        ${demoNote ? `<p class="notice success">${esc(demoNote)}</p>` : ''}
        <p class="ob-track-now"><strong>Ditt spår:</strong> <span class="track-badge" data-tc="${t.id}" aria-hidden="true">${esc(TRACK_BADGE[t.id] || t.name[0])}</span> ${esc(t.name)}
          <button class="btn ghost small" type="button" data-change-track aria-expanded="${picking}" aria-controls="ob-track-pick">Byt</button></p>
        <fieldset class="goal-pick ob-track" id="ob-track-pick" ${picking ? '' : 'hidden'}><legend>Välj ett annat spår</legend>
          ${TRACKS.map((x) => `<label class="chip-radio"><input type="radio" name="ob-track" value="${x.id}" ${x.id === track ? 'checked' : ''}><span><span class="track-badge" data-tc="${x.id}" aria-hidden="true">${esc(TRACK_BADGE[x.id] || x.name[0])}</span>&nbsp;${esc(x.name)}</span></label>`).join('')}
        </fieldset>
        <p><strong>Dagsmål:</strong> ${answers.goal} minuter om dagen. Varje dag du kodar räknas, och dagarna kan bara bli fler.</p>
        <ol class="ob-week">${weekPlan(answers.goal).map((w) => `<li><span class="ob-day">${esc(w.day)}</span><span>${esc(w.text)}</span></li>`).join('')}</ol>
        <p class="muted small">Missar du en dag? Det gör inget. Allt finns kvar när du kommer tillbaka.</p>
        ${placement ? `<div class="notice info"><p><strong>Du har kodat förut.</strong> Gör nivåtestet för ${esc(t.name)} så hoppar du över det du redan kan. Det tar några minuter.</p><a class="btn secondary" href="#/nivatest/${t.id}" data-finish>Gör nivåtestet</a></div>` : ''}
        <div class="stack">
          ${next ? `<a class="btn primary big" href="#/lektion/${next.id}" data-finish data-focus>Börja: ${esc(next.title)}</a>` : ''}
          <a class="btn ghost" href="#/lar" data-finish ${next ? '' : 'data-focus'}>Till lärstigen</a>
        </div>`;
    },
  ];

  // Beskedet om demon visas här i stället för som en ruta som täcker knapparna.
  let demoNote = '';
  const readNote = () => { try { demoNote = sessionStorage.getItem('kodstig.demoNote') || demoNote; sessionStorage.removeItem('kodstig.demoNote'); } catch { /* inget */ } };
  const show = (n) => {
    readNote();
    step = n;
    bars.forEach((b, i) => b.classList.toggle('on', i <= n));
    label.textContent = n < 3 ? `Fråga ${n + 1} av 3` : 'Din plan';
    stage.innerHTML = STAGES[n]();
    const f = stage.querySelector('[data-focus]') || stage.querySelector('h2');
    if (f) { if (f.tagName === 'H2') f.setAttribute('tabindex', '-1'); f.focus(); }
  };

  const save = () => store.update((p) => {
    if (answers.aim) setPref(p, 'aim', answers.aim);
    if (answers.exp) setPref(p, 'exp', answers.exp);
    setPref(p, 'goal', answers.goal);
    setPref(p, 'track', track);
    setPref(p, 'onboarded', true);
  });

  const pick = (key, val) => {
    answers[key] = val;
    show(step + 1);
  };

  const cleanups = [
    on(el, 'click', '[data-aim]', (e, b) => pick('aim', b.dataset.aim)),
    on(el, 'click', '[data-exp]', (e, b) => pick('exp', b.dataset.exp)),
    on(el, 'click', '[data-goal]', (e, b) => pick('goal', Number(b.dataset.goal))),
    on(el, 'click', '[data-next]', () => show(step + 1)),
    on(el, 'click', '[data-change-track]', (e, b) => {
      picking = !picking;
      b.setAttribute('aria-expanded', String(picking));
      const f = stage.querySelector('#ob-track-pick');
      f.hidden = !picking;
      if (picking) f.querySelector('input:checked')?.focus();
    }),
    on(el, 'change', 'input[name="ob-track"]', (e, i) => {
      track = i.value;
      trackChosen = true;
      show(3);
      stage.querySelector(`input[name="ob-track"][value="${track}"]`)?.focus();
      announce(`Spår: ${trackById(track).name}.`);
    }),
    on(el, 'click', '[data-finish]', () => save()),
    on(el, 'click', '[data-skip-all]', () => {
      readNote();
      if (demoNote) toast(demoNote, 'success');
      store.update((p) => setPref(p, 'onboarded', true));
      ctx.navigate('/lar');
    }),
  ];
  show(0);
  return { el, destroy: () => cleanups.forEach((f) => f()) };
}
