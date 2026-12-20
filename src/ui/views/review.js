// Dagens repetition: några korta frågor från begrepp som är dags att öva igen.
// Rätt på första försöket skjuter begreppet längre fram, fel tar tillbaka det i morgon.
import { h, esc, on, announce } from '../dom.js';
import { trackById } from '../../content/index.js';
import { claimBonus, pref } from '../../state/model.js';
import { REVIEW_XP, today } from '../../state/progression.js';
import { sessionFor, recordReview, nextDue, reviewKey } from '../../state/review.js';
import { renderExercise } from '../exercise.js';
import { streakInfo, milestoneReached } from '../../state/streak.js';
import { recordAnswer } from '../../state/memory.js';
import { makeVariant } from '../../engine/variants.js';
import { runCode } from '../../engine/runner.js';

const fmtDay = (day) => new Date(`${day}T12:00:00`).toLocaleDateString('sv-SE', { weekday: 'long', day: 'numeric', month: 'long' });

export function render(ctx) {
  const { store } = ctx;
  const day = today();
  const items = sessionFor(store.state, day);
  const el = h(`<section class="page narrow review" aria-labelledby="rv-h">
    <header class="page-head"><h1 id="rv-h">Dagens repetition</h1>
      <p class="muted">Korta frågor från det du redan har lärt dig. Det du minns kommer tillbaka allt mer sällan, det du glömt kommer tillbaka snart.</p></header>
    <div class="review-stage"></div>
  </section>`);
  const stage = el.querySelector('.review-stage');
  let current = null;
  let idx = 0;
  let right = 0;

  const done = () => {
    if (current) { current.destroy(); current = null; }
    let xpLine = '';
    let milestone = 0;
    if (items.length) {
      const had = !!store.state.bonuses[reviewKey(day)];
      const before = streakInfo(store.state).streak;
      store.update((p) => { claimBonus(p, reviewKey(day), { n: items.length }); });
      const after = streakInfo(store.state).streak;
      if (milestoneReached(after) > milestoneReached(before)) milestone = milestoneReached(after);
      xpLine = had ? '' : `+${REVIEW_XP} XP för dagens repetition. Repetitionen ger också en extra frysning till din svit (högst två sparade).`;
    }
    const next = nextDue(store.state, day);
    stage.innerHTML = `<article class="card review-done">
      <h2>${items.length ? 'Klart för i dag!' : 'Inget att repetera just nu'}</h2>
      ${items.length ? `<p>Du hade rätt direkt på ${right} av ${items.length}. ${right < items.length ? 'Det som gick fel kommer tillbaka i morgon.' : 'Snyggt!'}</p>` : '<p>Klara en lektion så dyker den upp här dagen efter.</p>'}
      ${xpLine ? `<p class="xp-line">${esc(xpLine)}</p>` : ''}
      ${milestone ? `<p class="milestone-banner" role="status"><span aria-hidden="true">🏅</span> <strong>Milstolpe: ${milestone} dagar i rad!</strong></p>` : ''}
      ${next ? `<p class="muted">Nästa repetition: ${esc(fmtDay(next))}.</p>` : ''}
      <a class="btn primary" href="#/lar">Till lärstigen</a>
    </article>`;
    announce(items.length ? 'Dagens repetition är klar.' : 'Inget att repetera just nu.');
  };

  const show = async () => {
    if (current) { current.destroy(); current = null; }
    if (idx >= items.length) return done();
    const { lesson, i, missed } = items[idx];
    let { ex } = items[idx];
    // En variant med andra tal, så att man inte bara minns svaret från förra gången.
    if (ex.vary) {
      const at = idx;
      const v = await makeVariant(ex, lesson.lang, { seed: `${day}:${lesson.id}:${i}`, run: (lang, code) => runCode(lang, code, [], {}) }).catch(() => null);
      if (at !== idx || !el.isConnected) return;
      if (v) ex = v;
    }
    let first = null;
    const wrap = h(`<article class="card exercise-card" data-lesson="${lesson.id}" data-i="${i}">
      <p class="eyebrow">Fråga ${idx + 1} av ${items.length} · ${esc(trackById(lesson.trackId).name)}</p>
      <h2 class="step-label">${esc(lesson.title)}</h2>
      ${missed ? '<p class="tiny muted">Den här gick fel förra gången. Ta det lugnt och läs koden noga.</p>' : ''}
      ${ex.variant ? '<p class="tiny muted">Ny variant: samma idé, andra värden än i lektionen.</p>' : ''}
      ${items[idx].fading ? '<p class="tiny muted">Det här begreppet höll på att glömmas, så det fick komma tillbaka lite tidigare.</p>' : ''}
      <div class="ex-host"></div>
      <div class="row end nav-row"><button class="btn primary" type="button" data-next hidden>${idx === items.length - 1 ? 'Avsluta' : 'Nästa fråga'}</button></div>
    </article>`);
    current = renderExercise(ex, {
      lang: lesson.lang,
      idPrefix: `review-${lesson.id}-${i}`,
      example: lesson.example,
      soundOn: () => pref(store.state, 'sound'),
      onAttempt: (ok) => {
        if (first !== null) return;
        first = ok;
        if (ok) right++;
        store.update((p) => { recordReview(p, lesson.id, i, ok, day); recordAnswer(p, lesson, ex, ok, day); });
      },
      onSolved: () => {
        const nb = wrap.querySelector('[data-next]');
        nb.hidden = false;
        nb.focus({ preventScroll: true });
      },
    });
    wrap.querySelector('.ex-host').append(current.el);
    stage.replaceChildren(wrap);
    const lbl = wrap.querySelector('.step-label');
    lbl.setAttribute('tabindex', '-1');
    if (idx > 0) lbl.focus({ preventScroll: false });
  };

  const cleanups = [on(el, 'click', '[data-next]', () => { idx++; show(); })];
  show();

  return {
    el,
    destroy() { if (current) current.destroy(); cleanups.forEach((f) => f()); },
  };
}
