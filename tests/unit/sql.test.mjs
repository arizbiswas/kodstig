import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { LESSONS } from '../../src/content/full.js';
import { execSql, describeTables, compareResults, gradeSql, sqlError, isOrdered } from '../../src/engine/sql.js';
import { grade, fillCode } from '../../src/engine/grade.js';
import { DJUR } from '../../src/content/sql-data.js';

const require = createRequire(import.meta.url);
const SQL = await require('sql.js/dist/sql-wasm.js')();
const runner = async (setup, code, check) => execSql(SQL, { setup, code, check });

test('SQL-motorn: kör frågor mot en ny databas varje gång', () => {
  const r = execSql(SQL, { setup: DJUR, code: "SELECT namn FROM djur WHERE art = 'katt' ORDER BY namn;" });
  assert.deepEqual(r.columns, ['namn']);
  assert.deepEqual(r.rows, [['Luna'], ['Morris'], ['Sixten']]);
  // Ändringar sparas inte till nästa körning.
  execSql(SQL, { setup: DJUR, code: 'DELETE FROM djur;' });
  assert.equal(execSql(SQL, { setup: DJUR, code: 'SELECT COUNT(*) FROM djur;' }).rows[0][0], 8);
  const ch = execSql(SQL, { setup: DJUR, code: 'UPDATE djur SET alder = 0 WHERE id = 1;', check: 'SELECT alder FROM djur WHERE id = 1' });
  assert.equal(ch.rows[0][0], 0);
  assert.equal(ch.changes, 1);
  const t = describeTables(SQL, DJUR);
  assert.equal(t[0].name, 'djur');
  assert.deepEqual(t[0].columns, ['id', 'namn', 'art', 'alder', 'vikt']);
  assert.equal(t[0].rows.length, 8);
});

test('SQL-fel blir svenska förklaringar', () => {
  assert.equal(execSql(SQL, { setup: DJUR, code: 'SELEC * FROM djur' }).error.kind, 'Syntaxfel');
  assert.match(execSql(SQL, { setup: DJUR, code: 'SELECT * FROM katter' }).error.message, /ingen tabell som heter katter/);
  assert.match(execSql(SQL, { setup: DJUR, code: 'SELECT * FROM djur WHERE art = katt' }).error.message, /citattecken/);
  assert.match(execSql(SQL, { setup: DJUR, code: 'SELECT art FROM djur WHERE COUNT(*) > 1 GROUP BY art' }).error.message, /HAVING/);
  assert.equal(sqlError(new Error('något helt annat')).kind, 'SQL-fel');
});

test('jämförelsen: kolumnnamn spelar ingen roll, ordning bara med ORDER BY', () => {
  const a = { columns: ['x'], rows: [[1], [2]] };
  assert.ok(compareResults({ columns: ['y'], rows: [[2], [1]] }, a).ok);
  assert.equal(compareResults({ columns: ['y'], rows: [[2], [1]] }, a, { ordered: true }).reason, 'order');
  assert.equal(compareResults({ columns: ['x', 'z'], rows: [[1, 1]] }, a).reason, 'columns');
  assert.equal(compareResults({ columns: ['x'], rows: [[1]] }, a).reason, 'count');
  assert.equal(compareResults({ columns: ['x'], rows: [[1], [3]] }, a).reason, 'values');
  assert.ok(compareResults({ columns: ['x'], rows: [[1 / 3]] }, { columns: ['x'], rows: [[0.3333333333]] }).ok, 'decimaler avrundas');
  assert.ok(isOrdered('SELECT * FROM t ORDER  BY x') && !isOrdered('SELECT * FROM t'));
});

test('rättningen: fel kolumner, fel rader och tomt svar ger tydliga besked', async () => {
  const ex = { type: 'sql', setup: DJUR, solution: "SELECT namn FROM djur WHERE art = 'katt';", hint: 'Tips.' };
  assert.ok((await grade(ex, "select NAMN from djur where art='katt'", { sqlRunner: runner })).ok);
  assert.match((await grade(ex, 'SELECT namn FROM djur', { sqlRunner: runner })).detail, /8 rader, men det ska bli 3/);
  assert.match((await grade(ex, "SELECT namn, art FROM djur WHERE art = 'katt'", { sqlRunner: runner })).detail, /2 kolumner/);
  assert.equal((await grade(ex, '  ', { sqlRunner: runner })).title, 'Skriv en fråga först.');
  assert.ok((await gradeSql(ex, 'SELECT * FROM finnsinte', runner)).error);
});

const sqlLessons = LESSONS.filter((l) => l.trackId === 'sql');

test('SQL-spåret: 4 kapitel, minst fem övningar per lektion och ett miniprojekt per kapitel', () => {
  assert.ok(sqlLessons.length >= 18);
  for (const ch of new Set(sqlLessons.map((l) => l.chapterId))) assert.ok(sqlLessons.some((l) => l.chapterId === ch && l.tier === 5), `${ch} saknar miniprojekt`);
  for (const l of sqlLessons) {
    assert.ok(l.exercises.length >= (l.tier === 5 ? 3 : 5), `${l.id}: för få övningar`);
    assert.ok(l.exercises.some((e) => e.type === 'sql'), `${l.id}: ingen SQL att skriva`);
  }
});

test('SQL-spåret: exempel, luckor, pussel och lösningar fungerar i riktig SQLite', async () => {
  for (const l of sqlLessons) {
    const ex0 = execSql(SQL, { setup: l.setup || '', code: l.example });
    assert.equal(ex0.error, null, `${l.id}: exemplet ger fel ${ex0.error && ex0.error.message}`);
    for (const [i, ex] of l.exercises.entries()) {
      const tag = `${l.id}#${i}`;
      if (ex.type === 'sql') {
        const ok = await gradeSql(ex, ex.solution, runner);
        assert.ok(ok.ok, `${tag}: lösningen godkänns inte: ${ok.title} ${ok.detail || ''} ${ok.error?.message || ''}`);
        assert.ok(ok.run.columns.length > 0, `${tag}: lösningen ger ingen tabell att visa`);
        assert.ok(!(await gradeSql(ex, ex.starter || '', runner)).ok, `${tag}: startkoden godkänns direkt`);
        assert.ok(ex.explain && ex.hint, `${tag}: explain och hint saknas`);
      }
      if (ex.type === 'fill') for (const [bi, acc] of ex.answers.entries()) for (const a of acc) {
        const answers = ex.answers.map((x, k) => (k === bi ? a : x[0]));
        const r = execSql(SQL, { setup: l.setup || '', code: fillCode(ex.code, answers) });
        assert.equal(r.error, null, `${tag}: luckan "${a}" ger fel ${r.error && r.error.message}`);
      }
      if (ex.type === 'order') {
        const r = execSql(SQL, { setup: l.setup || '', code: ex.lines.join('\n') });
        assert.equal(r.error, null, `${tag}: pusslet ger fel ${r.error && r.error.message}`);
      }
    }
  }
});
