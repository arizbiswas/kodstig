// Varianter i repetitionen (fas 14): samma övning med andra tal, så att man
// inte bara minns svaret. Facit räknas alltid fram av kodmotorn.
//
// vary: [{ find: '20', options: ['20', '30', '50'] }]  byter talet (som helt ord) i koden.
// Spåra: tabellen räknas om genom att köra koden.
// Förutsäg (choice med out): rätt svar är utskriften, och fel alternativ kommer
// från mutants: [[regex, ersättning], ...], typiska missförstånd som körs på riktigt.
import { traceProbe, normalizeOutput } from './grade.js';

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Koden med valda värden. pick[k] är index i vary[k].options. */
export function variantCode(code, vary, pick) {
  let out = code;
  vary.forEach((v, k) => {
    out = out.replace(new RegExp(`(?<![\\w.])${esc(v.find)}(?![\\w.])`, 'g'), v.options[pick[k] % v.options.length]);
  });
  return out;
}

/** Alla kombinationer av värden (för testerna). */
export function allPicks(vary) {
  let picks = [[]];
  for (const v of vary) picks = picks.flatMap((p) => v.options.map((_, i) => [...p, i]));
  return picks;
}

function seededPick(vary, seed) {
  let x = 2166136261;
  for (const c of String(seed)) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619); }
  return vary.map((v) => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) % v.options.length; });
}

/**
 * Skapar en variant. run(lang, code) ska ge { output, error }. Ger null om
 * varianten inte går att göra (då används originalet).
 */
export async function makeVariant(ex, lang, { seed = '', pick = null, run }) {
  if (!ex.vary || !ex.vary.length) return null;
  const p = pick || seededPick(ex.vary, seed);
  if (p.every((x) => x === 0)) return null;
  if (ex.type === 'trace') {
    const code = variantCode(ex.code, ex.vary, p);
    const r = await run(lang, traceProbe({ ...ex, code }, lang));
    if (r.error) return null;
    const rows = normalizeOutput(r.output).split('\n').filter((l) => l !== '').map((l) => l.split('|'));
    if (!rows.length || rows.length > 12 || rows.some((row) => row.length !== ex.vars.length)) return null;
    return { ...ex, code, rows, variant: true };
  }
  if (ex.type === 'choice' && ex.out && ex.mutants) {
    const code = variantCode(ex.code, ex.vary, p);
    const right = await run(lang, code);
    if (right.error) return null;
    const correct = normalizeOutput(right.output);
    const wrong = [];
    for (const [re, rep] of ex.mutants) {
      const m = await run(lang, code.replace(new RegExp(re), rep));
      const o = m.error ? null : normalizeOutput(m.output);
      if (o !== null && o !== correct && !wrong.includes(o)) wrong.push(o);
    }
    if (wrong.length < 2) return null;
    const opts = [correct, ...wrong.slice(0, 3)];
    // Rätt svar på en plats som beror på fröet.
    const at = p.reduce((a, b) => a + b, 0) % opts.length;
    const options = opts.slice(1);
    options.splice(at, 0, correct);
    return { ...ex, code, options, answer: at, why: null, variant: true };
  }
  return null;
}
