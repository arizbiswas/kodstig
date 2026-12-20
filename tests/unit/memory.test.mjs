import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyProfile, completeLesson, merge } from '../../src/state/model.js';
import { LESSON_BY_ID, loadAllTracks } from '../../src/content/index.js';
import { recall, recordConcepts, recordAnswer, recordSkill, expected, difficulty, knowledgeMap, fadingConcepts, levelChapter, weakestExercise, H_MAX } from '../../src/state/memory.js';
import { sessionFor, sessionTracks, scheduleLesson, fadingLessons } from '../../src/state/review.js';
import { conceptsIn, conceptsOf } from '../../src/content/concepts.js';
import { makeVariant, variantCode } from '../../src/engine/variants.js';
import { runPython } from '../../src/engine/python.js';

await loadAllTracks();

test('begrepp känns igen i koden', () => {
  assert.deepEqual(conceptsIn('for i in range(3):\n    print(i)', 'python').sort(), ['for', 'print']);
  assert.ok(conceptsIn('static int Dubbla(int x)\n{\n    return x * 2;\n}', 'csharp').includes('function'));
  assert.ok(conceptsIn('static bool KanÅka(int l) { return l > 1; }', 'csharp').includes('return'));
  assert.deepEqual(conceptsIn('# for i in x', 'python'), [], 'kommentarer räknas inte');
  assert.ok(conceptsIn('<style>.kort { display: flex; }</style>', 'web').includes('flex'));
});

test('minneskurvan: rätt dubblar halveringstiden, fel halverar den', () => {
  const p = emptyProfile();
  recordConcepts(p, ['for'], true, '2026-12-01');
  assert.equal(p.memory.for.h, 2);
  recordConcepts(p, ['for'], true, '2026-12-02');
  assert.equal(p.memory.for.h, 4);
  assert.equal(recall(p.memory.for, '2026-12-06'), 0.5, 'efter h dagar är det hälften');
  recordConcepts(p, ['for'], false, '2026-12-06');
  assert.equal(p.memory.for.h, 2);
  for (let i = 0; i < 20; i++) recordConcepts(p, ['for'], true, '2026-12-07');
  assert.equal(p.memory.for.h, H_MAX);
  assert.equal(recall(undefined), 0);
  assert.deepEqual(fadingConcepts(p, '2027-12-01'), ['for']);
});

test('nivån per spår: rätt mot svårt höjer mer än rätt mot lätt', () => {
  const a = emptyProfile(), b = emptyProfile();
  recordSkill(a, 'python', 3, true);
  recordSkill(b, 'python', 0, true);
  assert.ok(a.skill.python.r > b.skill.python.r);
  recordSkill(b, 'python', 0, false);
  assert.ok(b.skill.python.r < 0.3);
  assert.equal(expected(0, 0), 0.5);
  const l = LESSON_BY_ID.get('py-for');
  assert.ok(difficulty(l, { type: 'code' }) > difficulty(l, { type: 'choice' }));
  assert.equal(levelChapter(a, 'python'), null, 'för få svar för en skattning');
  for (let i = 0; i < 6; i++) recordSkill(a, 'python', 4, true);
  assert.ok(levelChapter(a, 'python').index >= 1);
});

test('ett svar uppdaterar minne och nivå, och synkas mellan enheter', () => {
  const l = LESSON_BY_ID.get('py-for');
  const ex = l.exercises.find((e) => e.type === 'code');
  const p = emptyProfile();
  recordAnswer(p, l, ex, true, '2026-12-10', 5);
  assert.ok(p.memory.for && p.skill.python.n === 1);
  const q = emptyProfile();
  recordAnswer(q, l, ex, false, '2026-12-11', 9);
  const m = merge(p, q);
  assert.equal(m.memory.for.last, '2026-12-11', 'nyast vinner');
  assert.equal(m.skill.python.n, 1);
});

test('kunskapskartan och repetitionen följer minnet', () => {
  const p = emptyProfile();
  completeLesson(p, 'py-print', '2026-11-01T10:00:00Z');
  completeLesson(p, 'py-var', '2026-11-01T10:00:00Z');
  scheduleLesson(p, 'py-print', [], '2026-11-01');
  scheduleLesson(p, 'py-var', [], '2026-11-01');
  // Schemat säger att inget är dags förrän om länge ...
  p.review['py-print'].due = '2027-06-01';
  p.review['py-var'].due = '2027-06-01';
  // ... men variabler håller på att glömmas.
  p.memory = { variable: { h: 1, last: '2026-11-01', n: 1, ts: 1 }, print: { h: 180, last: '2026-12-01', n: 5, ts: 1 } };
  const day = '2026-12-01';
  const map = knowledgeMap(p, 'python', day);
  assert.equal(map.find((c) => c.id === 'variable').status, 'fading');
  assert.equal(map.find((c) => c.id === 'print').status, 'solid');
  assert.equal(map.find((c) => c.id === 'for').status, 'new');
  assert.ok(fadingLessons(p, day).includes('py-var'));
  const s = sessionFor(p, day);
  assert.ok(s.length >= 1 && s.every((x) => x.fading));
  assert.deepEqual(sessionTracks(p, day), ['python']);
  const l = LESSON_BY_ID.get('py-var');
  const w = weakestExercise(p, l, l.exercises.map((_, i) => i), day);
  assert.ok(conceptsOf(l.exercises[w.i], 'python').includes('variable'));
});

test('varianter: andra tal, och facit räknas fram av motorn', async () => {
  assert.equal(variantCode('while n < 20:\n    n = n * 2', [{ find: '2', options: ['2', '3'] }], [1]), 'while n < 20:\n    n = n * 3', '20 ändras inte när 2 byts');
  const run = async (lang, code) => runPython(code);
  const tr = LESSON_BY_ID.get('py-while').exercises.find((e) => e.type === 'trace');
  const v = await makeVariant(tr, 'python', { pick: [1], run });
  assert.deepEqual(v.rows.map((r) => r[0]), ['2', '4', '8', '16', '32', '64']);
  assert.equal(await makeVariant(tr, 'python', { pick: [0], run }), null, 'första värdet är originalet');
  const ch = LESSON_BY_ID.get('py-math').exercises.find((e) => e.mutants);
  const c = await makeVariant(ch, 'python', { pick: [1], run });
  assert.equal(c.options[c.answer], '4 1');
  assert.equal(new Set(c.options).size, c.options.length);
});
