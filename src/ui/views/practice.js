// Öva: extraträning utöver lektionerna. Mina fel, Blandat, Kapitelkoll per kapitel
// och en frivillig Mästarutmaning när kapitlet är klart. Ingen XP och inget betyg.
import { h, esc, on, announce } from '../dom.js';
import { TRACKS, trackById } from '../../content/index.js';
import { pref, claimBonus } from '../../state/model.js';
import { mistakes, mistakeSession, clearMistake, mixedSession, checkableChapters, chapterCheck, masterChallenge, masterKey, isMastered, chapterDone, MASTER, CHECK, SESSION } from '../../state/practice.js';
import { renderExercise } from '../exercise.js';
import { trackBadge } from './learn.js';
import { miloSvg } from '../milo-moods.js';
import { recordAnswer } from '../../state/memory.js';
import { missionsFor, MISSION_TRACKS } from '../../content/missions.js';
import { missionState } from '../../state/missions.js';

const MODES = {
  fel: 'Mina fel',
  blandat: 'Blandat',
  koll: 'Kolla kapitlet',
  mastare: 'Mästarutmaning',
};

export function render(ctx, params = {}) {
  const { store } = ctx;
  const mode = MODES[params.lage] ? params.lage : null;
  const chapter = params.kapitel ? TRACKS.flatMap((t) => t.chapters).find((c) => c.id === params.kapitel) : null;
  const el = h(`<section class="page practice narrow" aria-labelledby="pr-h">
    <header class="page-head"><h1 id="pr-h">${mode ? esc(MODES[mode]) : 'Öva'}</h1>
      <p class="muted">${mode ? '' : 'Extra träning när du vill. Inga poäng och inget betyg, bara du och koden.'}</p></header>
    <div class="practice-stage"></div>
  </section>`);
  const stage = el.querySelector('.practice-stage');
  let session = null;

  const menu = () => {
    const p = store.state;
    const nFel = mistakes(p).length;
    const done = Object.keys(p.completed).length;
    const chapters = checkableChapters(p);
    const byTrack = TRACKS.map((t) => ({ t, chs: chapters.filter((c) => c.trackId === t.id) })).filter((x) => x.chs.length);
    stage.innerHTML = `
      <div class="practice-grid">
        <article class="card practice-card">
          <span class="pc-icon" aria-hidden="true">🎯</span>
          <h2>Mina fel</h2>
          <p>${nFel ? `${nFel} ${nFel === 1 ? 'övning' : 'övningar'} som gick fel tidigare. Rätt på första försöket tar bort den från listan.` : 'Inga fel att öva på just nu. Snyggt!'}</p>
          ${nFel ? '<a class="btn primary" href="#/ova?lage=fel">Öva på mina fel</a>' : ''}
        </article>
        <article class="card practice-card">
          <span class="pc-icon" aria-hidden="true">🔀</span>
          <h2>Blandat</h2>
          <p>${done ? `${SESSION} korta frågor från allt du har gjort, blandat. Det känns svårare, men det är så kunskap fastnar.` : 'Klara din första lektion, så finns det frågor att blanda här.'}</p>
          ${done ? '<a class="btn secondary" href="#/ova?lage=blandat">Starta Blandat</a>' : '<a class="btn secondary" href="#/lar">Till lärstigen</a>'}
        </article>
      </div>
      <section class="card practice-missions" aria-labelledby="pm-h">
        <h2 id="pm-h">Uppdrag: hitta felet</h2>
        <p class="muted small">Små problem där svaret avgörs precis vid gränsen, eller av en enda fil. Spela om ett löst uppdrag: börja från den trasiga koden och hitta själv det som avslöjar felet.</p>
        ${MISSION_TRACKS.map(([tid, tname]) => `<h3 class="pc-track">${trackBadge(tid)} ${esc(tname)}</h3>
        <ul class="pc-list">${missionsFor(tid).map((m) => {
          const pr = missionState(p, m.id).proofs || {};
          const status = pr.solved ? (pr.solved.help === 'none' ? 'Löst på egen hand' : 'Löst med hjälp') : missionState(p, m.id).ts ? 'Påbörjat' : 'Inte än';
          return `<li><span class="pc-name">${esc(m.title)} <span class="tiny muted">· ${status}</span></span>
            <span class="row gap wrap"><a class="btn ghost small" href="#/uppdrag/${m.id}${pr.solved ? '?igen=1' : ''}">${pr.solved ? 'Spela om' : 'Öppna'}</a></span></li>`;
        }).join('')}</ul>`).join('')}
      </section>
      <section class="card practice-chapters" aria-labelledby="pc-h">
        <h2 id="pc-h">Välj kapitel</h2>
        ${byTrack.length ? `<p class="muted small">Kolla kapitlet: ${CHECK.size} blandade frågor, hälften från tidigare kapitel. När kapitlet är klart kan du ta Mästarutmaningen: ${MASTER.size} svårare uppgifter, alla rätt direkt ger kapitlet en krona 👑.</p>
          ${byTrack.map(({ t, chs }) => `<h3 class="pc-track">${trackBadge(t.id)} ${esc(t.name)}</h3>
            <ul class="pc-list">${chs.map((c) => {
              const full = chapterDone(p, c);
              const m = isMastered(p, c.id);
              return `<li><span class="pc-name">${esc(c.title)}${m ? ' <span class="mastered" title="Mästarutmaningen klar">👑 Klar</span>' : ''}</span>
                <span class="row gap wrap"><a class="btn ghost small" href="#/ova?lage=koll&kapitel=${c.id}">Kolla kapitlet</a>
                ${full ? `<a class="btn ${m ? 'ghost' : 'secondary'} small" href="#/ova?lage=mastare&kapitel=${c.id}">${m ? 'Mästarutmaning igen' : 'Mästarutmaning'}</a>` : ''}</span></li>`;
            }).join('')}</ul>`).join('')}`
        : '<p>När du har klarat en lektion kan du kolla kapitlet här.</p>'}
      </section>`;
  };

  const runSession = (items, { intro = '', onFirst = () => {}, finish }) => {
    let idx = 0;
    let right = 0;
    let current = null;
    if (!items.length) {
      stage.innerHTML = '<article class="card"><h2>Inga frågor just nu</h2><p>Klara fler lektioner, så finns det mer att öva på.</p><a class="btn primary" href="#/ova">Tillbaka till Öva</a></article>';
      return { destroy() {} };
    }
    const show = () => {
      if (current) { current.destroy(); current = null; }
      if (idx >= items.length) { stage.innerHTML = finish(right, items.length); announce('Passet är klart.'); stage.querySelector('h2')?.focus?.(); return; }
      const { lesson, i, ex } = items[idx];
      let first = null;
      const wrap = h(`<article class="card exercise-card" data-lesson="${lesson.id}" data-i="${i}">
        <p class="eyebrow">Fråga ${idx + 1} av ${items.length} · ${esc(trackById(lesson.trackId).name)}</p>
        <h2 class="step-label">${esc(lesson.title)}</h2>
        ${idx === 0 && intro ? `<p class="tiny muted">${intro}</p>` : ''}
        <div class="ex-host"></div>
        <div class="row between nav-row"><a class="btn ghost small" href="#/lektion/${lesson.id}">Öppna lektionen</a><button class="btn primary" type="button" data-next hidden>${idx === items.length - 1 ? 'Avsluta' : 'Nästa fråga'}</button></div>
      </article>`);
      current = renderExercise(ex, {
        lang: lesson.lang,
        idPrefix: `ova-${lesson.id}-${i}`,
        example: lesson.example,
        soundOn: () => pref(store.state, 'sound'),
        onAttempt: (ok) => { if (first !== null) return; first = ok; if (ok) right++; store.update((p) => recordAnswer(p, lesson, ex, ok)); onFirst(items[idx], ok); },
        onSolved: () => { const nb = wrap.querySelector('[data-next]'); nb.hidden = false; nb.focus({ preventScroll: true }); },
      });
      wrap.querySelector('.ex-host').append(current.el);
      stage.replaceChildren(wrap);
      const lbl = wrap.querySelector('.step-label');
      lbl.setAttribute('tabindex', '-1');
      if (idx > 0) lbl.focus({ preventScroll: false });
    };
    const off = on(stage, 'click', '[data-next]', () => { idx++; show(); });
    show();
    return { destroy() { off(); if (current) current.destroy(); } };
  };

  const doneCard = (title, body, mood = 'cheer') => `<article class="card practice-done">
    <div class="pd-top"><div class="pd-milo">${miloSvg(mood, { decorative: true })}</div><div><h2 tabindex="-1">${title}</h2>${body}</div></div>
    <div class="row gap wrap"><a class="btn primary" href="#/ova">Tillbaka till Öva</a><a class="btn ghost" href="#/lar">Till lärstigen</a></div>
  </article>`;

  if (!mode) menu();
  else if (mode === 'fel') {
    session = runSession(mistakeSession(store.state), {
      intro: 'De här gick fel tidigare. Ta det lugnt. Rätt på första försöket tar bort frågan från listan.',
      onFirst: (it, ok) => { if (ok) store.update((p) => clearMistake(p, it.lesson.id, it.i)); },
      finish: (r, n) => doneCard(r === n ? 'Alla rätt!' : 'Bra jobbat!', `<p>Du hade rätt direkt på ${r} av ${n}. ${mistakes(store.state).length ? `${mistakes(store.state).length} kvar att öva på.` : 'Listan med fel är tom nu.'}</p>`, r === n ? 'cheer' : 'nod'),
    });
  } else if (mode === 'blandat') {
    session = runSession(mixedSession(store.state), {
      intro: 'Frågorna kommer från olika lektioner. Fundera först på vilket begrepp det handlar om.',
      finish: (r, n) => doneCard('Blandat klart!', `<p>Du hade rätt direkt på ${r} av ${n}. Blandade frågor är svårare än i lektionen, och just därför lär man sig mer av dem.</p>`, 'cheer'),
    });
  } else if (!chapter) {
    stage.innerHTML = '<article class="card"><h2>Kapitlet finns inte</h2><a class="btn primary" href="#/ova">Tillbaka till Öva</a></article>';
  } else if (mode === 'koll') {
    session = runSession(chapterCheck(chapter, store.state), {
      intro: `Kolla kapitlet ${esc(chapter.title)}. Några frågor kommer från tidigare kapitel. Inget betyg, det är bara en koll.`,
      finish: (r, n) => doneCard(`Kolla kapitlet: ${esc(chapter.title)}`, `<p>Du hade rätt direkt på ${r} av ${n}. ${r >= n - 1 ? 'Det här sitter bra!' : 'Titta gärna igen på lektionerna där det tog emot. Det som gick fel kommer tillbaka i repetitionen.'}</p>
        ${chapterDone(store.state, chapter) && !isMastered(store.state, chapter.id) ? `<p><a class="btn secondary" href="#/ova?lage=mastare&kapitel=${chapter.id}">Ta Mästarutmaningen</a></p>` : ''}`, r >= n - 1 ? 'cheer' : 'nod'),
    });
  } else if (mode === 'mastare') {
    if (!chapterDone(store.state, chapter)) {
      stage.innerHTML = `<article class="card"><h2>Klara kapitlet först</h2><p>Mästarutmaningen öppnas när alla lektioner i ${esc(chapter.title)} är klara.</p><a class="btn primary" href="#/lar?kapitel=${chapter.id}">Till kapitlet</a></article>`;
    } else {
      const items = masterChallenge(chapter);
      session = runSession(items, {
        intro: `${MASTER.size} svårare uppgifter. Alla rätt på första försöket ger kapitlet en krona. Du kan försöka hur många gånger du vill.`,
        finish: (r, n) => {
          const ok = r >= Math.min(MASTER.need, n);
          if (ok) store.update((p) => claimBonus(p, masterKey(chapter.id), { n }));
          return ok
            ? doneCard('👑 Mästarutmaningen är klar!', `<p>Alla ${n} rätt på första försöket. ${esc(chapter.title)} har nu en krona på lärstigen.</p>`, 'cheer')
            : doneCard('Nästan!', `<p>Du hade rätt direkt på ${r} av ${n}. Försök igen när du vill. Uppgifterna blandas om varje gång.</p>`, 'comfort');
        },
      });
    }
  }

  return { el, destroy() { if (session) session.destroy(); } };
}
