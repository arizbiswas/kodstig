// Git-uppdrag (Masterplan V3, uppdrag i fler spår): en rad i .gitignore testas mot
// alla filer i ett litet projekt. Samma idé som villkoren: hitta filen som
// avslöjar felet, laga mönstret, och alla mönster som ger rätt filer godkänns.
//
// Matchningen följer git-reglerna för en enda rad (utan !):
//  - Ett mönster utan / (förutom i slutet) gäller på alla nivåer: `*.log` träffar
//    både app.log och server/app.log.
//  - Ett / i början eller i mitten låser mönstret till projektets rot: `/build/`
//    och `tmp/*.txt` gäller bara från roten.
//  - Ett / i slutet betyder att bara mappar träffas.
//  - * och ? går aldrig förbi ett /. ** kan gå över flera mappar.
// Ingenting körs med eval: mönstret görs om till ett reguljärt uttryck där alla
// andra tecken är vanliga bokstäver.

const ALLOWED = /^[A-Za-z0-9ÅÄÖåäö._\-*?/~]+$/;

/** Gör om ett git-mönster till { re, dirOnly }. */
export function compileIgnore(pattern) {
  let p = String(pattern).trim();
  const dirOnly = p.endsWith('/');
  if (dirOnly) p = p.replace(/\/+$/, '');
  const anchored = p.includes('/');
  p = p.replace(/^\//, '');
  let re = '';
  for (let i = 0; i < p.length; i++) {
    const c = p[i];
    if (c === '*' && p[i + 1] === '*') {
      const before = i === 0 || p[i - 1] === '/';
      const after = i + 2 === p.length || p[i + 2] === '/';
      if (before && after) {
        if (p[i + 2] === '/') { re += '(?:.*/)?'; i += 2; } else { re += '.*'; i += 1; }
        continue;
      }
      re += '[^/]*';
      i += 1;
      continue;
    }
    if (c === '*') re += '[^/]*';
    else if (c === '?') re += '[^/]';
    else re += c.replace(/[.+^${}()|[\]\\-]/g, '\\$&');
  }
  return { re: new RegExp(anchored ? `^${re}$` : `^(?:.*/)?${re}$`), dirOnly };
}

/** Ignorerar git filen `path` med mönstret? Mappar som filen ligger i räknas också. */
export function ignores(pattern, path) {
  const { re, dirOnly } = compileIgnore(pattern);
  const parts = String(path).split('/');
  for (let k = 1; k < parts.length; k++) if (re.test(parts.slice(0, k).join('/'))) return true;
  return !dirOnly && re.test(path);
}

/** Vänligt besked om något i raden inte hör hemma, annars { ok: true }. */
export function lintIgnore(text0) {
  const text = String(text0 ?? '').trim();
  if (!text) return { ok: false, kind: 'empty', message: 'Skriv ett mönster, till exempel *.log.' };
  if (/[\r\n]/.test(text)) return { ok: false, kind: 'lines', message: 'Skriv ett mönster på en enda rad. I det här uppdraget räcker en rad.' };
  if (text.length > 80) return { ok: false, kind: 'long', message: 'Mönstret är väldigt långt. Prova att skriva det kortare.' };
  if (text.startsWith('#')) return { ok: false, kind: 'comment', message: 'En rad som börjar med # är en kommentar, och git hoppar över den.' };
  if (text.startsWith('!')) return { ok: false, kind: 'bang', message: '! i början betyder "ignorera inte". Det behövs inte i det här uppdraget.' };
  if (text.includes('\\')) return { ok: false, kind: 'backslash', message: 'Git använder / mellan mappar, också på Windows.' };
  if (/\s/.test(text)) return { ok: false, kind: 'space', message: 'Filnamnen här har inga mellanslag, så mönstret behöver inga heller.' };
  if (!ALLOWED.test(text)) {
    const bad = [...text].find((c) => !ALLOWED.test(c));
    return { ok: false, kind: 'char', message: `Tecknet ${bad} behövs inte här. Använd bokstäver, punkt, *, ? och /.` };
  }
  if (/^\/+$/.test(text)) return { ok: false, kind: 'novar', message: 'Bara / säger inte vilka filer det gäller.' };
  return { ok: true };
}

/**
 * Testar mönstret mot alla filer i uppgiften (eller bara `only`). Samma svar som
 * checkRule i rule.js, så att uppdragsvyn kan använda båda.
 */
export function checkIgnore(task, pattern, { only = null } = {}) {
  const domain = `alla ${task.tests.length} filer i projektet`;
  const lint = lintIgnore(pattern);
  if (!lint.ok) return { ok: false, kind: lint.kind, message: lint.message, cases: [], mismatches: 0, domain };
  const p = String(pattern).trim();
  const tests = only ? task.tests.filter((t) => only.some((o) => o.fil === t.input.fil)) : task.tests;
  const cases = tests.map((t) => {
    const got = ignores(p, t.input.fil);
    return { input: t.input, expected: t.expected, got, type: 'bool', raw: String(got), ok: got === t.expected, shown: explainIgnore(p, t.input.fil, got) };
  });
  const bad = cases.filter((c) => !c.ok);
  return { ok: bad.length === 0, kind: bad.length ? 'mismatch' : 'pass', cases, mismatches: bad.length, first: bad[0], domain };
}

/** Varför mönstret träffade eller inte, som en mening. */
export function explainIgnore(pattern, path, got) {
  const { re, dirOnly } = compileIgnore(pattern);
  const parts = path.split('/');
  if (got) {
    for (let k = 1; k < parts.length; k++) {
      const dir = parts.slice(0, k).join('/');
      if (re.test(dir)) return `${pattern} passar mappen ${dir}/, och då ignoreras allt i den.`;
    }
    return `${pattern} passar ${path}.`;
  }
  const anchored = pattern.replace(/\/+$/, '').includes('/');
  return `${pattern} passar inte ${path}${dirOnly ? ' eller någon mapp som filen ligger i' : ''}${anchored ? ', räknat från projektets rot' : ''}.`;
}
