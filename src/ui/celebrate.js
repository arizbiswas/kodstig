// Slutskärmen när en lektion är klar, i tre delar:
// 1. "Snyggt!" (eller "Du gav inte upp!" efter en kämpig lektion) med Milo som firar,
// 2. "Det här kan du nu", 3. Nästa. Ingen svit, vecka eller påminnelse här:
// dagarna du har kodat står på en rad, och påminnelsen erbjuds på lärstigen.
// Kort och lugn: firandeljudet spelas en gång, och inget rör sig vid minskad rörelse.
import { openDialog, reducedMotion, esc, inline } from './dom.js';
import { miloSvg } from './milo-moods.js';
import { LOOP_SECONDS, startLoop, stopLoop } from './media.js';

export function openCelebration({ title, lines = [], learned = [], badges = [], struggled = false, days = null, hook = null, next = null, soundOn = () => false, primary, secondary }) {
  const still = reducedMotion();
  const heading = struggled ? 'Du gav inte upp!' : 'Snyggt!';
  const sub = struggled ? 'Den här var klurig, och du tog dig igenom den. Det är precis så man lär sig.' : 'Lektionen är klar.';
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
      ${badges.length ? `<section class="celebrate-badges" aria-labelledby="cb-h">
        <h3 id="cb-h">${badges.length === 1 ? 'Nytt märke!' : `${badges.length} nya märken!`}</h3>
        <ul>${badges.map((b) => `<li><span class="cb-icon" aria-hidden="true">${b.icon}</span><span><strong>${esc(b.label)}</strong><span class="tiny muted">${esc(b.desc)}</span></span></li>`).join('')}</ul>
        <a class="tiny" href="#/utveckling?visa=marken" data-close-badges>Se alla märken</a>
      </section>` : ''}
      ${days ? `<p class="celebrate-days" data-days><span aria-hidden="true">📅</span> ${days.streakOn && days.streak > 1 ? `<strong>${days.streak} dagar i rad</strong> och ` : ''}<strong>${days.n === 1 ? 'Första dagen' : `Dag ${days.n}`}</strong> som du kodar.</p>` : ''}
      ${next ? `<section class="celebrate-next" aria-labelledby="cn-h">
        <p class="eyebrow">Nästa lektion${next.minutes ? ` · cirka ${next.minutes} minuter` : ''}</p>
        <h3 id="cn-h" class="celebrate-next-title">${esc(next.title)}</h3>
        ${hook ? `<p class="celebrate-hook">${esc(hook)}</p>` : ''}
        <button class="btn primary big" type="button" data-primary autofocus${primary.ariaLabel ? ` aria-label="${esc(primary.ariaLabel)}"` : ''}>${esc(primary.label)}</button>
      </section>` : `${hook ? `<p class="celebrate-hook"><span class="eyebrow">Nästa gång</span> ${esc(hook)}</p>` : ''}
      <div class="row gap end wrap"><button class="btn primary" type="button" data-primary autofocus>${esc(primary.label)}</button></div>`}
      ${secondary ? `<p class="celebrate-later"><button class="btn ghost" type="button" data-secondary>${esc(secondary.label)}</button></p>` : ''}`,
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
  });

  function cleanup() {
    clearTimeout(soundTimer);
    stopLoop();
    document.removeEventListener('visibilitychange', onVis);
    window.removeEventListener('kodstig:sound', onSound);
  }
  return dlg;
}
