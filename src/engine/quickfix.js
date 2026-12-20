// Småfel: korta, direkta besked om de vanligaste missarna, så att eleven inte
// behöver läsa ett långt felmeddelande för att se att det bara var ett stort P.
// Allt här är regler utan AI. Returnerar en mening, eller null om inget småfel hittas.

const PY_NAMES = ['print', 'input', 'len', 'range', 'int', 'str', 'float', 'list', 'dict', 'True', 'False', 'None', 'while', 'for', 'def', 'return', 'elif', 'else', 'import', 'random', 'append', 'sum', 'max', 'min', 'round', 'abs', 'sorted', 'enumerate'];
const CS_NAMES = ['Console', 'WriteLine', 'Write', 'ReadLine', 'Math', 'string', 'int', 'double', 'bool', 'true', 'false', 'var', 'List', 'Dictionary', 'Random', 'Length', 'Count', 'Add', 'Parse', 'ToString'];

const code = (s) => `\`${s}\``;

// Avstånd mellan två ord (Damerau-Levenshtein: ett bytt, saknat, extra eller
// omkastat tecken räknas som ett fel).
export function editDistance(a, b, max = 2) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return Math.min(d[a.length][b.length], max + 1);
}

/** Ett namn i koden som eleven troligen menade, eller null. */
export function didYouMean(name, lang, src = '') {
  if (!name) return null;
  const known = new Set([...(lang === 'csharp' ? CS_NAMES : PY_NAMES), ...(src.match(/[A-Za-zÅÄÖåäö_][\wÅÄÖåäö]*/g) || [])]);
  known.delete(name);
  const lower = name.toLowerCase();
  for (const k of known) if (k.toLowerCase() === lower) return k;
  if (name.length < 4) return null;
  let best = null, bestD = 2;
  for (const k of known) {
    if (k.length < 3) continue;
    const d = editDistance(name, k, 1);
    if (d < bestD) { best = k; bestD = d; }
  }
  return best;
}

function fromError(lang, src, error) {
  const hint = error.hint;
  const at = error.line ? ` på rad ${error.line}` : '';
  if (hint === 'name' || hint === 'member-case' || hint === 'missing-function') {
    const m = /'([^']+)'/.exec(error.message) || /Funktionen (\w+)\(\)/.exec(error.message);
    const guess = m && didYouMean(m[1], lang, src);
    // print(Hej): ett okänt ord direkt i print är oftast text som saknar citattecken.
    if (!guess && m && hint === 'name' && new RegExp(`(print|WriteLine|Write)\\(\\s*${m[1]}\\s*\\)`).test(src)) {
      return `Om ${code(m[1])} ska vara text behöver det citattecken${at}: ${code(lang === 'csharp' ? `Console.WriteLine("${m[1]}")` : `print("${m[1]}")`)}.`;
    }
    if (guess) {
      const caseOnly = guess.toLowerCase() === m[1].toLowerCase();
      return `Menade du ${code(guess)}${at}? ${caseOnly ? `${lang === 'csharp' ? 'C#' : 'Python'} skiljer på stora och små bokstäver.` : 'Det ser ut som en liten felstavning.'}`;
    }
    return null;
  }
  if (hint === 'missing-colon') return `Det saknas ett kolon (:) i slutet av raden${at}.`;
  if (hint === 'missing-semicolon') return `Det saknas ett semikolon (;) i slutet av raden${at}.`;
  if (hint === 'assign-in-condition') return `I ett villkor jämför man med ${code('==')}. Ett ensamt ${code('=')} ger en variabel ett värde.`;
  if (hint === 'smart-quotes') return `Byt de krokiga citattecknen${at} mot raka ${code('"')} från tangentbordet.`;
  if (hint === 'unclosed-string') return `En text${at} saknar sitt slutcitattecken.`;
  if (hint === 'missing-quotes') return `Text ska stå inom citattecken${at}.`;
  if (hint === 'parens') return `En parentes${at} saknar sin partner. Räkna ( och ).`;
  if (hint === 'str-plus-num') return `Text och tal går inte att lägga ihop direkt. Gör om talet med ${code('str()')} eller använd en f-sträng.`;
  return null;
}

const squashSpace = (s) => s.replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n+/g, '\n').trim();
const noPunct = (s) => s.replace(/[.,!?:;]/g, '');

/** Jämför förväntad och faktisk utskrift och säger om det bara är en liten skillnad. */
export function outputNearMiss(expected, got) {
  if (typeof expected !== 'string' || typeof got !== 'string' || expected === got || !got.trim()) return null;
  if (expected.toLowerCase() === got.toLowerCase()) return 'Nästan! Bara stora och små bokstäver skiljer i utskriften.';
  if (squashSpace(expected) === squashSpace(got)) return 'Nästan! Det skiljer bara på mellanslag eller tomma rader i utskriften.';
  if (squashSpace(expected).toLowerCase() === squashSpace(got).toLowerCase()) return 'Nästan! Bara stora och små bokstäver och mellanslag skiljer i utskriften.';
  if (noPunct(squashSpace(expected)) === noPunct(squashSpace(got))) return 'Nästan! Bara ett skiljetecken (punkt, komma, utropstecken) skiljer i utskriften.';
  const e = expected.trim().split('\n'), g = got.trim().split('\n');
  if (g.length === e.length + 1 && e.every((l, i) => l === g[i])) return 'Nästan! Din kod skriver ut en rad för mycket på slutet.';
  if (e.length === g.length + 1 && g.every((l, i) => l === e[i])) return 'Nästan! Den sista raden saknas i utskriften.';
  return null;
}

/** Småfelet för ett rättningsresultat, eller null. */
export function quickFix(lang, src, res) {
  if (!res || res.ok) return null;
  if (res.error) return fromError(lang, src || '', res.error);
  const f = (res.tests || []).find((t) => !t.ok && t.kind === 'output');
  return f ? outputNearMiss(f.expected, f.got) : null;
}
