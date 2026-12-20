// Masterplan V3, etapp 1: regeluppgifterna rättas mot testfallsfilen
// (src/content/rule-tasks.json) i Kodstigs egen Python-tolk.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runPython } from '../../src/engine/python.js';
import { checkRule, lintRule, domainCases, expectedMap, explainCase, ruleVars } from '../../src/engine/rule.js';

const DATA = JSON.parse(readFileSync(new URL('../../src/content/rule-tasks.json', import.meta.url), 'utf8'));
const run = (code) => runPython(code);
const same = (a, b) => Object.keys(a).every((k) => a[k] === b[k]);

test('testfallsfilen: formatet och att varje fall i domänen har ett förväntat svar', () => {
  assert.equal(DATA.schemaVersion, 1);
  assert.equal(DATA.language, 'python');
  assert.equal(DATA.tasks.length, 7);
  let total = 0;
  for (const task of DATA.tasks) {
    const want = expectedMap(task);
    const cases = domainCases(task);
    assert.equal(cases.length, task.tests.length, `${task.id}: testerna täcker hela domänen`);
    for (const c of cases) assert.equal(typeof want.get(ruleVars(task).map((v) => c[v]).join(',')), 'boolean', `${task.id}: svar saknas`);
    total += task.tests.length;
  }
  assert.equal(total, 129);
});

for (const task of DATA.tasks) {
  test(`regel ${task.id}: alla godkända exempel klarar hela domänen`, async () => {
    for (const ex of task.acceptedExamples) {
      const r = await checkRule(task, ex, run);
      assert.equal(r.ok, true, `${task.id}: "${ex}" ska godkännas (${r.message || r.first?.shown})`);
      assert.equal(r.cases.length, task.tests.length);
    }
  });
  test(`regel ${task.id}: alla felaktiga exempel faller på sitt motexempel med rätt antal fel`, async () => {
    for (const rej of task.rejectedExamples) {
      const r = await checkRule(task, rej.example, run);
      assert.equal(r.ok, false, `${task.id}: "${rej.example}" ska underkännas`);
      assert.equal(r.kind, 'mismatch');
      assert.equal(r.mismatches, rej.mismatches, `${task.id}: "${rej.example}" antal fel`);
      assert.ok(same(rej.witness, r.first.input), `${task.id}: "${rej.example}" första motexemplet ska vara ${JSON.stringify(rej.witness)}, var ${JSON.stringify(r.first.input)}`);
      const w = r.cases.find((c) => same(rej.witness, c.input));
      assert.equal(w.ok, false);
    }
  });
}

test('regel: vänliga besked före körning, och inget annat än villkor körs', () => {
  const port = DATA.tasks.find((t) => t.id === 'port');
  const kind = (e) => lintRule(port, e).kind;
  assert.equal(kind(''), 'empty');
  assert.equal(kind('antal => 3'), 'flipped');
  assert.equal(kind('antal = 3'), 'assign');
  assert.equal(kind('Antal >= 3'), 'case');
  assert.equal(kind('antal >= 3 och antal < 9'), 'word');
  assert.equal(kind('print(antal)'), 'name');
  assert.equal(kind('__import__("os")'), 'name');
  assert.equal(kind('antal >= 3\nprint(1)'), 'lines');
  assert.equal(kind('antal >= 3; x'), 'char');
  assert.equal(kind('3 >= 2'), 'novar');
  assert.equal(kind('(antal >= 3'), 'paren');
  assert.equal(kind('antal >= 3'), undefined);
  assert.equal(lintRule(port, 'antal >= 3').ok, true);
});

test('regel: ett tal i stället för True/False förklaras', async () => {
  const port = DATA.tasks.find((t) => t.id === 'port');
  const r = await checkRule(port, 'antal - 3', run);
  assert.equal(r.ok, false);
  assert.equal(r.kind, 'notbool');
  assert.match(r.message, /True eller False/);
});

test('regel: bara utvalda fall, och hur jämförelsen blev', async () => {
  const port = DATA.tasks.find((t) => t.id === 'port');
  const r = await checkRule(port, 'antal > 3', run, { only: [{ antal: 3 }] });
  assert.equal(r.cases.length, 1);
  assert.equal(r.cases[0].got, false);
  assert.equal(r.cases[0].expected, true);
  assert.equal(r.cases[0].shown, '3 > 3');
  const bok = DATA.tasks.find((t) => t.id === 'bokning');
  assert.equal(explainCase(bok, 'gaster <= platser', { gaster: 4, platser: 3 }), '4 <= 3');
});
