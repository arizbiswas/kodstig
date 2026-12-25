// En övning: flerval, lucka, kod, felsökning eller HTML/CSS med förhandsvisning.
// Obegränsade försök. Vid fel visas en ledtrådstrappa: först var felet är, sedan
// begreppet, vad som kan ändras, ett liknande exempel och sist ett lösningsförslag.
import { h, esc, on, codeEditor, announce, reveal } from './dom.js';
import { grade, show, orderLines, shuffled, worldTarget, traceDisplay, traceRows } from '../engine/grade.js';
import { runCode, runPixelCode, runGameSim, checkWeb, previewFor, traceCode, runSql, sqlTables } from '../engine/runner.js';
import { mountTracer } from './tracer.js';
import { quickFix } from '../engine/quickfix.js';
import { createGameStage } from './game-stage.js';
import { createStage } from './pixel-stage.js';
import { getHints } from '../engine/hints.js';
import { playCorrect, playWrong, buzz } from './media.js';

const TYPE_LABEL = { choice: 'Flerval', fill: 'Fyll i', code: 'Skriv kod', debug: 'Hitta felet', web: 'Bygg', order: 'Ordna raderna', findline: 'Hitta raden', trace: 'Spåra', sql: 'Skriv en fråga', world: 'Styr hjälten', game: 'Bygg spelet' };
const pixelRunner = (lang, code, level) => runPixelCode(lang, code, { level });
// Övningar i Pixelvärlden har en bana (level) eller ritar (draw / pixel).
const isPixel = (ex) => ex.type === 'world' || !!ex.level || (!!ex.pixel && ex.type !== 'game' && !ex.game);
const kindLabel = (ex) => {
  if (ex.type === 'world') return ex.draw ? 'Rita som målbilden' : ex.debug ? 'Rätta buggen' : 'Styr hjälten';
  if (ex.type === 'game') return ex.debug ? 'Rätta buggen' : 'Bygg spelet';
  if (ex.type === 'choice' && isPixel(ex)) return 'Förutsäg';
  if (ex.type === 'choice' && ex.review) return 'Granska koden';
  return TYPE_LABEL[ex.type];
};

// Lösningsförslaget låses upp efter så här många misslyckade försök.
const SOLUTION_AFTER = 2;
// Ledtrådarna kommer i lugn takt (etapp C): nästa öppnas efter ett nytt försök,
// eller när man har tänkt en stund.
const HINT_WAIT_MS = 15000;

export function renderExercise(ex, { lang, saved, solved = false, onChange, onSolved, onAttempt, onAskWhy = null, askWhy: askWhyFirst = () => false, soundOn = () => true, idPrefix = 'ex', example = '' }) {
  const isCode = ex.type === 'code' || ex.type === 'debug';
  const isWorld = ex.type === 'world';
  const isGame = ex.type === 'game';
  const isSql = ex.type === 'sql';
  const textLang = lang === 'python' || lang === 'csharp';
  // Förutsäg och kör: efter svaret kan eleven köra koden och se vad som verkligen händer.
  const canSeeRun = ex.type === 'choice' && !!ex.code && !!ex.out && textLang && !isPixel(ex);
  // Steg för steg i vanliga kodövningar, som Kodlabbet.
  const canTrace = isCode && textLang && !isPixel(ex) && !ex.pixel && !ex.game;
  const el = h(`<div class="exercise${isPixel(ex) ? ' is-pixel' : ''}" data-type="${ex.type}">
    <p class="ex-kind">${kindLabel(ex)}</p>
    <div class="ex-prompt">${prompt(ex.prompt)}</div>
    ${ex.type === 'choice' && ex.code ? `<pre class="code-block"><code>${esc(ex.code)}</code></pre>` : ''}
    ${inputNote(ex)}
    <div class="ex-input"></div>
    ${canTrace ? '<div class="ex-trace"></div>' : ''}
    ${isPixel(ex) || isGame ? '<div class="ex-stage"></div>' : ''}
    <div class="feedback" role="status" aria-live="polite"></div>
    <div class="ex-actions row gap wrap">
      ${isCode || isWorld || isGame || isSql ? `<button class="btn secondary" type="button" data-run>${isGame ? 'Spela' : isSql ? 'Kör frågan' : 'Kör'}</button>` : ''}
      ${isPixel(ex) && !isWorld ? '<button class="btn secondary" type="button" data-px-see hidden>Kör och se</button>' : ''}
      ${canTrace ? '<button class="btn ghost" type="button" data-ex-trace>Kör steg för steg</button>' : ''}
      ${canSeeRun ? '<button class="btn secondary" type="button" data-see-run hidden>Kör koden och se</button>' : ''}
      <button class="btn primary" type="button" data-check>${solved ? 'Kontrollera igen' : 'Kontrollera'}</button>
    </div>
    ${canSeeRun ? '<div class="see-run"></div>' : ''}
    <div class="ladder-slot"></div>
  </div>`);
  const input = el.querySelector('.ex-input');
  const fb = el.querySelector('.feedback');
  let attempts = 0;
  let lastRes = null;
  let ladder = null; // { steps, shown, sol }
  let sawSolution = false; // eleven har öppnat lösningsförslaget i trappan
  let exTrace = null;
  const closeTrace = () => { if (exTrace) { exTrace.destroy(); exTrace = null; } };
  let getAnswer;
  let editor = null;
  // Scenen i Pixelvärlden: startläget syns direkt, och körningen spelas upp efter Kör.
  let stage = null;
  if (isPixel(ex)) {
    stage = createStage({ onLine: (line) => editor && editor.highlight(line) });
    el.querySelector('.ex-stage').append(stage.el);
    stage.setLevel(ex.level || null);
    if (ex.draw) worldTarget(ex, lang, pixelRunner).then((t) => { if (t && el.isConnected) stage.setTarget(t.canvases.length ? { canvas: t.canvases[t.canvases.length - 1] } : { lines: t.lines }); });
  }
  // Spel: en spelyta där eleven kan prova sitt spel med tangenterna.
  let game = null;
  if (isGame) {
    game = createGameStage({ onError: (e) => showOutput({ output: '', error: e }) });
    el.querySelector('.ex-stage').append(game.el);
  }
  // Koden som spelas upp efter en förutsägelse, ett pussel eller en lucka.
  const seeCode = () => {
    if (ex.type === 'order') return ex.lines.join('\n');
    if (ex.type === 'fill') { let k = 0; return ex.code.replace(/___/g, () => ex.answers[k++][0]); }
    return ex.code || '';
  };

  if (ex.type === 'choice') {
    const name = `${idPrefix}-choice`;
    input.innerHTML = `<fieldset class="choices"><legend class="sr-only">Välj ett svar</legend>
      ${ex.options.map((o, i) => `<label class="choice"><input type="radio" name="${name}" value="${i}" ${saved === i ? 'checked' : ''}><span>${o.includes('\n') ? `<pre>${esc(o)}</pre>` : esc(o)}</span></label>`).join('')}
    </fieldset>`;
    getAnswer = () => { const s = input.querySelector('input:checked'); return s ? Number(s.value) : null; };
    input.addEventListener('change', () => onChange && onChange(getAnswer()));
  } else if (ex.type === 'fill') {
    let i = 0;
    const parts = esc(ex.code).split('___');
    const html = parts.map((p, k) => (k === 0 ? p : `<input class="blank" data-i="${i}" aria-label="Lucka ${++i}" autocomplete="off" autocapitalize="off" spellcheck="false" size="${Math.max(4, Math.max(...ex.answers[i - 1].map((a) => a.length)) + 1)}">${p}`)).join('');
    input.innerHTML = `<pre class="code-block fill-code"><code>${html}</code></pre>`;
    const blanks = [...input.querySelectorAll('.blank')];
    if (Array.isArray(saved)) blanks.forEach((b, k) => { b.value = saved[k] ?? ''; });
    getAnswer = () => blanks.map((b) => b.value);
    input.addEventListener('input', () => onChange && onChange(getAnswer()));
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !el.classList.contains('solved')) { e.preventDefault(); check(); } });
  } else if (isCode || isWorld || isGame) {
    editor = codeEditor({ value: typeof saved === 'string' ? saved : ex.starter || '', lang, label: 'Din kod', rows: Math.min(16, Math.max(6, (ex.starter || '').split('\n').length + 3)), onInput: (v) => { closeTrace(); if (editor.el.classList.contains('has-error')) markErrorLine(null); onChange && onChange(v); } });
    input.append(editor.el);
    if (!isWorld && !isGame) input.insertAdjacentHTML('beforeend', '<div class="output" hidden><span class="output-label">Utskrift</span><pre></pre></div>');
    else el.querySelector('.ex-stage').insertAdjacentHTML('afterend', '<div class="output" hidden><span class="output-label">Utskrift</span><pre></pre></div>');
    getAnswer = () => editor.value;
  } else if (isSql) {
    // SQL: tabellerna överst, sedan frågan och resultatet som en tabell.
    input.innerHTML = '<details class="sql-tables" open><summary>Tabellerna</summary><div class="sql-tables-body"><p class="tiny muted">Laddar tabellerna…</p></div></details>';
    editor = codeEditor({ value: typeof saved === 'string' ? saved : ex.starter || '', lang: 'sql', label: 'Din SQL-fråga', rows: Math.min(12, Math.max(4, (ex.starter || '').split('\n').length + 2)), onInput: (v) => { onChange && onChange(v); } });
    input.append(editor.el);
    input.insertAdjacentHTML('beforeend', '<div class="sql-result output" hidden><span class="output-label">Resultat</span><div class="sql-out"></div></div>');
    sqlTables(ex.setup).then((tables) => {
      const body = input.querySelector('.sql-tables-body');
      if (body) body.innerHTML = tables.map((t) => sqlTableHtml(t.name, t.columns, t.rows, 8)).join('') || '<p class="tiny muted">Inga tabeller än.</p>';
    });
    getAnswer = () => editor.value;
  } else if (ex.type === 'order') {
    // Raderna blandas likadant varje gång, men aldrig i rätt ordning från början.
    const pool = shuffled(orderLines(ex), ex.prompt, ex.lines);
    let picked = [];
    if (Array.isArray(saved)) {
      const used = new Set();
      for (const line of saved) {
        const k = pool.findIndex((l, j) => l === line && !used.has(j));
        if (k >= 0) { used.add(k); picked.push(k); }
      }
    }
    const lineHtml = (l) => `<code>${esc(l) || '&nbsp;'}</code>`;
    const draw = (focusSel) => {
      const rest = pool.map((l, j) => j).filter((j) => !picked.includes(j));
      input.innerHTML = `<div class="order">
        <div class="row between order-head"><p class="order-label" id="${idPrefix}-ans">Ditt program</p>${picked.length > 1 ? '<button class="btn ghost small" type="button" data-order-clear>Börja om</button>' : ''}</div>
        <ol class="order-answer" aria-labelledby="${idPrefix}-ans">${picked.length ? picked.map((j, k) => `<li>
          <span class="order-line">${lineHtml(pool[j])}</span>
          <span class="order-tools">
            <button class="btn ghost small" type="button" data-up="${k}" aria-label="Flytta upp rad ${k + 1}" ${k === 0 ? 'disabled' : ''}>↑</button>
            <button class="btn ghost small" type="button" data-down="${k}" aria-label="Flytta ner rad ${k + 1}" ${k === picked.length - 1 ? 'disabled' : ''}>↓</button>
            <button class="btn ghost small" type="button" data-remove="${k}" aria-label="Ta bort rad ${k + 1}">✕</button>
          </span></li>`).join('') : '<li class="order-empty muted">Tryck på raderna nedanför i den ordning de ska stå.</li>'}</ol>
        <p class="order-label" id="${idPrefix}-pool">Rader att välja bland${(ex.distractors || []).length ? ' (alla behövs inte)' : ''}</p>
        <div class="order-pool" role="group" aria-labelledby="${idPrefix}-pool">${rest.map((j) => `<button class="order-pick" type="button" data-pick="${j}">${lineHtml(pool[j])}</button>`).join('') || '<p class="tiny muted">Alla rader är använda.</p>'}</div>
      </div>`;
      const f = focusSel && (input.querySelector(focusSel) || input.querySelector('.order-pick, [data-remove]'));
      if (f) f.focus({ preventScroll: true });
    };
    const change = (focusSel) => { draw(focusSel); onChange && onChange(getAnswer()); };
    draw();
    getAnswer = () => picked.map((j) => pool[j]);
    input.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || b.disabled || el.classList.contains('solved')) return;
      const d = b.dataset;
      if (d.pick !== undefined) { picked.push(Number(d.pick)); change('.order-pick'); }
      else if (d.orderClear !== undefined) { picked = []; change('.order-pick'); }
      else if (d.remove !== undefined) { picked.splice(Number(d.remove), 1); change(`[data-remove="${Math.min(Number(d.remove), picked.length - 1)}"]`); }
      else if (d.up !== undefined) { const k = Number(d.up); [picked[k - 1], picked[k]] = [picked[k], picked[k - 1]]; change(`[data-up="${k - 1}"]`); }
      else if (d.down !== undefined) { const k = Number(d.down); [picked[k + 1], picked[k]] = [picked[k], picked[k + 1]]; change(`[data-down="${k + 1}"]`); }
    });
  } else if (ex.type === 'findline') {
    // Hitta raden: varje kodrad är ett val. Tomma rader går inte att välja.
    const name = `${idPrefix}-line`;
    const lines = ex.code.split('\n');
    input.innerHTML = `<fieldset class="line-pick"><legend>Tryck på raden med felet.</legend>
      <ol class="code-block line-list">${lines.map((l, k) => (l.trim()
        ? `<li><label class="line-opt"><input type="radio" name="${name}" value="${k + 1}" ${saved === k + 1 ? 'checked' : ''}><span class="ln" aria-hidden="true">${k + 1}</span><code>${esc(l)}</code><span class="sr-only">, rad ${k + 1}</span></label></li>`
        : `<li class="line-blank" aria-hidden="true"><span class="ln">${k + 1}</span></li>`)).join('')}</ol>
    </fieldset>`;
    getAnswer = () => { const c = input.querySelector('input:checked'); return c ? Number(c.value) : null; };
    input.addEventListener('change', () => onChange && onChange(getAnswer()));
  } else if (ex.type === 'trace') {
    // Spåra: fyll i variablernas värden efter varje varv.
    const rows = traceRows(ex);
    input.innerHTML = `<pre class="code-block"><code>${esc(traceDisplay(ex.code))}</code></pre>
      <div class="table-wrap"><table class="trace-table">
        <caption class="sr-only">Värden efter varje varv</caption>
        <thead><tr><th scope="col">Varv</th>${ex.vars.map((v) => `<th scope="col"><code>${esc(v)}</code></th>`).join('')}</tr></thead>
        <tbody>${rows.map((r, ri) => `<tr><th scope="row">${ri + 1}</th>${r.map((_, ci) => `<td><input class="blank trace-cell" data-r="${ri}" data-c="${ci}" aria-label="${esc(ex.vars[ci])} efter varv ${ri + 1}" autocomplete="off" autocapitalize="off" spellcheck="false" size="${Math.max(3, Math.max(...rows.map((x) => x[ci].length)) + 1)}" value="${esc(Array.isArray(saved) && saved[ri] ? saved[ri][ci] ?? '' : '')}"></td>`).join('')}</tr>`).join('')}</tbody>
      </table></div>`;
    const cells = [...input.querySelectorAll('.trace-cell')];
    getAnswer = () => rows.map((r, ri) => r.map((_, ci) => cells.find((c) => +c.dataset.r === ri && +c.dataset.c === ci).value));
    input.addEventListener('input', () => onChange && onChange(getAnswer()));
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !el.classList.contains('solved')) { e.preventDefault(); check(); } });
  } else if (ex.type === 'web') {
    editor = codeEditor({ value: typeof saved === 'string' ? saved : ex.starter || '', lang: 'web', label: 'Din HTML och CSS', rows: 12, onInput: (v) => { onChange && onChange(v); schedulePreview(); } });
    input.classList.add('web-split');
    input.append(editor.el);
    input.insertAdjacentHTML('beforeend', '<div class="preview"><span class="output-label">Förhandsvisning</span><iframe title="Förhandsvisning av din sida" sandbox="" referrerpolicy="no-referrer"></iframe></div>');
    getAnswer = () => editor.value;
  }

  const iframe = el.querySelector('iframe');
  let pt = null;
  const updatePreview = () => { if (iframe) setFrame(iframe, previewFor(editor.value, !!ex.js)); };
  function schedulePreview() { clearTimeout(pt); pt = setTimeout(updatePreview, 300); }
  if (iframe) updatePreview();

  const setFeedback = (res) => {
    fb.className = `feedback ${res.ok ? 'good' : 'bad'}`;
    // Ett fel är ett block (expertgranskningen, etapp C): en mening om felet, raden och
    // en ledtråd. Datorns egen text ligger bakom "Visa datorns meddelande".
    const small = !res.ok && (isCode || isWorld || isGame) && textLang ? quickFix(lang, getAnswer(), res) : null;
    const errBlock = !res.ok && res.error;
    const where = errBlock && res.error.line ? ` på rad ${res.error.line}` : '';
    let html = `<p class="fb-title"><span class="fb-icon" aria-hidden="true">${res.ok ? '✓' : '↻'}</span><strong>${errBlock ? `Koden stannade${where}.` : esc(res.title)}</strong></p>`;
    if (small) html += `<p class="fb-small"><span class="fb-small-tag">Liten miss</span> ${prompt(small)}</p>`;
    if (res.tests && res.tests.length) {
      html += `<ul class="tests">${res.tests.map((t) => `<li class="${t.ok ? 'pass' : 'fail'}"><span class="t-icon" aria-hidden="true">${t.ok ? '✓' : '✗'}</span><span class="sr-only">${t.ok ? 'Klar:' : 'Inte klar:'}</span> ${esc(t.label)}${!t.ok && t.expected !== undefined ? `<div class="t-detail"><span>Förväntat: <code>${esc(t.expected)}</code></span><span>Ditt resultat: <code>${esc(t.got === '' ? '(tomt)' : t.got)}</code></span>${t.edge ? `<span class="edge">Gränsfall: ${esc(t.edge)}</span>` : ''}</div>` : ''}</li>`).join('')}</ul>`;
    }
    // Med en liten miss räcker den: ingen extra ledtråd under.
    const detail = res.ok ? res.detail : small ? null : firstHint(res);
    // Snabba frågor: "Varför?" efter rätt svar, men bara en gång per lektion (den som
    // anropar bestämmer). Annars står förklaringen direkt, så att man slipper ett extra tryck.
    const quick = ['choice', 'fill', 'order', 'findline', 'trace'].includes(ex.type);
    const askWhy = res.ok && detail && quick && askWhyFirst();
    if (askWhy) html += `<details class="why-ok"><summary><strong>Varför stämmer det?</strong> Säg det med egna ord först, öppna sedan.</summary><p class="fb-detail">${prompt(detail)}</p></details>`;
    else if (detail) html += `<p class="fb-detail">${res.ok ? `<strong>${quick ? 'Därför:' : 'Därför fungerar det:'}</strong> ` : '<strong>Ledtråd 1:</strong> '}${prompt(detail)}</p>`;
    // Rätt med egen kod: visa vårt förslag också, för det finns ofta flera bra sätt.
    if (res.ok && (isCode || isSql || ex.type === 'web') && ex.solution && editor && norm(editor.value) !== norm(ex.solution)) {
      html += `<details class="compare"><summary>Jämför med vårt förslag</summary>
        <p class="tiny muted">Din lösning fungerar. Så här skrev vi. Leta efter skillnader: finns det något du vill ta med dig?</p>
        <pre class="code-block small"><code>${esc(ex.solution)}</code></pre></details>`;
    }
    if (errBlock) html += `<details class="raw-err"><summary>Visa datorns meddelande</summary><p class="err"><code>${esc(res.error.kind)}${where}: ${esc(res.error.message)}</code></p></details>`;
    if (!res.ok && onAskWhy && (isCode || isWorld || isGame) && textLang) html += '<p class="fb-why"><button class="btn ghost small" type="button" data-ask-why>Varför blev det fel? Fråga Milo</button></p>';
    fb.innerHTML = html;
    // Starta om in-animationen även när samma typ av svar kommer igen.
    fb.style.animation = 'none';
    void fb.offsetWidth;
    fb.style.animation = '';
  };

  // SQL-resultatet som en tabell, eller felet.
  const showSql = (run) => {
    const box = el.querySelector('.sql-result');
    if (!box || !run) return;
    box.hidden = false;
    const out = box.querySelector('.sql-out');
    if (run.error) { out.innerHTML = `<p class="err-inline">${esc(run.error.kind)}: ${esc(run.error.message)}</p>`; return; }
    if (!run.columns.length) { out.innerHTML = `<p class="tiny muted">Frågan kördes${run.changes ? `, ${run.changes} ${run.changes === 1 ? 'rad ändrades' : 'rader ändrades'}` : ''}. Den gav ingen tabell.</p>`; return; }
    out.innerHTML = sqlTableHtml('', run.columns, run.rows, 50) + (run.total > run.rows.length ? `<p class="tiny muted">Visar ${run.rows.length} av ${run.total} rader.</p>` : '');
  };

  // quiet: felet står i återkopplingen, så utskriftsrutan säger bara var koden stannade.
  const showOutput = (run, { quiet = false } = {}) => {
    const out = el.querySelector('.output');
    if (!out) return;
    out.hidden = false;
    const pre = out.querySelector('pre');
    pre.textContent = run.output ? run.output.replace(/\n$/, '') : (run.error ? '' : '(ingen utskrift)');
    if (run.error && quiet) pre.insertAdjacentHTML('beforeend', `${run.output ? '\n' : ''}<span class="err-inline">(Koden stannade${run.error.line ? ` på rad ${run.error.line}` : ''}. Se nedan.)</span>`);
    else if (run.error) pre.insertAdjacentHTML('beforeend', `${run.output ? '\n' : ''}<span class="err-inline">${esc(run.error.kind)}${run.error.line ? ` (rad ${run.error.line})` : ''}: ${esc(run.error.message)}</span>`);
    markErrorLine(run.error);
  };

  // Felraden markeras i kodfältet, och felrutan ligger direkt under koden, aldrig över den.
  function markErrorLine(error) {
    if (!editor || isWorld || isGame) return;
    if (error && Number.isInteger(error.line) && error.line > 0) { editor.highlight(error.line); editor.el.classList.add('has-error'); }
    else { editor.highlight(null); editor.el.classList.remove('has-error'); }
  }

  async function check() {
    const answer = getAnswer();
    if (ex.type === 'choice' && answer === null) { fb.className = 'feedback info'; fb.textContent = 'Välj ett svar först.'; return; }
    if (ex.type === 'findline' && answer === null) { fb.className = 'feedback info'; fb.textContent = 'Välj en rad först.'; return; }
    const btn = el.querySelector('[data-check]');
    btn.disabled = true;
    let res;
    try {
      res = await grade(ex, answer, { lang, runner: runCode, webChecker: checkWeb, pixelRunner, gameRunner: runGameSim, sqlRunner: runSql });
    } finally { btn.disabled = false; }
    lastRes = res;
    // Först svarspanelen (den kan bli högre), sedan scrollas återkopplingen fram.
    if (onAttempt && !(typeof answer === 'string' && !answer.trim()) && !(Array.isArray(answer) && ex.type === 'order' && !answer.length)) onAttempt(res.ok, res);
    if (isSql) showSql(res.run || null);
    else if (res.run && isWorld) { if (res.run.output) showOutput(res.run, { quiet: !res.ok }); stage.load(res.run); }
    else if (res.run) showOutput(res.run, { quiet: !res.ok && !!res.error });
    // Förutsäg, kör, undersök: efter svaret kan eleven se koden köras.
    // För pussel och luckor bara när svaret är rätt, annars skulle uppspelningen avslöja lösningen.
    if (stage && !isWorld && (ex.type === 'choice' || res.ok)) { const see = el.querySelector('[data-px-see]'); if (see) see.hidden = false; }
    if (canSeeRun) el.querySelector('[data-see-run]').hidden = false;
    setFeedback(res);
    if (ex.type === 'trace') {
      input.querySelectorAll('.trace-cell').forEach((c) => c.classList.toggle('is-wrong', !res.ok && +c.dataset.r === res.row && +c.dataset.c === res.col));
    }
    reveal(fb, el.querySelector('.ex-actions'));
    announce(res.ok ? 'Rätt svar.' : 'Inte rätt än. Läs ledtråden och försök igen.');
    if (!res.run && editor && !isWorld && !isGame) markErrorLine(res.error || null);
    if (res.ok) {
      if (soundOn()) { playCorrect(); buzz(true); }
      btn.hidden = true;
      el.classList.add('solved');
      if (ladder) clearTimeout(ladder.timer);
      ladder = null;
      renderLadder();
      onSolved && onSolved();
    } else {
      if (soundOn()) { playWrong(); buzz(false); }
      attempts++;
      const steps = ladderSteps(res, answer);
      if (ladder) clearTimeout(ladder.timer);
      ladder = { steps, shown: ladder ? Math.min(ladder.shown, steps.length) : 0, sol: ladder ? ladder.sol : null, waited: false, timer: null };
      renderLadder();
    }
  }

  // Första ledtråden visas direkt i återkopplingen.
  function firstHint(res) {
    if (ex.type === 'choice' || ex.type === 'findline' || ex.type === 'trace') return res.detail;
    if (res.error && (ex.type === 'code' || ex.type === 'debug' || isWorld || isGame)) return getHints(lang, getAnswer(), res.run || { error: res.error }).steps[0];
    if (ex.type === 'web') {
      const wh = getHints('web', getAnswer());
      if (wh.key !== 'ok' && wh.key !== 'not-run') return wh.steps[0];
    }
    return res.detail;
  }

  // Resten av trappan, en ledtråd i taget.
  function ladderSteps(res, answer) {
    if (ex.type === 'choice') return [];
    const steps = [];
    if (ex.type === 'findline') {
      return [{ title: 'Följ koden', text: 'Läs uppgiften och säg högt vad varje rad gör. Den rad där det du säger inte stämmer med uppgiften är felet.' },
        { title: 'Lösningsförslag', text: `Felet finns på rad ${ex.line}.`, code: ex.code.split('\n')[ex.line - 1].trim(), solution: true }];
    }
    if (ex.type === 'trace') {
      return [{ title: 'Ett varv i taget', text: 'Skriv upp variablerna på ett papper. Gå igenom loopens rader en gång och skriv de nya värdena. Det är ett varv.' },
        { title: 'Första varvet', text: 'Så här ser det ut efter första varvet. Fortsätt själv därifrån.', code: ex.vars.map((v, c) => `${v} = ${traceRows(ex)[0][c]}`).join('\n') },
        { title: 'Lösningsförslag', text: 'Hela tabellen. Jämför med din, rad för rad.', code: traceRows(ex).map((r, i) => `Varv ${i + 1}: ${ex.vars.map((v, c) => `${v} = ${r[c]}`).join(', ')}`).join('\n'), solution: true }];
    }
    const add = (title, text, code) => { if (text || code) steps.push({ title, text, code }); };
    const exampleStep = () => example && add('Titta på lektionens exempel', 'Exemplet visar samma idé. Jämför det med din kod rad för rad.', example);
    if ((ex.type === 'code' || ex.type === 'debug' || isWorld || isGame) && res.error) {
      const hs = getHints(lang, answer, res.run || { error: res.error }).steps;
      add('Begreppet', hs[1]);
      if (ex.hint && ex.hint !== hs[1]) add('Vad du kan ändra', ex.hint);
      if (hs[2]) add('Ett liknande exempel', hs[2].text, hs[2].example);
    } else if (ex.type === 'code' || ex.type === 'debug') {
      const f = (res.tests || []).find((t) => !t.ok);
      if (f && f.kind === 'output') add('Följ koden', 'Jämför din utskrift med den förväntade rad för rad. Var börjar de skilja sig åt, och vilken rad i koden skriver ut just den raden?');
      else if (f) add('Följ koden', `Gå igenom koden för ${f.label} i huvudet, rad för rad. Vilka värden har variablerna, och var blir det något annat än ${f.expected}?`);
      if (ex.hint && ex.hint !== res.detail) add('Vad du kan ändra', ex.hint);
      exampleStep();
    } else if (isGame) {
      add('Prova spelet', 'Tryck på Spela och prova med tangenterna. Gör spelet det som kontrollen säger? Lägg till en print i update() för att se värdena.');
      if (ex.hint && ex.hint !== res.detail) add('Vad du kan ändra', ex.hint);
      exampleStep();
    } else if (isWorld) {
      add('Följ hjälten', ex.draw ? 'Kör med Steg för steg och titta var din bild börjar skilja sig från den bleka målbilden.' : 'Kör med Steg för steg i scenen. Var tar hjälten slut, och var borde den ha varit? Vilken rad flyttade den fel?');
      if (ex.hint && ex.hint !== res.detail) add('Vad du kan ändra', ex.hint);
      exampleStep();
    } else if (isSql) {
      if (res.error) add('Läs felet', 'Felet berättar ofta exakt vad SQL inte förstod. Jämför namnen i din fråga med tabellerna ovanför. Text ska stå inom \'enkla citattecken\'.');
      else add('Jämför resultaten', 'Kör frågan och titta på resultatet. Vilka rader är med som inte borde vara det, eller saknas? Vilken del av frågan styr just det?');
      exampleStep();
    } else if (ex.type === 'fill') {
      if (ex.hint && ex.hint !== res.detail) add('Vad du kan ändra', ex.hint);
      exampleStep();
    } else if (ex.type === 'order') {
      if (ex.hint && ex.hint !== res.detail) add('Vad du kan ändra', ex.hint);
      add('Första raden', 'Programmet börjar med den här raden. Fortsätt därifrån och tänk på vad som måste finnas innan nästa rad kan köras.', ex.lines[0]);
      exampleStep();
    } else if (ex.type === 'web') {
      const wh = getHints('web', answer);
      if (wh.key !== 'ok' && wh.key !== 'not-run') {
        add('Begreppet', wh.steps[1]);
        if (wh.steps[2]) add('Ett liknande exempel', wh.steps[2].text, wh.steps[2].example);
      }
      if (ex.hint && ex.hint !== res.detail) add('Vad du kan ändra', ex.hint);
      exampleStep();
    }
    const sol = ex.type === 'fill' ? ex.answers.map((a) => a[0]).join('  ·  ') : ex.type === 'order' ? ex.lines.join('\n') : ex.solution;
    // Kodlösningar visas en rad i taget, eller som ett pussel, så att eleven får
    // tänka själv så långt det går (som i futurecoder).
    const stepwise = sol && ex.type !== 'fill' && ex.type !== 'order' && sol.split('\n').filter((l) => l.trim()).length >= 2;
    if (stepwise) steps.push({ title: 'Lösningsförslag', text: 'Se en rad i taget och försök skriva resten själv. Eller lös det som ett pussel.', code: sol, solution: true, stepwise: true });
    else if (sol) steps.push({ title: 'Lösningsförslag', text: 'Läs det, stäng det och prova att skriva lösningen själv. Det finns ofta flera sätt som fungerar.', code: sol, solution: true });
    return steps;
  }

  function renderLadder() {
    const slot = el.querySelector('.ladder-slot');
    if (!ladder || !ladder.steps.length) { slot.replaceChildren(); return; }
    const { steps, shown } = ladder;
    const next = steps[shown];
    const locked = next && next.solution && attempts < SOLUTION_AFTER;
    // Första ledtråden i trappan efter två försök, sedan en per nytt försök eller efter en stund.
    const early = attempts < 2 && !shown; // ledtråd 1 står redan i återkopplingen
    const paced = !early && !locked && next && shown >= attempts - 1 && !ladder.waited;
    if (paced && !ladder.timer) ladder.timer = setTimeout(() => { if (ladder) { ladder.waited = true; ladder.timer = null; renderLadder(); } }, HINT_WAIT_MS);
    slot.innerHTML = `<section class="ladder" aria-label="Fler ledtrådar">
      ${shown ? `<ol class="ladder-steps" start="2">${steps.slice(0, shown).map((s) => `<li class="${s.solution ? 'is-solution' : ''}"><strong>${esc(s.title)}:</strong> ${s.text ? prompt(s.text) : ''}${s.stepwise ? solutionHtml(s.code) : s.code ? `<pre class="code-block small"><code>${esc(s.code)}</code></pre>` : ''}</li>`).join('')}</ol>` : ''}
      ${next && !early ? (locked
        ? '<p class="tiny muted">Försök en gång till, så kan du sedan se ett lösningsförslag.</p>'
        : paced ? '<p class="tiny muted">Prova en gång till. Nästa ledtråd kommer efter ditt nästa försök, eller om en liten stund.</p>'
          : !shown && !next.solution ? '<p class="ladder-offer">Vill du ha en ledtråd? <button class="btn secondary small" type="button" data-ladder-more>Ja, visa en ledtråd</button></p>'
            : `<button class="btn ghost small" type="button" data-ladder-more>${next.solution ? 'Visa ett lösningsförslag' : `Visa nästa ledtråd (${shown + 2} av ${steps.length + 1})`}</button>`) : ''}
      <p class="tiny"><a href="#/fastnat">Fastnat? Så här kan du ta dig vidare</a></p>
    </section>`;
  }

  // Lösningen bit för bit: raderna som visats hittills, eller ett pussel med raderna.
  function solutionHtml(code) {
    const all = code.replace(/\n$/, '').split('\n');
    const real = all.map((l, k) => (l.trim() ? k : -1)).filter((k) => k >= 0);
    if (!ladder.sol) ladder.sol = { shown: 1, puzzle: null };
    const sol = ladder.sol;
    if (sol.puzzle) {
      const lines = real.map((k) => all[k]);
      const pool = shuffled(lines, `lösning:${ex.prompt}`, lines);
      const picked = sol.puzzle.picked;
      const full = picked.length === lines.length;
      const right = full && picked.every((j, k) => pool[j] === lines[k]);
      const line = (l) => `<code>${esc(l) || '&nbsp;'}</code>`;
      return `<div class="sol-puzzle order">
        <p class="order-label">Lägg lösningens rader i rätt ordning. Tryck på raderna nedanför.</p>
        <ol class="order-answer">${picked.length ? picked.map((j) => `<li><span class="order-line">${line(pool[j])}</span></li>`).join('') : '<li class="order-empty muted">Ingen rad vald än.</li>'}</ol>
        ${full ? '' : `<div class="order-pool" role="group" aria-label="Rader att välja bland">${pool.map((l, j) => (picked.includes(j) ? '' : `<button class="order-pick" type="button" data-sol-pick="${j}">${line(l)}</button>`)).join('')}</div>`}
        ${full ? `<p class="${right ? 'good-text' : ''}" role="status">${right ? 'Rätt ordning! Skriv nu in lösningen i kodfältet själv, rad för rad. Då minns du den bättre än om du kopierar.' : 'Inte rätt ordning än. Börja om och försök igen.'}</p>` : ''}
        <div class="row gap wrap sol-actions">
          ${picked.length && !right ? '<button class="btn ghost small" type="button" data-sol-undo>Ångra senaste</button><button class="btn ghost small" type="button" data-sol-clear>Börja om</button>' : ''}
          <button class="btn ghost small" type="button" data-sol-lines>Visa raderna i stället</button>
        </div>
      </div>`;
    }
    const upto = sol.shown >= real.length ? all.length : real[sol.shown - 1] + 1;
    const done = upto >= all.length;
    return `<pre class="code-block small sol-code"><code>${esc(all.slice(0, upto).join('\n'))}</code></pre>
      ${done ? '' : `<p class="tiny muted">Visar ${sol.shown} av ${real.length} rader. Kan du skriva nästa rad själv?</p>`}
      <div class="row gap wrap sol-actions">
        ${done ? '' : '<button class="btn ghost small" type="button" data-sol-next>Visa nästa rad</button><button class="btn ghost small" type="button" data-sol-all>Visa hela</button>'}
        <button class="btn ghost small" type="button" data-sol-puzzle>Lös som pussel</button>
      </div>`;
  }

  const solAct = (fn, focusSel) => () => {
    if (!ladder || !ladder.sol) return;
    fn(ladder.sol);
    renderLadder();
    const f = el.querySelector(focusSel) || el.querySelector('.is-solution button');
    if (f) f.focus({ preventScroll: true });
  };
  const cleanups = [
    on(el, 'click', '[data-check]', () => check()),
    on(el, 'click', '[data-ask-why]', () => onAskWhy && onAskWhy()),
    on(el, 'click', '[data-sol-next]', solAct((s) => { s.shown++; }, '[data-sol-next]')),
    on(el, 'click', '[data-sol-all]', solAct((s) => { s.shown = Infinity; }, '[data-sol-puzzle]')),
    on(el, 'click', '[data-sol-puzzle]', solAct((s) => { s.puzzle = { picked: [] }; }, '.sol-puzzle .order-pick')),
    on(el, 'click', '[data-sol-lines]', solAct((s) => { s.puzzle = null; }, '[data-sol-puzzle]')),
    on(el, 'click', '[data-sol-undo]', solAct((s) => { s.puzzle.picked.pop(); }, '.sol-puzzle .order-pick')),
    on(el, 'click', '[data-sol-clear]', solAct((s) => { s.puzzle.picked = []; }, '.sol-puzzle .order-pick')),
    on(el, 'click', '[data-sol-pick]', (e, b) => solAct((s) => { s.puzzle.picked.push(Number(b.dataset.solPick)); }, '.sol-puzzle .order-pick, .sol-puzzle [data-sol-clear], .sol-puzzle [data-sol-lines]')()),
    on(el, 'click', '[data-see-run]', async (e, b) => {
      b.disabled = true;
      let run;
      try { run = await runCode(lang, ex.code, [], { input: ex.input }); } finally { b.disabled = false; }
      const slot = el.querySelector('.see-run');
      slot.innerHTML = `<div class="output"><span class="output-label">Så här blev det när koden kördes</span><pre></pre></div>`;
      const pre = slot.querySelector('pre');
      pre.textContent = run.output ? run.output.replace(/\n$/, '') : (run.error ? '' : '(ingen utskrift)');
      if (run.error && quiet) pre.insertAdjacentHTML('beforeend', `${run.output ? '\n' : ''}<span class="err-inline">(Koden stannade${run.error.line ? ` på rad ${run.error.line}` : ''}. Se nedan.)</span>`);
    else if (run.error) pre.insertAdjacentHTML('beforeend', `${run.output ? '\n' : ''}<span class="err-inline">${esc(run.error.kind)}${run.error.line ? ` (rad ${run.error.line})` : ''}: ${esc(run.error.message)}</span>`);
      reveal(slot);
    }),
    on(el, 'click', '[data-ex-trace]', async (e, b) => {
      closeTrace();
      b.disabled = true;
      const code = editor.value;
      const input = ex.runs ? ex.runs[0].input : ex.input;
      let result;
      try { result = await traceCode(lang, code, input); } finally { b.disabled = false; }
      if (!el.isConnected || !result.trace || !result.trace.length) { if (result) showOutput(result); return; }
      exTrace = mountTracer(el.querySelector('.ex-trace'), { code, result, title: 'Din kod steg för steg', onClose: () => { closeTrace(); b.focus(); } });
      exTrace.focusFirst();
    }),
    on(el, 'click', '[data-ladder-more]', () => {
      if (!ladder) return;
      ladder.shown = Math.min(ladder.shown + 1, ladder.steps.length);
      if (ladder.steps[ladder.shown - 1]?.solution) sawSolution = true;
      ladder.waited = false;
      clearTimeout(ladder.timer); ladder.timer = null;
      renderLadder();
      const items = el.querySelectorAll('.ladder-steps li');
      const last = items[items.length - 1];
      if (last) { last.setAttribute('tabindex', '-1'); last.focus({ preventScroll: false }); }
    }),
    on(el, 'click', '[data-run]', async (e, b) => {
      if (isGame) { game.start(lang, editor.value); return; }
      b.disabled = true;
      if (isSql) {
        try { showSql(await runSql(ex.setup, editor.value, ex.check)); } finally { b.disabled = false; }
        return;
      }
      if (isWorld) {
        try {
          const r = await pixelRunner(lang, editor.value, ex.level || null);
          if (r.output || r.error) showOutput(r);
          stage.load(r);
        } finally { b.disabled = false; }
        return;
      }
      // Med indata i övningen körs Kör med första körningens indata.
      const input = ex.runs ? ex.runs[0].input : ex.input;
      try { showOutput(await runCode(lang, editor.value, [], { input })); } finally { b.disabled = false; }
    }),
    on(el, 'click', '[data-px-see]', async (e, b) => {
      b.disabled = true;
      try { stage.load(await pixelRunner(lang, seeCode(), ex.level || null)); } finally { b.disabled = false; }
    }),
  ];
  if (solved) el.classList.add('was-solved');

  return {
    el,
    focus() {
      const t = el.querySelector('.choice input, .line-opt input, .blank, textarea, .order-pick');
      if (t) t.focus({ preventScroll: false });
    },
    code: () => (editor ? editor.value : null),
    // Det Milo får veta om övningen när eleven själv väljer att ta med den.
    sawSolution: () => sawSolution,
    context: () => ({ prompt: ex.prompt, solution: solutionText(ex), result: summarize(lastRes, getAnswer(), ex), hint: ex.hint || '' }),
    destroy() { clearTimeout(pt); if (ladder) clearTimeout(ladder.timer); closeTrace(); if (stage) stage.destroy(); if (game) game.destroy(); cleanups.forEach((f) => f()); },
  };
}

function solutionText(ex) {
  if (ex.type === 'choice') return ex.options[ex.answer];
  if (ex.type === 'findline') return `Rad ${ex.line}: ${ex.code.split('\n')[ex.line - 1].trim()}`;
  if (ex.type === 'trace') return traceRows(ex).map((r, i) => `Varv ${i + 1}: ${ex.vars.map((v, c) => `${v} = ${r[c]}`).join(', ')}`).join('\n');
  if (ex.type === 'fill') return ex.answers.map((a) => a[0]).join('  ·  ');
  if (ex.type === 'order') return ex.lines.join('\n');
  return ex.solution || '';
}

// Kort sammanfattning av senaste kontrollen: rubrik, fel och de första testerna som inte gick igenom.
function summarize(res, answer, ex) {
  if (!res) return 'Eleven har inte kontrollerat sitt svar än.';
  const out = [res.ok ? 'Rätt.' : res.title];
  if (ex.type === 'choice' && answer !== null && answer !== undefined) out.push(`Eleven valde: ${ex.options[answer]}`);
  if (ex.type === 'fill' && Array.isArray(answer)) out.push(`Elevens luckor: ${answer.join(' · ')}`);
  if (ex.type === 'order' && Array.isArray(answer)) out.push(`Elevens ordning:\n${answer.join('\n')}`);
  if (ex.type === 'findline' && answer) out.push(`Eleven valde rad ${answer}`);
  if (ex.type === 'trace' && Array.isArray(answer)) out.push(`Elevens tabell:\n${answer.map((r, i) => `Varv ${i + 1}: ${r.join(', ')}`).join('\n')}`);
  if (res.error) out.push(`Fel: ${res.error.kind}${res.error.line ? ` på rad ${res.error.line}` : ''}: ${res.error.message}`);
  for (const t of (res.tests || []).filter((x) => !x.ok).slice(0, 3)) out.push(`Inte klar: ${t.label}${t.expected !== undefined ? `. Förväntat: ${t.expected}. Fick: ${t.got}` : ''}`);
  return out.join('\n');
}

// Visar vilken indata övningen körs med, så att eleven vet vad input()/ReadLine() får.
function inputNote(ex) {
  const runs = ex.runs || (ex.input !== undefined ? [{ input: ex.input }] : []);
  const shown = runs.filter((r) => r.input).map((r) => `<code>${esc(r.input.replace(/\n$/, '').split('\n').join(' ⏎ '))}</code>`);
  if (!shown.length) return '';
  return `<p class="input-note tiny">${shown.length === 1 ? 'Indata, en rad per läsning:' : 'Koden körs flera gånger med olika indata:'} ${shown.join(' · ')}</p>`;
}

/** En tabell: namn, kolumner och rader. Visar högst max rader. */
export function sqlTableHtml(name, columns, rows, max = 50) {
  const cell = (v) => (v === null ? '<span class="muted">NULL</span>' : esc(String(v)));
  return `<div class="table-wrap sql-table">${name ? `<p class="sql-name"><code>${esc(name)}</code> <span class="tiny muted">${rows.length} ${rows.length === 1 ? 'rad' : 'rader'}</span></p>` : ''}
    <table><thead><tr>${columns.map((c) => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead>
    <tbody>${rows.slice(0, max).map((r) => `<tr>${r.map((v) => `<td>${cell(v)}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${Math.max(1, columns.length)}" class="muted">Inga rader</td></tr>`}</tbody></table>
    ${rows.length > max ? `<p class="tiny muted">och ${rows.length - max} rader till</p>` : ''}</div>`;
}

function setFrame(iframe, { srcdoc, sandbox }) {
  if (iframe.getAttribute('sandbox') !== sandbox) iframe.setAttribute('sandbox', sandbox);
  iframe.srcdoc = srcdoc;
}

// Jämför kod utan hänsyn till mellanslag i radslut och tomma rader.
function norm(code) {
  return String(code || '').split('\n').map((l) => l.replace(/\s+$/, '')).filter((l) => l.trim()).join('\n');
}

function prompt(text) {
  return esc(text).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
}

export { show };
