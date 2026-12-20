// SQL-motorn: riktig SQLite (sql.js, WebAssembly) som körs i webbläsaren.
// Varje körning får en ny databas i minnet med övningens tabeller, så inget
// sparas och inget skickas någonstans. Här finns körning, jämförelse och rättning;
// själva laddningen av SQLite sköts av den som anropar (worker eller test).

export const MAX_ROWS = 200;

// SQLites felmeddelanden på svenska, med en ledtråd om vad man brukar ha missat.
const ERRORS = [
  [/^near "(.*)": syntax error$/, (m) => ({ kind: 'Syntaxfel', message: `SQL förstår inte "${m[1]}". Kolla stavningen och att kommatecken och parenteser stämmer.` })],
  [/^incomplete input$/, () => ({ kind: 'Syntaxfel', message: 'Frågan tar slut för tidigt. Saknas en parentes eller ett citattecken?' })],
  [/^no such table: (.*)$/, (m) => ({ kind: 'Okänd tabell', message: `Det finns ingen tabell som heter ${m[1]}. Titta i listan över tabeller.` })],
  [/^no such column: (.*)$/, (m) => ({ kind: 'Okänd kolumn', message: `Det finns ingen kolumn som heter ${m[1]}. Text ska stå inom 'enkla citattecken'.` })],
  [/^ambiguous column name: (.*)$/, (m) => ({ kind: 'Otydlig kolumn', message: `Kolumnen ${m[1]} finns i flera tabeller. Skriv tabellens namn framför, till exempel tabell.${m[1]}.` })],
  [/^misuse of aggregate/, () => ({ kind: 'Fel med räknefunktion', message: 'COUNT, SUM och AVG kan inte stå i WHERE. Använd HAVING efter GROUP BY i stället.' })],
  [/^UNIQUE constraint failed: (.*)$/, (m) => ({ kind: 'Dubblett', message: `Värdet i ${m[1]} finns redan, och kolumnen får bara ha unika värden.` })],
  [/^NOT NULL constraint failed: (.*)$/, (m) => ({ kind: 'Värde saknas', message: `${m[1]} måste ha ett värde.` })],
  [/^table (.*) already exists$/, (m) => ({ kind: 'Finns redan', message: `Tabellen ${m[1]} finns redan.` })],
  [/^(\d+) values for (\d+) columns$/, (m) => ({ kind: 'Fel antal värden', message: `Du gav ${m[1]} värden men tabellen har ${m[2]} kolumner.` })],
  [/^table (.*) has (\d+) columns but (\d+) values were supplied$/, (m) => ({ kind: 'Fel antal värden', message: `Tabellen ${m[1]} har ${m[2]} kolumner, men du gav ${m[3]} värden.` })],
];

export function sqlError(e) {
  const raw = String(e && e.message ? e.message : e);
  for (const [re, make] of ERRORS) {
    const m = raw.match(re);
    if (m) return { ...make(m), line: null, raw };
  }
  return { kind: 'SQL-fel', message: raw, line: null, raw };
}

/**
 * Kör setup (tabeller och data) och sedan koden. Resultatet är den sista satsen
 * som gav rader. Om check finns körs den efteråt, för att se hur tabellerna ser ut
 * (för INSERT, UPDATE och DELETE).
 */
export function execSql(SQL, { setup = '', code = '', check = '' } = {}) {
  const db = new SQL.Database();
  try {
    if (setup) db.exec(setup);
    let res;
    try { res = db.exec(code); } catch (e) { return { error: sqlError(e), columns: [], rows: [], changes: 0 }; }
    const changes = db.getRowsModified();
    let last = res.length ? res[res.length - 1] : null;
    if (check) {
      const c = db.exec(check);
      last = c.length ? c[c.length - 1] : { columns: [], values: [] };
    }
    const rows = last ? last.values : [];
    return { columns: last ? last.columns : [], rows: rows.slice(0, MAX_ROWS), total: rows.length, changes, error: null };
  } finally {
    db.close();
  }
}

/** Tabellerna i en setup, med kolumner och några rader, för att visa eleven. */
export function describeTables(SQL, setup) {
  const db = new SQL.Database();
  try {
    db.exec(setup);
    const names = db.exec("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY rowid");
    return (names[0]?.values || []).map(([name]) => {
      const r = db.exec(`SELECT * FROM "${name}"`)[0];
      const info = db.exec(`PRAGMA table_info("${name}")`)[0];
      return { name, columns: info ? info.values.map((v) => v[1]) : [], rows: r ? r.values : [] };
    });
  } finally {
    db.close();
  }
}

const cellKey = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(Math.round(v * 1e6) / 1e6) : String(v));
const rowKey = (r) => r.map(cellKey).join('\u0001');

/** Är ordningen viktig? Bara om facit sorterar med ORDER BY. */
export const isOrdered = (sql) => /\border\s+by\b/i.test(sql || '');

/**
 * Jämför elevens resultat med facit. Kolumnnamn spelar ingen roll (AS är valfritt),
 * men antal kolumner, värdena och (om facit sorterar) ordningen måste stämma.
 */
export function compareResults(got, want, { ordered = false } = {}) {
  if (got.columns.length !== want.columns.length) {
    return { ok: false, reason: 'columns', detail: `Resultatet har ${got.columns.length} ${got.columns.length === 1 ? 'kolumn' : 'kolumner'}, men det ska vara ${want.columns.length}.` };
  }
  const g = got.rows.map(rowKey), w = want.rows.map(rowKey);
  if (g.length !== w.length) {
    return { ok: false, reason: 'count', detail: `Du fick ${g.length} ${g.length === 1 ? 'rad' : 'rader'}, men det ska bli ${w.length}.` };
  }
  const sortedEq = [...g].sort().join('\n') === [...w].sort().join('\n');
  if (!sortedEq) return { ok: false, reason: 'values', detail: 'Raderna har inte rätt värden än. Jämför ditt resultat med uppgiften.' };
  if (ordered && g.join('\n') !== w.join('\n')) return { ok: false, reason: 'order', detail: 'Rätt rader, men i fel ordning. Titta på ORDER BY.' };
  return { ok: true };
}

/** Rättar en SQL-övning. runner(setup, code, check) ger samma svar som execSql. */
export async function gradeSql(ex, code, runner) {
  if (!String(code).trim()) return { ok: false, title: 'Skriv en fråga först.', detail: ex.hint };
  for (const r of ex.require || []) {
    if (!r.re.test(code)) return { ok: false, title: 'Nästan.', detail: r.msg };
  }
  const got = await runner(ex.setup, code, ex.check);
  if (got.error) return { ok: false, title: 'Frågan gick inte att köra.', error: got.error, run: got, detail: ex.hint };
  const want = await runner(ex.setup, ex.solution, ex.check);
  if (want.error) return { ok: false, title: 'Övningen har ett fel.', detail: want.error.message, run: got };
  const cmp = compareResults(got, want, { ordered: ex.ordered ?? isOrdered(ex.check || ex.solution) });
  if (cmp.ok) return { ok: true, title: 'Rätt!', detail: ex.explain, run: got };
  return { ok: false, title: 'Inte riktigt än.', detail: `${cmp.detail}${ex.hint ? ` ${ex.hint}` : ''}`, run: got, want };
}
