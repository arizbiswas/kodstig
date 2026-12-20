// Villkor i C# och JavaScript för uppdragen (Masterplan V3, uppdrag i fler spår).
//
// Villkoret tolkas av en liten parser som bara känner till det som hör hemma i
// ett villkor: uppgiftens variabler, heltal, jämförelser, + - * %, parenteser,
// && || ! och true/false. Ingenting körs med eval. Parsern skriver om villkoret
// till ett likvärdigt Python-uttryck som körs i Kodstigs egen Python-tolk.
//
// Skillnaderna mot Python tas med på riktigt:
//  - C#: två jämförelser i rad (3 < nummer <= 8) går inte att kompilera.
//  - JavaScript: 3 <= nummer <= 8 körs, men vänster sida blir true eller false
//    först, och sedan jämförs det med 8. Därför blir det nästan alltid sant.
//  - Båda: ett villkor måste bli true eller false. I C# är `antal && 3` ett fel.
import { ruleVars } from './rule.js';

const NAME = { csharp: 'C#', js: 'JavaScript' };
const TOKEN = /\s+|\d+|[A-Za-zÅÄÖåäö_][A-Za-zÅÄÖåäö_0-9]*|===|!==|==|!=|<=|>=|=>|=<|&&|\|\||[<>=+\-*%()!&|,/]|./gy;
const REL = new Set(['<', '>', '<=', '>=']);
const EQ = new Set(['==', '!=', '===', '!==']);
const PY_WORDS = { and: '&&', or: '||', not: '!', True: 'true', False: 'false', och: '&&', eller: '||', inte: '!', sant: 'true', falskt: 'false' };

class RuleError extends Error {
  constructor(kind, message) { super(message); this.kind = kind; }
}

function tokens(text) {
  const out = [];
  TOKEN.lastIndex = 0;
  for (let m; (m = TOKEN.exec(text));) if (!/^\s+$/.test(m[0])) out.push(m[0]);
  return out;
}

/**
 * Kontrollerar och skriver om ett villkor. Ger { ok: true, py } eller
 * { ok: false, kind, message } med ett vänligt besked på svenska.
 */
export function lintClike(task, expr, lang) {
  const text = String(expr ?? '').trim();
  const vars = ruleVars(task);
  const names = vars.join(' och ');
  const L = NAME[lang];
  const eq = lang === 'js' ? '===' : '==';
  if (!text) return { ok: false, kind: 'empty', message: `Skriv ett villkor med ${names}, till exempel ${vars[0]} > 0.` };
  if (/[\r\n]/.test(text)) return { ok: false, kind: 'lines', message: 'Ett villkor står på en enda rad.' };
  if (text.length > 120) return { ok: false, kind: 'long', message: 'Villkoret är väldigt långt. Prova att skriva det kortare.' };
  if (/[”“„″"']/.test(text)) return { ok: false, kind: 'quote', message: 'I ett villkor med tal behövs inga citattecken alls.' };
  if (/;\s*$/.test(text)) return { ok: false, kind: 'semicolon', message: `Semikolon kommer efter en sats, inte i villkoret. Ta bort ; i slutet.` };
  const toks = tokens(text);
  let pos = 0;
  let sawVar = false;
  const peek = () => toks[pos];
  const take = () => toks[pos++];

  function throw0(kind, message) { throw new RuleError(kind, message); }
  // Ord och tecken som inte hör hemma ger ett besked innan något tolkas.
  const scan = () => {
    for (const t of toks) {
      if (t === '=>' || t === '=<') throw0('flipped', `I ${L} står likhetstecknet sist: skriv ${t === '=>' ? '>=' : '<='} i stället för ${t}.`);
      if (t === '=') throw0('assign', `Ett ensamt = betyder "lägg in ett värde". För att jämföra skriver du ${eq}.`);
      if (t === '&' || t === '|') throw0('single', `Skriv ${t}${t} med två tecken. Ett ensamt ${t} betyder något annat i ${L}.`);
      if (t === '/') throw0('char', 'Division behövs inte i de här villkoren. Använd jämförelser som < och >=.');
      if (t === ',') throw0('comma', 'Ett villkor har inget kommatecken. Skriv bara jämförelsen.');
      if (/^[A-Za-zÅÄÖåäö_]/.test(t) && !vars.includes(t) && t !== 'true' && t !== 'false') {
        if (PY_WORDS[t]) throw0('word', `${L} använder tecken i stället för ord här. Skriv ${PY_WORDS[t]} i stället för ${t}.`);
        const close = vars.find((v) => v.toLowerCase() === t.toLowerCase());
        if (close) throw0('case', `Variabeln heter ${close}, med exakt de bokstäverna. ${L} skiljer på stora och små bokstäver.`);
        if (/^(true|false)$/i.test(t)) throw0('case', `I ${L} skrivs ${t.toLowerCase()} med små bokstäver.`);
        throw0('name', `${L} känner inte till ${t} här. Villkoret kan använda ${names}, heltal och tecken som > och ${eq}.`);
      }
      if (!/^(\d+|[A-Za-zÅÄÖåäö_].*|===|!==|==|!=|<=|>=|&&|\|\||[<>+\-*%()!])$/.test(t)) throw0('char', `Tecknet ${t} hör inte hemma i ett villkor.`);
      if (lang === 'csharp' && (t === '===' || t === '!==')) throw0('triple', `${t} finns i JavaScript, men inte i C#. Skriv ${t === '===' ? '==' : '!='}.`);
    }
  };

  // Varje del blir { py, type } där type är 'int' eller 'bool'. C# kräver rätt
  // typ (annars går koden inte att kompilera). JavaScript gör om typerna själv.
  const cs = lang === 'csharp';
  const need = (x, type, what) => {
    if (cs && x.type !== type) {
      throw0('type', what === '!' ? `I C# fungerar ! bara på något som är true eller false, till exempel !(${vars[0]} > 8).`
        : type === 'bool'
        ? `I C# måste båda sidor av ${what} vara jämförelser som blir true eller false, till exempel ${vars[0]} > 0 ${what} ${vars[0]} < 9.`
        : `I C# går det inte att använda true eller false som ett tal med ${what}.`);
    }
  };
  // Grammatik: or := and ('||' and)* ; and := not ('&&' not)* ; not := '!' not | cmp
  // cmp := add (op add)* ; add := mul (('+'|'-') mul)* ; mul := un (('*'|'%') un)*
  // un := '-' un | atom ; atom := tal | variabel | true | false | '(' or ')'
  const logic = (sub, op, word) => () => {
    let a = sub();
    while (peek() === op) {
      take();
      const b = sub();
      need(a, 'bool', op); need(b, 'bool', op);
      // JavaScript: && och || ger tillbaka ett av värdena, precis som and/or i Python.
      a = { py: `(${a.py} ${word} ${b.py})`, type: a.type === 'bool' && b.type === 'bool' ? 'bool' : 'int' };
    }
    return a;
  };
  const not = () => {
    if (peek() !== '!') return cmp();
    take();
    const a = not();
    need(a, 'bool', '!');
    return { py: `(not ${a.py})`, type: 'bool' };
  };
  const and = logic(not, '&&', 'and');
  const or = logic(and, '||', 'or');
  // Som i C# och JavaScript binder < > <= >= hårdare än == och !=.
  // nummer > 3 == nummer < 9 betyder alltså (nummer > 3) == (nummer < 9).
  const rel = () => {
    let a = add();
    let n = 0;
    while (REL.has(peek())) {
      const op = take();
      const b = add();
      if (n > 0 && cs) throw0('chain', 'I C# går det inte att skriva två jämförelser i rad, som 3 < nummer <= 8. Dela upp det med &&: 3 < nummer && nummer <= 8.');
      need(a, 'int', op); need(b, 'int', op);
      // JavaScript: vänster sida är redan true/false, och räknas som 1 eller 0.
      const num = (x) => (x.type === 'bool' ? `int(${x.py})` : x.py);
      a = { py: `(${num(a)} ${op} ${num(b)})`, type: 'bool' };
      n++;
    }
    return a;
  };
  const cmp = () => {
    let a = rel();
    while (EQ.has(peek())) {
      const op = take();
      const b = rel();
      if (cs && a.type !== b.type) throw0('type', 'I C# går det inte att jämföra true eller false med ett tal. Jämför tal med tal.');
      const py = op === '===' || op === '==' ? '==' : '!=';
      if ((op === '===' || op === '!==') && a.type !== b.type) {
        // JavaScript: true === 1 är false, eftersom typerna skiljer sig.
        a = { py: op === '!==' ? 'True' : 'False', type: 'bool' };
      } else {
        // JavaScript: true == 1 är true, precis som True == 1 i Python.
        a = { py: `(${a.py} ${py} ${b.py})`, type: 'bool' };
      }
    }
    return a;
  };
  const arith = (sub, ops) => () => {
    let a = sub();
    while (ops.includes(peek())) {
      const op = take();
      const b = sub();
      need(a, 'int', op); need(b, 'int', op);
      a = { py: `(${a.type === 'bool' ? `int(${a.py})` : a.py} ${op} ${b.type === 'bool' ? `int(${b.py})` : b.py})`, type: 'int' };
    }
    return a;
  };
  const un = () => {
    if (peek() !== '-') return atom();
    take();
    const a = un();
    need(a, 'int', '-');
    return { py: `(-${a.type === 'bool' ? `int(${a.py})` : a.py})`, type: 'int' };
  };
  const mul = arith(un, ['*', '%']);
  const add = arith(mul, ['+', '-']);
  const atom = () => {
    const t = take();
    if (t === undefined) throw0('incomplete', 'Villkoret tar slut för tidigt. Kontrollera att varje jämförelse har ett värde på båda sidor.');
    if (/^\d+$/.test(t)) return { py: t, type: 'int' };
    if (vars.includes(t)) { sawVar = true; return { py: t, type: 'int' }; }
    if (t === 'true') return { py: 'True', type: 'bool' };
    if (t === 'false') return { py: 'False', type: 'bool' };
    if (t === '(') {
      const inner = or();
      if (take() !== ')') throw0('paren', 'Det saknas en ) i slutet.');
      return inner;
    }
    if (t === ')') throw0('paren', 'Det finns en ) för mycket, eller så saknas ett värde före den.');
    throw0('incomplete', `${L} väntar sig ett värde där det står ${t}. Kontrollera att varje jämförelse har ett värde på båda sidor.`);
  };

  try {
    scan();
    const res = or();
    const py = res.py;
    if (pos < toks.length) {
      const t = toks[pos];
      if (t === ')') throw0('paren', 'Det finns en ) för mycket.');
      throw0('incomplete', `Något saknas före ${t}. Kanske && eller || mellan två jämförelser?`);
    }
    if (!sawVar) throw0('novar', `Villkoret behöver använda ${names}. Annars blir svaret detsamma för alla värden.`);
    if (cs && res.type !== 'bool') throw0('notbool', `I C# måste villkoret bli true eller false. Har du glömt en jämförelse som > eller ==?`);
    return { ok: true, py };
  } catch (e) {
    if (e instanceof RuleError) return { ok: false, kind: e.kind, message: e.message };
    throw e;
  }
}
