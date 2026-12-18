// En lektion: Läs → övningar → klart. Steg och utkast sparas på kontot så att
// man kan lämna och fortsätta senare.
import { h, esc, rich, on, codeEditor, announce, reveal } from '../dom.js';
import { LESSON_BY_ID, LESSONS, TIER_NAMES, trackById } from '../../content/index.js';
import { saveLessonState, completeLesson, pref } from '../../state/model.js';
import { TIER_XP, isUnlocked } from '../../state/progression.js';
import { scheduleLesson } from '../../state/review.js';
import { renderExercise } from '../exercise.js';
import { runCode, runPixelCode, traceCode, previewFor } from '../../engine/runner.js';
import { mountTracer } from '../tracer.js';
import { linkTerms, bindTerms } from '../terms.js';
import { createStage } from '../pixel-stage.js';
import { createGameStage } from '../game-stage.js';
import { openCelebration } from '../celebrate.js';

export function render(ctx, lessonId) {
  const lesson = LESSON_BY_ID.get(lessonId);
  const store = ctx.store;
  if (!lesson) {
    return { el: h('<section class="page"><h1>Lektionen finns inte</h1><p><a href="#/lar">Tillbaka till lärstigen</a></p></section>') };
  }
  const track = trackById(lesson.trackId);
  const chapter = track.chapters.find((c) => c.id === lesson.chapterId);
  if (!isUnlocked(store.state, lesson) && !store.state.completed[lesson.id]) {
    const need = LESSON_BY_ID.get(lesson.requires[0]);
    return { el: h(`<section class="page narrow"><h1>${esc(lesson.title)}</h1>
      <p class="notice">Den här lektionen låses upp när du har klarat <a href="#/lektion/${need.id}">${esc(need.title)}</a>.</p>
      <p><a class="btn secondary" href="#/lar?kapitel=${chapter.id}">Tillbaka till kapitlet</a></p></section>`) };
  }

  const total = lesson.exercises.length;
  // Steg k i lektionen visar övning seq[k - 1]. Svar sparas per övningsindex.
  const seq = lesson.sequence || lesson.exercises.map((_, i) => i);
  const saved = store.state.lessons[lesson.id] || {};
  const wasCompleted = !!store.state.completed[lesson.id];
  const state = {
    step: Math.min(saved.step || 0, total),
    answers: { ...(saved.answers || {}) },
    solved: { ...(saved.solved || {}) },
    // Övningar som gick fel minst en gång. De kommer först i repetitionen.
    missed: [...(saved.missed || [])],
  };
  if (state.step > 0 && !state.solved[state.step - 1] && state.step - 1 >= 0) { /* fortsätt där man var */ }

  const el = h(`<section class="page lesson" aria-labelledby="lesson-h">
    <div class="lesson-top">
      <a class="back" href="#/lar?kapitel=${chapter.id}">← ${esc(chapter.title)}</a>
      <span class="row gap"><a class="btn ghost small" href="#/fastnat">Fastnat?</a><button class="btn ghost small" type="button" data-milo-lesson>Fråga Milo</button></span>
    </div>
    <h1 id="lesson-h">${esc(lesson.title)}</h1>
    <p class="lesson-meta">${esc(track.name)} · ${esc(TIER_NAMES[lesson.tier])} · ${TIER_XP[lesson.tier]} XP${wasCompleted ? ' · Avklarad tidigare' : ''}</p>
    <div class="lesson-progress" role="progressbar" aria-label="Framsteg i lektionen" aria-valuemin="0" aria-valuemax="${total + 1}"><span></span></div>
    <div class="lesson-body">
      <aside class="theory" aria-label="Teorin i lektionen" hidden>
        <details class="theory-box"${theoryOpen() ? ' open' : ''}>
          <summary>Teorin och exemplet</summary>
          <div class="prose small">${linkTerms(rich(lesson.text), lesson.lang)}</div>
          <pre class="code-block small"><code>${esc(lesson.example)}</code></pre>
        </details>
      </aside>
      <div class="lesson-stage"></div>
    </div>
  </section>`);
  const stage = el.querySelector('.lesson-stage');
  const theory = el.querySelector('.theory');
  // Teorin finns kvar bredvid övningarna (under 1360 px ihopfälld ovanför), så att
  // man kan läsa och göra samtidigt.
  theory.querySelector('details').addEventListener('toggle', (e) => {
    try { localStorage.setItem('kodstig.theory', e.target.open ? 'open' : 'closed'); } catch { /* privat läge */ }
  });
  const bar = el.querySelector('.lesson-progress');
  let current = null;
  let saveTimer = null;

  const persist = (now = false) => {
    clearTimeout(saveTimer);
    const doSave = () => store.update((p) => saveLessonState(p, lesson.id, state));
    if (now) doSave(); else saveTimer = setTimeout(doSave, 700);
  };

  const updateBar = () => {
    bar.setAttribute('aria-valuenow', String(state.step));
    bar.setAttribute('aria-valuetext', state.step === 0 ? 'Läs' : `Övning ${Math.min(state.step, total)} av ${total}`);
    bar.querySelector('span').style.width = `${(state.step / (total + 1)) * 100}%`;
  };

  ctx.app.codeSource = () => (current && current.context ? { code: (current.code && current.code()) || '', lang: lesson.lang, from: 'lektion', context: current.context() } : null);

  // Läs och prova: texten, sedan exemplet i ett kodfält där man kan ändra, köra och
  // köra steg för steg. Tanken från futurecoder: läs lite, prova direkt, se vad som händer.
  let exEditor = null;
  let exTrace = null;
  let exTimer = null;
  const runnable = !lesson.pixel && (lesson.lang === 'python' || lesson.lang === 'csharp');
  const editable = runnable || (!lesson.pixel && lesson.lang === 'web');
  const closeExTrace = () => { if (exTrace) { exTrace.destroy(); exTrace = null; } };

  const showRead = () => {
    if (current && current.destroy) current.destroy();
    current = null;
    closeExTrace();
    theory.hidden = true;
    el.querySelector('.lesson-body').classList.remove('practicing');
    const isWeb = lesson.lang === 'web';
    const tips = lesson.tryIt || (editable ? [isWeb ? 'Ändra något i exemplet, till exempel en text eller en färg, och se vad som händer i förhandsvisningen.' : 'Ändra något i exemplet, till exempel ett tal eller en text, och kör igen. Stämde det du trodde?'] : []);
    stage.innerHTML = `<article class="card read">
      <h2 class="step-label">${editable ? 'Läs och prova' : 'Läs'}</h2>
      <div class="prose">${linkTerms(rich(lesson.text), lesson.lang)}</div>
      <h3 class="ex-h">${lesson.lang === 'text' ? 'Så här kan det se ut' : 'Exempel'}</h3>
      ${runnable ? '<p class="predict-nudge">Innan du kör: läs exemplet rad för rad och gissa vad som skrivs ut. Kör sedan och jämför.</p>' : ''}
      ${editable ? '<div class="example-editor"></div>' : `<pre class="code-block"><code>${esc(lesson.example)}</code></pre>`}
      ${lesson.exampleInput ? `<p class="tiny muted">Indata när exemplet körs, en rad per läsning: <code>${esc(lesson.exampleInput.replace(/\n$/, '').split('\n').join(' ⏎ '))}</code></p>` : ''}
      ${lesson.pixel ? '<div class="read-stage"></div><div class="row"><button class="btn secondary small" type="button" data-run-pixel>Kör exemplet</button></div>' : lesson.lang === 'text' ? '<p class="tiny muted">Kodstig kan inte köra en riktig terminal. Öva kommandona här och prova dem sedan på din egen dator.</p>' : isWeb ? `<div class="preview"><span class="output-label">Så här ser det ut</span><iframe title="Exemplets resultat" sandbox="" referrerpolicy="no-referrer"></iframe></div>
        <div class="row gap wrap"><button class="btn ghost small" type="button" data-reset-example hidden>Återställ exemplet</button></div>`
        : `<div class="row gap wrap">
            <button class="btn secondary small" type="button" data-run-example>Kör exemplet</button>
            <button class="btn ghost small" type="button" data-trace-example>Kör steg för steg</button>
            <button class="btn ghost small" type="button" data-reset-example hidden>Återställ exemplet</button>
          </div>
          <div class="output" hidden><span class="output-label">Utskrift</span><pre></pre></div>
          <div class="example-trace"></div>`}
      ${tips.length ? `<section class="try-it" aria-labelledby="try-h">
        <h3 id="try-h" class="try-h">Prova själv</h3>
        <ul>${tips.map((t) => `<li>${inline(t)}</li>`).join('')}</ul>
        <p class="tiny muted">Inget kan gå sönder. Ändra, kör och se vad som händer. Återställ tar tillbaka exemplet.</p>
      </section>` : ''}
      <div class="row end"><button class="btn primary" type="button" data-start>${Object.keys(state.solved).length ? 'Fortsätt öva' : 'Börja öva'}</button></div>
    </article>`;
    const ifr = stage.querySelector('iframe');
    const showPreview = () => { if (!ifr) return; const pv = previewFor(exEditor ? exEditor.value : lesson.example, true); ifr.setAttribute('sandbox', pv.sandbox); ifr.srcdoc = pv.srcdoc; };
    exEditor = null;
    if (editable) {
      exEditor = codeEditor({
        value: lesson.example,
        lang: lesson.lang,
        label: 'Exemplet. Du kan ändra det och köra igen.',
        rows: Math.min(18, lesson.example.split('\n').length + 1),
        onInput: (v) => {
          const reset = stage.querySelector('[data-reset-example]');
          if (reset) reset.hidden = v === lesson.example;
          closeExTrace();
          if (isWeb) { clearTimeout(exTimer); exTimer = setTimeout(showPreview, 300); }
        },
      });
      stage.querySelector('.example-editor').append(exEditor.el);
    }
    showPreview();
    if (lesson.game) {
      // Spellektion: exemplet körs som ett riktigt spel.
      readStage = createGameStage();
      stage.querySelector('.read-stage').append(readStage.el);
    } else if (lesson.pixel) {
      readStage = createStage();
      stage.querySelector('.read-stage').append(readStage.el);
      readStage.setLevel(lesson.level || null);
    }
  };
  let readStage = null;

  const showExercise = (pos) => {
    if (current && current.destroy) current.destroy();
    if (readStage) { readStage.destroy(); readStage = null; }
    closeExTrace();
    clearTimeout(exTimer);
    exEditor = null;
    theory.hidden = false;
    el.querySelector('.lesson-body').classList.add('practicing');
    const i = seq[pos];
    const ex = lesson.exercises[i];
    const wrap = h(`<article class="card exercise-card" data-i="${i}">
      <h2 class="step-label">Övning ${pos + 1} av ${total}</h2>
      <div class="ex-host"></div>
      <div class="row between nav-row">
        <button class="btn ghost" type="button" data-prev>${pos === 0 ? 'Läs igen' : 'Föregående'}</button>
        <button class="btn primary" type="button" data-next ${state.solved[i] ? '' : 'hidden'}>${pos === total - 1 ? 'Avsluta lektionen' : 'Fortsätt'}</button>
      </div>
    </article>`);
    current = renderExercise(ex, {
      lang: lesson.lang,
      saved: state.answers[i],
      solved: !!state.solved[i],
      idPrefix: `${lesson.id}-${i}`,
      example: lesson.example,
      soundOn: () => pref(store.state, 'sound'),
      onChange: (v) => { state.answers[i] = v; persist(); },
      onAttempt: (ok) => { if (!ok && !state.missed.includes(i)) { state.missed.push(i); persist(); } },
      onSolved: () => {
        state.solved[i] = true;
        persist(true);
        const nb = wrap.querySelector('[data-next]');
        nb.hidden = false;
        nb.focus({ preventScroll: true });
        reveal(wrap.querySelector('.feedback') || nb, nb);
      },
    });
    wrap.querySelector('.ex-host').append(current.el);
    stage.replaceChildren(wrap);
  };

  const go = (step, { focus = true } = {}) => {
    state.step = step;
    persist(true);
    updateBar();
    if (step === 0) showRead(); else showExercise(step - 1);
    if (focus) {
      const lbl = stage.querySelector('.step-label');
      if (lbl) { lbl.setAttribute('tabindex', '-1'); lbl.focus({ preventScroll: true }); }
      el.scrollIntoView({ block: 'start' });
    }
  };

  const finish = () => {
    const firstTime = !store.state.completed[lesson.id];
    const lines = [];
    const missed = state.missed;
    if (firstTime) {
      store.update((p) => { completeLesson(p, lesson.id); scheduleLesson(p, lesson.id, missed); saveLessonState(p, lesson.id, { step: 0, answers: {}, solved: {} }); });
      lines.push(`+${TIER_XP[lesson.tier]} XP`);
      lines.push('Lektionen kommer tillbaka i din dagliga repetition i morgon.');
    } else {
      store.update((p) => saveLessonState(p, lesson.id, { step: 0, answers: {}, solved: {} }));
      lines.push('Bra att repetera! XP får du bara första gången, men träningen räknas alltid.');
    }
    const next = LESSONS.find((l) => l.order === lesson.order + 1 && l.trackId === lesson.trackId);
    announce('Lektionen är klar.');
    openCelebration({
      title: lesson.title,
      lines,
      soundOn: () => pref(store.state, 'sound'),
      primary: next ? { label: `Nästa: ${next.title}`, onClick: () => ctx.navigate(`/lektion/${next.id}`) } : { label: 'Till lärstigen', onClick: () => ctx.navigate('/lar') },
      secondary: next ? { label: 'Till lärstigen', onClick: () => ctx.navigate(`/lar?kapitel=${chapter.id}`) } : null,
    });
    state.step = 0; state.answers = {}; state.solved = {};
    updateBar();
    showRead();
  };

  const cleanups = [
    on(el, 'click', '[data-start]', () => {
      const firstUnsolved = seq.findIndex((i) => !state.solved[i]);
      go(firstUnsolved === -1 ? 1 : firstUnsolved + 1);
    }),
    on(el, 'click', '[data-prev]', () => go(state.step - 1)),
    on(el, 'click', '[data-next]', () => { if (state.step >= total) finish(); else go(state.step + 1); }),
    on(el, 'click', '[data-milo-lesson]', () => ctx.openMilo()),
    on(el, 'click', '[data-run-pixel]', async (e, b) => {
      if (lesson.game) { if (readStage) readStage.start(lesson.lang, lesson.example); return; }
      b.disabled = true;
      const run = await runPixelCode(lesson.lang, lesson.example, { level: lesson.level || null });
      b.disabled = false;
      if (readStage) readStage.load(run);
    }),
    on(el, 'click', '[data-trace-example]', async (e, b) => {
      b.disabled = true;
      closeExTrace();
      const code = exEditor ? exEditor.value : lesson.example;
      const result = await traceCode(lesson.lang, code, lesson.exampleInput);
      b.disabled = false;
      if (!b.isConnected || !result.trace || !result.trace.length) return;
      stage.querySelector('.output').hidden = true;
      exTrace = mountTracer(stage.querySelector('.example-trace'), { code, result, title: 'Exemplet steg för steg', onClose: () => { closeExTrace(); b.focus(); } });
      exTrace.focusFirst();
    }),
    on(el, 'click', '[data-reset-example]', (e, b) => {
      if (!exEditor) return;
      exEditor.value = lesson.example;
      exEditor.textarea.dispatchEvent(new Event('input'));
      const out = stage.querySelector('.output');
      if (out) out.hidden = true;
      exEditor.textarea.focus();
    }),
    bindTerms(el),
    on(el, 'click', '[data-run-example]', async (e, b) => {
      b.disabled = true;
      closeExTrace();
      const run = await runCode(lesson.lang, exEditor ? exEditor.value : lesson.example, [], { input: lesson.exampleInput });
      b.disabled = false;
      const out = stage.querySelector('.output');
      out.hidden = false;
      out.querySelector('pre').textContent = run.error ? `${run.error.kind}: ${run.error.message}` : run.output.replace(/\n$/, '');
    }),
  ];

  updateBar();
  go(state.step, { focus: false });

  return {
    el,
    onReplaced() { ctx.navigate('/lar'); },
    destroy() {
      clearTimeout(saveTimer);
      if (saveTimer) persist(true);
      clearTimeout(exTimer);
      closeExTrace();
      if (current && current.destroy) current.destroy();
      if (readStage) readStage.destroy();
      cleanups.forEach((f) => f());
      ctx.app.codeSource = null;
    },
  };
}

// Kort text med `kod` och **fetstil**, utan stycken.
function inline(t) {
  return esc(t).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
}

// Teorin bredvid övningarna är öppen på breda skärmar och ihopfälld på smala, tills
// eleven själv väljer.
function theoryOpen() {
  try {
    const v = localStorage.getItem('kodstig.theory');
    if (v) return v === 'open';
    return window.matchMedia('(min-width: 1360px)').matches;
  } catch { return false; }
}

export { codeEditor };
