// En lektion: Läs → övningar → klart. Steg och utkast sparas på kontot så att
// man kan lämna och fortsätta senare.
import { unseenBadges, recordBadges } from '../../state/showcase.js';
import { h, esc, rich, inline, on, codeEditor, announce, reveal } from '../dom.js';
import { LESSON_BY_ID, LESSONS, TIER_NAMES, trackById } from '../../content/index.js';
import { saveLessonState, completeLesson, pref, setPref } from '../../state/model.js';
import { streakInfo } from '../../state/streak.js';
import { recordAnswer } from '../../state/memory.js';
import { hookFor } from '../../content/hooks.js';
import { setResume } from '../../state/missions.js';
import { TIER_XP, isUnlocked, lessonMinutes } from '../../state/progression.js';
import { scheduleLesson } from '../../state/review.js';
import { renderExercise, sqlTableHtml } from '../exercise.js';
import { runCode, runPixelCode, traceCode, previewFor, runSql, sqlTables } from '../../engine/runner.js';
import { mountTracer } from '../tracer.js';
import { linkTerms, bindTerms } from '../terms.js';
import { createStage } from '../pixel-stage.js';
import { createGameStage } from '../game-stage.js';
import { openCelebration } from '../celebrate.js';
import { learnedFrom } from '../../content/learned.js';
import { playCorrect } from '../media.js';
import { miloSvg } from '../milo-moods.js';
import { miloAvailable } from '../milo-support.js';
import { makeVariant } from '../../engine/variants.js';
import { conceptsOf } from '../../content/concepts.js';

// Kortare Läs: de två första styckena syns, resten finns bakom "Läs mer".
// Hela texten finns ändå bredvid övningarna (teorin), så inget försvinner.
export function splitText(text, keep = 2) {
  const parts = [];
  for (const p of String(text || '').split(/\n{2,}/)) {
    const last = parts[parts.length - 1];
    // Ett kodblock med tomma rader hålls ihop.
    if (last !== undefined && ((last.match(/```/g) || []).length % 2 === 1)) parts[parts.length - 1] = `${last}\n\n${p}`;
    else parts.push(p);
  }
  if (parts.length <= keep + 1) return { head: parts.join('\n\n'), rest: '' };
  return { head: parts.slice(0, keep).join('\n\n'), rest: parts.slice(keep).join('\n\n') };
}
function readText(lesson) {
  const { head, rest } = splitText(lesson.text);
  return `<div class="prose">${linkTerms(rich(head), lesson.lang)}</div>
    ${rest ? `<details class="read-more"><summary>Läs mer</summary><div class="prose">${linkTerms(rich(rest), lesson.lang)}</div></details>` : ''}`;
}

export function render(ctx, lessonId, params = {}) {
  const lesson = LESSON_BY_ID.get(lessonId);
  const store = ctx.store;
  if (!lesson) {
    return { el: h('<section class="page"><h1>Lektionen finns inte</h1><p><a href="#/lar">Tillbaka till lärstigen</a></p></section>') };
  }
  const track = trackById(lesson.trackId);
  const chapter = track.chapters.find((c) => c.id === lesson.chapterId);
  // Hoppa hit: lärstigen rekommenderar en ordning, men man får starta vilken lektion som helst.
  if (!isUnlocked(store.state, lesson) && !store.state.completed[lesson.id] && !params.hoppa) {
    const need = LESSON_BY_ID.get(lesson.requires[0]);
    return { el: h(`<section class="page narrow"><h1>${esc(lesson.title)}</h1>
      <p class="notice">Vi rekommenderar att du gör <a href="#/lektion/${need.id}">${esc(need.title)}</a> först. Den här lektionen bygger på den.</p>
      <p>Kan du redan grunderna? Då får du hoppa hit ändå. Det som är svårt kan du alltid gå tillbaka till.</p>
      <div class="row gap wrap"><a class="btn primary" href="#/lektion/${need.id}">Gör ${esc(need.title)} först</a><a class="btn secondary" href="#/lektion/${lesson.id}?hoppa=1" data-jump>Hoppa hit ändå</a><a class="btn ghost" href="#/lar?kapitel=${chapter.id}">Tillbaka till kapitlet</a></div></section>`) };
  }

  const attempted = new Set();
  // Steg k i lektionen visar övning seq[k - 1]. Svar sparas per övningsindex.
  // Första lektionen i ett spår visar bara några av övningarna (FIRST_STEPS).
  const seq = lesson.sequence || lesson.exercises.map((_, i) => i);
  const total = seq.length;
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

  // Fokusläge: bottenmenyn göms, ett stort kryss tar en ut, och framstegsraden har spårets färg.
  const el = h(`<section class="page lesson" data-tc="${esc(lesson.trackId)}" aria-labelledby="lesson-h">
    <div class="lesson-top">
      <a class="lesson-close" href="#/lar?kapitel=${chapter.id}" title="Avsluta lektionen"><span aria-hidden="true">✕</span><span class="sr-only">Avsluta lektionen och gå tillbaka till ${esc(chapter.title)}</span></a>
      <div class="lesson-progress" role="progressbar" aria-label="Framsteg i lektionen" aria-valuemin="0" aria-valuemax="${total + 1}">${Array.from({ length: total + 1 }, () => '<span class="seg"></span>').join('')}</div>
      <span class="row gap lesson-tools">
        <button class="icon-toggle" type="button" data-sound-toggle></button>
        <button class="btn ghost small" type="button" data-help aria-expanded="false"><span class="help-long">Jag vill ha hjälp</span><span class="help-short" aria-hidden="true">Hjälp</span></button>
      </span>
    </div>
    <p class="lesson-crumb"><a href="#/lar?kapitel=${chapter.id}">${esc(chapter.title)}</a>${lesson.pixel || lesson.game ? '' : ` · <a href="#/fusklapp/${chapter.id}">Fusklapp</a>`}</p>
    <h1 id="lesson-h">${esc(lesson.title)}</h1>
    <p class="lesson-meta">${esc(track.name)} · ${esc(TIER_NAMES[lesson.tier])} · cirka ${lessonMinutes(lesson)} minuter${wasCompleted ? ' · Avklarad tidigare' : ''}</p>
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
  // Senaste felet i lektionen, för "Fortsätt där du var" (Masterplan V3).
  let lastMiss = null;
  // Övningar där eleven själv valde hjälp ("Jag vill ha hjälp"). Visas ärligt på slutskärmen.
  const helped = new Set();
  const sawSolution = new Set(); // övningar där eleven har sett ett lösningsförslag
  let twin = null;
  let curEx = null;

  const persist = (now = false) => {
    clearTimeout(saveTimer);
    const doSave = () => store.update((p) => saveLessonState(p, lesson.id, state));
    if (now) doSave(); else saveTimer = setTimeout(doSave, 700);
  };

  const updateBar = () => {
    bar.setAttribute('aria-valuenow', String(state.step));
    bar.setAttribute('aria-valuetext', state.step === 0 ? 'Läs' : `Övning ${Math.min(state.step, total)} av ${total}`);
    bar.querySelectorAll('.seg').forEach((seg, k) => {
      const done = k === 0 ? state.step > 0 : !!state.solved[seq[k - 1]];
      seg.classList.toggle('done', done);
      seg.classList.toggle('cur', k === state.step);
    });
  };

  // Ljud av och på direkt i lektionen. Ljudet är på från början, men lågt.
  const renderSound = () => {
    const b = el.querySelector('[data-sound-toggle]');
    const on_ = pref(store.state, 'sound');
    b.setAttribute('aria-pressed', String(on_));
    b.setAttribute('aria-label', on_ ? 'Ljud på. Tryck för att stänga av.' : 'Ljud av. Tryck för att sätta på.');
    b.title = on_ ? 'Ljud på' : 'Ljud av';
    b.innerHTML = `<span aria-hidden="true">${on_ ? '🔊' : '🔇'}</span>`;
  };
  renderSound();
  document.body.classList.add('focus-lesson');

  // Gissa först: en ny lektion börjar med förutsäg-frågan innan Läs och prova.
  // Ett fel svar räknas inte. Rätt svar räknas som löst.
  const first = lesson.exercises[seq[0]];
  let warm = !wasCompleted && state.step === 0 && !Object.keys(state.solved).length && !lesson.pixel
    && first && first.type === 'choice' && first.code && first.out && ['python', 'csharp', 'web'].includes(lesson.lang);

  ctx.app.codeSource = () => (current && current.context ? { code: (current.code && current.code()) || '', lang: lesson.lang, from: 'lektion', context: current.context() } : null);

  // Läs och prova: texten, sedan exemplet i ett kodfält där man kan ändra, köra och
  // köra steg för steg. Tanken från futurecoder: läs lite, prova direkt, se vad som händer.
  let exEditor = null;
  let exTrace = null;
  let exTimer = null;
  const runnable = !lesson.pixel && (lesson.lang === 'python' || lesson.lang === 'csharp');
  const isSqlLesson = lesson.lang === 'sql';
  const editable = runnable || (!lesson.pixel && (lesson.lang === 'web' || isSqlLesson));
  const closeExTrace = () => { if (exTrace) { exTrace.destroy(); exTrace = null; } };

  const showRead = () => {
    if (current && current.destroy) current.destroy();
    if (twin) { twin.destroy(); twin = null; }
    current = null;
    closeExTrace();
    theory.hidden = true;
    el.querySelector('.lesson-body').classList.remove('practicing');
    const isWeb = lesson.lang === 'web';
    const tips = lesson.tryIt || (editable ? [isWeb ? 'Ändra något i exemplet, till exempel en text eller en färg, och se vad som händer i förhandsvisningen.' : isSqlLesson ? 'Ändra frågan, till exempel en kolumn, ett villkor eller sorteringen, och kör igen. Blev resultatet som du trodde?' : 'Ändra något i exemplet, till exempel ett tal eller en text, och kör igen. Stämde det du trodde?'] : []);
    const warmHtml = warm ? `<article class="card warmup" aria-labelledby="warm-h">
      <h2 class="step-label" id="warm-h">Gissa först</h2>
      <p>Innan du läser: vad tror du att koden gör? Det gör inget om du gissar fel, det räknas inte.</p>
      <pre class="code-block"><code>${esc(first.code)}</code></pre>
      <p class="ex-prompt">${inline(first.prompt)}</p>
      <fieldset class="choices"><legend class="sr-only">Din gissning</legend>
        ${first.options.map((o, k) => `<label class="choice"><input type="radio" name="warm" value="${k}"><span>${o.includes('\n') ? `<pre>${esc(o)}</pre>` : esc(o)}</span></label>`).join('')}
      </fieldset>
      <div class="feedback" role="status" aria-live="polite"></div>
      <div class="row gap end wrap">
        <button class="btn ghost" type="button" data-warm-skip>Hoppa över</button>
        <button class="btn primary" type="button" data-warm-check>Gissa</button>
      </div>
    </article>` : '';
    stage.innerHTML = `${warmHtml}<article class="card read"${warm ? ' hidden' : ''}>
      <h2 class="step-label">${editable ? 'Läs och prova' : 'Läs'}</h2>
      ${readText(lesson)}
      <h3 class="ex-h">${lesson.lang === 'text' ? 'Så här kan det se ut' : 'Exempel'}</h3>
      ${runnable ? '<p class="predict-nudge">Innan du kör: läs exemplet rad för rad och gissa vad som skrivs ut. Kör sedan och jämför.</p>' : ''}
      ${editable ? '<div class="example-editor"></div>' : `<pre class="code-block"><code>${esc(lesson.example)}</code></pre>`}
      ${lesson.exampleInput ? `<p class="tiny muted">Indata när exemplet körs, en rad per läsning: <code>${esc(lesson.exampleInput.replace(/\n$/, '').split('\n').join(' ⏎ '))}</code></p>` : ''}
      ${lesson.pixel ? '<div class="read-stage"></div><div class="row"><button class="btn secondary small" type="button" data-run-pixel>Kör exemplet</button></div>' : lesson.lang === 'text' ? (lesson.trackId === 'git' ? '<p class="tiny muted">Kodstig kan inte köra en riktig terminal. Öva kommandona här och prova dem sedan på din egen dator.</p>' : '') : isWeb ? `<div class="preview"><span class="output-label">Så här ser det ut</span><iframe title="Exemplets resultat" sandbox="" referrerpolicy="no-referrer"></iframe></div>
        <div class="row gap wrap"><button class="btn ghost small" type="button" data-reset-example hidden>Återställ exemplet</button></div>`
        : isSqlLesson ? `<div class="row gap wrap">
            <button class="btn secondary small" type="button" data-run-sql>Kör exemplet</button>
            <button class="btn ghost small" type="button" data-reset-example hidden>Återställ exemplet</button>
          </div>
          <div class="sql-result output" hidden><span class="output-label">Resultat</span><div class="sql-out"></div></div>
          ${lesson.setup ? '<details class="sql-tables"><summary>Tabellerna</summary><div class="sql-tables-body"></div></details>' : ''}`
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
      <div class="row end start-row"><button class="btn primary" type="button" data-start>${Object.keys(state.solved).length ? 'Fortsätt öva' : 'Börja öva'}</button></div>
    </article>`;
    const ifr = stage.querySelector('iframe');
    // SQL: tabellerna laddas första gången de fälls ut (toggle bubblar inte, så lyssna direkt).
    const tablesBox = stage.querySelector('details.sql-tables');
    if (tablesBox) tablesBox.addEventListener('toggle', async () => {
      if (!tablesBox.open || tablesBox.dataset.loaded) return;
      tablesBox.dataset.loaded = '1';
      const tables = await sqlTables(lesson.setup || '');
      tablesBox.querySelector('.sql-tables-body').innerHTML = tables.map((t) => sqlTableHtml(t.name, t.columns, t.rows, 12)).join('');
    });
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
  let whyAsked = false;

  const showExercise = (pos) => {
    if (current && current.destroy) current.destroy();
    if (twin) { twin.destroy(); twin = null; }
    if (readStage) { readStage.destroy(); readStage = null; }
    closeExTrace();
    clearTimeout(exTimer);
    exEditor = null;
    theory.hidden = false;
    el.querySelector('.lesson-body').classList.add('practicing');
    const i = seq[pos];
    const ex = lesson.exercises[i];
    curEx = { i, ex };
    const wrap = h(`<article class="card exercise-card" data-i="${i}">
      <h2 class="step-label">Övning ${pos + 1} av ${total}</h2>
      <div class="help-slot"></div>
      <div class="ex-host"></div>
      <div class="row between nav-row answer-bar">
        <button class="btn ghost" type="button" data-prev>${pos === 0 ? 'Läs igen' : 'Föregående'}</button>
        <span class="ab-milo" aria-hidden="true">${miloSvg(state.solved[i] ? 'nod' : 'think', { decorative: true })}</span>
        <p class="answer-status"></p>
        <button class="btn primary" type="button" data-next ${state.solved[i] ? '' : 'hidden'}>${pos === total - 1 ? 'Avsluta lektionen' : 'Fortsätt'}</button>
      </div>
    </article>`);
    const barStatus = wrap.querySelector('.answer-status');
    const setBar = (kind, text) => {
      const navRow = wrap.querySelector('.nav-row');
      navRow.classList.remove('is-good', 'is-bad');
      if (kind) navRow.classList.add(`is-${kind}`);
      barStatus.innerHTML = text;
      // Milo följer lektionen: funderar, nickar vid rätt, tröstar vid fel.
      wrap.querySelector('.ab-milo').innerHTML = miloSvg(kind === 'good' ? 'nod' : kind === 'bad' ? 'comfort' : 'think', { decorative: true });
    };
    if (state.solved[i]) setBar('good', '<span class="ab-icon" aria-hidden="true">✓</span> Klar');
    current = renderExercise(ex, {
      onAskWhy: () => ctx.openMilo({ attach: true, prefill: 'Varför blev det fel? Ge mig en ledtråd, inte svaret.' }),
      // "Säg det med egna ord först" en gång per lektion. Sedan står förklaringen direkt.
      askWhy: () => (whyAsked ? false : (whyAsked = true)),
      lang: lesson.lang,
      saved: state.answers[i],
      solved: !!state.solved[i],
      idPrefix: `${lesson.id}-${i}`,
      example: lesson.example,
      soundOn: () => pref(store.state, 'sound'),
      onChange: (v) => { state.answers[i] = v; persist(); },
      onAttempt: (ok, res) => {
        lastMiss = ok ? null : { step: state.step, title: res && res.title };
        // Första försöket på övningen (den här gången) räknas för minne och nivå.
        if (!attempted.has(i) && !state.solved[i]) { attempted.add(i); store.update((p) => recordAnswer(p, lesson, ex, ok)); }
        if (!ok && !state.missed.includes(i)) { state.missed.push(i); persist(); }
        if (!ok) setBar('bad', '<span class="ab-icon" aria-hidden="true">↻</span> Försök igen.');
      },
      onSolved: () => {
        state.solved[i] = true;
        persist(true);
        updateBar();
        setBar('good', `<span class="ab-icon" aria-hidden="true">✓</span> ${esc(PRAISE[(pos + lesson.order) % PRAISE.length])}`);
        const nb = wrap.querySelector('[data-next]');
        nb.hidden = false;
        nb.focus({ preventScroll: true });
        reveal(wrap.querySelector('.feedback') || nb, nb);
        // Tvillinguppgift (etapp C): efter ett lösningsförslag, en liknande uppgift utan hjälp.
        if (sawSolution.has(i) || (current && current.sawSolution && current.sawSolution())) offerTwin(wrap, i, ex);
      },
    });
    wrap.querySelector('.ex-host').append(current.el);
    stage.replaceChildren(wrap);
  };

  // En liknande uppgift: samma övning med andra värden om den kan varieras, annars en
  // övning med samma begrepp och samma sort från den här eller en tidigare lektion.
  const QUICK = ['choice', 'fill', 'order', 'findline', 'trace'];
  const family = (e) => (QUICK.includes(e.type) ? 'quick' : e.type === 'debug' ? 'code' : e.type);
  const pickTwin = async (i, ex) => {
    if (ex.vary) {
      const v = await makeVariant(ex, lesson.lang, { seed: `tvilling:${lesson.id}:${i}:${Date.now()}`, run: (lang, code) => runCode(lang, code, [], {}) }).catch(() => null);
      if (v) return { lesson, i, ex: v };
    }
    const want = new Set(conceptsOf(ex, lesson.lang));
    const fam = family(ex);
    const same = (l, k, e) => !(l === lesson && k === i) && family(e) === fam && !e.pixel && !e.game && !e.derived;
    // Övningar i lektionen som inte visas i ordningen (första lektionens extra).
    for (const [k, e] of lesson.exercises.entries()) if (!seq.includes(k) && same(lesson, k, e)) return { lesson, i: k, ex: e };
    const earlier = LESSONS.filter((l) => l.trackId === lesson.trackId && l.order < lesson.order && l.exercises).reverse();
    for (const l of earlier) {
      for (const [k, e] of l.exercises.entries()) {
        if (!same(l, k, e)) continue;
        if (!want.size || conceptsOf(e, l.lang).some((c) => want.has(c))) return { lesson: l, i: k, ex: e };
      }
    }
    return null;
  };
  const offerTwin = async (wrap, i, ex) => {
    const pick = await pickTwin(i, ex);
    if (!pick || !wrap.isConnected) return;
    if (twin) twin.destroy();
    const box = h(`<section class="twin card" aria-labelledby="twin-h-${i}">
      <p class="eyebrow">Tvillinguppgift</p>
      <h3 id="twin-h-${i}">Prova en liknande uppgift, utan hjälp</h3>
      <p class="small muted">Du såg ett lösningsförslag. Klarar du en liknande uppgift själv sitter det på riktigt. Du kan hoppa över den.</p>
      <div class="twin-host"></div>
    </section>`);
    let first = true;
    twin = renderExercise(pick.ex, {
      lang: pick.lesson.lang,
      idPrefix: `twin-${lesson.id}-${i}`,
      example: pick.lesson.example,
      soundOn: () => pref(store.state, 'sound'),
      onAttempt: (ok) => {
        // Första försöket räknas som ett eget belägg för begreppen.
        if (first) { first = false; store.update((p) => recordAnswer(p, pick.lesson, pick.ex, ok)); }
      },
      onSolved: () => { box.querySelector('.twin-host').insertAdjacentHTML('beforeend', '<p class="good-text small" role="status">Snyggt, den klarade du själv!</p>'); },
    });
    box.querySelector('.twin-host').append(twin.el);
    wrap.querySelector('.nav-row').before(box);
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

  // "Jag vill ha hjälp" (Masterplan V3, etapp 3): eleven väljer vilken sorts hjälp
  // som passar just nu. Varje val öppnar något som redan finns, i stället för en ny fråga.
  // Etapp C: en hjälpknapp med tre val, och resten under "Fler sätt". Milo finns där
  // bara när den kan köras på enheten.
  const HELP = [
    ['hint', 'Ledtråd'],
    ['syntax', 'Visa exemplet'],
    ['solution', 'Lösningsförslag'],
  ];
  const HELP_MORE = [
    ['start', 'Jag vet inte var jag ska börja'],
    ['what', 'Jag förstår inte vad som händer'],
    ['right', 'Jag tror att mitt svar är rätt'],
    ['time', 'Jag har ont om tid'],
  ];
  const toggleHelp = (btn) => {
    const slot = stage.querySelector('.help-slot');
    if (!slot || !curEx) { ctx.navigate('/fastnat'); return; }
    const open = !slot.innerHTML;
    btn.setAttribute('aria-expanded', String(open));
    slot.innerHTML = open ? `<section class="help-pick" aria-label="Välj hjälp">
      <p class="small"><strong>Vad behöver du just nu?</strong> Ditt svar står kvar, vad du än väljer.</p>
      <div class="help-choices">${HELP.map(([k, t]) => `<button class="btn secondary small" type="button" data-help-pick="${k}">${t}</button>`).join('')}</div>
      <details class="help-more"><summary>Fler sätt</summary><div class="help-choices">${HELP_MORE.map(([k, t]) => `<button class="btn ghost small" type="button" data-help-pick="${k}">${t}</button>`).join('')}${miloAvailable() ? '<button class="btn ghost small" type="button" data-milo-lesson>Fråga Milo</button>' : ''}</div></details>
      <div class="help-answer" role="status" aria-live="polite"></div>
    </section>` : '';
  };
  const pickHelp = (kind) => {
    const box = stage.querySelector('.help-answer');
    if (!box || !curEx) return;
    const { i, ex } = curEx;
    const isCode = ['code', 'debug'].includes(ex.type);
    const traceBtn = stage.querySelector('[data-ex-trace]');
    const openTheory = () => { const d = theory.querySelector('details'); d.open = true; theory.hidden = false; };
    if (kind === 'hint') {
      // Nästa ledtråd i trappan om det finns en, annars övningens egen ledtråd.
      const more = stage.querySelector('[data-ladder-more]');
      if (more && !/lösningsförslag/i.test(more.textContent)) { more.click(); box.innerHTML = '<p>Ledtråden står under din kod.</p>'; } else box.innerHTML = `<p>${ex.hint ? inline(ex.hint) : 'Läs uppgiften en gång till och leta efter det enda som ska hända. Teorin och exemplet finns bredvid.'}</p>`;
      helped.add(i);
    } else if (kind === 'start') {
      box.innerHTML = `<p>${ex.hint ? `${inline(ex.hint)} ` : ''}Gör problemet mindre: ${isCode ? 'skriv bara första raden, kör, och se vad som händer. Bygg sedan vidare en rad i taget.' : 'läs uppgiften en gång till och leta efter det enda som ska hända.'}</p>
        <p class="small">Teorin och exemplet finns bredvid övningen. <a href="#/fastnat">Fler sätt att ta sig vidare</a></p>`;
      openTheory();
      helped.add(i);
    } else if (kind === 'what') {
      if (traceBtn) { box.innerHTML = '<p>Kör koden steg för steg. Du ser varje rad och vad variablerna har för värden.</p>'; traceBtn.click(); } else { box.innerHTML = '<p>Läs exemplet i teorin rad för rad och säg högt vad varje rad gör. Jämför sedan med uppgiften.</p>'; openTheory(); }
    } else if (kind === 'syntax') {
      openTheory();
      box.innerHTML = `<p>Exemplet bredvid visar hur det skrivs. Det är inte fusk att titta, det är så programmerare jobbar. ${lesson.pixel || lesson.game ? '' : `Allt från kapitlet på ett ställe: <a href="#/fusklapp/${chapter.id}">fusklappen</a>.`}</p>`;
    } else if (kind === 'right') {
      box.innerHTML = `<p>Tryck på Kontrollera. I återkopplingen ser du ${isCode ? 'vad din kod skrev ut och vad som väntades, för det första testet som skiljer sig' : 'varför svaret inte stämmer än'}. Jämför dem tecken för tecken.</p>
        <p class="small">Tror du ändå att Kodstig rättar fel kan du kopiera en rapport och skicka den till den som gör Kodstig. Ingenting skickas automatiskt.</p>
        <label class="row gap small"><input type="checkbox" data-help-code> Ta med mitt svar</label>
        <div class="row gap wrap"><button class="btn ghost small" type="button" data-help-copy>Kopiera rapporten</button></div>
        <p class="tiny muted" data-help-msg role="status"></p>`;
    } else if (kind === 'solution' && !attempted.has(i) && !state.solved[i]) {
      // Lösningsförslaget kräver ett försök först (etapp C).
      box.innerHTML = '<p>Gör ett försök först, även om du är osäker. Sedan kan du se ett lösningsförslag. Vill du ha en knuff på vägen? Välj Ledtråd.</p>';
    } else if (kind === 'solution') {
      sawSolution.add(i);
      const sol = ex.type === 'choice' ? ex.options[ex.answer] : ex.type === 'fill' ? ex.answers.map((a) => a[0]).join('  ·  ') : ex.type === 'order' ? ex.lines.join('\n') : ex.type === 'findline' ? `Rad ${ex.line}` : ex.solution;
      helped.add(i);
      box.innerHTML = sol
        ? `<p>Ett lösningsförslag. Läs det, stäng det och skriv sedan själv. Ditt svar står kvar.</p><details class="solution-peek" open><summary>Lösningsförslaget</summary><pre class="code-block small"><code>${esc(String(sol))}</code></pre></details>`
        : '<p>Den här övningen har inget färdigt förslag. Prova Kör steg för steg, eller fråga Milo om en ledtråd.</p>';
    } else if (kind === 'time') {
      box.innerHTML = '<p>Bra att du säger till. Allt du har skrivit är sparat, och nästa gång börjar du precis här.</p><div class="row gap wrap"><a class="btn secondary small" href="#/lar">Spara och sluta för i dag</a></div>';
    }
    announce(box.textContent.slice(0, 160));
  };

  const finish = () => {
    const firstTime = !store.state.completed[lesson.id];
    let newBadges = [];
    const lines = [];
    const missed = state.missed;
    if (helped.size) lines.push(`Du valde hjälp på ${helped.size === 1 ? 'en övning' : `${helped.size} övningar`}. Det är helt okej. Nästa gång kan du prova samma sak utan.`);
    else if (!missed.length) lines.push('Allt rätt på första försöket, utan hjälp.');
    if (firstTime) {
      store.update((p) => {
        completeLesson(p, lesson.id); scheduleLesson(p, lesson.id, missed); saveLessonState(p, lesson.id, { step: 0, answers: {}, solved: {} });
        // Märken som låses upp här visas på slutskärmen i stället för som en notis.
        if (p.badgesReady) { newBadges = unseenBadges(p); recordBadges(p, newBadges.map((b) => b.id)); }
      });
      lines.push(`+${TIER_XP[lesson.tier]} XP`);
    } else {
      store.update((p) => saveLessonState(p, lesson.id, { step: 0, answers: {}, solved: {} }));
      lines.push('Bra att repetera! XP får du bara första gången, men träningen räknas alltid.');
    }
    const next = LESSONS.find((l) => l.order === lesson.order + 1 && l.trackId === lesson.trackId);
    announce('Lektionen är klar.');
    const after = streakInfo(store.state);
    openCelebration({
      title: lesson.title,
      lines,
      learned: learnedFrom(lesson),
      struggled: missed.length >= Math.max(2, Math.ceil(total / 2)),
      badges: newBadges,
      days: after.daysCoded ? { n: after.daysCoded, streak: after.streak, streakOn: pref(store.state, 'streak') } : null,
      hook: next ? hookFor(next.id) : null,
      next: next ? { title: next.title, minutes: lessonMinutes(next) } : null,
      soundOn: () => pref(store.state, 'sound'),
      primary: next ? { label: 'Fortsätt', ariaLabel: `Fortsätt med ${next.title}`, onClick: () => ctx.navigate(`/lektion/${next.id}`) } : { label: 'Till lärstigen', onClick: () => ctx.navigate('/lar') },
      secondary: next ? { label: 'Klar för nu, till lärstigen', onClick: () => ctx.navigate(`/lar?kapitel=${chapter.id}`) } : null,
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
    on(el, 'click', '[data-help]', (e, b) => toggleHelp(b)),
    on(el, 'click', '[data-help-pick]', (e, b) => pickHelp(b.dataset.helpPick)),
    on(el, 'click', '[data-help-copy]', async () => {
      const msg = el.querySelector('[data-help-msg]');
      const withCode = el.querySelector('[data-help-code]')?.checked;
      const code = withCode && current && current.code ? current.code() : null;
      const text = ['Kodstig: rättningen kan vara fel', `Lektion: ${lesson.id}, övning ${curEx ? curEx.i + 1 : '?'} (${curEx ? curEx.ex.type : '?'})`, 'Kategori: jag tror att mitt svar är rätt', code ? `Svar:\n${code}` : 'Svar: inte med'].join('\n');
      try { await navigator.clipboard.writeText(text); msg.textContent = 'Rapporten är kopierad.'; } catch { msg.textContent = text; }
    }),
    on(el, 'click', '[data-sound-toggle]', () => {
      store.update((p) => setPref(p, 'sound', !pref(p, 'sound')));
      window.dispatchEvent(new Event('kodstig:sound'));
      renderSound();
      announce(pref(store.state, 'sound') ? 'Ljudet är på.' : 'Ljudet är av.');
    }),
    on(el, 'click', '[data-warm-check]', () => {
      const card = stage.querySelector('.warmup');
      const sel = card.querySelector('input[name="warm"]:checked');
      const fb = card.querySelector('.feedback');
      if (!sel) { fb.className = 'feedback info'; fb.textContent = 'Välj en gissning först, eller hoppa över.'; return; }
      const k = Number(sel.value);
      const right = k === first.answer;
      fb.className = `feedback ${right ? 'good' : 'info'}`;
      fb.innerHTML = right
        ? `<p class="fb-title"><span class="fb-icon" aria-hidden="true">✓</span><strong>Rätt gissat!</strong></p><p>${inline(first.explain || '')}</p><p class="tiny muted">Den här frågan är redan klar. Läs nu varför.</p>`
        : `<p class="fb-title"><span class="fb-icon" aria-hidden="true">💡</span><strong>Inte riktigt, men bra tänkt. Nu ska vi se varför.</strong></p>${first.why && first.why[k] ? `<p>${inline(first.why[k])}</p>` : ''}<p class="tiny muted">Det räknas inte. Läs och prova, sedan får du frågan igen.</p>`;
      if (right) {
        state.solved[seq[0]] = true;
        state.answers[seq[0]] = k;
        persist(true);
        updateBar();
        if (pref(store.state, 'sound')) playCorrect();
      }
      card.querySelectorAll('input').forEach((x) => { x.disabled = true; });
      card.querySelector('[data-warm-check]').remove();
      const skip = card.querySelector('[data-warm-skip]');
      skip.textContent = 'Läs och prova';
      skip.className = 'btn primary';
      skip.focus();
    }),
    on(el, 'click', '[data-warm-skip]', () => {
      warm = false;
      const card = stage.querySelector('.warmup');
      const read = stage.querySelector('.read');
      read.hidden = false;
      const answered = card.querySelector('.feedback').textContent.trim();
      if (answered) card.classList.add('done'); else card.remove();
      card.querySelector('.row')?.remove();
      const lbl = read.querySelector('.step-label');
      lbl.setAttribute('tabindex', '-1');
      lbl.focus({ preventScroll: true });
      reveal(read, read, { align: 'top' });
    }),
    // Enter går vidare: Kontrollera, och sedan Fortsätt. Inte i kodfält eller på knappar.
    on(el, 'keydown', '.exercise-card', (e) => {
      if (e.key !== 'Enter' || e.defaultPrevented || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target.closest('textarea, button, a, summary, select, [contenteditable]')) return;
      const next = stage.querySelector('[data-next]:not([hidden])');
      const check = stage.querySelector('[data-check]:not([hidden])');
      if (next) { e.preventDefault(); next.click(); } else if (check && !check.disabled) { e.preventDefault(); check.click(); }
    }),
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
    // SQL: exemplet körs mot lektionens tabeller, och resultatet visas som en tabell.
    on(el, 'click', '[data-run-sql]', async (e, b) => {
      b.disabled = true;
      const run = await runSql(lesson.setup || '', exEditor ? exEditor.value : lesson.example);
      b.disabled = false;
      const box = stage.querySelector('.sql-result');
      box.hidden = false;
      box.querySelector('.sql-out').innerHTML = run.error ? `<p class="err-inline">${esc(run.error.kind)}: ${esc(run.error.message)}</p>`
        : run.columns.length ? sqlTableHtml('', run.columns, run.rows, 50) : '<p class="tiny muted">Frågan kördes men gav ingen tabell.</p>';
    }),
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
      // Fortsätt där du var: nästa steg som en mening. En klar lektion tar bort kortet.
      const href = `#/lektion/${lesson.id}`;
      if (store.state.completed[lesson.id]) {
        if (store.state.resume && store.state.resume.href === href) store.update((p) => setResume(p, null));
      } else if (state.step > 0) {
        const text = lastMiss && lastMiss.step === state.step
          ? `Övning ${state.step} av ${total}: ${String(lastMiss.title || 'inte riktigt än').replace(/[.!]?$/, '.')} Ditt svar finns kvar, och ledtrådarna också.`
          : `Du är på övning ${Math.min(state.step, total)} av ${total}. Allt du har skrivit finns kvar.`;
        store.update((p) => setResume(p, { href, title: lesson.title, text }));
      }
      clearTimeout(exTimer);
      closeExTrace();
      if (current && current.destroy) current.destroy();
      if (twin) { twin.destroy(); twin = null; }
      if (readStage) readStage.destroy();
      document.body.classList.remove('focus-lesson');
      cleanups.forEach((f) => f());
      ctx.app.codeSource = null;
    },
  };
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

// Korta, varierade beröm i svarspanelen.
const PRAISE = ['Rätt! Snyggt.', 'Rätt! Bra jobbat.', 'Precis rätt.', 'Rätt! Du fattar det här.', 'Helt rätt.'];

export { codeEditor };
