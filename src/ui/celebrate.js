// Slutskärmen när en lektion är klar, i tre delar:
// 1. "Snyggt!" (eller "Du gav inte upp!" efter en kämpig lektion) med Milo som firar,
// 2. "Det här kan du nu", 3. sviten som räknas upp i en veckoremsa.
// Kort och lugn: firandeljudet spelas en gång, och inget rör sig vid minskad rörelse.
import { openDialog, reducedMotion, esc, inline } from './dom.js';
import { miloSvg } from './milo-moods.js';
import { LOOP_SECONDS, startLoop, stopLoop } from './media.js';
import { REMINDER_TIMES } from '../state/reminder.js';

const dayWord = (n) => (n === 1 ? 'dag' : 'dagar');

export function openCelebration({ title, lines = [], learned = [], struggled = false, streak = null, milestone = 0, hook = null, reminder = null, soundOn = () => false, primary, secondary }) {
  const still = reducedMotion();
  const heading = struggled ? 'Du gav inte upp!' : 'Snyggt!';
  const sub = struggled ? 'Den här var klurig, och du tog dig igenom den. Det är precis så man lär sig.' : 'Lektionen är klar.';
  const week = streak && streak.week ? streak.week : [];
  const dlg = openDialog({
    title: heading,
    className: `celebrate${struggled ? ' struggled' : ''}`,
    body: `<div class="celebrate-top">
        <div class="celebrate-media" data-media><div class="milo-cheer${still ? '' : ' on'}">${miloSvg(struggled ? 'comfort' : 'cheer')}</div></div>
        <div><p class="celebrate-title">${esc(title)}</p><p class="muted small">${esc(sub)}</p></div>
      </div>
      ${lines.length ? `<ul class="celebrate-lines">${lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}
      ${learned.length ? `<section class="celebrate-learned" aria-labelledby="cl-h">
        <h3 id="cl-h">Det här kan du nu</h3>
        <ul>${learned.map((l) => `<li>${inline(l)}</li>`).join('')}</ul>
      </section>` : ''}
      ${streak ? `<section class="celebrate-streak" aria-label="Din svit">
        <p class="streak-count"><span class="streak-flame" aria-hidden="true">🔥</span> <strong data-streak-n>${still ? streak.after : streak.before}</strong> <span data-streak-word>${dayWord(still ? streak.after : streak.before)}</span> i rad</p>
        <ol class="week-strip" aria-label="Senaste sju dagarna">${week.map((d) => `<li class="${d.ok ? 'ok' : d.frozen ? 'frozen' : ''}${d.isToday ? ' today' : ''}"><span class="wd">${esc(d.name)}</span><span class="dot" aria-hidden="true">${d.ok ? '✓' : d.frozen ? '❄' : ''}</span><span class="sr-only">${d.ok ? 'övat' : d.frozen ? 'fryst' : 'inte övat'}</span></li>`).join('')}</ol>
        ${streak.after > streak.before ? '<p class="tiny muted">En lektion om dagen räcker för att hålla sviten.</p>' : ''}
      </section>` : ''}
      ${milestone ? `<p class="milestone-banner" role="status"><span aria-hidden="true">🏅</span> <strong>Milstolpe: ${milestone} dagar i rad!</strong> ${milestone >= 30 ? 'Det här är en riktig vana nu.' : milestone >= 7 ? 'En hel vecka. Snyggt jobbat!' : 'Tre dagar är där vanor börjar.'}</p>` : ''}
      ${hook ? `<p class="celebrate-hook"><span class="eyebrow">Nästa gång</span> ${esc(hook)}</p>` : ''}
      ${reminder ? `<section class="celebrate-remind" aria-labelledby="cr-h" data-remind-box>
        <h3 id="cr-h">Vill du ha en påminnelse?</h3>
        <p class="small">Vi lägger en daglig kodstund i din kalender. Du väljer tid, och du kan ta bort den när du vill. Inget skickas till oss.</p>
        <div class="row wrap gap">${REMINDER_TIMES.map((t) => `<button class="btn secondary small" type="button" data-remind="${t.hour}">${esc(t.label)}</button>`).join('')}
        <button class="btn ghost small" type="button" data-remind-no>Nej tack</button></div>
      </section>` : ''}
      <div class="row gap end wrap">
        ${secondary ? `<button class="btn secondary" type="button" data-secondary>${esc(secondary.label)}</button>` : ''}
        <button class="btn primary" type="button" data-primary autofocus>${esc(primary.label)}</button>
      </div>`,
    onClose: () => cleanup(),
  });

  // I Blockvärld regnar det några små block när lektionen är klar.
  if (!still && document.documentElement.dataset.theme === 'minecraft') {
    const kinds = ['--tx-gold', '--tx-grass', '--tx-moss', '--tx-stone', '--tx-water', '--tx-planks'];
    const burst = document.createElement('div');
    burst.className = 'block-burst';
    burst.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 18; i++) {
      const b = document.createElement('i');
      const s = 10 + Math.round(Math.random() * 3) * 4;
      b.style.cssText = `--x:${(Math.random() * 94).toFixed(1)}%;--s:${s}px;--b:var(${kinds[i % kinds.length]});--t:${(1.4 + Math.random()).toFixed(2)}s;--d:${(Math.random() * .5).toFixed(2)}s;--r:${Math.round(Math.random() * 360 - 180)}deg;--fall:${dlg.el.offsetHeight || 420}px`;
      burst.append(b);
    }
    dlg.el.append(burst);
    setTimeout(() => burst.remove(), 3200);
  }

  // Sviten räknas upp med en kort animation (inte vid minskad rörelse).
  let countTimer = null;
  if (streak && !still && streak.after !== streak.before) {
    const n = dlg.body.querySelector('[data-streak-n]');
    const w = dlg.body.querySelector('[data-streak-word]');
    countTimer = setTimeout(() => {
      n.textContent = String(streak.after);
      w.textContent = dayWord(streak.after);
      n.classList.add('bump');
      dlg.body.querySelector('.week-strip .today')?.classList.add('pop');
    }, 650);
  }

  // Firandeljudet spelas en gång, några sekunder, om ljudet är på.
  let soundTimer = null;
  if (soundOn() && !still) {
    startLoop();
    soundTimer = setTimeout(stopLoop, LOOP_SECONDS * 1000);
  }
  const onVis = () => { if (document.visibilityState === 'hidden') stopLoop(); };
  const onSound = () => { if (!soundOn()) stopLoop(); };
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('kodstig:sound', onSound);
  window.addEventListener('hashchange', () => dlg.close('navigate'), { once: true });

  dlg.body.addEventListener('click', (e) => {
    if (e.target.closest('[data-primary]')) { dlg.close('primary'); primary.onClick && primary.onClick(); }
    else if (e.target.closest('[data-secondary]')) { dlg.close('secondary'); secondary.onClick && secondary.onClick(); }
    else if (reminder && e.target.closest('[data-remind], [data-remind-no]')) {
      const b = e.target.closest('[data-remind], [data-remind-no]');
      const hour = b.dataset.remind ? Number(b.dataset.remind) : null;
      reminder(hour);
      const box = dlg.body.querySelector('[data-remind-box]');
      box.innerHTML = hour === null
        ? '<p class="small muted">Okej! Du hittar påminnelsen under Inställningar om du ändrar dig.</p>'
        : '<p class="small"><strong>Klart!</strong> Öppna filen som laddades ner så hamnar kodstunden i din kalender.</p>';
      dlg.body.querySelector('[data-primary]')?.focus();
    }
  });

  function cleanup() {
    clearTimeout(countTimer);
    clearTimeout(soundTimer);
    stopLoop();
    document.removeEventListener('visibilitychange', onVis);
    window.removeEventListener('kodstig:sound', onSound);
  }
  return dlg;
}
