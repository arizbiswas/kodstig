import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyProfile, completeLesson } from '../../src/state/model.js';
import { applyDemo, rememberDemo, pendingDemo, forgetDemo, DEMO_STEPS } from '../../src/state/demo.js';
import { LESSON_BY_ID, loadAllTracks } from '../../src/content/index.js';
import { xpOf } from '../../src/state/progression.js';
import { memoryStorage } from './helpers.mjs';

await loadAllTracks();
const byId = (id) => LESSON_BY_ID.get(id);

test('demon: båda demostegen finns som övningar i de första lektionerna', () => {
  for (const step of DEMO_STEPS) {
    const l = byId(step.lesson);
    assert.ok(l, step.lesson);
    assert.ok(l.exercises.findIndex(step.match) >= 0, `${step.lesson} har demons övning`);
  }
});

test('demon: stegen markeras som lösta, ger inga XP och görs bara en gång', () => {
  const p = emptyProfile();
  assert.equal(applyDemo(p, byId), 2);
  const pr = p.lessons['py-print'];
  const i = byId('py-print').exercises.findIndex(DEMO_STEPS[1].match);
  assert.equal(pr.solved[i], true);
  assert.deepEqual(pr.answers[i], ['print']);
  const v = p.lessons['py-var'];
  const j = byId('py-var').exercises.findIndex(DEMO_STEPS[0].match);
  assert.equal(v.answers[j], byId('py-var').exercises[j].answer);
  assert.equal(xpOf(p).total, 0);
  assert.equal(applyDemo(p, byId), 0, 'andra gången händer inget');
});

test('demon: klara lektioner och tidigare svar lämnas orörda', () => {
  const p = emptyProfile();
  completeLesson(p, 'py-print');
  p.lessons['py-var'] = { step: 2, answers: { 0: 1 }, solved: { 0: true }, missed: [3], ts: 1 };
  assert.equal(applyDemo(p, byId), 1);
  assert.equal(p.lessons['py-print'], undefined);
  assert.equal(p.lessons['py-var'].solved[0], true);
  assert.deepEqual(p.lessons['py-var'].missed, [3]);
  assert.equal(p.lessons['py-var'].step, 2);
});

test('demon: minnet i webbläsaren', () => {
  const s = memoryStorage();
  assert.equal(pendingDemo(s), false);
  rememberDemo(s);
  assert.equal(pendingDemo(s), true);
  forgetDemo(s);
  assert.equal(pendingDemo(s), false);
  assert.equal(pendingDemo(null), false);
  rememberDemo(null); // kastar inte
});
