// Dold sida (#/stil) som visar designsystemet: färger, typsnitt, knappar, kort,
// lägen och Milo. Används för att hålla utseendet enhetligt.
import { h, esc } from '../dom.js';
import { ICONS } from '../icons.js';
import { miloSvg, MOODS, MOOD_LABEL } from '../milo-moods.js';
import { goalRing } from '../hud.js';
import { TRACKS } from '../../content/index.js';
import { trackBadge } from './learn.js';

const COLORS = ['--bg', '--surface', '--text', '--muted', '--line', '--accent', '--accent-soft', '--good', '--good-soft', '--warn-soft', '--bad', '--gold', '--track-python', '--track-csharp', '--track-web', '--track-git'];

export function render() {
  const el = h(`<section class="page style-guide" aria-labelledby="sg-h">
    <header class="page-head"><h1 id="sg-h">Kodstigs designsystem</h1><p class="muted">Allt som syns i appen byggs av de här delarna. Blockvärld är samma system med egna pixeltexturer och former.</p></header>

    <section class="card stack"><h2>Färger</h2>
      <ul class="sg-colors">${COLORS.map((c) => `<li><span class="sg-swatch" style="background:var(${c})"></span><code>${c}</code></li>`).join('')}</ul>
    </section>

    <section class="card stack"><h2>Typsnitt</h2>
      <p class="sg-type h-display">Rubrik, display</p>
      <p class="sg-h sg-h1">Rubrik 1</p><p class="sg-h sg-h2">Rubrik 2</p><p class="sg-h sg-h3">Rubrik 3</p>
      <p>Brödtext i systemets typsnitt, lätt att läsa i långa stycken. <code>print("kod")</code> är kod.</p>
      <p class="eyebrow">Överrubrik</p><p class="tiny muted">Liten text</p>
    </section>

    <section class="card stack"><h2>Knappar</h2>
      <div class="row gap wrap">
        <button class="btn primary" type="button">Primär</button>
        <button class="btn secondary" type="button">Sekundär</button>
        <button class="btn ghost" type="button">Spöke</button>
        <button class="btn danger" type="button">Fara</button>
        <button class="btn primary" type="button" disabled>Avstängd</button>
        <button class="btn primary big" type="button">Stor</button>
        <button class="btn secondary small" type="button">Liten</button>
      </div>
    </section>

    <section class="card stack"><h2>Lägen</h2>
      <ol class="nodes sg-nodes">
        ${[['locked', ICONS.lock, 'Låst'], ['open', ICONS.play, 'Öppen'], ['next', ICONS.play, 'Nästa'], ['done', ICONS.check, 'Klar']].map(([s, i, t]) => `<li class="node n-${s}" style="--k:0"><span class="node-btn" role="img" aria-label="${t}">${i}</span><span class="node-title">${t}</span></li>`).join('')}
        <li class="node n-done gold" style="--k:0"><span class="node-btn" role="img" aria-label="Guld">${ICONS.check}</span><span class="node-title">Guld</span></li>
      </ol>
      <div class="feedback good"><p class="fb-title"><span class="fb-icon" aria-hidden="true">✓</span><strong>Rätt!</strong></p></div>
      <div class="exercise"><div class="feedback bad"><p class="fb-title"><span class="fb-icon" aria-hidden="true">↻</span><strong>Inte riktigt än.</strong></p></div></div>
      <div class="row gap wrap"><span class="answer-bar is-good sg-bar"><span class="answer-status"><span class="ab-icon" aria-hidden="true">✓</span> Rätt! Snyggt.</span></span>
      <span class="answer-bar is-bad sg-bar"><span class="answer-status"><span class="ab-icon" aria-hidden="true">↻</span> Inte riktigt än.</span></span></div>
    </section>

    <section class="card stack"><h2>Spår</h2>
      <div class="row gap wrap">${TRACKS.map((t) => `<span class="row gap">${trackBadge(t.id)} ${esc(t.name)}</span>`).join('')}</div>
      <div class="row gap wrap">${[0, 0.4, 1].map((f) => goalRing(f, { size: 40 })).join('')}</div>
    </section>

    <section class="card stack"><h2>Milo i sex lägen</h2>
      <ul class="sg-moods">${MOODS.map((m) => `<li><span class="sg-milo">${miloSvg(m)}</span><span>${esc(MOOD_LABEL[m])}</span></li>`).join('')}</ul>
      <p class="tiny muted">Tonen: se docs/milo.md i koden.</p>
    </section>
  </section>`);
  return { el };
}
