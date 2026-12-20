// Uppdrag (Masterplan V3, etapp 1): Porten, Hissen och Bokningen.
//
// Flödet: öppna → undersök (välj själv ett värde att prova) → förstå (följ
// jämförelsen) → ändra (kör alla testvärden) → skapa (frivillig egen version)
// → pausa eller fortsätt. Rättningen kör villkoret för varje heltal i uppgiftens
// intervall, så alla rätta sätt godkänns och varje fel visas med ett motexempel.
import { h, esc, inline, on, announce } from '../dom.js';
import { MISSION_BY_ID, missionsFor, ruleTask } from '../../content/missions.js';
import { checkRule, ruleVars, domainText } from '../../engine/rule.js';
import { checkIgnore } from '../../engine/gitignore.js';
import { runCode } from '../../engine/runner.js';
import { missionState, saveMission, solveMission, setResume, proofLines } from '../../state/missions.js';
import { playCorrect } from '../media.js';
import { missionFile } from './mission-file.js';
import { miloSvg } from '../milo-moods.js';

const runPy = (code) => runCode('python', code);

// Jämförelsetecknen i ett villkor, med position. Längsta först, så att >= inte läses som >.
const CMP_OPS = ['===', '!==', '>=', '<=', '==', '!=', '>', '<'];
const cmpOps = (text) => {
  const out = [];
  const re = /===|!==|>=|<=|==|!=|=>|=<|>|</g;
  for (let m; (m = re.exec(text));) out.push({ op: m[0], start: m.index, end: m.index + m[0].length });
  return out;
};

// Hur uppdraget ser ut i varje språk. Rättningen är densamma: alla värden testas.
const LANGS = {
  python: { name: 'Python', pre: 'if', post: ':', body: (a) => `    ${a}`, ops: ['>', '<', '>=', '<=', '==', '!=', 'and', 'or'], t: 'True', f: 'False', file: 'Python-fil' },
  csharp: { name: 'C#', pre: 'if (', post: ')', body: (a) => `{\n    ${a}\n}`, ops: ['>', '<', '>=', '<=', '==', '!=', '&&', '||'], t: 'true', f: 'false', file: 'C#-fil' },
  js: { name: 'JavaScript', pre: 'if (', post: ') {', body: (a) => `  ${a}\n}`, ops: ['>', '<', '>=', '<=', '===', '!==', '&&', '||'], t: 'true', f: 'false', file: 'JavaScript-fil' },
  gitignore: { name: 'Git', pre: '', post: '', body: () => '', ops: ['*', '?', '/', '.', '**'], t: 'true', f: 'false', file: '.gitignore-fil', git: true },
};
const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();

// "3 nycklar", "1 nyckel", "gaster = 3, platser = 3"
function valueText(m, task, input) {
  const vars = ruleVars(task);
  if (vars.length > 1) return vars.map((v) => `${v} = ${input[v]}`).join(', ');
  const n = input[vars[0]];
  if (m.label) return m.label.replace('{n}', String(n));
  return `${n} ${n === 1 ? m.unit[0] : m.unit[1]}`;
}
const asInput = (task, v) => (typeof v === 'object' ? v : { [ruleVars(task)[0]]: v });
const sameInput = (a, b) => Object.keys(a).every((k) => a[k] === b[k]);

// Scenen: porten med nycklar, eller hissen med personer. Allt finns också som text.
function sceneHtml(m, task, input, open, { small = false } = {}) {
  if (!m.scene || !input) return '';
  const n = input[ruleVars(task)[0]];
  const max = task.integerDomain[ruleVars(task)[0]][1];
  const tokens = Array.from({ length: max }, (_, k) => `<span class="${m.scene === 'port' ? 'key-tok' : 'person-tok'}${k < n ? ' on' : ''}"></span>`).join('');
  const state = open === null ? '' : open ? m.yes : m.no;
  return `<figure class="scene scene-${m.scene}${open ? ' is-open' : open === false ? ' is-closed' : ''}${small ? ' small' : ''}">
    <div class="scene-art" aria-hidden="true">
      ${m.scene === 'port' ? '<span class="gate"><span class="door l"></span><span class="door r"></span></span>' : '<span class="lift"><span class="lift-doors"></span></span>'}
      <span class="tokens">${tokens}</span>
    </div>
    <figcaption>${esc(valueText(m, task, input))}${state ? ` · <strong>${esc(state)}</strong>` : ''}</figcaption>
  </figure>`;
}

export function render(ctx, id, params = {}) {
  const { store } = ctx;
  const m = MISSION_BY_ID.get(id);
  if (!m) return { el: h('<section class="page"><h1>Uppdraget finns inte</h1><p><a href="#/lar">Till lärstigen</a></p></section>') };
  const task = ruleTask(m.task);
  const vars = ruleVars(task);
  const saved = missionState(store.state, m.id);
  const nextM = m.next && MISSION_BY_ID.get(m.next.id);
  const L = LANGS[m.lang || 'python'];
  const list = missionsFor(m.track || 'python');
  const idx = list.indexOf(m);
  const check = (expr, opts = {}) => (L.git ? Promise.resolve(checkIgnore(task, expr, opts)) : checkRule(task, expr, runPy, { ...opts, lang: m.lang || 'python' }));
  const tf = (b) => (b ? L.t : L.f);
  const examples = m.example ? [m.example] : task.acceptedExamples;
  const W = L.git
    ? { one: 'fil', One: 'Fil', all: 'Testa alla filer', allN: 'filer', follow: 'Följ matchningen', who: 'Mönstret', whoL: 'mönstret', rule: 'mönstret' }
    : { one: 'värde', One: 'Värde', all: 'Kör alla testvärden', allN: 'testvärden', follow: 'Följ jämförelsen', who: 'Koden', whoL: 'koden', rule: 'villkoret' };

  // Arbetsläget i minnet. Sparas med en kort fördröjning.
  // Spela om: börja från startkoden igen. Beläggen finns kvar.
  const replay = !!params.igen;
  const s = {
    draft: !replay && typeof saved.draft === 'string' ? saved.draft : m.starter,
    tested: !replay && Array.isArray(saved.tested) ? saved.tested : [],
    help: replay ? 'none' : saved.help || 'none',
    found: !!saved.proofs?.found,
    solved: !!saved.proofs?.solved,
    lastRun: null, // senaste körningen av alla testvärden (bara under passet)
    runDraft: null, // villkoret som senaste körningen gällde
    variant: false,
  };

  const el = h(`<section class="page narrow mission" aria-labelledby="ms-h">
    <p class="mission-crumb small"><a href="#/lar">Lärstigen</a> · Uppdrag ${idx + 1} av ${list.length}</p>
    <header class="mission-head">
      <span class="mission-milo" aria-hidden="true">${miloSvg('wave', { decorative: true })}</span>
      <div>
        <p class="eyebrow">Uppdrag · ${esc(L.name)} · cirka ${m.minutes} minuter</p>
        <h1 id="ms-h">${esc(m.title)}</h1>
      </div>
    </header>

    <article class="card stack mission-task" aria-labelledby="ms-goal">
      <h2 class="sr-only" id="ms-goal">Uppdraget</h2>
      <p class="mission-story">${inline(m.story)}</p>
      <p class="muted small">${inline(m.intro)}</p>
      <div class="scene-now" aria-live="off"></div>
      <form class="rule-form" novalidate>
        <label class="rule-label" for="ms-rule">${L.git ? (m.starter ? 'Raden i .gitignore. Du får ändra den.' : 'Skriv raden i .gitignore') : m.starter ? 'Villkoret i koden. Du får ändra det.' : 'Skriv villkoret'}</label>
        ${L.git ? '<p class="rule-file tiny" aria-hidden="true">.gitignore</p>' : ''}
        <div class="rule-line${L.git ? ' git' : ''}">${L.pre ? `<code class="rule-kw" aria-hidden="true">${esc(L.pre)}</code>` : ''}<input id="ms-rule" class="rule-input" type="text" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="120" placeholder="${esc(L.git ? 'mönster' : vars.length > 1 ? 'gaster ... platser' : `${vars[0]} ...`)}" aria-describedby="ms-rule-help">${L.post ? `<code class="rule-kw" aria-hidden="true">${esc(L.post)}</code>` : ''}</div>
        ${L.body(m.action) ? `<pre class="rule-body" aria-hidden="true"><code>${esc(L.body(m.action))}</code></pre>` : ''}
        <div class="key-row rule-keys" role="toolbar" aria-label="${L.git ? 'Tecken i mönster' : 'Jämförelsetecken'}">${L.ops.map((o) => `<button type="button" class="key" data-op="${esc(o)}">${esc(o)}</button>`).join('')}</div>
        <p class="tiny muted" id="ms-rule-help">${L.git ? `Testas mot ${esc(domainText(task))}.` : `Testas med alla heltal: ${esc(domainText(task))}.`}</p>
        <p class="rule-changed tiny" hidden>Du har ändrat villkoret sedan senaste körningen.</p>
      </form>
    </article>

    <section class="card stack mission-probe" aria-labelledby="ms-probe-h">
      <h2 id="ms-probe-h">${L.git ? (m.starter ? 'Vilken fil är smartast att prova?' : 'Vad ska hända med filerna?') : m.starter ? 'Vilket värde är smartast att prova?' : 'Vad ska hända vid gränsen?'}</h2>
      <p class="muted small">${L.git ? (m.starter ? 'Prova en fil. Även om den blir rätt lär du dig något.' : 'Prova en fil för att se målet, före eller efter att du skrivit raden.') : m.starter ? 'Prova ett värde. Även om det fungerar lär du dig något.' : 'Prova ett värde för att se målet, före eller efter att du skrivit villkoret.'}</p>
      <div class="row gap wrap probe-picks">
        ${m.probes.map((p, k) => `<button class="btn secondary small" type="button" data-probe="${k}">${esc(valueText(m, task, asInput(task, p)))}</button>`).join('')}
        <button class="btn ghost small" type="button" data-run-all>${W.all}</button>
      </div>
      <div class="probe-results"></div>
      <div class="feedback mission-fb" role="status" aria-live="polite"></div>
      <div class="row gap wrap mission-help">
        <button class="btn ghost small" type="button" data-hint>Ledtråd</button>
        <button class="btn ghost small" type="button" data-word>Vad betyder ”${esc(m.word.term)}”?</button>
        <button class="btn ghost small" type="button" data-example>Visa ett exempel</button>
      </div>
      <div class="mission-tip notice" hidden></div>
      <details class="report" hidden>
        <summary>Jag tror att mitt svar fungerar</summary>
        <div class="report-body"></div>
      </details>
    </section>

    <section class="card stack mission-done" aria-labelledby="ms-done-h" hidden>
      <h2 id="ms-done-h">Det fungerar!</h2>
      <div class="done-body"></div>
    </section>
  </section>`);

  const input = el.querySelector('#ms-rule');
  const fb = el.querySelector('.mission-fb');
  const results = el.querySelector('.probe-results');
  const tip = el.querySelector('.mission-tip');
  const report = el.querySelector('.report');
  const changed = el.querySelector('.rule-changed');
  const sceneNow = el.querySelector('.scene-now');
  const done = el.querySelector('.mission-done');
  input.value = s.draft;
  // Visa vilket jämförelsetecken som står i villkoret just nu.
  const markOps = () => {
    const found = cmpOps(input.value).map((f) => f.op);
    el.querySelectorAll('[data-op]').forEach((k) => { if (CMP_OPS.includes(k.dataset.op)) k.setAttribute('aria-pressed', String(found.includes(k.dataset.op))); });
  };
  markOps();

  let saveTimer = null;
  const persist = (patch = {}, now = false) => {
    clearTimeout(saveTimer);
    const doSave = () => store.update((p) => saveMission(p, m.id, { draft: s.draft, tested: s.tested, help: s.help, ...patch }));
    if (now) doSave(); else saveTimer = setTimeout(doSave, 600);
  };
  const helpWord = () => (s.help === 'example' ? 'med ett exempel' : s.help === 'hint' ? 'med en ledtråd' : '');
  const setHelp = (level) => {
    const order = { none: 0, hint: 1, example: 2 };
    if (order[level] > order[s.help]) { s.help = level; persist({}, true); }
  };

  // Scenen överst visar senaste provade värdet.
  const showScene = (inputV, open) => { sceneNow.innerHTML = sceneHtml(m, task, inputV, open); };
  showScene(asInput(task, m.probes[0]), null);

  // ---------- Undersök: ett värde i taget ----------
  const caseRow = (c, { follow = true } = {}) => `<li class="case ${c.ok ? 'ok' : 'miss'}">
    <span class="case-val">${esc(valueText(m, task, c.input))}</span>
    <span class="case-res">${W.who}: <strong>${esc(c.got === null ? '?' : c.got ? m.yes : m.no)}</strong> · Målet: <strong>${esc(c.expected ? m.yes : m.no)}</strong></span>
    <span class="case-mark">${c.ok ? '<span aria-hidden="true">✓</span><span class="sr-only">stämmer</span>' : '<span aria-hidden="true">✗</span><span class="sr-only">stämmer inte</span>'}</span>
    ${follow ? `<details class="follow"><summary>${W.follow}</summary><p>${L.git ? esc(c.shown) : `<code>${esc(c.shown)}</code> blir <code>${tf(c.got)}</code>, så koden säger ${esc(c.got ? m.yes : m.no).toLowerCase()}.`} ${c.ok ? 'Det stämmer med målet.' : `Målet är ${esc(c.expected ? m.yes : m.no).toLowerCase()}.`}</p>${!c.ok && m.aha ? `<p class="small">${esc(m.aha)}</p>` : ''}</details>` : ''}
  </li>`;

  const probe = async (inputV, own) => {
    const expr = input.value;
    if (!expr.trim()) {
      // Inget villkor än: visa bara målet för värdet.
      const want = task.tests.find((t) => sameInput(t.input, inputV))?.expected;
      showScene(inputV, null);
      fb.className = 'feedback mission-fb info';
      fb.textContent = L.git ? `Filen ${valueText(m, task, inputV)} ska bli ”${want ? m.yes : m.no}”. Skriv sedan ett mönster som stämmer för alla filer.` : `Vid ${valueText(m, task, inputV)} ska svaret vara ”${want ? m.yes : m.no}”. Skriv sedan ett villkor som stämmer för alla värden.`;
      return;
    }
    const r = await check(expr, { only: [inputV] });
    if (r.kind !== 'mismatch' && r.kind !== 'pass') { showLint(r); return; }
    const c = r.cases[0];
    showScene(inputV, c.got);
    s.tested = [...s.tested.filter((t) => !sameInput(asInput(task, t), inputV)), inputV];
    // Visa alla provade värden: kör dem igen så att de gäller det nuvarande villkoret.
    const all = await check(expr, { only: s.tested.map((t) => asInput(task, t)) });
    if (all.cases.length) results.innerHTML = `<p class="tiny muted">Provade ${L.git ? 'filer med mönstret' : 'värden med villkoret'} <code>${esc(norm(expr))}</code></p><ul class="cases">${all.cases.map((x) => caseRow(x)).join('')}</ul>`;
    s.runDraft = norm(expr);
    changed.hidden = true;
    if (!c.ok) {
      const first = own && !s.found && m.starter;
      if (first) { s.found = true; persist({ proofs: { found: { at: new Date().toISOString() } } }, true); }
      fb.className = `feedback mission-fb ${first ? 'found' : 'bad'}`;
      fb.innerHTML = `<strong>${first ? 'Du hittade fallet som skiljer reglerna åt.' : 'Här slår regeln fel.'}</strong> Vid ${esc(valueText(m, task, inputV))} säger ${W.whoL} ”${esc(c.got ? m.yes : m.no)}”, men målet är ”${esc(c.expected ? m.yes : m.no)}”. Öppna ”${W.follow}” eller ändra ${W.rule} och prova igen.`;
      report.hidden = false;
    } else {
      fb.className = 'feedback mission-fb info';
      fb.textContent = `Det stämmer vid ${valueText(m, task, inputV)}. ${m.starter && !s.found ? (L.git ? 'Finns det en fil vi inte har provat?' : 'Finns det en gräns vi inte har provat?') : L.git ? 'Prova en annan fil, eller testa alla filer.' : 'Prova ett annat värde, eller kör alla testvärden.'}`;
    }
    announce(fb.textContent);
    persist();
  };

  const showLint = (r) => {
    fb.className = 'feedback mission-fb info';
    fb.textContent = r.message;
    results.innerHTML = '';
    announce(r.message);
  };

  // ---------- Ändra: alla testvärden ----------
  const runAll = async () => {
    const expr = input.value;
    const r = await check(expr);
    if (r.kind !== 'mismatch' && r.kind !== 'pass') { showLint(r); return; }
    s.lastRun = r;
    s.runDraft = norm(expr);
    changed.hidden = true;
    const n = r.cases.length;
    if (r.ok) {
      showScene(asInput(task, m.boundary), true);
      results.innerHTML = vars.length === 1 ? `<ul class="cases compact">${r.cases.map((c) => caseRow(c, { follow: false })).join('')}</ul>` : '';
      fb.className = 'feedback mission-fb good';
      const other = examples.length && !examples.some((a) => norm(a) === norm(expr));
      fb.innerHTML = `<strong>Alla ${n} ${W.allN} fungerar</strong> (${esc(r.domain)}). ${helpWord() ? `Du fick det att fungera ${helpWord()}. Det är helt okej.` : ''}${other ? (L.git ? `<br>Ditt mönster är skrivet på ett annat sätt än vårt förslag <code>${esc(examples[0])}</code>. Båda ger samma resultat för alla filerna.` : `<br>Ditt villkor är skrivet på ett annat sätt än vårt förslag <code>${esc(examples[0])}</code>. Båda är rätt för heltal.`) : ''}`;
      report.hidden = true;
      announce(`Alla ${n} ${W.allN} fungerar.`);
      finish();
      return;
    }
    const f = r.first;
    showScene(f.input, f.got);
    results.innerHTML = vars.length === 1 ? `<ul class="cases compact">${r.cases.map((c) => caseRow(c, { follow: !c.ok })).join('')}</ul>` : `<ul class="cases">${caseRow(f)}</ul>`;
    fb.className = 'feedback mission-fb bad';
    fb.innerHTML = `<strong>${r.mismatches} av ${n} ${W.allN} stämmer inte än.</strong> Det första är ${esc(valueText(m, task, f.input))}: ${W.whoL} säger ”${esc(f.got ? m.yes : m.no)}”, målet är ”${esc(f.expected ? m.yes : m.no)}”.`;
    report.hidden = false;
    announce(`${r.mismatches} av ${n} ${W.allN} stämmer inte än.`);
    persist();
  };

  // ---------- Klart: belägg, skillnaden, egen version, pausa ----------
  const finish = async () => {
    const wasSolved = s.solved;
    let first = false;
    store.update((p) => {
      saveMission(p, m.id, { draft: s.draft, tested: s.tested, help: s.help });
      first = solveMission(p, m.id, s.help);
      setResume(p, nextM ? { href: `#/uppdrag/${nextM.id}`, title: nextM.title, text: m.next.pause } : null);
      return p;
    });
    s.solved = true;
    if (first || !wasSolved) playCorrect();
    const lines = proofLines(store.state, m.id);
    // Se skillnaden: samma värden före och efter ändringen.
    let diff = '';
    if (m.starter && norm(input.value) !== norm(m.starter)) {
      const probes = m.probes.map((p) => asInput(task, p));
      const before = await check(m.starter, { only: probes });
      const after = await check(input.value, { only: probes });
      if (before.cases.length && after.cases.length) {
        diff = `<details class="diff"><summary>Se skillnaden</summary><table class="diff-table"><caption class="sr-only">Före och efter din ändring</caption>
          <thead><tr><th scope="col">${W.One}</th><th scope="col">Före: <code>${esc(m.starter)}</code></th><th scope="col">Nu: <code>${esc(norm(input.value))}</code></th></tr></thead>
          <tbody>${probes.map((p, k) => `<tr${before.cases[k].got !== after.cases[k].got ? ' class="changed"' : ''}><th scope="row">${esc(valueText(m, task, p))}</th><td>${esc(before.cases[k].got ? m.yes : m.no)}</td><td>${esc(after.cases[k].got ? m.yes : m.no)}</td></tr>`).join('')}</tbody></table></details>`;
      }
    }
    done.hidden = false;
    done.querySelector('.done-body').innerHTML = `
      <ul class="proofs">${lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
      ${diff}
      ${first ? '<p class="tiny muted">+15 XP. Ett löst uppdrag räknas som en lektion i din svit.</p>' : ''}
      <div class="row gap wrap">
        <button class="btn ghost small" type="button" data-download>Ta med koden som ${esc(L.file)}</button>
        ${m.variant ? `<button class="btn ghost small" type="button" data-variant>Gör en egen version: ${esc(m.variant.title.toLowerCase())}</button>` : ''}
      </div>
      <div class="variant-box"></div>
      <div class="pause card">
        ${nextM ? `<p><strong>${esc(m.next.pause)}</strong></p>` : '<p><strong>Du har gjort alla uppdragen.</strong> Samma idé, att pröva precis vid gränsen, finns i nästan all kod du kommer att skriva.</p>'}
        <div class="row gap wrap pause-choices">
          <a class="btn secondary" href="#/lar" data-pause>Klar för i dag</a>
          ${nextM ? `<a class="btn secondary" href="#/uppdrag/${nextM.id}">Prova nu: ${esc(nextM.title)}</a>` : '<a class="btn secondary" href="#/lar">Till lärstigen</a>'}
        </div>
        <p class="tiny muted">Båda är lika bra val. Ditt arbete är sparat på den här enheten.</p>
      </div>`;
  };

  // Egen version: en kopia med egna tester. Den lagade lösningen finns kvar.
  const openVariant = () => {
    const vt = ruleTask(m.variant.task);
    const box = done.querySelector('.variant-box');
    box.innerHTML = `<div class="card stack variant">
      <h3>${esc(m.variant.title)}</h3>
      <p>${esc(m.variant.text)}</p>
      <div class="rule-line"><code class="rule-kw" aria-hidden="true">if</code><input class="rule-input" data-variant-input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="120" aria-label="Villkoret i din egen version" value="${esc(norm(input.value))}"><code class="rule-kw" aria-hidden="true">:</code></div>
      <div class="row gap wrap"><button class="btn secondary small" type="button" data-variant-run>Kör alla testvärden</button><button class="btn ghost small" type="button" data-variant-hint>Ledtråd</button></div>
      <div class="feedback" role="status" aria-live="polite"></div>
    </div>`;
    box.querySelector('[data-variant-input]').focus();
    box.dataset.task = vt.id;
  };
  const runVariant = async () => {
    const box = done.querySelector('.variant-box');
    const vt = ruleTask(box.dataset.task);
    const vfb = box.querySelector('.feedback');
    const r = await checkRule(vt, box.querySelector('[data-variant-input]').value, runPy);
    if (r.kind !== 'mismatch' && r.kind !== 'pass') { vfb.className = 'feedback info'; vfb.textContent = r.message; return; }
    if (r.ok) { vfb.className = 'feedback good'; vfb.innerHTML = `<strong>Din egen version fungerar</strong> för alla ${r.cases.length} testvärden.`; return; }
    const f = r.first;
    vfb.className = 'feedback bad';
    vfb.innerHTML = `Vid ${esc(valueText(m, vt, f.input))} blir <code>${esc(f.shown)}</code> ${f.got ? 'True' : 'False'}, men målet är ${f.expected ? 'True' : 'False'}. ${r.mismatches} av ${r.cases.length} stämmer inte än.`;
  };

  // "Jag tror att mitt svar fungerar": visa vilket fall som skiljer sig, och en
  // anonym felrapport att kopiera. Ingenting skickas, och koden är inte med om
  // man inte själv kryssar i det.
  const fillReport = () => {
    const f = s.lastRun?.first;
    const body = report.querySelector('.report-body');
    body.innerHTML = `
      ${f ? (L.git ? `<p>Så här skiljer sig ditt mönster: ${esc(f.shown)} Målet säger ${esc(f.expected ? m.yes : m.no).toLowerCase()}.</p>` : `<p>Så här skiljer sig ditt villkor: vid ${esc(valueText(m, task, f.input))} blir <code>${esc(f.shown)}</code> <code>${tf(f.got)}</code>, men målet säger ${esc(f.expected ? m.yes : m.no).toLowerCase()}.</p>`) : `<p>${L.git ? 'Testa alla filer först, så ser du vilken fil som skiljer sig.' : 'Kör alla testvärden först, så ser du vilket värde som skiljer sig.'}</p>`}
      <p class="small">Om du ändå tror att Kodstig rättar fel kan du kopiera en rapport och skicka den till den som gör Kodstig. Ingenting skickas automatiskt.</p>
      <label class="row gap small"><input type="checkbox" data-report-code> Ta med ${W.rule === 'mönstret' ? 'mitt mönster' : 'mitt villkor'} i rapporten</label>
      <div class="row gap wrap"><button class="btn ghost small" type="button" data-report-copy>Kopiera rapporten</button></div>
      <p class="tiny muted" role="status" aria-live="polite" data-report-msg></p>`;
  };
  const reportText = (withCode) => [
    'Kodstig: rättningen kan vara fel',
    `Uppdrag: ${m.id} (uppgift ${task.id}, version ${task.version})`,
    s.lastRun?.first ? `Test: ${vars.map((v) => `${v}=${s.lastRun.first.input[v]}`).join(', ')}` : 'Test: inget kört',
    'Kategori: jag tror att mitt svar är rätt',
    withCode ? `Villkor: ${norm(input.value)}` : 'Villkor: inte med',
  ].join('\n');

  report.addEventListener('toggle', () => { if (report.open) fillReport(); });
  const offs = [
    on(el, 'submit', '.rule-form', (e) => { e.preventDefault(); runAll(); }),
    on(el, 'input', '#ms-rule', () => {
      markOps();
      s.draft = input.value;
      if (s.runDraft !== null) changed.hidden = norm(input.value) === s.runDraft;
      persist();
    }),
    on(el, 'click', '[data-op]', (e, b) => {
      const op = b.dataset.op;
      const word = /^[a-z]+$/.test(op) || op === '&&' || op === '||';
      const st = input.selectionStart ?? input.value.length;
      const en = input.selectionEnd ?? st;
      // En jämförelse byter den som redan står där (vid markören, eller den enda
      // i villkoret), så att > blir >= i stället för > >=.
      if (!L.git && CMP_OPS.includes(op) && st === en) {
        const found = cmpOps(input.value);
        const near = found.find((f) => st >= f.start && st <= f.end) || (found.length === 1 ? found[0] : null);
        if (near) {
          input.setRangeText(op, near.start, near.end, 'end');
          // Markören hamnar sist, så att nästa tryck (till exempel and) läggs till efter villkoret.
          input.setSelectionRange(input.value.length, input.value.length);
          input.focus({ preventScroll: true });
          input.dispatchEvent(new Event('input', { bubbles: true }));
          return;
        }
      }
      const before = input.value.slice(0, st);
      const text = word ? `${/\s$/.test(before) || !before ? '' : ' '}${op} ` : op;
      input.setRangeText(text, st, en, 'end');
      input.focus({ preventScroll: true });
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }),
    on(el, 'pointerdown', '[data-op]', (e) => e.preventDefault()),
    on(el, 'click', '[data-probe]', (e, b) => probe(asInput(task, m.probes[Number(b.dataset.probe)]), true)),
    on(el, 'click', '[data-run-all]', () => runAll()),
    on(el, 'click', '[data-hint]', () => { setHelp('hint'); tip.hidden = false; tip.innerHTML = `<p><strong>Ledtråd:</strong> ${esc(task.hint)}</p>`; }),
    on(el, 'click', '[data-word]', () => { tip.hidden = false; tip.innerHTML = `<p><strong>${esc(m.word.term[0].toUpperCase() + m.word.term.slice(1))}:</strong> ${esc(m.word.text)}</p>`; }),
    on(el, 'click', '[data-example]', () => {
      setHelp('example');
      tip.hidden = false;
      tip.innerHTML = `<p><strong>Ett exempel som fungerar:</strong> <code>${esc(examples[0])}</code></p><p class="small">Ditt eget villkor står kvar i fältet. Skriv det själv, så lär du dig mer än av att kopiera. Nästa uppdrag kan du göra utan exempel.</p>`;
    }),
    on(el, 'click', '[data-report-copy]', async () => {
      const msg = report.querySelector('[data-report-msg]');
      const text = reportText(report.querySelector('[data-report-code]').checked);
      try { await navigator.clipboard.writeText(text); msg.textContent = 'Rapporten är kopierad.'; } catch { msg.textContent = text; }
    }),
    on(el, 'click', '[data-download]', () => {
      const a = document.createElement('a');
      const file = missionFile(m, task, input.value);
      a.href = URL.createObjectURL(new Blob([file.text], { type: `${file.type};charset=utf-8` }));
      a.download = file.name;
      document.body.append(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    }),
    on(el, 'click', '[data-variant]', () => openVariant()),
    on(el, 'click', '[data-variant-run]', () => runVariant()),
    on(el, 'keydown', '[data-variant-input]', (e) => { if (e.key === 'Enter') { e.preventDefault(); runVariant(); } }),
    on(el, 'click', '[data-variant-hint]', () => {
      const box = done.querySelector('.variant-box');
      const vfb = box.querySelector('.feedback');
      vfb.className = 'feedback info';
      vfb.textContent = ruleTask(box.dataset.task).hint;
    }),
    on(el, 'click', '[data-pause]', () => store.update((p) => setResume(p, nextM ? { href: `#/uppdrag/${nextM.id}`, title: nextM.title, text: m.next.pause } : null))),
  ];

  // Redan löst tidigare: visa beläggen direkt, men låt eleven prova igen.
  if (replay) {
    fb.className = 'feedback mission-fb info';
    fb.textContent = m.starter ? `Spela om: koden är trasig igen. Vilket ${W.one === 'fil' ? 'fil' : 'värde'} avslöjar felet den här gången?` : `Spela om: fältet är tomt igen. Kan du skriva ${W.rule} utan att titta på förra lösningen?`;
  } else if (s.solved) {
    fb.className = 'feedback mission-fb info';
    fb.textContent = 'Du har redan löst det här uppdraget. Du får prova igen, till exempel genom att hitta värdet som avslöjar felet i startkoden.';
  } else if (saved.tested?.length || (saved.draft && saved.draft !== m.starter)) {
    fb.className = 'feedback mission-fb info';
    fb.textContent = 'Välkommen tillbaka. Ditt villkor och dina provade värden finns kvar.';
  }

  return {
    el,
    destroy() {
      offs.forEach((off) => off());
      clearTimeout(saveTimer);
      // Spara nästa steg som en mening, så att det är lätt att komma tillbaka.
      if (!s.solved && (s.tested.length || norm(input.value) !== norm(m.starter))) {
        const last = s.lastRun?.first;
        const lastProbe = s.tested.length ? asInput(task, s.tested[s.tested.length - 1]) : null;
        const text = last
          ? `Vid ${valueText(m, task, last.input)} säger ${W.whoL} ${(last.got ? m.yes : m.no).toLowerCase()}, men målet är ${(last.expected ? m.yes : m.no).toLowerCase()}. Vill du ${W.follow.toLowerCase()}?`
          : lastProbe ? `Du provade ${valueText(m, task, lastProbe)}. Vilket värde vill du prova härnäst?` : `Du har börjat på ${m.title.toLowerCase()}. ${W.all} och se var det skiljer sig.`;
        store.update((p) => { saveMission(p, m.id, { draft: s.draft, tested: s.tested, help: s.help }); setResume(p, { href: `#/uppdrag/${m.id}`, title: m.title, text }); return p; });
      } else persist({}, true);
    },
  };
}

