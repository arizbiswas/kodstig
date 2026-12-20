// Regeluppgifter (Masterplan V3, etapp 1): eleven skriver ett villkor, till exempel
// `antal >= 3`, och rättningen kör det för VARJE heltal i uppgiftens intervall.
// Det betyder att alla rätta sätt godkänns (`antal > 2` är samma sak för heltal)
// och att ett fel alltid kan visas med ett konkret motexempel.
//
// Uttrycket körs i Kodstigs egen Python-tolk (ingen eval) och kontrolleras först
// mot en vitlista: bara uppgiftens variabler, heltal, jämförelser, räknesätt,
// parenteser och and/or/not/True/False. Inga anrop, ingen tilldelning, en rad.

import { lintClike } from './rule-clike.js';

const KEYWORDS = new Set(['and', 'or', 'not', 'True', 'False']);
const SWEDISH = { och: 'and', eller: 'or', inte: 'not', sant: 'True', falskt: 'False', true: 'True', false: 'False', AND: 'and', OR: 'or', NOT: 'not' };
const TOKEN = /\s+|\d+|[A-Za-zÅÄÖåäö_][A-Za-zÅÄÖåäö_0-9]*|==|!=|<=|>=|=>|=<|\/\/|[<>=+\-*%(),]|./gy;
export const MAX_RULE_LENGTH = 120;

/** Alla variabler i uppgiften, i den ordning de står i integerDomain. */
export const ruleVars = (task) => task.vars || Object.keys(task.integerDomain);

/** Alla fall i domänen: varje kombination av heltal, båda ändpunkterna inräknade. */
export function domainCases(task) {
  if (!task.integerDomain) return task.tests.map((t) => ({ ...t.input }));
  const vars = ruleVars(task);
  let cases = [{}];
  for (const v of vars) {
    const [lo, hi] = task.integerDomain[v];
    const next = [];
    for (const c of cases) for (let n = lo; n <= hi; n++) next.push({ ...c, [v]: n });
    cases = next;
  }
  return cases;
}

const keyOf = (task, input) => ruleVars(task).map((v) => input[v]).join(',');

/** Förväntat svar per fall, ur uppgiftens testfall. */
export function expectedMap(task) {
  const m = new Map();
  for (const t of task.tests) m.set(keyOf(task, t.input), t.expected);
  return m;
}

/**
 * Kontrollerar uttrycket innan det körs. Ger ett vänligt besked om något inte
 * hör hemma i ett villkor, annars { ok: true }.
 */
export function lintRule(task, expr) {
  const text = String(expr ?? '').trim();
  const vars = ruleVars(task);
  const names = vars.join(' och ');
  if (!text) return { ok: false, kind: 'empty', message: `Skriv ett villkor med ${names}, till exempel ${vars[0]} > 0.` };
  if (/[\r\n]/.test(text)) return { ok: false, kind: 'lines', message: 'Ett villkor står på en enda rad.' };
  if (text.length > MAX_RULE_LENGTH) return { ok: false, kind: 'long', message: 'Villkoret är väldigt långt. Prova att skriva det kortare.' };
  if (/[”“„″]/.test(text)) return { ok: false, kind: 'quote', message: 'Det finns ett krokigt citattecken. I ett villkor behövs inga citattecken alls.' };
  let depth = 0;
  let sawVar = false;
  TOKEN.lastIndex = 0;
  for (let m; (m = TOKEN.exec(text));) {
    const t = m[0];
    if (/^\s+$/.test(t) || /^\d+$/.test(t)) continue;
    if (t === '=>' || t === '=<') return { ok: false, kind: 'flipped', message: `I Python står likhetstecknet sist: skriv ${t === '=>' ? '>=' : '<='} i stället för ${t}.` };
    if (t === '=') return { ok: false, kind: 'assign', message: 'Ett ensamt = betyder "lägg in ett värde". För att jämföra skriver du ==.' };
    if (t === '(') { depth++; continue; }
    if (t === ')') { if (--depth < 0) return { ok: false, kind: 'paren', message: 'Det finns en ) för mycket.' }; continue; }
    if (['==', '!=', '<=', '>=', '<', '>', '+', '-', '*', '//', '%'].includes(t)) continue;
    if (/^[A-Za-zÅÄÖåäö_]/.test(t)) {
      if (vars.includes(t)) { sawVar = true; continue; }
      if (KEYWORDS.has(t)) continue;
      if (SWEDISH[t]) return { ok: false, kind: 'word', message: `Python använder engelska ord. Skriv ${SWEDISH[t]} i stället för ${t}.` };
      const close = vars.find((v) => v.toLowerCase() === t.toLowerCase());
      if (close) return { ok: false, kind: 'case', message: `Variabeln heter ${close}, med exakt de bokstäverna. Python skiljer på stora och små bokstäver.` };
      return { ok: false, kind: 'name', message: `Python känner inte till ${t} här. Villkoret kan använda ${names}, heltal och tecken som > och ==.` };
    }
    if (t === ',') return { ok: false, kind: 'comma', message: 'Ett villkor har inget kommatecken. Skriv bara jämförelsen.' };
    return { ok: false, kind: 'char', message: `Tecknet ${t} hör inte hemma i ett villkor.` };
  }
  if (depth > 0) return { ok: false, kind: 'paren', message: 'Det saknas en ) i slutet.' };
  if (!sawVar) return { ok: false, kind: 'novar', message: `Villkoret behöver använda ${names}. Annars blir svaret detsamma för alla värden.` };
  return { ok: true };
}

/** Python-programmet som kör villkoret för varje fall. Bara för uttryck som klarat lintRule. */
export function ruleProgram(task, expr, cases) {
  const vars = ruleVars(task);
  const list = cases.map((c) => (vars.length === 1 ? String(c[vars[0]]) : `(${vars.map((v) => c[v]).join(', ')})`)).join(', ');
  return [
    `def kodstig_regel(${vars.join(', ')}):`,
    `    return (${String(expr).trim()})`,
    `for kodstig_fall in [${list}]:`,
    `    kodstig_svar = kodstig_regel(${vars.length === 1 ? 'kodstig_fall' : '*kodstig_fall'})`,
    '    print(type(kodstig_svar).__name__, kodstig_svar)',
  ].join('\n');
}

const fmt = (task, input) => ruleVars(task).map((v) => `${v} = ${input[v]}`).join(', ');

/** Hur uttrycket blev sant eller falskt för ett fall, till exempel "3 > 3 → False". */
export function explainCase(task, expr, input) {
  const vars = ruleVars(task);
  const text = String(expr).trim();
  let out = '';
  TOKEN.lastIndex = 0;
  for (let m; (m = TOKEN.exec(text));) out += vars.includes(m[0]) ? String(input[m[0]]) : m[0];
  return out;
}

/**
 * Kör villkoret för alla fall (eller bara `only`) och jämför med målet.
 * @param {object} task  en uppgift ur rule-tasks.json
 * @param {string} expr  elevens villkor
 * @param {(code:string)=>Promise<{output:string,error?:object}>|{output:string,error?:object}} run  kör Python
 * @returns {Promise<{ok:boolean, kind:string, message?:string, cases:Array, mismatches:number, first?:object, domain:string}>}
 */
export async function checkRule(task, expr, run, { only = null, lang = 'python' } = {}) {
  const domain = domainText(task);
  const lint = lang === 'python' ? lintRule(task, expr) : lintClike(task, expr, lang);
  if (!lint.ok) return { ok: false, kind: lint.kind, message: lint.message, cases: [], mismatches: 0, domain };
  const all = domainCases(task);
  const cases = only ? all.filter((c) => only.some((o) => keyOf(task, o) === keyOf(task, c))) : all;
  // C# och JavaScript har redan skrivits om till ett likvärdigt Python-uttryck.
  const res = await run(ruleProgram(task, lang === 'python' ? expr : lint.py, cases));
  const LN = { python: 'Python', csharp: 'C#', js: 'JavaScript' }[lang];
  if (res.error) {
    const e = res.error;
    const msg = e.kind === 'SyntaxError' || e.phase === 'compile'
      ? `${LN} förstår inte villkoret än. Kontrollera att varje jämförelse har ett värde på båda sidor.`
      : `Villkoret gav ett fel när det kördes: ${e.message}`;
    return { ok: false, kind: 'error', message: msg, error: e, cases: [], mismatches: 0, domain };
  }
  const lines = String(res.output || '').split('\n').filter(Boolean);
  const want = expectedMap(task);
  const out = cases.map((input, i) => {
    const [type, ...rest] = (lines[i] || '').split(' ');
    const value = rest.join(' ');
    const expected = want.get(keyOf(task, input));
    const got = type === 'bool' ? value === 'True' : null;
    return { input, expected, got, type, raw: value, ok: type === 'bool' && got === expected, shown: explainCase(task, expr, input) };
  });
  const notBool = out.find((c) => c.type !== 'bool');
  if (notBool) {
    const tf = lang === 'python' ? 'True eller False' : 'true eller false';
    const raw = lang === 'python' ? notBool.raw : String(notBool.raw).replace(/^True$/, 'true').replace(/^False$/, 'false');
    return { ok: false, kind: 'notbool', message: `Villkoret ska bli ${tf}. Med ${fmt(task, notBool.input)} blev det ${raw || 'inget'}. Har du glömt en jämförelse som > eller ==?`, cases: out, mismatches: out.length, domain };
  }
  const bad = out.filter((c) => !c.ok);
  return { ok: bad.length === 0, kind: bad.length ? 'mismatch' : 'pass', cases: out, mismatches: bad.length, first: bad[0], domain };
}

/** "antal från 0 till 8" eller "gaster från 1 till 8 och platser från 0 till 8". */
export function domainText(task) {
  if (!task.integerDomain) return `alla ${task.tests.length} ${task.domainNoun || 'fall'}`;
  return ruleVars(task).map((v) => `${v} från ${task.integerDomain[v][0]} till ${task.integerDomain[v][1]}`).join(' och ');
}

/** Antal fall i domänen. */
export const domainSize = (task) => domainCases(task).length;
