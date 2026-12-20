// Fusklapp per kapitel: det viktigaste från varje lektion på ett ställe, med
// exemplet. Går att skriva ut. Nås från lektionen och från kapitlet på lärstigen.
import { h, esc, inline } from '../dom.js';
import { TRACKS } from '../../content/index.js';
import { learnedFrom } from '../../content/learned.js';
import { trackBadge } from './learn.js';

const MAX_LINES = 10;
const short = (code) => {
  const lines = String(code || '').replace(/\n+$/, '').split('\n');
  return lines.length > MAX_LINES ? `${lines.slice(0, MAX_LINES).join('\n')}\n…` : lines.join('\n');
};

export function render(ctx, chapterId) {
  const track = TRACKS.find((t) => t.chapters.some((c) => c.id === chapterId));
  const chapter = track && track.chapters.find((c) => c.id === chapterId);
  if (!chapter) {
    return { el: h('<section class="page narrow"><header class="page-head"><h1>Fusklappen finns inte</h1></header><a class="btn primary" href="#/lar">Till lärstigen</a></section>') };
  }
  const lessons = chapter.lessons.filter((l) => l.tier !== 5);
  const el = h(`<section class="page cheatsheet narrow" aria-labelledby="cs-h">
    <header class="page-head">
      <p class="eyebrow">${trackBadge(track.id)} ${esc(track.name)} · Kapitel ${chapter.index + 1}</p>
      <h1 id="cs-h">Fusklapp: ${esc(chapter.title)}</h1>
      <p class="muted">Det viktigaste från kapitlet på ett ställe. Titta här när du kör fast, och skriv gärna ut den.</p>
      <div class="row gap wrap no-print"><button class="btn secondary small" type="button" data-print>Skriv ut</button><a class="btn ghost small" href="#/lar?kapitel=${chapter.id}">Till kapitlet</a></div>
    </header>
    <ol class="cs-list">${lessons.map((l) => `<li class="card cs-item">
      <h2><a href="#/lektion/${l.id}">${esc(l.title)}</a></h2>
      <ul class="cs-learned">${learnedFrom(l, 3).map((s) => `<li>${inline(s)}</li>`).join('')}</ul>
      ${l.example ? `<pre class="code-block small"><code>${esc(short(l.example))}</code></pre>` : ''}
    </li>`).join('')}</ol>
  </section>`);
  const onPrint = () => window.print();
  el.querySelector('[data-print]').addEventListener('click', onPrint);
  return { el };
}
