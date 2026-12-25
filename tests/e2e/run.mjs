// Webbläsartester av huvudflödena (Playwright + Chromium) mot den byggda appen.
// Kör: npm run build && npm run test:e2e
// Milo testas här med den riktiga koden men utan WebGPU (headless Chromium har
// ingen), så modellen laddas aldrig. Riktiga modellsvar testas inte automatiskt.
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { LESSON_BY_ID, LESSONS, STATS, TRACKS } from '../../src/content/full.js';

const PORT = 4174;
const DEV_PORT = 4175;
const BASE = `http://localhost:${PORT}/`;
const EXE = process.env.CHROMIUM_PATH || (existsSync('/opt/pw-browsers/chromium-1194/chrome-linux/chrome') ? '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' : undefined);

const results = [];
// E2E_ONLY=text kör bara flöden vars namn innehåller texten.
async function check(name, fn) {
  if (process.env.E2E_ONLY && !name.includes(process.env.E2E_ONLY)) return;
  const t = Date.now();
  try { await fn(); results.push({ name, ok: true }); console.log(`✓ ${name} (${Date.now() - t} ms)`); }
  catch (e) { results.push({ name, ok: false, err: e }); console.log(`✗ ${name}\n    ${String(e && e.stack || e).split('\n').slice(0, 4).join('\n    ')}`); }
}
function assert(cond, msg) { if (!cond) throw new Error(msg || 'assert'); }
const eq = (a, b, msg) => assert(a === b, `${msg || 'eq'}: förväntade ${JSON.stringify(b)}, fick ${JSON.stringify(a)}`);

function serve(args, port) {
  const p = spawn('npx', ['vite', ...args, '--port', String(port), '--strictPort'], { stdio: 'pipe' });
  return p;
}
async function waitFor(url) {
  for (let i = 0; i < 100; i++) {
    try { const r = await fetch(url); if (r.ok) return; } catch { /* vänta */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`servern svarade inte: ${url}`);
}

async function solveExercise(page, ex) {
  const card = page.locator('.exercise-card');
  if (ex.type === 'choice') await card.locator(`.choice input[value="${ex.answer}"]`).check();
  else if (ex.type === 'fill') {
    const blanks = card.locator('.blank');
    for (let k = 0; k < ex.answers.length; k++) await blanks.nth(k).fill(ex.answers[k][0]);
  } else if (ex.type === 'order') {
    for (const line of ex.lines) {
      await card.evaluate((c, l) => [...c.querySelectorAll('.order-pick')].find((b) => b.textContent === (l || '\u00a0')).click(), line);
    }
  } else if (ex.type === 'findline') await card.locator(`.line-opt input[value="${ex.line}"]`).check({ force: true });
  else if (ex.type === 'trace') {
    for (const [r, row] of ex.rows.entries()) for (const [c, v] of row.entries()) await card.locator(`.trace-cell[data-r="${r}"][data-c="${c}"]`).fill(String(v));
  } else await card.locator('textarea').fill(ex.solution);
  await card.locator('[data-check]').click();
  await card.locator('.feedback.good').waitFor({ timeout: 8000 });
}

// Knappen kan röra sig medan läskortet glider in, så klicket görs om tills övningen visas.
// Kontrast mellan text och den bakgrund som faktiskt syns bakom (WCAG-formeln).
async function contrastOf(page, sel) {
  return page.locator(sel).first().evaluate((node) => {
    const rgb = (c) => (c.match(/[\d.]+/g) || []).map(Number);
    const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const fg = rgb(getComputedStyle(node).color);
    let n = node, bg = null;
    while (n && n.nodeType === 1) {
      const c = rgb(getComputedStyle(n).backgroundColor);
      if (c.length >= 3 && (c.length < 4 || c[3] > 0.5)) { bg = c; break; }
      n = n.parentElement;
    }
    bg ||= [255, 255, 255];
    const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
    return Math.round(((a + 0.05) / (b + 0.05)) * 100) / 100;
  });
}

async function startPractice(page) {
  // En ny lektion börjar med "Gissa först". Testerna hoppar över den.
  const skip = page.locator('[data-warm-skip]');
  await page.locator('[data-warm-skip], [data-start]').first().waitFor();
  if (await skip.isVisible()) await skip.click();
  for (let i = 0; i < 3; i++) {
    await page.locator('[data-start]').click();
    try { await page.locator('.exercise-card').waitFor({ timeout: 1500 }); return; } catch { /* försök igen */ }
  }
  throw new Error('övningen startade inte');
}

async function finishLesson(page, id) {
  const lesson = LESSON_BY_ID.get(id);
  await page.goto(`${BASE}#/lektion/${id}`);
  await startPractice(page);
  // Lektionen börjar på första olösta övningen; lös den som visas tills slutet.
  for (let n = 0; n < lesson.sequence.length; n++) {
    if (await page.locator('dialog.celebrate').isVisible()) break;
    const i = Number(await page.locator('.exercise-card').getAttribute('data-i'));
    if (!(await page.locator('.exercise-card .feedback.good').isVisible())) await solveExercise(page, lesson.exercises[i]);
    await page.locator('[data-next]').click();
  }
  await page.locator('dialog.celebrate').waitFor();
}

// Spårbytet på lärstigen ligger ihopfällt under "Byt spår".
async function pickTrack(page, id) {
  const fold = page.locator('.track-fold');
  if (await fold.count() && !(await fold.evaluate((d) => d.open))) await fold.locator('summary').click();
  await page.locator(`[data-track="${id}"]`).click();
}

// Markerar lektioner som klara direkt i den sparade profilen (laddar om sidan).
async function markDone(page, ids) {
  await page.evaluate((list) => { const k = 'kodstig.guest.v1'; const d = JSON.parse(localStorage.getItem(k)); for (const id of list) d.doc.completed[id] = { at: new Date().toISOString() }; d.rev = (d.rev || 0) + 1; localStorage.setItem(k, JSON.stringify(d)); }, ids);
  await page.reload();
}

const xpText = (page) => page.locator('.side-xp').first().textContent();

async function newGuest(browser, opts = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...opts });
  const page = await context.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) page.errors.push(m.text()); });
  await page.goto(BASE);
  await page.locator('.hero [data-guest]').click();
  await page.locator('#learn-h').waitFor();
  return { context, page };
}

async function noHorizontalScroll(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
}

async function main() {
  const preview = serve(['preview'], PORT);
  const dev = serve([], DEV_PORT);
  await waitFor(BASE);
  await waitFor(`http://localhost:${DEV_PORT}/`);
  const browser = await chromium.launch({ executablePath: EXE });
  try {
    // 1. Introduktion och demo
    await check('Introduktion: rubrik och knappar', async () => {
      const page = await browser.newPage();
      await page.goto(BASE);
      const h1 = await page.locator('h1').textContent();
      assert(h1.includes('Din första kodrad.') && h1.includes('Början på något mer.'), h1);
      // En knapp och en länk (expertgranskningen, etapp B).
      assert(await page.locator('.hero a.btn.primary:has-text("Prova, 1 minut")').isVisible());
      eq(await page.locator('.hero-text .btn').count(), 1, 'en enda knapp');
      assert(await page.locator('.hero [data-guest]:has-text("Se alla kurser")').isVisible());
      const badges = await page.locator('.hero .trust-badges').textContent();
      for (const w of ['Gratis', 'Ingen gräns per dag', 'Ingen reklam', 'Ingen spårning', 'Fungerar offline', 'För alla åldrar']) assert(badges.includes(w), w);
      assert((await page.locator('.milo-promise').textContent()).includes('ledtrådar en i taget'));
      await page.locator('.welcome-foot .promise-badge').click();
      await page.locator('#pr-h').waitFor();
      const promise = await page.locator('.promise').textContent();
      assert(promise.includes('Under 13 år') && promise.includes('Ingen spårning'), 'löftessidan');
      await page.goBack();
      await page.locator('.hero').waitFor();
      await page.locator('details.more summary').click();
      assert((await page.locator('details.more').textContent()).includes(`${STATS.lessons} lektioner`));
      await page.close();
    });

    await check('Demo: tre steg utan konto och utan XP', async () => {
      const page = await browser.newPage();
      await page.goto(`${BASE}#/prova`);
      // Python är förvalt, och det går att byta.
      assert((await page.locator('pre').first().textContent()).includes('steg = 1'), 'python förvalt');
      await page.locator('[data-change-lang]').click();
      await page.locator('h2:has-text("Vad vill du prova?")').waitFor();
      await page.locator('[data-pick="python"]').click();
      assert((await page.locator('pre').first().textContent()).includes('steg = 1'));
      await page.locator('[data-next]').click();
      await page.locator('input[name="d2"][value="2"]').check();
      await page.locator('[data-check2]').click();
      assert(await page.locator('.feedback.bad').isVisible(), 'fel svar ger ledtråd');
      await page.locator('input[name="d2"][value="0"]').check();
      await page.locator('[data-check2]').click();
      await page.locator('.feedback.good').waitFor();
      await page.locator('[data-next]').click();
      // Koden runt luckan går att läsa (granskningen mätte 1,09:1).
      assert((await contrastOf(page, '.demo .fill-code code')) >= 4.5, `kontrast runt luckan: ${await contrastOf(page, '.demo .fill-code code')}`);
      await page.locator('.blank').fill('Print');
      await page.locator('[data-check3]').click();
      await page.locator('.feedback:has-text("små bokstäver")').waitFor();
      await page.locator('.blank').fill('print');
      await page.locator('[data-check3]').click();
      await page.locator('.feedback.good').waitFor();
      eq((await page.locator('.output pre').textContent()).trim(), 'Hej, kodare!');
      await page.locator('[data-next]').click();
      assert((await page.locator('.demo-card').textContent()).includes('Det du gjorde följer med'));
      eq(await page.evaluate(() => localStorage.getItem('kodstig.guest.v1')), null, 'demon ger ingen profil eller XP');
      assert(await page.evaluate(() => localStorage.getItem('kodstig.demo')), 'demon minns att den är klar');
      await page.locator('[data-guest]').click();
      // Efter demon: Kom igång (går att hoppa över).
      await page.locator('h1:has-text("Kom igång")').waitFor();
      await page.waitForFunction(() => !localStorage.getItem('kodstig.demo'));
      await page.locator('[data-skip-all]').click();
      await page.locator('#learn-h').waitFor();
      // Beskedet om demon täcker inte Kom igång, utan kommer när man går vidare.
      await page.locator('.toast:has-text("följer med")').waitFor();
      eq(await page.evaluate(() => localStorage.getItem('kodstig.demo')), null, 'tas emot en gång');
      eq((await xpText(page)).trim(), '0 XP', 'demon ger inga XP');
      await page.goto(`${BASE}#/lektion/py-print`);
      await page.locator('[data-start]:has-text("Fortsätt öva")').waitFor();
      await page.close();
    });

    await check('Demo i webb, Kom igång-planen och påminnelse efter första lektionen', async () => {
      const page = await browser.newPage();
      await page.goto(`${BASE}#/prova?sprak=web`);
      assert((await page.locator('pre').first().textContent()).includes('<h1>Min sida</h1>'));
      await page.locator('[data-next]').click();
      await page.locator('input[name="d2"][value="1"]').check();
      await page.locator('[data-check2]').click();
      await page.locator('.feedback.good').waitFor();
      await page.locator('[data-next]').click();
      await page.locator('.blank').fill('</H2>');
      await page.locator('[data-check3]').click();
      await page.locator('.feedback:has-text("små bokstäver")').waitFor();
      await page.locator('.blank').fill('</h2>');
      await page.locator('[data-check3]').click();
      await page.locator('.feedback.good').waitFor();
      assert(await page.locator('.preview iframe').isVisible(), 'sidan visas');
      await page.locator('[data-next]').click();
      await page.locator('[data-guest]').click();
      await page.locator('h1:has-text("Kom igång")').waitFor();
      await page.locator('[data-aim="web"]').click();
      await page.locator('[data-exp="some"]').click();
      await page.locator('[data-goal="5"]').click();
      await page.locator('h2:has-text("Din plan")').waitFor();
      // Beskedet om demon står i planen, inte i en ruta som täcker knapparna.
      await page.locator('.notice:has-text("webb-lektionerna")').waitFor();
      eq(await page.locator('.toast').count(), 0, 'ingen ruta över knapparna');
      assert((await page.locator('.ob-track-now').textContent()).includes('HTML/CSS'), 'demons spår står som text');
      eq(await page.locator('#ob-track-pick').isVisible(), false, 'spårvalet är ihopfällt');
      await page.locator('[data-change-track]').click();
      assert(await page.locator('input[name="ob-track"][value="web"]').isChecked(), 'demons spår är valt');
      assert(await page.locator('a[href="#/nivatest/web"]').isVisible(), 'nivåtest erbjuds den som kodat lite');
      eq(await page.locator('.ob-week li').count(), 4);
      assert(!/svit|frysdag|milstolpe/i.test(await page.locator('[data-stage]').textContent()), 'inga svitord i planen');
      await page.locator('input[name="ob-track"][value="python"]').check({ force: true });
      await page.locator('a.btn.primary[href="#/lektion/py-print"]').waitFor();
      await page.locator('input[name="ob-track"][value="web"]').check({ force: true });
      await page.locator('a.btn.primary[href="#/lektion/web-headings"]').click();
      await page.locator('.lesson-top').waitFor();
      await page.waitForFunction(() => JSON.parse(localStorage.getItem('kodstig.guest.v1') || '{}').doc?.prefs?.onboarded);
      const prefs = await page.evaluate(() => JSON.parse(localStorage.getItem('kodstig.guest.v1')).doc.prefs);
      eq(prefs.goal.v, 5); eq(prefs.track.v, 'web'); eq(prefs.onboarded.v, true); eq(prefs.aim.v, 'web');
      // Första lektionen: slutskärmen i tre delar, utan påminnelse, svit eller veckoremsa.
      await finishLesson(page, 'web-headings');
      assert(await page.locator('.celebrate-hook:has-text("länkar")').isVisible(), 'nyfikenhetskrok för nästa lektion');
      eq(await page.locator('dialog.celebrate [data-remind-box], dialog.celebrate .week-strip, dialog.celebrate .milestone-banner').count(), 0, 'ingen påminnelse eller svit i slutskärmen');
      eq(await page.locator('dialog.celebrate .btn').count(), 2, 'två knappar');
      // Efter andra lektionen erbjuds påminnelsen på lärstigen, en gång, som kalenderfil.
      await page.evaluate(() => { const k = 'kodstig.guest.v1'; const d = JSON.parse(localStorage.getItem(k)); d.doc.completed['web-links'] = { at: new Date().toISOString() }; d.rev = (d.rev || 0) + 1; localStorage.setItem(k, JSON.stringify(d)); });
      await page.goto(`${BASE}#/lar`);
      await page.reload();
      await page.locator('.offer-card [data-remind="19"]').waitFor();
      const dl = page.waitForEvent('download');
      await page.locator('[data-remind="19"]').click();
      const file = await dl;
      eq(file.suggestedFilename(), 'kodstig-paminnelse.ics');
      await page.locator('[data-remind-box]:has-text("Klart!")').waitFor();
      await page.reload();
      await page.locator('#learn-h').waitFor();
      eq(await page.locator('[data-remind-box]').count(), 0, 'påminnelsen frågas en gång');
      await page.close();
    });

    await check('SQL: exemplet körs i riktig SQLite, tabellerna syns och en hel lektion går att klara', async () => {
      const { context, page } = await newGuest(browser);
      await page.goto(`${BASE}#/lektion/sql-intro`);
      await page.locator('[data-run-sql]').waitFor();
      await page.locator('[data-run-sql]').click();
      await page.locator('.sql-result table').first().waitFor({ timeout: 15000 });
      eq(await page.locator('.sql-result table').first().locator('tbody tr').count(), 8);
      await page.locator('details.sql-tables summary').click();
      await page.locator('.sql-tables-body .sql-table').first().waitFor();
      // Fel fråga först: tydligt besked om antal rader.
      await startPractice(page);
      const lw = LESSON_BY_ID.get('sql-intro');
      let sawSql = false;
      for (let n = 0; n < lw.sequence.length; n++) {
        if (await page.locator('dialog.celebrate').isVisible()) break;
        const i = Number(await page.locator('.exercise-card').getAttribute('data-i'));
        const ex = lw.exercises[i];
        if (ex.type === 'sql' && !sawSql) {
          sawSql = true;
          await page.locator('.exercise-card .sql-tables-body table').first().waitFor();
          await page.locator('.exercise-card textarea').fill('SELECT * FROM djur WHERE alder < 3');
          await page.locator('.exercise-card [data-run]').click();
          await page.locator('.exercise-card .sql-result table').waitFor();
          await page.locator('.exercise-card [data-check]').click();
          await page.locator('.exercise-card .feedback.bad:has-text("3 rader, men det ska bli 8")').waitFor();
          await page.locator('.exercise-card textarea').fill('SELECT * FROM djur WHERE art = katt');
          await page.locator('.exercise-card [data-check]').click();
          await page.locator('.exercise-card .feedback.bad:has-text("citattecken")').waitFor();
        }
        if (!(await page.locator('.exercise-card .feedback.good').isVisible())) await solveExercise(page, ex);
        await page.locator('[data-next]').click();
      }
      await page.locator('dialog.celebrate').waitFor();
      assert(sawSql, 'lektionen hade en SQL-övning');
      // Så fungerar AI: en lektion utan kod går att klara.
      await finishLesson(page, 'ai-what');
      eq(page.errors.length, 0, page.errors.join('\n'));
      await context.close();
    });

    await check('Visa vad du kan: mina projekt, diplom, märken och året i kod', async () => {
      const { context, page } = await newGuest(browser, { acceptDownloads: true });
      const budget = LESSON_BY_ID.get('py-budget');
      const codeIdx = budget.exercises.map((e, i) => (e.type === 'code' ? i : -1)).filter((i) => i >= 0);
      const base = LESSONS.filter((l) => l.trackId === 'python' && l.chapterIndex < 6 && !l.pixel).map((l) => l.id);
      await page.evaluate(({ ids, codeIdx, sol }) => {
        const p = JSON.parse(localStorage.getItem('kodstig.guest.v1'));
        const at = new Date().toISOString();
        for (const id of ids) p.doc.completed[id] = { at };
        p.doc.lessons['py-budget'] = { step: 0, answers: Object.fromEntries(codeIdx.map((i) => [i, sol[i]])), solved: Object.fromEntries(codeIdx.map((i) => [i, true])), missed: [], ts: Date.now() };
        localStorage.setItem('kodstig.guest.v1', JSON.stringify(p));
      }, { ids: base, codeIdx, sol: budget.exercises.map((e) => e.solution || '') });
      await page.goto(`${BASE}#/utveckling`);
      await page.reload();
      await page.locator('#main h1').waitFor();
      await page.locator('details[data-k="ms"] summary:has-text("Märken")').click();
      assert(await page.locator('.badge.ok:has-text("Grundkurs klar")').count() === 1, 'märket för grundkursen');
      assert(await page.locator('.badge.ok:has-text("Projektbyggare")').count() === 1, 'projektmärket');
      await page.locator('details[data-k="year"] summary').click();
      const yearDl = page.waitForEvent('download');
      await page.locator('[data-year]').click();
      assert(/kodstig-ar-i-kod-\d{4}\.png/.test((await yearDl).suggestedFilename()), 'årsbilden laddas ner');
      await page.locator('details[data-k="dipl"] summary').click();
      await page.locator('#dipl-name').fill('Testa Testsson');
      const dl = page.waitForEvent('download');
      await page.locator('[data-dipl="python"]').click();
      const file = await dl;
      eq(file.suggestedFilename(), 'kodstig-diplom-python.png');
      const bytes = readFileSync(await file.path());
      assert(bytes.subarray(1, 4).toString() === 'PNG' && bytes.length > 20000, 'diplomet är en riktig PNG');
      await page.locator('details[data-k="proj"] summary').click();
      await page.locator('.proj:has-text("En robust budget") [data-proj-show]').click();
      await page.locator('.shared pre code').waitFor();
      assert((await page.locator('.shared pre code').textContent()).includes('def totalt'), 'projektkoden visas');
      eq(page.errors.length, 0, page.errors.join('\n'));
      await context.close();
    });

    await check('Öva: Hitta raden, Spåra, Mina fel, Kapitelkoll, Mästarutmaning, fusklapp och hoppa hit', async () => {
      const { context, page } = await newGuest(browser);
      // Hitta raden och Spåra i py-while.
      const lw = LESSON_BY_ID.get('py-while');
      await page.goto(`${BASE}#/lektion/py-while?hoppa=1`);
      await startPractice(page);
      let sawTrace = false, sawFind = false;
      for (let n = 0; n < lw.sequence.length; n++) {
        if (await page.locator('dialog.celebrate').isVisible()) break;
        const i = Number(await page.locator('.exercise-card').getAttribute('data-i'));
        const ex = lw.exercises[i];
        if (ex.type === 'trace' && !sawTrace) {
          sawTrace = true;
          await page.locator('.trace-cell[data-r="0"][data-c="0"]').fill('2');
          await page.locator('.exercise-card [data-check]').click();
          await page.locator('.exercise-card .feedback.bad:has-text("tom")').waitFor();
          for (const [r, row] of ex.rows.entries()) await page.locator(`.trace-cell[data-r="${r}"][data-c="0"]`).fill(r === 4 ? '30' : row[0]);
          await page.locator('.exercise-card [data-check]').click();
          await page.locator('.exercise-card .feedback.bad:has-text("Varv 5")').waitFor();
          assert(await page.locator('.trace-cell.is-wrong[data-r="4"]').count(), 'fel ruta markeras');
        }
        if (ex.type === 'findline' && !sawFind) {
          sawFind = true;
          await page.locator('.line-opt input[value="1"]').check({ force: true });
          await page.locator('.exercise-card [data-check]').click();
          await page.locator('.exercise-card .feedback.bad:has-text("Rad 1")').waitFor();
        }
        if (!(await page.locator('.exercise-card .feedback.good').isVisible())) await solveExercise(page, ex);
        if (ex.type === 'findline' || ex.type === 'trace') assert(await page.locator('.exercise-card details.why-ok, .exercise-card .feedback.good .fb-detail').first().isVisible(), 'Varför? eller förklaringen efter rätt svar');
        await page.locator('[data-next]').click();
      }
      assert(sawTrace && sawFind, 'lektionen har Spåra och Hitta raden');
      await page.locator('dialog.celebrate').waitFor();
      await page.keyboard.press('Escape');
      // Mina fel: de två missarna finns där, och rätt svar tar bort dem.
      await page.goto(`${BASE}#/ova`);
      await page.locator('h1:has-text("Öva")').waitFor();
      await page.locator('.practice-card:has-text("2 övningar som gick fel")').waitFor();
      await page.locator('a[href="#/ova?lage=fel"]').click();
      for (let n = 0; n < 2; n++) {
        const card = page.locator('.exercise-card');
        await card.waitFor();
        const id = await card.getAttribute('data-lesson');
        const i = Number(await card.getAttribute('data-i'));
        await solveExercise(page, LESSON_BY_ID.get(id).exercises[i]);
        await page.locator('[data-next]').click();
      }
      await page.locator('.practice-done:has-text("Listan med fel är tom")').waitFor();
      // Kapitelkoll i py2, och fusklappen.
      await page.goto(`${BASE}#/ova?lage=koll&kapitel=py2`);
      await page.locator('.exercise-card .eyebrow:has-text("av 8")').waitFor();
      await page.goto(`${BASE}#/fusklapp/py1`);
      await page.locator('h1:has-text("Fusklapp")').waitFor();
      eq(await page.locator('.cs-item').count(), 4);
      // Hoppa hit: en låst lektion går att öppna ändå.
      await page.goto(`${BASE}#/lektion/py-list`);
      await page.locator('[data-jump]').click();
      await page.locator('.lesson-top').waitFor();
      // Mästarutmaning: alla rätt ger krona.
      const PY1 = ['py-print', 'py-var', 'py-math', 'py-text'];
      await page.evaluate((ids) => { const k = 'kodstig.guest.v1'; const d = JSON.parse(localStorage.getItem(k)); for (const id of ids) d.doc.completed[id] = { at: new Date().toISOString() }; d.rev = (d.rev || 0) + 1; localStorage.setItem(k, JSON.stringify(d)); }, PY1);
      await page.goto(`${BASE}#/ova`);
      await page.reload();
      await page.goto(`${BASE}#/ova?lage=mastare&kapitel=py1`);
      for (let n = 0; n < 5; n++) {
        const card = page.locator('.exercise-card');
        await card.waitFor();
        const id = await card.getAttribute('data-lesson');
        const i = Number(await card.getAttribute('data-i'));
        await solveExercise(page, LESSON_BY_ID.get(id).exercises[i]);
        await page.locator('[data-next]').click();
      }
      await page.locator('.practice-done:has-text("Mästarutmaningen är klar")').waitFor();
      await page.goto(`${BASE}#/ova`);
      await page.locator('.mastered').first().waitFor();
      // Kunskapskartan: begreppen från lektionen syns, några är på väg.
      await page.goto(`${BASE}#/utveckling`);
      await page.locator('details[data-k="map"] summary').click();
      await page.locator('.kmap .km-growing, .kmap .km-solid').first().waitFor();
      assert(await page.locator('.kmap .km:has-text("while-loopar")').count(), 'while finns på kartan');
      const mem = await page.evaluate(() => JSON.parse(localStorage.getItem('kodstig.guest.v1')).doc.memory);
      assert(mem.while && mem.while.n >= 1, 'svaren sparas i minneskurvan');
      assert(!page.errors.length, page.errors.join('\n'));
      await context.close();
    });

    await check('Snabb start: lektionerna laddas per spår, resten i bakgrunden', async () => {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const page = await context.newPage();
      const got = [];
      page.on('request', (r) => { const m = /\/assets\/(body-\w+|python)-[^/]+\.js$/.exec(r.url()); if (m) got.push(m[1]); });
      await page.goto(BASE);
      await page.locator('h1').waitFor();
      await page.waitForTimeout(500);
      eq(got.join(','), '', 'introduktionen laddar varken lektioner eller Python-motorn');
      await page.locator('.hero [data-guest]').click();
      await page.locator('#learn-h').waitFor();
      const first = got.filter((x) => x.startsWith('body-'));
      eq(first.length, 1, `bara ett spår vid start, fick ${first.join(',')}`);
      await page.goto(`${BASE}#/lektion/git-terminal`);
      await page.locator('[data-start]').waitFor();
      assert(got.includes('body-git'), 'Git-spåret laddas när en Git-lektion öppnas');
      for (let i = 0; i < 40 && new Set(got.filter((x) => x.startsWith('body-'))).size < TRACKS.length; i++) await page.waitForTimeout(500);
      eq(new Set(got.filter((x) => x.startsWith('body-'))).size, TRACKS.length, 'resten hämtas i bakgrunden');
      assert(!page.errors || !page.errors.length);
      await context.close();
    });

    // 2. Inloggning utan konfiguration är ärlig
    await check('Inloggning: ingen inloggningsknapp eller teknisk text när Supabase saknas', async () => {
      const page = await browser.newPage();
      await page.goto(BASE);
      await page.locator('.hero').waitFor();
      eq(await page.locator('[data-login]').count(), 0, 'ingen Logga in på första sidan');
      const body = await page.locator('body').textContent();
      assert(!/Supabase|konfigurerad/.test(body), 'ingen teknisk text');
      await page.locator('.hero [data-guest]').click();
      await page.goto(`${BASE}#/installningar`);
      await page.locator('#set-h').waitFor();
      eq(await page.locator('[data-login]').count(), 0, 'ingen Logga in under Inställningar');
      assert((await page.locator('.settings').textContent()).includes('sparas på den här enheten'));
      await page.close();
    });

    // 3–4. Lektion, XP, omladdning, ingen dubbel-XP
    await check('Lektion ger XP en gång och sparas efter omladdning', async () => {
      const { context, page } = await newGuest(browser);
      eq((await xpText(page)).trim(), '0 XP');
      await finishLesson(page, 'py-print');
      assert((await page.locator('dialog.celebrate').textContent()).includes('+30 XP'));
      await page.locator('dialog.celebrate [data-secondary]').click();
      eq((await xpText(page)).trim(), '30 XP');
      await page.reload();
      await page.locator('#learn-h').waitFor();
      eq((await xpText(page)).trim(), '30 XP');
      await finishLesson(page, 'py-print');
      assert((await page.locator('dialog.celebrate').textContent()).includes('XP får du bara första gången'));
      await page.keyboard.press('Escape');
      eq((await xpText(page)).trim(), '30 XP', 'ingen dubbel XP');
      eq(page.errors.length, 0, page.errors.join('\n'));
      await context.close();
    });

    await check('Utkast i en övning finns kvar efter omladdning', async () => {
      const { context, page } = await newGuest(browser);
      await page.goto(`${BASE}#/lektion/py-print`);
      await startPractice(page);
      const pp = LESSON_BY_ID.get('py-print');
      for (const i of pp.sequence) {
        if (pp.exercises[i].type === 'fill') break;
        await solveExercise(page, pp.exercises[i]);
        await page.locator('[data-next]').click();
      }
      await page.locator('.blank').fill('pri');
      await page.waitForTimeout(1200);
      await page.reload();
      await page.locator('.exercise-card').waitFor();
      eq(await page.locator('.blank').inputValue(), 'pri');
      await context.close();
    });

    await check('Lektionsövning: ledtrådstrappa steg för steg, lösningen först efter två försök', async () => {
      const { context, page } = await newGuest(browser);
      await page.goto(`${BASE}#/lektion/py-print`);
      await startPractice(page);
      const pp = LESSON_BY_ID.get('py-print');
      for (const i of pp.sequence) {
        if (pp.exercises[i].type === 'code') break;
        await solveExercise(page, pp.exercises[i]);
        await page.locator('[data-next]').click();
      }
      const card = page.locator('.exercise-card');
      await card.locator('textarea').fill('print("Jag heter Milo"\n');
      await card.locator('[data-check]').click();
      await card.locator('.feedback.bad').waitFor();
      // Ett block: en mening om felet och var. Datorns text ligger bakom ett tryck.
      assert(/Koden stannade/.test(await card.locator('.fb-title').textContent()), 'en mening om felet');
      assert(await card.locator('.fb-small, .fb-detail').first().isVisible(), 'en ledtråd direkt');
      eq(await card.locator('.raw-err').count(), 1, 'datorns meddelande finns');
      eq(await card.locator('.raw-err .err').isVisible(), false, 'men är dolt');
      eq(await card.locator('[data-ladder-more]').count(), 0, 'ingen trappa efter första försöket');
      // Efter två försök erbjuder hjälpen sig själv, och nästa ledtråd kommer efter ett nytt försök.
      await card.locator('[data-check]').click();
      await card.locator('.ladder-offer [data-ladder-more]').click();
      eq(await card.locator('.ladder-steps li').count(), 1);
      assert(/Prova en gång till/.test(await card.locator('.ladder').textContent()), 'lugn takt');
      eq(await card.locator('[data-ladder-more]').count(), 0);
      for (let n = 0; n < 8 && !(await card.locator('.ladder-steps .is-solution').count()); n++) {
        await card.locator('[data-check]').click();
        await card.locator('[data-ladder-more]').click();
      }
      eq(await card.locator('.ladder-steps .is-solution').count(), 1, 'lösningen kommer till slut');
      eq(page.errors.length, 0, page.errors.join('\n'));
      await context.close();
    });

    await check('Lektionskänsla: gissa först, svarspanel, Enter, ljudknapp, småfel och slutskärm i tre delar', async () => {
      const { context, page } = await newGuest(browser);
      const lesson = LESSON_BY_ID.get('py-print');
      await page.goto(`${BASE}#/lektion/py-print`);
      // Gissa först: frågan kommer före Läs och prova, och fel gissning räknas inte.
      await page.locator('.warmup').waitFor();
      eq(await page.locator('.read').isVisible(), false, 'läsdelen väntar');
      eq(await page.locator('.lesson-progress .seg').count(), lesson.sequence.length + 1, 'ett segment per steg');
      assert(lesson.sequence.length <= 5, 'första lektionen har högst fem övningar');
      const first = lesson.exercises[lesson.sequence[0]];
      await page.locator(`.warmup input[value="${(first.answer + 1) % first.options.length}"]`).check();
      await page.locator('[data-warm-check]').click();
      assert((await page.locator('.warmup .feedback').textContent()).includes('bra tänkt'), 'snäll text vid fel gissning');
      await page.locator('[data-warm-skip]').click();
      await page.locator('.read').waitFor();
      await page.locator('[data-start]:has-text("Börja öva")').waitFor();
      // Ljudknappen
      const snd = page.locator('[data-sound-toggle]');
      eq(await snd.getAttribute('aria-pressed'), 'false', 'ljud av från början');
      await snd.click();
      eq(await snd.getAttribute('aria-pressed'), 'true');
      await snd.click();
      await startPractice(page);
      // Fel svar: mjuk svarspanel. Rätt svar med Enter, och Enter igen går vidare.
      const card = page.locator('.exercise-card');
      await card.locator(`.choice input[value="${(first.answer + 1) % first.options.length}"]`).check();
      await page.keyboard.press('Enter');
      await page.locator('.answer-bar.is-bad').waitFor();
      eq(await page.locator('.lesson-progress .seg.done').count(), 1, 'fel svar fyller inget segment');
      await card.locator(`.choice input[value="${first.answer}"]`).check();
      await page.keyboard.press('Enter');
      await page.locator('.answer-bar.is-good').waitFor();
      eq(await page.locator('.lesson-progress .seg.done').count(), 2);
      await page.keyboard.press('Enter');
      await page.locator('.step-label:has-text("Övning 2")').waitFor();
      for (const ex of lesson.sequence.slice(1).map((i) => lesson.exercises[i])) {
        if (ex.type === 'code') {
          const c = page.locator('.exercise-card');
          await c.locator('textarea').fill('Print("Jag heter Milo")\nprint("Jag gillar bambu")');
          await c.locator('[data-check]').click();
          await c.locator('.fb-small').waitFor();
          assert((await c.locator('.fb-small').textContent()).includes('Menade du print'), 'småfel för Print');
          assert(await c.locator('.editor.has-error .editor-hl').count() === 1, 'felraden är markerad i koden');
          eq(await c.locator('[data-ask-why]').isVisible(), false, 'ingen Milo-knapp utan WebGPU');
          await c.locator('textarea').fill('print("Jag heter Milo")\nprint("jag gillar bambu")');
          await c.locator('[data-check]').click();
          await c.locator('.fb-small:has-text("stora och små")').waitFor();
        }
        await solveExercise(page, ex);
        await page.locator('[data-next]').click();
      }
      const dlg = page.locator('dialog.celebrate');
      await dlg.waitFor();
      const text = await dlg.textContent();
      assert(/Snyggt!|Du gav inte upp!/.test(text), 'rubrik');
      assert(text.includes('Det här kan du nu') && text.includes('Ett program är instruktioner'), 'det här kan du nu');
      assert(text.includes('Första dagen som du kodar'), 'dagar du har kodat');
      assert(!/i rad|svit/.test(text), 'ingen svit om man inte har valt den');
      eq(await dlg.locator('.week-strip').count(), 0, 'ingen veckoremsa');
      assert(text.split(/\s+/).length < 120, `kort slutskärm: ${text.split(/\s+/).length} ord`);
      eq(await dlg.locator('img').count(), 0, 'ingen GIF');
      eq(page.errors.length, 0, page.errors.join('\n'));
      await context.close();
    });

    await check('Utseende: toppfält, designsystemsidan, Milo i sex lägen och mörkt läge', async () => {
      const { context, page } = await newGuest(browser);
      const hud = page.locator('.deskbar .hud');
      assert(await hud.isVisible(), 'toppfältet syns');
      const t = await hud.textContent();
      assert(t.includes('0/10') && t.includes('XP'), t);
      eq(await hud.locator('.goal-ring').count(), 1, 'dagsmålsring');
      await page.goto(`${BASE}#/stil`);
      await page.locator('#sg-h').waitFor();
      eq(await page.locator('.sg-moods .milo').count(), 6, 'sex lägen');
      for (const m of ['wave', 'think', 'nod', 'cheer', 'comfort', 'sleep']) eq(await page.locator(`.sg-moods .mood-${m}`).count(), 1, m);
      await page.goto(`${BASE}#/installningar`);
      await page.locator('label:has(input[name="scheme"][value="dark"])').click();
      eq(await page.evaluate(() => document.documentElement.dataset.dark), '1', 'mörkt läge');
      const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      eq(bg, 'rgb(23, 21, 31)', 'mörk bakgrund');
      await page.reload();
      await page.locator('#set-h').waitFor();
      eq(await page.evaluate(() => document.documentElement.dataset.dark), '1', 'mörkt läge sparas');
      await page.locator('label:has(input[name="scheme"][value="light"])').click();
      eq(await page.evaluate(() => document.documentElement.dataset.dark), undefined, 'ljust läge');
      eq(page.errors.length, 0, page.errors.join('\n'));
      await context.close();
    });

    await check('Tillgänglighet: inga allvarliga fel enligt axe (WCAG 2.2 AA), ljust, mörkt och Blockvärld', async () => {
      const axeSrc = readFileSync(new URL('../../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');
      const problems = [];
      for (const scheme of ['light', 'dark', 'block']) {
        const { context, page } = await newGuest(browser, { colorScheme: scheme === 'block' ? 'dark' : scheme, reducedMotion: 'reduce' });
        if (scheme === 'block') {
          await page.evaluate(() => localStorage.setItem('kodstig.theme', 'minecraft'));
          await page.reload();
          await page.locator('#learn-h').waitFor();
        }
        const scan = async (name) => {
          await page.waitForTimeout(400);
          await page.addScriptTag({ content: axeSrc });
          const v = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } }))
            .violations.filter((x) => x.impact === 'serious' || x.impact === 'critical').map((x) => `${x.id}: ${x.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(', ')}`));
          for (const x of v) problems.push(`${scheme} ${name}: ${x}`);
        };
        await scan('lär dig');
        await page.goto(`${BASE}#/lektion/py-print`);
        await page.locator('.warmup').waitFor();
        await scan('gissa först');
        await startPractice(page);
        await page.locator('.choice input').nth(1).check({ force: true });
        await page.locator('[data-check]').click();
        await page.locator('.answer-bar.is-bad').waitFor();
        await scan('lektion, fel svar');
        for (const r of ['labb', 'installningar', 'stil', 'lofte', 'utveckling', 'ordlista', 'fastnat', 'ova', 'fusklapp/py1', 'lektion/sql-intro', 'lektion/ai-what', 'uppdrag/porten', 'uppdrag/cs-biljetten', 'uppdrag/js-biljetten', 'uppdrag/git-bygg']) { await page.goto(`${BASE}#/${r}`); await page.locator('#main h1').waitFor(); await scan(r); }
        await page.goto(`${BASE}#/start`);
        await page.locator('[data-aim]').first().waitFor();
        await scan('kom igång');
        await page.locator('[data-skip-all]').click();
        await page.goto(`${BASE}#/start`);
        for (const k of ['aim', 'exp', 'goal']) await page.locator(`[data-${k}]`).first().click();
        await page.locator('.ob-week').waitFor();
        await scan('din plan');
        await page.goto(`${BASE}#/prova`);
        await page.locator('[data-change-lang]').click();
        await page.locator('[data-pick]').first().waitFor();
        await scan('välj demo');
        await context.close();
      }
      const intro = await browser.newPage();
      await intro.goto(BASE);
      await intro.locator('.hero').waitFor();
      await intro.addScriptTag({ content: axeSrc });
      const v = await intro.evaluate(async () => (await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } })).violations.filter((x) => x.impact === 'serious' || x.impact === 'critical').map((x) => x.id));
      for (const x of v) problems.push(`första sidan: ${x}`);
      // De statiska sidorna (begrepp, innehåll, om), i ljust och mörkt.
      for (const scheme of ['light', 'dark']) {
        await intro.emulateMedia({ colorScheme: scheme });
        for (const path of ['begrepp/', 'begrepp/loop.html', 'innehall.html', 'om.html', 'skola.html']) {
          const res = await intro.goto(`${BASE}${path}`);
          assert(res.ok(), `${path} finns`);
          await intro.addScriptTag({ content: axeSrc });
          const sv = await intro.evaluate(async () => (await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } })).violations.filter((x) => x.impact === 'serious' || x.impact === 'critical').map((x) => `${x.id}: ${x.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(', ')}`));
          for (const x of sv) problems.push(`${scheme} ${path}: ${x}`);
        }
      }
      await intro.close();
      assert(!problems.length, problems.join('\n'));
    });

    await check('Läs och prova: exempel att ändra, steg för steg, begrepp, teorin bredvid och lösningen bit för bit', async () => {
      const { context, page } = await newGuest(browser, { viewport: { width: 1440, height: 900 } });
      // Lås upp lektionen genom att markera de tidigare Python-lektionerna som klara.
      const before = LESSONS.filter((l) => l.trackId === 'python' && l.order < LESSON_BY_ID.get('py-listloop').order).map((l) => l.id);
      await page.evaluate((ids) => {
        const p = JSON.parse(localStorage.getItem('kodstig.guest.v1'));
        for (const id of ids) p.doc.completed[id] = { at: new Date().toISOString() };
        p.rev += 1;
        localStorage.setItem('kodstig.guest.v1', JSON.stringify(p));
      }, before);
      await page.reload();
      await page.locator('#main h1').waitFor();
      await page.goto(`${BASE}#/lektion/py-listloop`);
      await page.locator('[data-warm-skip], .lesson .read [data-start]').first().waitFor();
      if (await page.locator('[data-warm-skip]').isVisible()) await page.locator('[data-warm-skip]').click();
      const read = page.locator('.lesson .read');
      await read.waitFor();
      assert(await read.locator('.try-it li').count() >= 2, 'Prova själv har förslag');
      await read.locator('[data-run-example]').click();
      await read.locator('.output:not([hidden]) pre').waitFor();
      eq((await read.locator('.output pre').textContent()).trim(), '10');
      // Ändra exemplet och kör igen, återställ sedan.
      const ta = read.locator('.example-editor textarea');
      await ta.fill('tal = [1, 2]\nsumma = 0\nfor t in tal:\n    summa += t\nprint(summa)\n');
      await read.locator('[data-reset-example]:not([hidden])').waitFor();
      await read.locator('[data-run-example]').click();
      await page.waitForFunction(() => document.querySelector('.read .output pre').textContent.trim() === '3');
      await read.locator('[data-trace-example]').click();
      await read.locator('.tracer').waitFor();
      await read.locator('.tracer-controls .btn.primary').click();
      assert((await read.locator('.tracer-code li.cur').textContent()).includes('summa = 0'));
      await read.locator('[data-reset-example]').click();
      eq(await read.locator('.tracer').count(), 0, 'återställning stänger steg för steg');
      assert((await ta.inputValue()).includes('[3, 5, 2]'), 'exemplet är tillbaka');
      // Begrepp i texten visar förklaringen på plats.
      const term = read.locator('.prose .term-link').first();
      await term.click();
      await read.locator('.term-pop').waitFor();
      eq(await term.getAttribute('aria-expanded'), 'true');
      await term.click();
      eq(await read.locator('.term-pop').count(), 0);
      // Övningarna: teorin syns bredvid på bred skärm.
      await startPractice(page);
      await page.locator('.theory:not([hidden]) details[open]').waitFor();
      const box = await page.locator('.theory').boundingBox();
      const card = page.locator('.exercise-card');
      const cbox = await card.boundingBox();
      assert(box.x + box.width <= cbox.x + 1, 'teorin står till vänster om övningen');
      // Förutsäg och kör.
      await card.locator('.choice input').nth(1).check();
      await card.locator('[data-check]').click();
      await card.locator('[data-see-run]:not([hidden])').click();
      await card.locator('.see-run .output pre').waitFor();
      eq((await card.locator('.see-run .output pre').textContent()).trim(), 'kodstig');
      // Gå till första skriv-kod-övningen.
      const ll = LESSON_BY_ID.get('py-listloop');
      if (await card.locator('.feedback.good').count() === 0) await solveExercise(page, ll.exercises[ll.sequence[0]]);
      await page.locator('[data-next]').click();
      for (const i of ll.sequence.slice(1)) {
        if (ll.exercises[i].type === 'code') break;
        await solveExercise(page, ll.exercises[i]);
        await page.locator('[data-next]').click();
      }
      const ex = ll.exercises[ll.sequence.find((i) => ll.exercises[i].type === 'code')];
      await card.locator('textarea').fill(ex.starter + 'print(0)\n');
      await card.locator('[data-ex-trace]').click();
      await card.locator('.ex-trace .tracer').waitFor();
      await card.locator('textarea').fill(ex.starter + 'print(1)\n');
      eq(await card.locator('.ex-trace .tracer').count(), 0, 'ändrad kod stänger steg för steg');
      // Två fel försök, sedan lösningen en rad i taget och som pussel.
      await card.locator('[data-check]').click();
      await card.locator('.feedback.bad').waitFor();
      for (let n = 0; n < 8 && !(await card.locator('.is-solution').count()); n++) {
        await card.locator('[data-check]').click();
        await card.locator('[data-ladder-more]').click();
      }
      const sol = card.locator('.is-solution');
      eq((await sol.locator('.sol-code').textContent()).split('\n').length, 1, 'först bara en rad');
      await sol.locator('[data-sol-next]').click();
      eq((await sol.locator('.sol-code').textContent()).split('\n').length, 2);
      await sol.locator('[data-sol-puzzle]').click();
      const lines = ex.solution.split('\n').filter((l) => l.trim());
      for (const line of lines) await sol.evaluate((c, l) => [...c.querySelectorAll('[data-sol-pick]')].find((b) => b.textContent === l).click(), line);
      assert((await sol.textContent()).includes('Rätt ordning'), 'pusslet godkänns');
      // Egen, annorlunda men rätt lösning visar vårt förslag att jämföra med.
      await card.locator('textarea').fill(`${ex.solution}\n# min egen kommentar\n`);
      await card.locator('[data-check]').click();
      await card.locator('.feedback.good').waitFor();
      await card.locator('details.compare').waitFor();
      // Efter lösningsförslaget: en tvillinguppgift utan hjälp.
      await card.locator('.twin .exercise').first().waitFor();
      // Jag vill ha hjälp: eleven väljer sorts hjälp, svaret står kvar.
      await page.locator('.lesson-top [data-help]').click();
      await page.locator('[data-help-pick="solution"]').click();
      await page.locator('.help-answer .solution-peek').waitFor();
      assert((await card.locator('.ex-host > .exercise textarea').inputValue()).includes('# min egen kommentar'), 'svaret står kvar');
      eq(await page.locator('.help-pick [data-milo-lesson]').count(), 0, 'ingen Milo utan WebGPU');
      await page.locator('.help-more summary').click();
      await page.locator('[data-help-pick="start"]').click();
      await page.locator('.help-answer a[href="#/fastnat"]').click();
      await page.locator('.help h1').waitFor();
      assert(await page.locator('.help-steps li').count() >= 8);
      eq(page.errors.length, 0, page.errors.join('\n'));
      await context.close();
    });

    await check('Mobil: rad med kodtecken infogar tecken och behåller fokus', async () => {
      const { context, page } = await newGuest(browser, { viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true });
      await page.goto(`${BASE}#/labb`);
      const ta = page.locator('.editor textarea').first();
      await ta.fill('');
      await ta.tap();
      const row = page.locator('.key-row').first();
      await row.waitFor();
      await row.locator('.key[aria-label="Parenteser"]').tap();
      eq(await ta.inputValue(), '()');
      eq(await ta.evaluate((t) => t.selectionStart), 1, 'markören hamnar mellan parenteserna');
      eq(await page.evaluate(() => document.activeElement.tagName), 'TEXTAREA', 'fokus stannar i kodfältet');
      assert(await noHorizontalScroll(page), 'raden ger ingen horisontell scroll');
      await context.close();
    });

    await check('Ordningspussel: fel ordning ger ledtråd, pilarna flyttar rader, rätt ordning godkänns', async () => {
      const { context, page } = await newGuest(browser, { viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true });
      const pp = LESSON_BY_ID.get('py-print');
      const oi = pp.exercises.findIndex((e) => e.type === 'order');
      const ex = pp.exercises[oi];
      await page.goto(`${BASE}#/lektion/py-print`);
      await startPractice(page);
      for (const i of pp.sequence) {
        if (i === oi) break;
        await solveExercise(page, pp.exercises[i]);
        await page.locator('[data-next]').click();
      }
      const card = page.locator('.exercise-card');
      eq(await card.locator('.ex-kind').textContent(), 'Ordna raderna');
      const pick = (l) => card.evaluate((c, line) => [...c.querySelectorAll('.order-pick')].find((b) => b.textContent === (line || ' ')).click(), l);
      // Rätt rader men de två första i omvänd ordning.
      await pick(ex.lines[1]); await pick(ex.lines[0]);
      for (const l of ex.lines.slice(2)) await pick(l);
      await card.locator('[data-check]').click();
      await card.locator('.feedback.bad').waitFor();
      await card.locator('[data-down="0"]').click();
      eq(await card.locator('.order-answer li .order-line').first().textContent(), ex.lines[0] || ' ', 'raden flyttades ner');
      await card.locator('[data-check]').click();
      await card.locator('.feedback.good').waitFor();
      assert(await noHorizontalScroll(page), 'ingen horisontell scroll');
      eq(page.errors.length, 0, page.errors.join('\n'));
      await context.close();
    });

    await check('Testa ut: fyra av fem rätt låser upp kapitlet efter, utan XP', async () => {
      const { context, page } = await newGuest(browser);
      const py = TRACKS.find((t) => t.id === 'python');
      await page.goto(`${BASE}#/lar?kapitel=${py.chapters[1].id}`);
      await page.locator('.chapter-panel a[href^="#/testa/"]').click();
      await page.locator('[data-quiz-start]').click();
      let n = 0;
      while (!(await page.locator('.quiz-result').count())) {
        const card = page.locator('.quiz .exercise-card');
        await card.waitFor();
        const lesson = LESSON_BY_ID.get(await card.getAttribute('data-lesson'));
        const ex = lesson.exercises[Number(await card.getAttribute('data-i'))];
        if (n === 0 && ex.type === 'choice') {
          await card.locator(`.choice input[value="${ex.answer === 0 ? 1 : 0}"]`).check();
          await card.locator('[data-check]').click();
        } else await solveExercise(page, ex);
        eq(await card.locator('[data-check]').isVisible(), false, 'bara första svaret räknas');
        await card.locator('[data-quiz-next]').click();
        if (++n > 6) throw new Error('testet tog aldrig slut');
      }
      eq(n, 5);
      assert((await page.locator('.quiz-result').textContent()).includes('Godkänt'));
      await page.locator('.quiz-result a.btn.primary').click();
      await page.locator('#learn-h').waitFor();
      eq(await page.locator(`.station[data-ch="${py.chapters[1].id}"].s-skipped`).count(), 1, 'kapitel 2 är uttestat');
      eq(await page.locator(`.station[data-ch="${py.chapters[2].id}"].s-open`).count(), 1, 'kapitel 3 är öppet');
      eq(await page.locator('.next-card h2').textContent(), py.chapters[2].lessons[0].title, 'nästa steg är kapitel 3');
      eq(parseInt(await xpText(page), 10), 0, 'ingen XP för testet');
      eq(page.errors.length, 0, page.errors.join('\n'));
      await context.close();
    });

    await check('Nivåtest: slutar vid första felet och erbjuder att börja där', async () => {
      const { context, page } = await newGuest(browser);
      const py = TRACKS.find((t) => t.id === 'python');
      // Nivåtestet visas när man har klarat en första lektion (någon annanstans).
      await page.goto(`${BASE}#/lar`);
      await markDone(page, ['git-terminal']);
      await page.locator('.placement-link a').click();
      await page.locator('[data-quiz-start]').click();
      let n = 0;
      while (!(await page.locator('.quiz-result').count())) {
        const card = page.locator('.quiz .exercise-card');
        await card.waitFor();
        const ex = LESSON_BY_ID.get(await card.getAttribute('data-lesson')).exercises[Number(await card.getAttribute('data-i'))];
        if (n < 2) await solveExercise(page, ex);
        else {
          // Fel svar i kapitel 2: tom ordning, fel lucka eller fel alternativ.
          if (ex.type === 'choice') await card.locator(`.choice input[value="${ex.answer === 0 ? 1 : 0}"]`).check();
          else if (ex.type === 'fill') await card.locator('.blank').first().fill('zzz');
          else if (ex.type === 'findline') await card.locator(`.line-opt input[value="${ex.line === 1 ? 2 : 1}"]`).check({ force: true });
          else if (ex.type === 'trace') await card.locator('.trace-cell').first().fill('zzz');
          else await card.evaluate((c) => [...c.querySelectorAll('.order-pick')].reverse().forEach((b) => b.click()));
          await card.locator('[data-check]').click();
        }
        await card.locator('[data-quiz-next]').click();
        if (++n > 4) throw new Error('testet slutade inte vid felet');
      }
      eq(n, 3, 'två rätt i kapitel 1 och ett fel i kapitel 2');
      await page.locator('[data-quiz-primary]').click();
      await page.locator('#learn-h').waitFor();
      eq(await page.locator(`.station[data-ch="${py.chapters[0].id}"].s-skipped`).count(), 1);
      eq(await page.locator('.placement-link').count(), 0, 'nivåtestet erbjuds inte igen');
      eq(page.errors.length, 0, page.errors.join('\n'));
      await context.close();
    });

    await check('Kodlabbet: stegvis körning visar rad, variabler och utskrift', async () => {
      const { context, page } = await newGuest(browser);
      await page.goto(`${BASE}#/labb?sprak=python`);
      const ta = page.locator('.editor textarea').first();
      await ta.fill('summa = 0\nfor i in range(3):\n    summa += i\nprint(summa)\n');
      await page.locator('[data-trace]').click();
      await page.locator('.tracer').waitFor();
      eq(await page.locator('.tracer-code li.cur').textContent(), 'summa = 0');
      await page.keyboard.press('ArrowRight');
      await page.locator('.tracer-controls .btn.primary').click();
      assert((await page.locator('.vars').first().textContent()).includes('summa'), 'variabeltabellen visar summa');
      await page.locator('[aria-label="Till slutet"]').click();
      assert((await page.locator('.tracer-status').textContent()).includes('klart'));
      eq((await page.locator('.tracer .output pre').textContent()).trim(), '3');
      await ta.fill('print(1)\n');
      eq(await page.locator('.tracer').count(), 0, 'ändrad kod stänger steg för steg');
      eq(page.errors.length, 0, page.errors.join('\n'));
      await context.close();
    });

    await check('Kodlabbet: input() läser rutan Indata, och Git-spåret visas utan körknapp', async () => {
      const { context, page } = await newGuest(browser);
      await page.goto(`${BASE}#/labb?sprak=python`);
      await page.locator('.editor textarea').first().fill('import random\nnamn = input("Namn? ")\nprint("Hej", namn)\nprint(1 <= random.randint(1, 6) <= 6)\n');
      await page.locator('.lab-input summary').click();
      await page.locator('#lab-stdin').fill('Ali');
      await page.locator('[data-run]').click();
      await page.locator('.result-slot .output pre').filter({ hasText: 'Hej' }).waitFor();
      eq((await page.locator('.result-slot .output pre').textContent()).trim(), 'Namn? Hej Ali\nTrue');
      await page.goto(`${BASE}#/lar`);
      await pickTrack(page, 'git');
      await page.locator('.next-card a.btn.primary').click();
      await page.locator('.lesson .read').waitFor();
      eq(await page.locator('[data-run-example]').count(), 0, 'ingen körknapp för terminalexempel');
      await startPractice(page);
      const first = LESSON_BY_ID.get('git-terminal');
      await solveExercise(page, first.exercises[first.sequence[0]]);
      eq(page.errors.length, 0, page.errors.join('\n'));
      await context.close();
    });

    await check('Dela med länk: koden ligger i länken och kan köras utan konto', async () => {
      const { context, page } = await newGuest(browser);
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      await page.goto(`${BASE}#/labb?sprak=python`);
      await page.locator('.editor textarea').first().fill('namn = input("Namn? ")\nprint("Hej", namn, "åäö")\n');
      await page.locator('[data-share]').click();
      const url = await page.locator('#share-url').inputValue();
      assert(url.includes('#/delat?sprak=python&kod='), 'länken pekar på delad kod');
      assert((await page.locator('.share-box').textContent()).includes('lösenord'), 'varning om personuppgifter');
      await page.locator('[data-share-copy]').click();
      await page.locator('.share-msg').filter({ hasText: 'kopierad' }).waitFor();
      const other = await browser.newContext();
      const p2 = await other.newPage();
      const errs = [];
      p2.on('pageerror', (e) => errs.push(e.message));
      await p2.goto(url);
      await p2.locator('.shared pre.code-block').waitFor();
      assert((await p2.locator('.shared pre.code-block').textContent()).includes('åäö'));
      await p2.locator('.shared .lab-input summary').click();
      await p2.locator('#sh-stdin').fill('Ali');
      await p2.locator('[data-sh-run]').click();
      await p2.locator('.shared .output pre').filter({ hasText: 'Hej' }).waitFor();
      eq((await p2.locator('.shared .output pre').textContent()).trim(), 'Namn? Hej Ali åäö');
      eq(await p2.locator('[data-sh-open]').count(), 0, 'utan konto finns ingen öppna-knapp');
      await p2.goto(url.replace(/kod=.*/, 'kod=zAAA'));
      await p2.locator('.shared .notice.bad').waitFor();
      eq(errs.length, 0, errs.join('\n'));
      await other.close();
      // Inloggad: öppna i Kodlabbet ersätter koden efter fråga.
      page.once('dialog', (d) => d.accept());
      await page.locator('.editor textarea').first().fill('print(1)\n');
      await page.waitForTimeout(1000);
      await page.goto(url);
      await page.locator('[data-sh-open]').click();
      await page.locator('#lab-h').waitFor();
      assert((await page.locator('#lab-code').inputValue()).includes('åäö'));
      await context.close();
    });

    await check('Repetition: klarad lektion kommer tillbaka dagen efter, passet ger XP en gång', async () => {
      const { context, page } = await newGuest(browser);
      await finishLesson(page, 'py-print');
      await page.keyboard.press('Escape');
      await page.goto(`${BASE}#/lar`);
      eq(await page.locator('.review-card').count(), 0, 'inget att repetera samma dag');
      const xp0 = parseInt(await xpText(page), 10);
      await page.clock.setFixedTime(new Date(Date.now() + 2 * 86400000));
      await page.reload();
      await page.locator('.review-card a[href="#/repetition"]').click();
      let n = 0;
      while (!(await page.locator('.review-done').count())) {
        const card = page.locator('.review .exercise-card');
        const lesson = LESSON_BY_ID.get(await card.getAttribute('data-lesson'));
        const i = Number(await card.getAttribute('data-i'));
        await solveExercise(page, lesson.exercises[i]);
        await page.locator('.review [data-next]').click();
        if (++n > 6) throw new Error('passet tog aldrig slut');
      }
      eq(n, 1, 'en klarad lektion ger en fråga');
      assert((await page.locator('.review-done').textContent()).includes('+10 XP'));
      eq(parseInt(await xpText(page), 10), xp0 + 10);
      await page.goto(`${BASE}#/lar`);
      assert(await page.locator('.review-card.claimed').count(), 'kortet visar klart för i dag');
      await page.goto(`${BASE}#/repetition`);
      assert(!(await page.locator('.review-done').textContent()).includes('XP'), 'ingen XP en gång till');
      eq(page.errors.length, 0, page.errors.join('\n'));
      await context.close();
    });

    // 5. Lärstigen och spårbyte, i båda temana
    await check('Lärstig: kapitel öppnas/stängs, spårbyte stänger, linjen träffar stationerna', async () => {
      const { context, page } = await newGuest(browser);
      // Ny besökare utan sparat val får Klassisk, ett sparat Blockvärld-val ('minecraft') behålls.
      await page.evaluate(() => localStorage.removeItem('kodstig.theme'));
      await page.goto(`${BASE}#/lar`);
      await page.reload();
      eq(await page.evaluate(() => document.documentElement.dataset.theme), 'classic', 'standardtemat är Klassisk');
      eq(await page.locator('.world').count(), 0);
      for (const theme of ['minecraft', 'classic']) {
        await page.evaluate((t) => { localStorage.setItem('kodstig.theme', t); }, theme);
        await page.goto(`${BASE}#/lar`);
        await page.reload();
        eq(await page.evaluate(() => document.documentElement.dataset.theme), theme);
        eq(await page.locator('.world').count(), theme === 'minecraft' ? 1 : 0, 'världen bara i Blockvärld');
        await page.locator('[data-chapter="py1"]').click();
        assert(await page.locator('#chapter-panel').isVisible());
        eq(await page.locator('[data-chapter="py1"]').getAttribute('aria-expanded'), 'true');
        assert(page.url().includes('kapitel=py1'));
        await pickTrack(page, 'web');
        eq(await page.locator('#chapter-panel').count(), 0, 'spårbyte stänger kapitlet');
        await page.locator('[data-chapter="web2"]').click();
        await page.keyboard.press('Escape');
        eq(await page.locator('#chapter-panel').count(), 0, 'Esc stänger kapitlet');
        for (const width of [1280, 700, 380]) {
          await page.setViewportSize({ width, height: 900 });
          await page.waitForTimeout(250);
          const miss = await page.evaluate(() => {
            const path = document.querySelector('.path-bg');
            const svg = path.ownerSVGElement.getBoundingClientRect();
            const nodes = [...document.querySelectorAll('.station-node')].map((n) => { const r = n.getBoundingClientRect(); return { x: r.left - svg.left + r.width / 2, y: r.top - svg.top + r.height / 2 }; });
            const len = path.getTotalLength();
            let worst = 0;
            for (const n of nodes) {
              let best = Infinity;
              for (let s = 0; s <= len; s += 2) { const p = path.getPointAtLength(s); best = Math.min(best, Math.hypot(p.x - n.x, p.y - n.y)); }
              worst = Math.max(worst, best);
            }
            return worst;
          });
          assert(miss < 3, `linjen missar en station med ${miss.toFixed(1)} px vid ${width} px bredd (${theme})`);
        }
        await page.setViewportSize({ width: 1280, height: 900 });
        await pickTrack(page, 'python');
      }
      await page.evaluate(() => localStorage.setItem('kodstig.theme', 'minecraft'));
      await context.close();
    });

    await check('Klart kapitel blir guld och nästa låses upp', async () => {
      const { context, page } = await newGuest(browser);
      for (const id of ['web-headings', 'web-links', 'web-lists', 'web-images']) {
        await finishLesson(page, id);
        await page.keyboard.press('Escape');
      }
      await page.goto(`${BASE}#/lar`);
      await pickTrack(page, 'web');
      assert(await page.locator('.station[data-ch="web1"]').evaluate((e) => e.classList.contains('s-done')));
      assert(await page.locator('.station[data-ch="web2"]').evaluate((e) => e.classList.contains('s-open')));
      const color = await page.locator('.station[data-ch="web1"] .station-node').evaluate((e) => getComputedStyle(e).backgroundColor);
      eq(color, 'rgb(232, 163, 23)', 'guldfärg för klart kapitel');
      // Spelbrädet visar nästa kapitel, med Milo vid nästa lektion.
      eq(await page.locator('.board .board-head h2').textContent(), await page.locator('.station[data-ch="web2"] .station-title').textContent(), 'brädet visar kapitel 2');
      eq(await page.locator('.board .n-next').count(), 1, 'en nästa-nod');
      assert(await page.locator('.board .n-next .node-bubble').isVisible(), 'Milo med Starta-bubbla');
      eq((await xpText(page)).trim(), '120 XP');
      await context.close();
    });

    await check('Blockvärlden: kistan, Milo och hönan har bubblor som stängs vid klick utanför', async () => {
      const { context, page } = await newGuest(browser, { viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true });
      await page.evaluate(() => localStorage.setItem('kodstig.theme', 'minecraft'));
      await page.goto(`${BASE}#/lar`);
      await page.reload();
      await page.locator('.chest').click();
      const cb = page.locator('#chest-bubble');
      await cb.waitFor({ state: 'visible' });
      assert((await cb.textContent()).includes('Tips från kistan'));
      eq(await page.locator('.chest').getAttribute('aria-expanded'), 'true');
      assert(await noHorizontalScroll(page), 'bubblan ger ingen horisontell scroll');
      await page.locator('.chicken').click();
      await page.locator('#chicken-bubble').waitFor({ state: 'visible' });
      await cb.waitFor({ state: 'hidden' });
      assert(await noHorizontalScroll(page), 'hönans bubbla ger ingen horisontell scroll');
      await page.locator('.milo-w').click();
      await page.locator('#milo-bubble').waitFor({ state: 'visible' });
      await page.locator('#chicken-bubble').waitFor({ state: 'hidden' });
      assert((await page.locator('#milo-bubble').textContent()).includes('nivå 1'), 'Milo vet nivån');
      assert(await noHorizontalScroll(page), 'Milos bubbla ger ingen horisontell scroll');
      eq(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--tx-moss').startsWith('url(')), true, 'texturerna är installerade');
      await page.locator('#learn-h').click();
      await page.locator('#milo-bubble').waitFor({ state: 'hidden' });
      await page.locator('.chest').click();
      await cb.waitFor({ state: 'visible' });
      await page.mouse.click(5, 400);
      await cb.waitFor({ state: 'hidden' });
      eq(await page.locator('.chest').getAttribute('aria-expanded'), 'false');
      await page.locator('.chest').focus();
      await page.keyboard.press('Enter');
      await cb.waitFor({ state: 'visible' });
      await page.keyboard.press('Escape');
      await cb.waitFor({ state: 'hidden' });
      await context.close();
    });

    // 6. Kodlabbet: fel, ledtrådar, oändlig loop, isolering
    await check('Kodlabbet: fel visas och ledtrådarna börjar om när koden ändras', async () => {
      const { context, page } = await newGuest(browser);
      await page.goto(`${BASE}#/labb`);
      const ta = page.locator('#lab-code');
      await ta.fill('if 3 > 2\n    print("ja")');
      await page.locator('[data-run]').click();
      await page.locator('.result-slot .err').waitFor();
      assert((await page.locator('.result-slot .err').textContent()).includes('rad 1'));
      await page.locator('[data-hint]').click();
      eq(await page.locator('.hints li').count(), 1);
      await page.locator('[data-hint-more]').click();
      await page.locator('[data-hint-more]').click();
      eq(await page.locator('.hints li').count(), 3);
      assert(await page.locator('.hints pre').count() >= 1, 'tredje ledtråden har exempel');
      await ta.press('End');
      await ta.type(' ');
      eq(await page.locator('.hints').count(), 0, 'ledtrådar nollställs vid ändring');
      await ta.fill('while True:\n    x = 1');
      await page.locator('[data-run]').click();
      await page.locator('.result-slot .err').waitFor({ timeout: 9000 });
      assert(/för lång tid|steg/i.test(await page.locator('.result-slot .err').textContent()));
      await page.locator('[data-lang="csharp"]').click();
      await page.locator('#lab-code').fill('int x = 5;\nConsole.WriteLine($"x är {x * 2}");');
      await page.locator('[data-run]').click();
      await page.waitForFunction(() => document.querySelector('.result-slot pre')?.textContent.includes('x är 10'));
      await page.waitForTimeout(1000);
      await page.reload();
      await page.locator('#lab-code').waitFor();
      assert((await page.locator('#lab-code').inputValue()).includes('x * 2'), 'koden sparas per språk');
      await page.locator('[data-lang="python"]').click();
      assert((await page.locator('#lab-code').inputValue()).includes('while True'), 'python-koden sparad separat');
      await context.close();
    });

    await check('Kodlabbet: HTML körs isolerat i sandlåda', async () => {
      const { context, page } = await newGuest(browser);
      await page.goto(`${BASE}#/labb`);
      await page.locator('[data-lang="web"]').click();
      await page.evaluate(() => { window.__hacked = false; });
      await page.locator('#lab-code').fill('<h1 id="t">Hej</h1><script>document.querySelector("#t").textContent = "Hej från JS"; try { parent.__hacked = true; } catch (e) {} try { localStorage.setItem("x", "1"); } catch (e) {}</script><img src=x onerror="parent.__hacked=true">');
      await page.waitForTimeout(700);
      const iframe = page.locator('.result-slot iframe');
      eq(await iframe.getAttribute('sandbox'), 'allow-scripts', 'skript får köra men utan samma ursprung');
      const access = await iframe.evaluate((f) => { try { return f.contentDocument === null ? 'blockerad' : 'öppen'; } catch { return 'blockerad'; } });
      eq(access, 'blockerad');
      eq(await page.evaluate(() => window.__hacked), false);
      const frame = page.frames().find((f) => f !== page.mainFrame());
      eq(await frame.locator('#t').textContent(), 'Hej från JS', 'elevens JavaScript kör i ramen');
      await context.close();
    });

    // 7. Mobil
    await check('Mobil: ingen horisontell scroll, bottenmeny och Milo-knapp', async () => {
      const { context, page } = await newGuest(browser, { viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true });
      for (const r of ['lektion/py-print', 'lar', 'labb', 'pixelvarld', 'ordlista', 'utveckling', 'installningar']) {
        await page.goto(`${BASE}#/${r}`);
        await page.waitForTimeout(300);
        assert(await noHorizontalScroll(page), `horisontell scroll på ${r}`);
      }
      assert(await page.locator('.bottom-nav').isVisible());
      assert(!(await page.locator('.sidebar').isVisible()));
      // Panelen får plats på mobil (knappen syns bara där Milo kan köras, här låtsas vi det).
      await page.evaluate(() => { document.documentElement.dataset.milo = 'on'; });
      await page.locator('.milo-mini').click();
      assert(await page.locator('#milo-panel').isVisible());
      assert(await noHorizontalScroll(page));
      await page.goto(BASE + '#/prova');
      assert(await noHorizontalScroll(page));
      await context.close();
    });

    await check('Mobil: utskrift och feedback hamnar i bild, inte bakom bottenmenyn', async () => {
      const { context, page } = await newGuest(browser, { viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true });
      const visible = (sel) => page.evaluate((s) => {
        const nodes = [...document.querySelectorAll(s)];
        const nav = document.querySelector('.bottom-nav');
        const bar = document.querySelector('.answer-bar');
        const navTop = Math.min(nav.offsetParent ? nav.getBoundingClientRect().top : innerHeight, bar ? bar.getBoundingClientRect().top + 1 : innerHeight);
        const r = nodes[nodes.length - 1].getBoundingClientRect();
        return r.top >= 0 && r.top < navTop - 40;
      }, sel);
      await page.goto(`${BASE}#/labb`);
      await page.locator('[data-run]').click();
      await page.locator('.lab-result .output pre').waitFor();
      await page.waitForTimeout(700);
      assert(await visible('.lab-result'), 'utskriften i Kodlabbet syns efter Kör');
      await page.goto(`${BASE}#/lektion/py-print`);
      await startPractice(page);
      eq(await page.locator('.bottom-nav').isVisible(), false, 'fokusläge: bottenmenyn göms i lektionen');
      await page.locator('.exercise input[type=radio]').nth(1).check({ force: true });
      await page.locator('[data-check]').click();
      await page.locator('.feedback.bad').waitFor();
      await page.waitForTimeout(700);
      const ok = await page.evaluate(() => {
        const nav = document.querySelector('.bottom-nav');
        const bar = document.querySelector('.answer-bar');
        const navTop = Math.min(nav.offsetParent ? nav.getBoundingClientRect().top : innerHeight, bar ? bar.getBoundingClientRect().top + 1 : innerHeight);
        return document.querySelector('.ex-actions').getBoundingClientRect().bottom <= navTop + 1;
      });
      assert(ok, 'feedback och knapparna under den syns ovanför bottenmenyn');
      await context.close();
    });

    await check('Pixelvärlden: steg för steg lyser upp raden, mål, vägg och delad länk', async () => {
      const { context, page } = await newGuest(browser);
      await page.goto(`${BASE}#/labb`);
      await page.locator('a.track-btn:has-text("Pixelvärlden")').click();
      await page.locator('#px-h').waitFor();
      assert(await page.locator('.lang-tabs a[aria-current="page"]:has-text("Pixelvärlden")').isVisible());
      await page.selectOption('[data-px-bana]', 'angen');
      await page.locator('#px-code').fill('for i in range(3):\n    hjalte.move_right()\nhjalte.pick()\nhjalte.move(4)\n');
      await page.locator('[data-px-steprun]').click();
      await page.locator('[data-px-step]:not([disabled])').waitFor();
      await page.locator('[data-px-step]').click();
      await page.locator('.editor-hl').waitFor();
      const top1 = await page.locator('.editor-hl').evaluate((e) => e.offsetTop);
      await page.waitForFunction(() => document.querySelector('[data-px-live]').textContent.includes('(2, 1)'));
      await page.locator('[data-px-speed]').fill('6');
      for (let k = 0; k < 3; k++) await page.locator('[data-px-step]').click();
      const top2 = await page.locator('.editor-hl').evaluate((e) => e.offsetTop);
      assert(top2 > top1, 'markeringen flyttar till raden med pick()');
      await page.locator('[data-px-play]').click();
      await page.locator('.pixel-goals li.met').first().waitFor();
      eq(await page.locator('.pixel-goals li.met').count(), 2, 'båda målen klara');
      // Vägg: tydligt fel på rätt rad.
      await page.locator('#px-code').fill('for i in range(20):\n    hjalte.move_right()\n');
      await page.locator('[data-px-run]').click();
      await page.locator('.px-error .err').waitFor({ timeout: 15000 });
      assert((await page.locator('.px-error').textContent()).includes('på rad 2'), 'felet pekar på rad 2');
      // Koden sparas per bana.
      await page.waitForTimeout(1000);
      await page.reload();
      await page.locator('#px-code').waitFor();
      assert((await page.locator('#px-code').inputValue()).includes('range(20)'), 'koden finns kvar');
      // Turtle i C# ritar streck.
      await page.locator('[data-px-lang="csharp"]').click();
      await page.selectOption('[data-px-bana]', 'turtle');
      await page.locator('[data-px-speed]').fill('6');
      await page.locator('[data-px-run]').click();
      await page.waitForFunction(() => document.querySelector('[data-px-live]').textContent.includes('streck'));
      // Dela: länken öppnas utan konto och kan köras.
      await page.locator('[data-px-share]').click();
      const url = await page.locator('#px-share-url').inputValue();
      assert(url.includes('varld=1') && url.includes('bana=turtle'), url);
      const other = await browser.newContext();
      const p2 = await other.newPage();
      await p2.goto(url);
      await p2.locator('[data-sh-pxrun]').click();
      await p2.locator('.pixel-stage [data-px-restart]:not([disabled])').waitFor();
      await other.close();
      assert(!page.errors.length, page.errors.join('\n'));
      await context.close();
    });

    await check('Pixelvärlden: kapitlet är öppet direkt, och en hel lektion går att klara', async () => {
      const { context, page } = await newGuest(browser);
      await page.goto(`${BASE}#/lar?kapitel=py-px`);
      await page.locator('#chapter-panel').waitFor();
      assert((await page.locator('#chapter-panel').textContent()).includes('Hjälten följer dina rader'), 'kapitlet visar första lektionen');
      await page.goto(`${BASE}#/lektion/py-px-kommandon`);
      await page.locator('.read-stage canvas').waitFor();
      await page.locator('[data-run-pixel]').click();
      await page.locator('.read-stage [data-px-restart]:not([disabled])').waitFor();
      await finishLesson(page, 'py-px-kommandon');
      await page.keyboard.press('Escape');
      assert((await xpText(page)).includes('30'), 'lektionen gav XP');
      // En rita-övning visar målbilden och ger riktad återkoppling på vinkeln.
      await page.evaluate(() => {
        const raw = localStorage.getItem('kodstig.guest.v1');
        const p = JSON.parse(raw);
        for (const id of ['py-px-funktioner', 'py-px-loopar', 'py-px-villkor', 'py-px-while', 'py-px-variabler', 'py-px-listor', 'py-px-pixelkonst']) p.doc.completed[id] = { at: new Date().toISOString() };
        p.rev += 1;
        localStorage.setItem('kodstig.guest.v1', JSON.stringify(p));
      });
      await page.reload();
      await page.locator('#main h1').waitFor();
      await page.goto(`${BASE}#/lektion/py-px-turtle`);
      await startPractice(page);
      const lesson = LESSON_BY_ID.get('py-px-turtle');
      const pos = lesson.sequence.findIndex((i) => lesson.exercises[i].type === 'world' && /femhörning/.test(lesson.exercises[i].prompt));
      for (let k = 0; k < pos; k++) { await solveExercise(page, lesson.exercises[lesson.sequence[k]]); await page.locator('[data-next]').click(); }
      await page.locator('.exercise-card textarea').fill('import turtle\n\nt = turtle.Turtle()\nfor i in range(5):\n    t.forward(100)\n    t.left(70)\n');
      await page.locator('[data-check]').click();
      await page.locator('.feedback.bad').waitFor({ timeout: 8000 });
      assert((await page.locator('.feedback').textContent()).includes('360 / 5'), 'återkopplingen säger 360 / 5');
      assert(!page.errors.length, page.errors.join('\n'));
      await context.close();
    });

    await check('Pixelvärlden: spel med update och draw, tangenter bara med fokus, och en spellektion', async () => {
      const { context, page } = await newGuest(browser);
      await page.goto(`${BASE}#/pixelvarld?bana=spel-samla`);
      await page.locator('.game-slot:not([hidden]) canvas').waitFor();
      await page.locator('#px-code').fill('x = 0\n\ndef update():\n    global x\n    if keyboard.right:\n        x += 1\n        print(x)\n\ndef draw():\n    screen.fill("sky")\n    screen.sprite("hero", x, 7)\n');
      await page.locator('[data-px-run]').click();
      await page.waitForFunction(() => document.activeElement && document.activeElement.classList.contains('game-canvas'));
      await page.keyboard.down('ArrowRight');
      await page.waitForFunction(() => /\b5\b/.test(document.querySelector('.px-output pre').textContent), null, { timeout: 8000 });
      await page.keyboard.up('ArrowRight');
      // Utan fokus på spelytan gör tangenterna ingenting.
      await page.locator('#px-code').focus();
      const before = await page.locator('.px-output pre').textContent();
      await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(300);
      eq(await page.locator('.px-output pre').textContent(), before, 'pilen i kodfältet styr inte spelet');
      await page.locator('[data-game-stop]').click();
      // En egen while True förklaras.
      await page.locator('#px-code').fill('x = 0\nwhile True:\n    x += 1\n');
      await page.locator('[data-px-run]').click();
      await page.locator('.px-error .err').waitFor();
      assert((await page.locator('.px-error').textContent()).includes('30 gånger per sekund'));
      // Spellektionen går att klara.
      await page.evaluate(() => {
        const p = JSON.parse(localStorage.getItem('kodstig.guest.v1'));
        for (const id of ['kommandon', 'funktioner', 'loopar', 'villkor', 'while', 'variabler', 'listor', 'pixelkonst', 'turtle', 'projekt']) p.doc.completed[`py-px-${id}`] = { at: new Date().toISOString() };
        p.rev += 1;
        localStorage.setItem('kodstig.guest.v1', JSON.stringify(p));
      });
      await page.reload();
      await page.locator('#main h1').waitFor();
      await finishLesson(page, 'py-px-bildrutor');
      assert(!page.errors.length, page.errors.join('\n'));
      await context.close();
    });

    // 8. Tangentbord och fokus
    await check('Tangentbord: hoppa-länk, fokus på rubrik, Esc i kodfält', async () => {
      const { context, page } = await newGuest(browser);
      await page.goto(`${BASE}#/ordlista`);
      eq(await page.evaluate(() => document.activeElement.id), 'gl-h');
      await page.goto(`${BASE}#/labb`);
      await page.locator('#lab-code').focus();
      await page.keyboard.press('Tab');
      eq(await page.evaluate(() => document.activeElement.id), 'lab-code', 'Tab drar in');
      await page.keyboard.press('Escape');
      await page.keyboard.press('Tab');
      assert(await page.evaluate(() => document.activeElement.id !== 'lab-code'), 'Esc + Tab lämnar kodfältet');
      await page.goto(`${BASE}#/lar`);
      const first = await page.evaluate(() => [...document.querySelectorAll('.shell a[href], .shell button')].find((e) => e.offsetParent !== null || e.classList.contains('skip')).className);
      eq(first, 'skip', 'hoppa-länken är först');
      await page.locator('.skip').focus();
      assert(await page.locator('.skip').isVisible(), 'syns vid fokus');
      await page.keyboard.press('Enter');
      eq(await page.evaluate(() => document.activeElement.id), 'main');
      assert(page.url().endsWith('#/lar'), 'routen ändras inte');
      // Dialoger: Esc stänger och fokus går tillbaka.
      await page.locator('[data-chapter="py1"]').focus();
      await page.keyboard.press('Enter');
      eq(await page.evaluate(() => document.activeElement.id), 'chapter-panel');
      await page.keyboard.press('Escape');
      eq(await page.evaluate(() => document.activeElement.dataset.chapter), 'py1');
      await context.close();
    });

    // 9. Minskad rörelse
    await check('Minskad rörelse: stillbild i firandet och ingen konfetti', async () => {
      const { context, page } = await newGuest(browser, { reducedMotion: 'reduce' });
      await finishLesson(page, 'py-print');
      const media = await page.locator('dialog.celebrate [data-media]').innerHTML();
      assert(!media.includes('level-complete.gif'), 'ingen GIF');
      eq(await page.locator('canvas').count(), 0);
      await context.close();
    });

    // 10. Milo
    await check('Milo: utan WebGPU syns ingen Milo-knapp och inget laddas', async () => {
      const { context, page } = await newGuest(browser);
      const big = [];
      page.on('request', (r) => { if (/huggingface|mlc|\.wasm|lib-.*\.js/.test(r.url())) big.push(r.url()); });
      // Utan WebGPU (som här) syns ingen Milo-knapp alls, och ingen teknisk text.
      await page.waitForFunction(() => document.documentElement.dataset.milo === 'off');
      eq(await page.locator('.milo-launch, .milo-mini').filter({ visible: true }).count(), 0, 'ingen Milo-knapp');
      await page.goto(`${BASE}#/labb`);
      await page.locator('#main h1').waitFor();
      eq(await page.locator('[data-ask]').filter({ visible: true }).count(), 0, 'ingen Fråga Milo i Kodlabbet');
      assert(!/WebGPU/.test(await page.locator('body').innerText()), 'ingen teknisk text');
      eq(big.length, 0, `inget laddades: ${big.join(', ')}`);
      await context.close();
    });

    await check('Milo (låtsasmodell): svar, kod bara när man väljer, samtalet glöms vid utloggning', async () => {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      await context.addInitScript(() => {
        window.__miloCalls = [];
        window.__KODSTIG_FAKE_MILO = {
          support: async () => ({ ok: true, model: 'fake' }),
          engineFactory: async ({ onProgress }) => {
            onProgress({ progress: 0.5, text: 'Hämtar (låtsas)' });
            await new Promise((r) => setTimeout(r, 300));
            return {
              async chat(messages) {
                window.__miloCalls.push(messages);
                const text = `Låtsassvar ${window.__miloCalls.length}.`;
                return (async function* () { for (const w of text.split(' ')) { await new Promise((r) => setTimeout(r, 30)); yield w + ' '; } })();
              },
              interrupt() {}, async unload() {},
            };
          },
        };
      });
      const page = await context.newPage();
      const DEV = `http://localhost:${DEV_PORT}/`;
      await page.goto(DEV);
      await page.locator('.hero [data-guest]').click();
      await page.locator('#learn-h').waitFor();
      await page.goto(`${DEV}#/labb`);
      await page.locator('#lab-code').fill('print("hemlig kod")');
      await page.locator('.milo-launch').click();
      await page.locator('#milo-panel [data-start]').click();
      await page.locator('#milo-input').waitFor();
      const attach = page.locator('#milo-attach');
      eq(await attach.isChecked(), false, 'kod bifogas inte som standard');
      await page.locator('#milo-input').fill('Hej Milo');
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.querySelector('#milo-panel .msg.bot:last-child')?.textContent.includes('Låtsassvar 1'));
      let sent = await page.evaluate(() => JSON.stringify(window.__miloCalls[0]));
      assert(!sent.includes('hemlig kod'), 'koden skickades inte');
      await page.locator('#milo-input').fill('Vad gör koden?');
      await page.locator('#milo-attach').check();
      await page.locator('#milo-panel [type="submit"]').click();
      await page.waitForFunction(() => document.querySelector('#milo-panel .msg.bot:last-child')?.textContent.includes('Låtsassvar 2'));
      sent = await page.evaluate(() => JSON.stringify(window.__miloCalls[1]));
      assert(sent.includes('hemlig kod'), 'koden skickades när den valdes');
      assert(await page.locator('#milo-panel .tag:has-text("Bifogat")').count() === 1);
      await page.goto(`${DEV}#/installningar`);
      // Milo-panelen ligger över sidan; stäng den som en elev skulle göra.
      await page.locator('.milo-launch').click();
      await page.locator('[data-logout]').click();
      await page.locator('.hero').waitFor();
      const keys = await page.evaluate(() => Object.keys(sessionStorage).filter((k) => k.startsWith('kodstig.milo')));
      eq(keys.length, 0, 'samtalet rensat');
      await context.close();
    });

    // 11. Nollställning, flera flikar
    await check('Flera flikar: framsteg delas, och nollställning vinner över gammal flik', async () => {
      const { context, page } = await newGuest(browser);
      const other = await context.newPage();
      await other.goto(`${BASE}#/lar`);
      await other.locator('#learn-h').waitFor();
      await finishLesson(page, 'py-print');
      await page.keyboard.press('Escape');
      await other.waitForFunction(() => document.querySelector('.side-xp')?.textContent.trim() === '30 XP', null, { timeout: 5000 });
      await page.goto(`${BASE}#/installningar`);
      await page.locator('[data-reset]').click();
      const submit = page.locator('dialog [type="submit"]');
      assert(await submit.isDisabled(), 'kräver bekräftelseord');
      await page.locator('#reset-word').fill('nollställ');
      await submit.click();
      await page.locator('#learn-h').waitFor();
      eq((await xpText(page)).trim(), '0 XP');
      // Den gamla fliken gör en ändring; den får inte återställa framstegen.
      await other.goto(`${BASE}#/installningar`);
      await other.locator('#set-name').fill('Gammal flik');
      await other.locator('[data-name-form] button').click();
      await other.waitForTimeout(1500);
      await page.reload();
      await page.locator('#learn-h').waitFor();
      eq((await xpText(page)).trim(), '0 XP', 'gamla fliken återställde inget');
      eq((await xpText(other)).trim(), '0 XP');
      await context.close();
    });

    // Expertgranskningen, etapp A: det som testerna inte såg förut.
    await check('Etapp B: en väg i taget, dagar du har kodat och valbar räkning av dagar i rad', async () => {
      // Antal tryckbara saker i sidans innehåll ovanför kanten, för en ny användare.
      const aboveFold = (page) => page.evaluate(() => [...document.querySelectorAll('#main a, #main button, #main summary, #main input')]
        .filter((e) => { const r = e.getBoundingClientRect(); return e.checkVisibility() && r.width > 0 && r.top < innerHeight && r.bottom > 0; }).length);
      for (const vp of [{ width: 390, height: 844, isMobile: true, hasTouch: true }, { width: 1366, height: 900 }]) {
        const { context, page } = await newGuest(browser, { viewport: { width: vp.width, height: vp.height }, isMobile: vp.isMobile, hasTouch: vp.hasTouch });
        await page.waitForTimeout(300);
        const n = await aboveFold(page);
        assert(n <= 8, `högst 8 saker att trycka på ovanför kanten (${vp.width} px): ${n}`);
        eq(await page.locator('.mission-card, .daily-card, .placement-link, .plan-link').count(), 0, 'uppdrag, utmaning, nivåtest och plan väntar');
        eq(await page.locator('.track-switch').isVisible(), false, 'spårbytet är ihopfällt');
        const hud = page.locator('.hud').filter({ visible: true }).first();
        assert((await hud.locator('.hud-days').getAttribute('aria-label')).includes('Dagar du har kodat: 0'), 'dagar du har kodat i toppfältet');
        eq(await hud.locator('.hud-streak').count(), 0, 'ingen svit från början');
        eq(page.errors.length, 0, page.errors.join('\n'));
        await context.close();
      }
      // Tre dagar med kod: räkningen av dagar i rad erbjuds en gång, och går att slå på.
      const { context, page } = await newGuest(browser);
      await page.evaluate(() => {
        const k = 'kodstig.guest.v1'; const d = JSON.parse(localStorage.getItem(k));
        const day = (n) => { const x = new Date(); x.setDate(x.getDate() - n); return x.toISOString(); };
        d.doc.completed['py-print'] = { at: day(2) }; d.doc.completed['py-var'] = { at: day(1) }; d.doc.completed['py-math'] = { at: day(0) };
        d.doc.prefs.reminderAsked = { v: true, ts: Date.now() };
        d.rev = (d.rev || 0) + 1; localStorage.setItem(k, JSON.stringify(d));
      });
      await page.reload();
      await page.locator('[data-streak-box]').waitFor();
      assert((await page.locator('.deskbar .hud-days').getAttribute('aria-label')).includes('3 dagar'), '3 dagar');
      await page.locator('[data-streak-yes]').click();
      await page.locator('.deskbar .hud-streak').waitFor();
      await page.reload();
      await page.locator('#learn-h').waitFor();
      eq(await page.locator('[data-streak-box]').count(), 0, 'erbjuds en gång');
      // Min utveckling: en kort sammanfattning först, resten under Visa mer.
      await page.goto(`${BASE}#/utveckling`);
      await page.locator('.summary-card').waitFor();
      eq((await page.locator('[data-days-coded]').textContent()).trim(), '3');
      assert((await page.locator('.summary-card').textContent()).includes('dagar i rad'), 'dagar i rad när man har valt det');
      eq(await page.locator('.streak-card').isVisible(), false, 'detaljerna ligger under Visa mer');
      assert(!/Kunskapskrav|inte övat/.test(await page.locator('#main').textContent()), 'inga gamla ord');
      // Stängs av under Inställningar.
      await page.goto(`${BASE}#/installningar`);
      await page.locator('[data-streak]').uncheck();
      await page.locator('.deskbar .hud-days').waitFor();
      eq(page.errors.length, 0, page.errors.join('\n'));
      await context.close();
    });

    await check('Etapp A: symbolraden syns på mobil, uppdragsknappar byter tecken', async () => {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
      const page = await context.newPage();
      page.errors = [];
      page.on('pageerror', (e) => page.errors.push(e.message));
      await page.goto(BASE);
      await page.locator('[data-guest]').first().tap();
      await page.locator('#learn-h, h1:has-text("Kom igång")').first().waitFor();
      await page.goto(`${BASE}#/labb`);
      await page.locator('.editor textarea').first().waitFor();
      await page.locator('.editor textarea').first().tap();
      await page.locator('.editor.is-typing .key-row .key').first().waitFor();
      const c = await contrastOf(page, '.editor.is-typing .key-row .key');
      assert(c >= 4.5, `symbolradens kontrast i ljust läge: ${c}`);
      await page.goto(`${BASE}#/uppdrag/porten`);
      await page.locator('#ms-rule').waitFor();
      eq(await page.locator('[data-op=">"]').getAttribute('aria-pressed'), 'true', 'tecknet som står i villkoret är markerat');
      await page.locator('[data-op=">="]').tap();
      eq(await page.locator('#ms-rule').inputValue(), 'antal >= 3', '>= byter ut >');
      eq(await page.locator('[data-op=">="]').getAttribute('aria-pressed'), 'true');
      await page.locator('[data-op="and"]').tap();
      eq(await page.locator('#ms-rule').inputValue(), 'antal >= 3 and ', 'and läggs till');
      eq(page.errors.length, 0, page.errors.join('\n'));
      await context.close();
    });

    // Samma uppdragsmönster i C#, JavaScript och Git, på dator och mobil.
    for (const device of ['dator', 'mobil']) {
      await check(`Uppdrag i C#, JavaScript och Git (${device})`, async () => {
        const opts = device === 'mobil' ? { viewport: { width: 375, height: 740 }, isMobile: true, hasTouch: true } : {};
        const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...opts });
        const page = await context.newPage();
        page.errors = [];
        page.on('pageerror', (e) => page.errors.push(e.message));
        // C#: två jämförelser i rad går inte att kompilera, och det sägs innan något körs.
        await page.goto(`${BASE}#/uppdrag/cs-biljetten`);
        await page.locator('#ms-rule').waitFor();
        assert(/C#/.test(await page.locator('.mission-head .eyebrow').textContent()), 'C# i rubriken');
        eq(await page.locator('#ms-rule').inputValue(), '3 < nummer && nummer <= 8', 'C#-startkoden');
        await page.locator('[data-probe="0"]').click();
        await page.locator('.case.miss').waitFor();
        await page.locator('#ms-rule').fill('3 <= nummer <= 8');
        await page.locator('#ms-rule').press('Enter');
        await page.waitForFunction(() => /I C# går det inte/.test(document.querySelector('.mission-fb').textContent));
        await page.locator('#ms-rule').fill('nummer >= 3 && nummer <= 8');
        await page.locator('#ms-rule').press('Enter');
        await page.locator('.mission-done:not([hidden])').waitFor();
        assert(/Alla 11 testvärden fungerar/.test(await page.locator('.mission-fb').textContent()), 'C# alla värden');
        assert(/C#-fil/.test(await page.locator('[data-download]').textContent()), 'C#-fil att ta med');
        // JavaScript: koden ser rätt ut men släpper in nummer 9. Förklaringen visas.
        await page.goto(`${BASE}#/uppdrag/js-biljetten`);
        await page.locator('#ms-rule').waitFor();
        await page.locator('[data-probe="1"]').click();
        await page.locator('.case.miss').waitFor();
        await page.locator('.case.miss .follow summary').click();
        const follow = await page.locator('.case.miss .follow').textContent();
        assert(follow.includes('3 <= 9 <= 8') && /räknar från vänster/.test(follow), 'JavaScript-förklaringen');
        await page.locator('#ms-rule').fill('nummer >= 3');
        await page.locator('[data-op="&&"]').click();
        eq(await page.locator('#ms-rule').inputValue(), 'nummer >= 3 && ', '&& med mellanslag');
        await page.locator('#ms-rule').fill('nummer >= 3 && nummer <= 8');
        await page.locator('[data-run-all]').click();
        await page.locator('.mission-done:not([hidden])').waitFor();
        // Git: en rad i .gitignore testas mot alla filer.
        await page.goto(`${BASE}#/uppdrag/git-loggar`);
        await page.locator('#ms-rule').waitFor();
        await page.locator('[data-probe="1"]').click();
        await page.locator('.case.miss').waitFor();
        assert(/Du hittade fallet/.test(await page.locator('.mission-fb').textContent()), 'git: eget avslöjande test');
        await page.locator('#ms-rule').fill('!*.log');
        await page.locator('#ms-rule').press('Enter');
        await page.waitForFunction(() => /ignorera inte/.test(document.querySelector('.mission-fb').textContent));
        await page.locator('#ms-rule').fill('*.log');
        await page.locator('[data-run-all]').click();
        await page.locator('.mission-done:not([hidden])').waitFor();
        assert(/Alla 6 filer fungerar/.test(await page.locator('.mission-fb').textContent()), 'git: alla filer');
        assert(await noHorizontalScroll(page), 'ingen sidledes scroll');
        // Lärstigen i Git-spåret erbjuder nästa Git-uppdrag.
        await page.locator('[data-pause]').click();
        await page.locator('#learn-h').waitFor();
        await page.locator('.resume-card').waitFor();
        assert(/Hemliga filer/.test(await page.locator('.resume-card').textContent()), 'nästa git-uppdrag först på lärstigen');
        await pickTrack(page, 'csharp');
        await page.locator('.mission-card').waitFor();
        assert(/Laga porten/.test(await page.locator('.mission-card').textContent()), 'första olösta C#-uppdraget');
        eq(page.errors.length, 0, page.errors.join('\n'));
        await context.close();
      });
    }
    // Masterplan V3: uppdraget Porten → Hissen, på dator och mobil, med tangentbordet.
    for (const device of ['dator', 'mobil']) {
      await check(`Uppdrag: hitta felet, laga porten, fortsätt där du var (${device})`, async () => {
        const opts = device === 'mobil' ? { viewport: { width: 375, height: 740 }, isMobile: true, hasTouch: true } : {};
        const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...opts });
        const page = await context.newPage();
        page.errors = [];
        page.on('pageerror', (e) => page.errors.push(e.message));
        // Utan konto och utan att ha varit här förut: länken öppnar uppdraget direkt.
        await page.goto(`${BASE}#/uppdrag/porten`);
        await page.locator('#ms-rule').waitFor();
        eq(await page.locator('#ms-rule').inputValue(), 'antal > 3', 'startkoden');
        await page.locator('[data-probe="0"]').click();
        await page.locator('.case.ok').first().waitFor();
        assert(/Finns det en gräns/.test(await page.locator('.mission-fb').textContent()), 'tips efter ett värde som fungerar');
        await page.locator('[data-probe="1"]').click();
        await page.locator('.case.miss').waitFor();
        assert(/Du hittade fallet/.test(await page.locator('.mission-fb').textContent()), 'eget avslöjande test');
        await page.locator('.case.miss .follow summary').click();
        assert((await page.locator('.case.miss .follow').textContent()).includes('3 > 3'), 'jämförelsen visas');
        // Avbryt mitt i: nästa steg sparas som en mening.
        await page.goto(`${BASE}#/lar`);
        await page.locator('.resume-card').waitFor();
        assert(/Laga porten/.test(await page.locator('.resume-card').textContent()), 'fortsätt-kortet');
        await page.locator('.resume-card a.btn').click();
        await page.locator('#ms-rule').waitFor();
        // Ett felvänt tecken förklaras innan något körs.
        await page.locator('#ms-rule').fill('antal => 3');
        await page.locator('#ms-rule').press('Enter');
        await page.waitForFunction(() => /likhetstecknet sist/.test(document.querySelector('.mission-fb').textContent));
        // Ett annat rätt sätt godkänns, med tangentbordet.
        await page.locator('#ms-rule').fill('3 <= antal');
        await page.locator('#ms-rule').press('Enter');
        await page.locator('.mission-done:not([hidden])').waitFor();
        assert(/Alla 9 testvärden fungerar/.test(await page.locator('.mission-fb').textContent()), 'alla värden');
        assert(/Du hittade själv/.test(await page.locator('.proofs').textContent()), 'belägg');
        assert(await noHorizontalScroll(page), 'ingen sidledes scroll');
        // Egen version i en kopia.
        await page.locator('[data-variant]').click();
        await page.locator('[data-variant-input]').fill('antal == 3');
        await page.locator('[data-variant-run]').click();
        await page.locator('.variant .feedback.good').waitFor();
        // Pausa: hissen väntar på lärstigen. Inga dubbla XP vid omladdning.
        await page.locator('[data-pause]').click();
        await page.locator('.resume-card').waitFor();
        assert(/Hissens regel/.test(await page.locator('.resume-card').textContent()), 'nästa uppdrag');
        eq((await xpText(page)).trim(), '15 XP', 'XP en gång');
        await page.reload();
        await page.locator('#learn-h').waitFor();
        eq((await xpText(page)).trim(), '15 XP', 'XP efter omladdning');
        // Hissen: tomt fält, egen regel.
        await page.locator('.resume-card a.btn').click();
        await page.locator('#ms-rule').waitFor();
        eq(await page.locator('#ms-rule').inputValue(), '', 'hissen börjar tom');
        await page.locator('#ms-rule').fill('personer < 5');
        await page.locator('[data-run-all]').click();
        await page.locator('.case.miss').first().waitFor();
        await page.locator('#ms-rule').fill('personer <= 5');
        await page.locator('[data-run-all]').click();
        await page.locator('.mission-done:not([hidden])').waitFor();
        assert(/utan startkod/.test(await page.locator('.proofs').textContent()), 'självständigt belägg');
        // Hjälpknappen i lektioner syns och fungerar på både mobil och dator.
        await page.goto(`${BASE}#/lektion/py-print`);
        await startPractice(page);
        await page.locator('.lesson-top [data-help]').click();
        await page.locator('[data-help-pick="hint"]').waitFor();
        assert(await noHorizontalScroll(page), 'ingen sidledes scroll i lektionen');
        eq(page.errors.length, 0, page.errors.join('\n'));
        await context.close();
      });
    }

    // 12. Alla HTML/CSS-lösningar klarar sina kontroller i en riktig webbläsare
    await check('Märken: nytt märke visas en gång, samlingen har grupper och räknare', async () => {
      const { context, page } = await newGuest(browser);
      await markDone(page, ['py-print', 'py-var']);
      const t = page.locator('.toast', { hasText: /nya märken/i });
      await t.waitFor();
      assert((await t.textContent()).includes('Första steget'));
      await page.goto(`${BASE}#/utveckling?visa=marken`);
      const ms = page.locator('#marken');
      await ms.waitFor();
      assert(await ms.evaluate((d) => d.open), 'märkena är utfällda');
      assert(await ms.locator('.badge.ok[data-badge="first"] .badge-at').count(), 'datum för upplåst märke');
      assert(/2 av 10/.test(await ms.locator('[data-badge="ten"] .badge-prog').first().textContent()), 'räknare 2 av 10');
      assert(await ms.locator('.badge.secret').count() >= 1, 'hemliga märken syns som ledtrådar');
      assert(await ms.locator('h3.badge-group', { hasText: 'Snart upplåsta' }).count());
      // Samma märken visas inte igen efter omladdning.
      await page.reload();
      await page.waitForTimeout(600);
      eq(await page.locator('.toast', { hasText: 'märke' }).count(), 0, 'ingen ny notis');
      // En profil från före märkeslistan får sina märken utan notis.
      await page.evaluate(() => { const k = 'kodstig.guest.v1'; const d = JSON.parse(localStorage.getItem(k)); d.doc.completed['cs-hello'] = { at: new Date().toISOString() }; delete d.doc.badgesReady; d.doc.badges = {}; d.rev = (d.rev || 0) + 1; localStorage.setItem(k, JSON.stringify(d)); });
      await page.reload();
      await page.waitForTimeout(600);
      eq(await page.locator('.toast', { hasText: 'märke' }).count(), 0, 'ingen ny notis');
      assert(await page.evaluate(() => JSON.parse(localStorage.getItem('kodstig.guest.v1')).doc.badges.cs1), 'märket är sparat tyst');
      eq(page.errors.length, 0, page.errors.join('; '));
      await context.close();
    });

    await check('Märken: slutskärmen visar nya märken', async () => {
      const { context, page } = await newGuest(browser);
      await finishLesson(page, 'py-print');
      const sec = page.locator('dialog.celebrate .celebrate-badges');
      await sec.waitFor();
      const txt = await sec.textContent();
      assert(txt.includes('Första steget') && txt.includes('Hej Python'), txt);
      await page.waitForTimeout(400);
      eq(await page.locator('.toast', { hasText: 'märke' }).count(), 0, 'ingen dubbel notis');
      await sec.locator('a[href="#/utveckling?visa=marken"]').click();
      await page.locator('#marken[open]').waitFor();
      eq(page.errors.length, 0, page.errors.join('; '));
      await context.close();
    });

    await check('Vilja fortsätta: mobil lektion, slutskärm och lärstig', async () => {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
      const page = await context.newPage();
      page.errors = [];
      page.on('pageerror', (e) => page.errors.push(e.message));
      await page.goto(BASE);
      await page.locator('.hero [data-guest]').click();
      await page.locator('#learn-h').waitFor();
      // Ny användare: nästa lektion står före brädet.
      const order = await page.evaluate(() => { const n = document.querySelector('.next-card').getBoundingClientRect().top; const b = document.querySelector('.board').getBoundingClientRect().top; return n < b; });
      assert(order, 'nästa-kortet ligger före brädet på mobil');
      eq(await page.locator('.next-slot .mission-card').count(), 0, 'uppdraget ligger inte i nästa-kortet');
      // Pixelvärlden är märkt som bonus.
      assert(await page.locator('.station.s-bonus .station-num:has-text("Bonus")').count(), 'Pixelvärlden är bonus');
      // Dagsmålet visas med siffror på mobil.
      assert(await page.locator('.topbar .hud-goal .hud-num').isVisible(), 'dagsmålets siffror syns');
      await page.goto(`${BASE}#/lektion/py-print`);
      await page.locator('[data-warm-skip], [data-start]').first().waitFor();
      assert(!(await page.locator('.topbar').isVisible()), 'rubrikraden är dold i lektionen');
      if (await page.locator('[data-warm-skip]').isVisible()) await page.locator('[data-warm-skip]').click();
      // Börja öva syns utan att man rullar.
      const startBox = await page.locator('[data-start]').boundingBox();
      assert(startBox && startBox.y + startBox.height <= 844, `Börja öva syns direkt (${startBox && startBox.y})`);
      await page.locator('[data-start]').click();
      await page.locator('.exercise-card').waitFor();
      const lesson = LESSON_BY_ID.get('py-print');
      // Första snabba frågan: Varför? att öppna. Nästa: förklaringen direkt.
      let quick = 0;
      for (let n = 0; n < lesson.sequence.length; n++) {
        const i = Number(await page.locator('.exercise-card').getAttribute('data-i'));
        const ex = lesson.exercises[i];
        await solveExercise(page, ex);
        if (ex.type === 'choice' && lesson.exercises[i].explain) {
          quick++;
          if (quick === 1) assert(await page.locator('.exercise-card details.why-ok').isVisible(), 'första gången: säg det med egna ord');
          else assert(await page.locator('.exercise-card .feedback.good p.fb-detail').isVisible() && !(await page.locator('.exercise-card details.why-ok').count()), 'sedan: förklaringen direkt');
        }
        await page.locator('[data-next]').click();
        if (await page.locator('dialog.celebrate').isVisible()) break;
      }
      assert(quick >= 2, 'minst två flervalsfrågor');
      const dlg = page.locator('dialog.celebrate');
      await dlg.waitFor();
      const next = await dlg.locator('.celebrate-next').textContent();
      assert(next.includes('Variabler') && /cirka \d+ minuter/.test(next), next);
      eq(await dlg.locator('.btn.primary').count(), 1, 'en huvudknapp');
      await dlg.locator('[data-primary]').click();
      await page.waitForURL(/lektion\/py-var/);
      eq(page.errors.length, 0, page.errors.join('; '));
      await context.close();
    });

    await check('Kodfält: felraden markeras på rätt rad även när symbolraden döljs', async () => {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
      const page = await context.newPage();
      await page.goto(BASE);
      await page.locator('.hero [data-guest]').click();
      await page.locator('#learn-h').waitFor();
      await finishLesson(page, 'py-print').catch(() => {});
      await page.goto(`${BASE}#/lektion/py-var`);
      await startPractice(page);
      const lesson = LESSON_BY_ID.get('py-var');
      for (let n = 0; n < lesson.sequence.length; n++) {
        const i = Number(await page.locator('.exercise-card').getAttribute('data-i'));
        if (lesson.exercises[i].type === 'code') break;
        await solveExercise(page, lesson.exercises[i]);
        await page.locator('[data-next]').click();
      }
      const ta = page.locator('.exercise-card textarea');
      await ta.tap();
      await ta.fill('x = 1\nprint(Jag heter Milo)');
      await page.locator('.exercise-card [data-check]').click();
      await page.locator('.editor-hl').waitFor();
      await page.waitForTimeout(700); // symbolraden döljs efter 400 ms
      const off = await page.evaluate(() => {
        const ta = document.querySelector('.exercise-card textarea');
        const hl = document.querySelector('.editor-hl');
        const lh = parseFloat(getComputedStyle(ta).lineHeight);
        const pad = parseFloat(getComputedStyle(ta).paddingTop);
        const want = ta.getBoundingClientRect().top + pad + lh - ta.scrollTop;
        return Math.abs(hl.getBoundingClientRect().top - want);
      });
      assert(off < 3, `markeringen är ${off} px fel`);
      await context.close();
    });

    await check('Innehåll: alla HTML/CSS-lösningar klarar kontrollerna i webbläsaren', async () => {
      const page = await browser.newPage();
      await page.goto(`http://localhost:${DEV_PORT}/`);
      const items = LESSONS.filter((l) => l.lang === 'web').flatMap((l) => l.exercises.map((ex, i) => ({ id: `${l.id}#${i}`, ex })).filter((x) => x.ex.type === 'web'));
      const fails = await page.evaluate(async (list) => {
        const { checkWeb } = await import('/src/engine/runner.js');
        const out = [];
        for (const { id, ex } of list) {
          const good = await checkWeb(ex, ex.solution);
          if (!good.ok) out.push(`${id}: lösningen underkänns`);
          const bad = await checkWeb(ex, ex.starter || '');
          if (bad.ok) out.push(`${id}: startkoden godkänns redan`);
        }
        return out;
      }, items.map((x) => ({ id: x.id, ex: JSON.parse(JSON.stringify(x.ex, (k, v) => (v instanceof RegExp ? v.source : v))) })));
      eq(fails.length, 0, fails.join('\n'));
      console.log(`    (${items.length} HTML/CSS-övningar kontrollerade)`);
      await page.close();
    });
  } finally {
    await browser.close();
    preview.kill();
    dev.kill();
  }
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length} av ${results.length} flöden klarade.`);
  process.exit(failed.length ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
