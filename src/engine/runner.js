// Huvudtrådens API för att köra kod. Varje körning har en tidsgräns; om den
// passeras avslutas workern helt och en ny skapas vid nästa körning.
import { runWebChecks } from './html-check.js';
import { runPage, scriptSrcdoc, hasScript } from './web-js.js';

let worker = null;
let seq = 0;
const pending = new Map();
const TIMEOUT_MS = 5000;

function failAll(error) {
  for (const [, p] of pending) { clearTimeout(p.timer); p.resolve({ output: '', error, calls: [] }); }
  pending.clear();
}

function ensureWorker() {
  if (worker) return worker;
  worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = (e) => {
    const p = pending.get(e.data.id);
    if (!p) return;
    clearTimeout(p.timer);
    pending.delete(e.data.id);
    p.resolve(e.data.res);
  };
  worker.onerror = () => {
    worker && worker.terminate();
    worker = null;
    failAll({ kind: 'Internt fel', message: 'Kodmotorn kunde inte starta. Ladda om sidan och försök igen.', line: null, hint: 'internal', phase: 'runtime' });
  };
  return worker;
}

export function runCode(lang, code, calls = [], { trace = false, input, seed, pixel } = {}) {
  return new Promise((resolve) => {
    let w;
    try { w = ensureWorker(); } catch {
      // Om Web Workers saknas körs tolken i sidan (den är fortfarande utan eval).
      if (pixel && pixel.game) {
        Promise.all([import('./pixel/game.js'), import('./python.js'), import('./csharp.js')]).then(([gm, py, cs]) => resolve(gm.simulate(lang, code, { frames: pixel.game.frames, keys: gm.keySchedule(pixel.game.keys), vars: pixel.game.vars || [] }, { python: py.pythonSession, csharp: cs.csharpSession })));
        return;
      }
      if (pixel) {
        Promise.all([import('./pixel/run.js'), import('./python.js'), import('./csharp.js')]).then(([p, py, cs]) => resolve(p.runPixel(lang, code, { level: pixel.level || null, input, seed, runners: { python: py.runPython, csharp: cs.runCSharp } })));
        return;
      }
      import(lang === 'csharp' ? './csharp.js' : './python.js').then((m) => resolve((m.runCSharp || m.runPython)(code, { calls, trace, input, seed })));
      return;
    }
    const id = ++seq;
    const timer = setTimeout(() => {
      pending.delete(id);
      if (worker) { worker.terminate(); worker = null; }
      failAll({ kind: 'Tidsgräns', message: 'Koden tog för lång tid och stoppades.', line: null, hint: 'infinite-loop', phase: 'runtime' });
      resolve({ output: '', error: { kind: 'Tidsgräns', message: 'Koden tog för lång tid och stoppades. Kanske en loop som aldrig slutar?', line: null, hint: 'infinite-loop', phase: 'runtime' }, calls: [] });
    }, TIMEOUT_MS);
    pending.set(id, { resolve, timer });
    w.postMessage({ id, lang, code, calls, trace, input, seed, pixel });
  });
}

/** Kör ett spel utan skärm i sim.frames bildrutor, för rättning. Ger { error, vars, ops, output }. */
export const runGameSim = (lang, code, sim) => runCode(lang, code, [], { pixel: { game: sim } });

/** Kör koden i Pixelvärlden. Svaret har också events, goals och final (slutläget). */
export const runPixelCode = (lang, code, { level = null, input, seed } = {}) => runCode(lang, code, [], { input, seed, pixel: { level } });

/** Kör koden och sparar varje steg: raden som körs, variablerna och utskriften. */
export const traceCode = (lang, code, input) => runCode(lang, code, [], { trace: true, input });

const parseHtml = (s) => new DOMParser().parseFromString(s, 'text/html');

export async function checkWeb(ex, html) {
  if (!ex.js) return runWebChecks(ex, html, parseHtml);
  const page = await runPage(html, ex.actions);
  const res = runWebChecks(ex, html, parseHtml, page.html || '<!doctype html>');
  if (page.errors.length && !res.ok) {
    res.error = { kind: 'JavaScript-fel', message: page.errors.join(' · '), line: null };
  }
  return res;
}

/** Förhandsvisning med skript påslagna, om koden har en script-tagg. */
export function previewFor(html, allowScripts) {
  return allowScripts && hasScript(html) ? { srcdoc: scriptSrcdoc(html), sandbox: 'allow-scripts' } : { srcdoc: previewSrcdoc(html), sandbox: '' };
}

// Förhandsvisning: sandbox utan allow-scripts och allow-same-origin, plus CSP.
export function previewSrcdoc(html) {
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src https: data:; font-src https: data:"><style>html{background:#fff;color:#1f1d2b}body{font-family:system-ui,sans-serif;margin:12px}</style>${html}`;
}

// ---------- SQL (fas 16) ----------
// En egen worker för SQLite, så att Python- och C#-workern inte behöver ladda den.
let sqlWorker = null;
let sqlSeq = 0;
const sqlPending = new Map();
const SQL_TIMEOUT_MS = 8000; // första körningen laddar SQLite, därför lite längre

function ensureSqlWorker() {
  if (sqlWorker) return sqlWorker;
  sqlWorker = new Worker(new URL('./sql-worker.js', import.meta.url), { type: 'module' });
  sqlWorker.onmessage = (e) => {
    const p = sqlPending.get(e.data.id);
    if (!p) return;
    clearTimeout(p.timer);
    sqlPending.delete(e.data.id);
    p.resolve(e.data.res);
  };
  sqlWorker.onerror = () => {
    sqlWorker && sqlWorker.terminate();
    sqlWorker = null;
    for (const [, p] of sqlPending) { clearTimeout(p.timer); p.resolve({ columns: [], rows: [], error: { kind: 'Internt fel', message: 'SQL-motorn kunde inte starta. Ladda om sidan och försök igen.', line: null } }); }
    sqlPending.clear();
  };
  return sqlWorker;
}

function sqlCall(msg) {
  return new Promise((resolve) => {
    const w = ensureSqlWorker();
    const id = ++sqlSeq;
    const timer = setTimeout(() => {
      sqlPending.delete(id);
      if (sqlWorker) { sqlWorker.terminate(); sqlWorker = null; }
      resolve({ columns: [], rows: [], error: { kind: 'Tidsgräns', message: 'Frågan tog för lång tid och stoppades.', line: null } });
    }, SQL_TIMEOUT_MS);
    sqlPending.set(id, { resolve, timer });
    w.postMessage({ id, ...msg });
  });
}

/** Kör SQL mot en ny databas med övningens tabeller. Ger { columns, rows, total, error }. */
export const runSql = (setup, code, check) => sqlCall({ op: 'run', setup, code, check });

/** Övningens tabeller med kolumner och rader, att visa bredvid frågan. */
export const sqlTables = (setup) => sqlCall({ op: 'tables', setup }).then((r) => r.tables || []);
