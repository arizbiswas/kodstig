// Introduktionen för nya besökare och prova-på-demon (utan konto och utan XP).
import { h, esc, on } from '../dom.js';
import { miloSvg } from '../milo-moods.js';
import { STATS, TRACKS } from '../../content/index.js';
import { squash } from '../../engine/grade.js';
import { playCorrect } from '../media.js';
import { authConfigured } from '../../state/auth.js';
import { safeStorage } from '../../state/store.js';
import { rememberDemo } from '../../state/demo.js';
import { PROMISES, MILO_PROMISE, promiseBadge } from './promise.js';

// Vanliga HTML-sidor bredvid appen (skapas av scripts/static-pages.mjs vid bygget).
export const staticLinks = () => '<nav class="static-links small" aria-label="Mer om Kodstig"><a href="om.html">Om Kodstig</a><a href="innehall.html">Vad du lär dig</a><a href="begrepp/">Begrepp</a><a href="skola.html">För skolor</a></nav>';

export function intro(ctx) {
  // Utan inloggning (Supabase) visas ingen inloggningsknapp alls, bara vägen in utan konto.
  const el = h(`<div class="welcome">
    <header class="welcome-top">
      <span class="brand"><span class="brand-mark" aria-hidden="true">▙</span><span>Kodstig</span></span>
      ${authConfigured ? '<button class="btn ghost" data-login type="button">Logga in</button>' : '<a class="btn ghost" href="#/lofte">Vårt löfte</a>'}
    </header>
    <main class="welcome-main" id="main">
      <section class="hero">
        <div class="hero-text">
          <h1>Din första kodrad.<br><span>Början på något mer.</span></h1>
          <p class="lead">Lär dig Python, C#, HTML/CSS, Git och SQL med korta lektioner på svenska. Ingen förkunskap behövs.</p>
          ${ctx.user ? `<div class="row gap wrap"><a class="btn primary big" href="#/lar">Tillbaka till din lärstig</a></div>`
            : `<div class="row gap wrap"><a class="btn primary big" href="#/prova">Prova, 1 minut</a></div>
          <p class="small all-courses">Inget konto behövs. <button class="linklike" data-guest type="button">Se alla kurser</button></p>`}
          ${authConfigured && !ctx.user ? '<p class="tiny">Har du redan ett konto? <button class="linklike" data-login type="button">Logga in</button></p>' : ''}
          <ul class="trust-badges" aria-label="Vårt löfte i korthet">${PROMISES.map((p) => `<li>${p}</li>`).join('')}</ul>
        </div>
        <div class="hero-art">
          <div class="hero-milo" aria-hidden="true">${miloSvg('wave', { decorative: true })}</div>
          <section class="hero-try card" aria-labelledby="try-h">
            <p class="eyebrow" id="try-h">Prova direkt, här</p>
            <pre class="hero-code"><code>steg = 1
print(steg + 2)</code></pre>
            <p class="hero-q">Vad skriver programmet ut?</p>
            <div class="row gap wrap hero-picks" role="group" aria-label="Välj ett svar">
              ${['3', 'steg + 2', '12'].map((o, i) => `<button class="btn secondary small" type="button" data-hero-pick="${i}">${esc(o)}</button>`).join('')}
            </div>
            <p class="hero-fb" role="status" aria-live="polite"></p>
          </section>
        </div>
      </section>
      <section class="method" aria-labelledby="method-h">
        <h2 id="method-h">Så fungerar det</h2>
        <ol class="method-steps">
          <li><span class="step-art art-read" aria-hidden="true"><span class="ar-line"></span><span class="ar-line short"></span><span class="ar-cursor"></span></span><span class="step-n">1</span><h3>Läs och prova</h3><p>En kort förklaring och ett exempel som du kan ändra och köra. Ett begrepp i taget.</p></li>
          <li><span class="step-art art-practice" aria-hidden="true"><span class="ap-box"></span><span class="ap-check">✓</span></span><span class="step-n">2</span><h3>Öva</h3><p>Gissa, lägg pussel och skriv riktig kod. Fel är en del av lärandet, och du får försöka igen.</p></li>
          <li><span class="step-art art-build" aria-hidden="true"><span class="ab-block b1"></span><span class="ab-block b2"></span><span class="ab-block b3"></span></span><span class="step-n">3</span><h3>Bygg vidare</h3><p>Kombinera det du kan till små program, spel och egna projekt.</p></li>
        </ol>
      </section>
      <section class="milo-promise card" aria-labelledby="mp-h">
        <span class="milo-promise-avatar" aria-hidden="true">${miloSvg('nod', { decorative: true })}</span>
        <div><h2 id="mp-h">Möt Milo</h2><p>${MILO_PROMISE}</p></div>
      </section>
      <details class="more">
        <summary>Vad finns i Kodstig?</summary>
        <p>${STATS.lessons} lektioner, ${STATS.exercises} övningar och ${STATS.projects} miniprojekt i ${['', 'ett', 'två', 'tre', 'fyra', 'fem'][TRACKS.length] || TRACKS.length} spår:</p>
        <ul>${TRACKS.map((t) => `<li><strong>${esc(t.name)}</strong>: ${t.chapters.length} kapitel, från ${esc(t.chapters[0].title.toLowerCase())} till ${esc(t.chapters[t.chapters.length - 1].title.toLowerCase())}.</li>`).join('')}</ul>
        <p>Du får XP för avklarade lektioner, en lugn lärstig att följa, ett kodlabb för egna experiment och Milo, en liten AI-studiekompis.</p>
      </details>
    </main>
    <footer class="welcome-foot">${promiseBadge()}${staticLinks()}</footer>
  </div>`);
  const offs = [
    // Prova direkt: första frågan ur demon, på första skärmen.
    on(el, 'click', '[data-hero-pick]', (e, b) => {
      const fb = el.querySelector('.hero-fb');
      const right = b.dataset.heroPick === '0';
      el.querySelectorAll('[data-hero-pick]').forEach((x) => x.classList.toggle('picked', x === b));
      el.querySelector('.hero-milo').innerHTML = miloSvg(right ? 'cheer' : 'comfort', { decorative: true });
      fb.className = `hero-fb ${right ? 'good' : 'soft'}`;
      fb.innerHTML = right
        ? '<strong>Rätt!</strong> steg är 1, och 1 + 2 blir 3. Du tänker redan som en programmerare. <a href="#/prova">Fortsätt med ditt första steg →</a>'
        : `<strong>Inte riktigt, men bra tänkt.</strong> ${b.dataset.heroPick === '1' ? 'Utan citattecken är steg + 2 en uträkning, inte text.' : 'steg är ett tal, så 1 och 2 räknas ihop i stället för att sättas ihop.'} Prova igen.`;
      if (right) playCorrect();
    }),
    on(el, 'click', '[data-login]', () => ctx.login()),
    on(el, 'click', '[data-guest]', () => (ctx.user ? ctx.navigate('/lar') : ctx.app.continueAsGuest())),
  ];
  return { el, destroy: () => offs.forEach((f) => f()) };
}

// Demon finns i tre spår. Varje demo har tre steg: ett begrepp, en förutsägelse
// och en första kodrad som körs. Det man gör följer med in i spårets första lektioner.
const DEMOS = {
  python: {
    name: 'Python', pitch: 'Program, spel och automatisering',
    concept: { title: 'En variabel är en låda med ett namn', body: 'När du skriver <code>steg = 1</code> skapar du en låda som heter <strong>steg</strong> och lägger talet <strong>1</strong> i den.', code: 'steg = 1', box: ['steg', '1'] },
    predict: { code: 'steg = 1\nprint(steg + 2)', options: ['3', 'steg + 2', '12'], answer: 0, ok: 'steg innehåller 1, och 1 + 2 är 3. Python räknar ut värdet innan det skrivs ut.', why: { 1: 'Utan citattecken är steg + 2 en uträkning, inte text. Vad finns i lådan steg?', 2: 'Det är ett tal, inte text, så 1 och 2 sätts inte bara ihop.' } },
    fill: { intro: 'Funktionen <code>print</code> skriver ut text. Fyll i det som saknas.', before: '', after: '("Hej, kodare!")', answer: 'print', label: 'det som saknas före parentesen', size: 6, ok: '<strong>Där är den!</strong> print skickar texten till skärmen. Citattecknen visar bara var texten börjar och slutar.', hint: 'Ledtråd: ordet börjar på p och betyder ”skriv ut” på engelska.' },
  },
  web: {
    name: 'Webb (HTML)', pitch: 'Egna webbsidor',
    concept: { title: 'HTML säger vad saker är', body: 'En webbsida byggs av <strong>taggar</strong>. <code>&lt;h1&gt;</code> betyder huvudrubrik, och <code>&lt;/h1&gt;</code> visar var den slutar.', code: '<h1>Min sida</h1>', box: ['h1', 'Min sida'] },
    predict: { code: '<h1>Min sida</h1>\n<p>Hej!</p>', prompt: 'Vilken tagg är sidans huvudrubrik?', options: ['<p>', '<h1>', '<head>'], answer: 1, ok: 'h1 är den viktigaste rubriken på sidan. p är ett vanligt stycke text.', why: { 0: '<p> är ett vanligt stycke text, inte en rubrik.', 2: '<head> är en osynlig del av sidan med information om den, inte en rubrik.' } },
    fill: { intro: 'Varje tagg som öppnas ska stängas. Fyll i sluttaggen.', before: '<h2>Om mig', after: '', answer: '</h2>', label: 'sluttaggen', size: 6, ok: '<strong>Snyggt!</strong> Sluttaggen har samma namn som starttaggen, med ett snedstreck före.', hint: 'Ledtråd: skriv samma tagg som i början, men med / efter &lt;.' },
  },
  csharp: {
    name: 'C#', pitch: 'Appar, spel i Unity och .NET',
    concept: { title: 'En variabel är en låda med ett namn och en typ', body: 'När du skriver <code>int steg = 1;</code> skapar du en låda för heltal (<strong>int</strong>) som heter <strong>steg</strong> och lägger talet <strong>1</strong> i den.', code: 'int steg = 1;', box: ['steg', '1'] },
    predict: { code: 'int steg = 1;\nConsole.WriteLine(steg + 2);', options: ['3', 'steg + 2', '12'], answer: 0, ok: 'steg innehåller 1, och 1 + 2 är 3. C# räknar ut värdet innan det skrivs ut.', why: { 1: 'Utan citattecken är steg + 2 en uträkning, inte text.', 2: 'steg är ett heltal, så 1 och 2 räknas ihop.' } },
    fill: { intro: '<code>Console.WriteLine</code> skriver ut en rad. Fyll i det som saknas.', before: 'Console.', after: '("Hej, kodare!");', answer: 'WriteLine', label: 'metodens namn', size: 9, ok: '<strong>Där är den!</strong> WriteLine betyder ”skriv en rad”. C# skiljer på stora och små bokstäver.', hint: 'Ledtråd: Write + Line, med stor bokstav i båda orden.' },
  },
};

export function demo(ctx, params = {}) {
  // Python är förvalt så att man slipper välja innan man vet vad det är. Byt går alltid.
  let track = DEMOS[params.sprak] ? params.sprak : 'python';
  // Motorn behövs först i steg 3. Den hämtas direkt i bakgrunden när spåret är valt.
  let engine = null;
  const loadEngine = () => {
    if (engine || !track) return;
    engine = track === 'python' ? import('../../engine/python.js') : track === 'csharp' ? import('../../engine/csharp.js') : import('../../engine/runner.js');
    engine.catch(() => {});
  };
  loadEngine();
  const el = h(`<div class="welcome demo">
    <header class="welcome-top">
      <a class="brand" href="#/"><span class="brand-mark" aria-hidden="true">▙</span><span>Kodstig</span></a>
      <a class="btn ghost" href="#/">Tillbaka till första sidan</a>
    </header>
    <main class="welcome-main narrow" id="main">
      <h1>Ditt första steg</h1>
      <p class="muted">Ungefär en minut. Inget konto behövs, och det du gör följer med in i lektionerna.</p>
      <div class="steps-bar" aria-hidden="true"><span></span><span></span><span></span></div>
      <p class="sr-only" aria-live="polite" data-step-label></p>
      <section class="card demo-card" data-stage></section>
    </main>
  </div>`);
  const stage = el.querySelector('[data-stage]');
  const label = el.querySelector('[data-step-label]');
  const bars = [...el.querySelectorAll('.steps-bar span')];
  let step = 0;
  const D = () => DEMOS[track];

  const show = (n) => {
    step = n;
    bars.forEach((b, i) => b.classList.toggle('on', track && i <= n));
    label.textContent = !track ? 'Välj vad du vill prova' : n < 3 ? `Steg ${n + 1} av 3` : 'Klart';
    if (n === 3) {
      rememberDemo(safeStorage('localStorage'), track);
      if (ctx.app.store) ctx.app.claimDemo();
    }
    stage.innerHTML = track ? STAGES[n]() : CHOOSE();
    const f = stage.querySelector('[data-focus]') || stage.querySelector('h2');
    if (f) { if (f.tagName === 'H2') f.setAttribute('tabindex', '-1'); f.focus(); }
  };

  const CHOOSE = () => `<h2>Vad vill du prova?</h2>
    <p>Välj ett språk. Du kan byta när du vill, och alla finns kvar i appen.</p>
    <div class="demo-pick">${Object.entries(DEMOS).map(([id, d], i) => `<button class="demo-opt" type="button" data-pick="${id}" ${i === 0 ? 'data-focus' : ''}><span class="track-badge big" data-tc="${id}" aria-hidden="true">${esc({ python: 'Py', web: '</>', csharp: 'C#' }[id])}</span><span><strong>${esc(d.name)}</strong><small>${esc(d.pitch)}</small></span></button>`).join('')}</div>`;

  const STAGES = [
    () => `<h2>${esc(D().concept.title)}</h2>
      <p>${D().concept.body}</p>
      <pre class="code-block"><code>${esc(D().concept.code)}</code></pre>
      <div class="var-box" aria-hidden="true"><span class="var-name">${esc(D().concept.box[0])}</span><span class="var-val">${esc(D().concept.box[1])}</span></div>
      <p>${track === 'web' ? 'Webbläsaren läser taggarna och visar en stor rubrik.' : 'Senare kan programmet titta i lådan och använda värdet.'}</p>
      <div class="row between wrap gap"><p class="tiny muted demo-lang">Du provar ${esc(D().name)}. <button class="linklike" type="button" data-change-lang>Byt språk</button></p><button class="btn primary" data-next data-focus>Nästa</button></div>`,
    () => `<h2>${esc(D().predict.prompt || 'Vad skriver programmet ut?')}</h2>
      <pre class="code-block"><code>${esc(D().predict.code)}</code></pre>
      <fieldset class="choices"><legend class="sr-only">Välj ett svar</legend>
        ${D().predict.options.map((o, i) => `<label class="choice"><input type="radio" name="d2" value="${i}" ${i === 0 ? 'data-focus' : ''}><span>${esc(o)}</span></label>`).join('')}
      </fieldset>
      <div class="feedback" role="status" aria-live="polite"></div>
      <div class="row end"><button class="btn primary" data-check2>Kontrollera</button></div>`,
    () => `<h2>${track === 'web' ? 'Skriv din första tagg' : 'Skriv din första kodrad'}</h2>
      <p>${D().fill.intro}</p>
      <div class="fill-code code-block"><code>${esc(D().fill.before)}</code><input class="blank" aria-label="Lucka: ${esc(D().fill.label)}" autocomplete="off" autocapitalize="off" spellcheck="false" data-focus size="${D().fill.size}"><code>${esc(D().fill.after)}</code></div>
      ${track === 'web' ? '<div class="preview" hidden><span class="output-label">Så här ser det ut</span><iframe title="Din sida" sandbox="" referrerpolicy="no-referrer"></iframe></div>' : '<div class="output" aria-live="polite" hidden><span class="output-label">Utskrift</span><pre></pre></div>'}
      <div class="feedback" role="status" aria-live="polite"></div>
      <div class="row end"><button class="btn primary" data-check3>${track === 'web' ? 'Visa sidan' : 'Kör koden'}</button></div>`,
    () => `<h2>Snyggt! Det där var din första kod.</h2>
      <p>Du har lärt dig ett begrepp, förutsett vad kod gör och skrivit en egen ${track === 'web' ? 'tagg' : 'kodrad'}. Precis så fungerar Kodstig: läs, prova, bygg vidare.</p>
      <p class="notice good"><strong>Det du gjorde följer med.</strong> Stegen blir markerade som klara i dina första ${esc(D().name)}-lektioner.</p>
      <div class="stack">
        <button class="btn primary big" data-guest data-focus>Fortsätt</button>
        ${authConfigured ? '<button class="btn secondary" data-login>Skapa konto eller logga in</button>' : ''}
        <a class="btn ghost" href="#/">Tillbaka till första sidan</a>
      </div>
      <p class="tiny muted">${authConfigured ? 'Utan konto sparas dina framsteg på den här enheten. Med ett konto följer de med till andra enheter.' : 'Inget konto behövs. Dina framsteg sparas på den här enheten.'}</p>`,
  ];

  const cleanups = [
    on(el, 'click', '[data-pick]', (e, b) => { track = b.dataset.pick; engine = null; loadEngine(); show(0); }),
    on(el, 'click', '[data-change-lang]', () => { track = null; show(0); }),
    on(el, 'click', '[data-next]', () => show(step + 1)),
    on(el, 'click', '[data-login]', () => ctx.login()),
    // Efter demon: tre korta frågor och en plan (går att hoppa över).
    on(el, 'click', '[data-guest]', () => (ctx.user ? ctx.navigate('/start') : ctx.app.continueAsGuest('/start'))),
    on(el, 'click', '[data-check2]', () => {
      const fb = stage.querySelector('.feedback');
      const sel = stage.querySelector('input[name="d2"]:checked');
      const P = D().predict;
      if (!sel) { fb.className = 'feedback info'; fb.textContent = 'Välj ett av svaren först.'; return; }
      if (Number(sel.value) === P.answer) {
        fb.className = 'feedback good';
        fb.innerHTML = `<strong>Rätt!</strong> ${esc(P.ok)}`;
        playCorrect();
        const btn = stage.querySelector('[data-check2]');
        btn.outerHTML = '<button class="btn primary" data-next>Nästa</button>';
        stage.querySelector('[data-next]').focus();
      } else {
        fb.className = 'feedback bad';
        fb.innerHTML = `<strong>Inte riktigt.</strong> ${esc(P.why[sel.value] || '')} Prova igen.`;
      }
    }),
    on(el, 'click', '[data-check3]', async () => {
      const inp = stage.querySelector('.blank');
      const fb = stage.querySelector('.feedback');
      const F = D().fill;
      const val = squash(inp.value);
      const code = `${F.before}${inp.value.trim()}${F.after}`;
      let mod = null;
      try { mod = await engine; } catch { /* visas som fel nedan */ }
      if (!inp.isConnected) return;
      if (val === F.answer) {
        if (track === 'web') {
          const pv = stage.querySelector('.preview');
          pv.hidden = false;
          const p = mod.previewFor(`${code}\n<p>Välkommen till min sida.</p>`, false);
          const ifr = pv.querySelector('iframe');
          ifr.setAttribute('sandbox', p.sandbox);
          ifr.srcdoc = p.srcdoc;
        } else {
          const r = track === 'python' ? mod.runPython(code) : mod.runCSharp(code);
          const out = stage.querySelector('.output');
          out.hidden = false;
          out.querySelector('pre').textContent = r.output.trimEnd();
        }
        fb.className = 'feedback good';
        fb.innerHTML = F.ok;
        playCorrect();
        const btn = stage.querySelector('[data-check3]');
        btn.outerHTML = '<button class="btn primary" data-next>Avsluta</button>';
        stage.querySelector('[data-next]').focus();
      } else {
        const out = stage.querySelector('.output');
        if (out) out.hidden = true;
        fb.className = 'feedback bad';
        if (!val) fb.innerHTML = 'Skriv det som saknas i luckan.';
        else if (val.toLowerCase() === F.answer.toLowerCase()) fb.innerHTML = `<strong>Nästan!</strong> Stora och små bokstäver spelar roll. Skriv <code>${esc(F.answer)}</code>.`;
        else {
          const r = mod && track !== 'web' ? (track === 'python' ? mod.runPython(code) : mod.runCSharp(code)) : null;
          fb.innerHTML = `<strong>Inte riktigt.</strong> ${r && r.error ? esc(r.error.message) : ''} ${F.hint}`;
        }
      }
    }),
    on(el, 'keydown', '.blank', (e) => { if (e.key === 'Enter') { e.preventDefault(); stage.querySelector('[data-check3]')?.click(); } }),
  ];
  show(0);
  return { el, destroy: () => cleanups.forEach((f) => f()) };
}
