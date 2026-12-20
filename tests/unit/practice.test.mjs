import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyProfile, completeLesson, claimBonus } from '../../src/state/model.js';
import { scheduleLesson } from '../../src/state/review.js';
import { TRACKS, LESSONS, LESSON_BY_ID, loadAllTracks } from '../../src/content/index.js';
import { mistakes, mistakeSession, clearMistake, mixedSession, checkableChapters, chapterCheck, masterChallenge, masterKey, isMastered, chapterDone, interleave, seeded, practiceTracks, CHECK, MASTER } from '../../src/state/practice.js';
import { xpOf } from '../../src/state/progression.js';
import { findLinesFrom } from '../../src/content/assemble.js';

await loadAllTracks();
const py = TRACKS.find((t) => t.id === 'python');

test('Mina fel samlar fel från repetitionen och påbörjade lektioner, och rätt svar tar bort dem', () => {
  const p = emptyProfile();
  completeLesson(p, 'py-print');
  scheduleLesson(p, 'py-print', [1, 2]);
  p.lessons['py-var'] = { step: 2, answers: {}, solved: {}, missed: [0], ts: 1 };
  assert.deepEqual(mistakes(p).map((m) => `${m.lessonId}#${m.i}`).sort(), ['py-print#1', 'py-print#2', 'py-var#0']);
  assert.deepEqual(practiceTracks(p), ['python']);
  assert.equal(mistakeSession(p, seeded(1)).length, 3);
  clearMistake(p, 'py-print', 1);
  clearMistake(p, 'py-var', 0);
  assert.deepEqual(mistakes(p).map((m) => `${m.lessonId}#${m.i}`), ['py-print#2']);
});

test('Blandat tar en fråga per klar lektion och blandar lektionerna', () => {
  const p = emptyProfile();
  for (const l of LESSONS.filter((x) => x.trackId === 'python').slice(0, 10)) completeLesson(p, l.id);
  const s = mixedSession(p, seeded(3));
  assert.equal(s.length, 8);
  assert.equal(new Set(s.map((x) => x.lesson.id)).size, 8);
  for (const x of s) assert.equal(LESSON_BY_ID.get(x.lesson.id).exercises[x.i], x.ex);
  assert.equal(mixedSession(emptyProfile()).length, 0);
});

test('interleave lägger inte samma lektion två gånger i rad när det går', () => {
  const L = (id) => ({ id });
  const items = [...Array(3)].map(() => ({ lesson: L('a') })).concat([...Array(3)].map(() => ({ lesson: L('b') })));
  const out = interleave(items, seeded(2));
  for (let i = 1; i < out.length; i++) assert.notEqual(out[i].lesson.id, out[i - 1].lesson.id);
});

test('Kapitelkoll: hälften från tidigare kapitel, bara snabba frågor', () => {
  const p = emptyProfile();
  for (const l of py.chapters[0].lessons) completeLesson(p, l.id);
  completeLesson(p, py.chapters[1].lessons[0].id);
  assert.deepEqual(checkableChapters(p).map((c) => c.id), ['py1', 'py2']);
  const q = chapterCheck(py.chapters[1], p, seeded(5));
  assert.equal(q.length, CHECK.size);
  assert.equal(q.filter((x) => x.lesson.chapterId === 'py1').length, CHECK.earlier);
  assert.ok(q.every((x) => !['web', 'world', 'game'].includes(x.ex.type)));
  // Första kapitlet har inget tidigare: alla frågor från kapitlet.
  assert.ok(chapterCheck(py.chapters[0], p, seeded(5)).every((x) => x.lesson.chapterId === 'py1'));
});

test('Mästarutmaning: svårare uppgifter, ger krona men ingen XP', () => {
  const ch = py.chapters[1];
  const m = masterChallenge(ch, seeded(9));
  assert.equal(m.length, MASTER.size);
  assert.ok(m.every((x) => ['debug', 'trace', 'findline', 'code', 'order'].includes(x.ex.type)));
  const p = emptyProfile();
  assert.equal(chapterDone(p, ch), false);
  for (const l of ch.lessons) completeLesson(p, l.id);
  assert.equal(chapterDone(p, ch), true);
  const xp = xpOf(p).total;
  claimBonus(p, masterKey(ch.id), { n: 5 });
  assert.equal(isMastered(p, ch.id), true);
  assert.equal(xpOf(p).total, xp);
});

test('Hitta raden skapas ur felsökningar med exakt en ändrad rad', () => {
  const out = findLinesFrom([
    { type: 'debug', prompt: 'Ska skriva 2. Rätta det.', starter: 'a = 1\nprint(a)', solution: 'a = 2\nprint(a)', output: '2' },
    { type: 'debug', prompt: 'Två rader fel.', starter: 'a = 1\nprint(b)', solution: 'a = 2\nprint(a)', output: '2' },
    { type: 'code', prompt: 'x', starter: '', solution: 'print(1)' },
  ]);
  assert.equal(out.length, 1);
  assert.equal(out[0].line, 1);
  assert.equal(out[0].fix, 'a = 2');
  assert.equal(out[0].output, '2');
  assert.match(out[0].prompt, /^Ska skriva 2\. Vilken rad har felet\?/);
});

test('rättning: Hitta raden och Spåra', async () => {
  const { grade, traceDisplay, traceProbe } = await import('../../src/engine/grade.js');
  const fl = { type: 'findline', code: 'a\nb', line: 2, why: { 1: 'Rad 1 är rätt.' } };
  assert.equal((await grade(fl, 2, {})).ok, true);
  const bad = await grade(fl, 1, {});
  assert.equal(bad.ok, false);
  assert.equal(bad.detail, 'Rad 1 är rätt.');
  const tr = { type: 'trace', code: 'x = 0\nfor i in range(2):\n    x += i  #>', vars: ['i', 'x'], rows: [['0', '0'], ['1', '1']] };
  assert.equal((await grade(tr, [['0', '0'], [' 1 ', '1']], {})).ok, true);
  const t2 = await grade(tr, [['0', '0'], ['1', '2']], {});
  assert.equal(t2.ok, false);
  assert.deepEqual([t2.row, t2.col], [1, 1]);
  assert.equal((await grade(tr, [['0', '0'], ['1', '']], {})).title, 'En ruta är tom.');
  assert.equal((await grade({ ...tr, rows: [['"a"']], vars: ['s'] }, [['a']], {})).ok, true, 'citattecken är valfria');
  assert.equal(traceDisplay(tr.code), 'x = 0\nfor i in range(2):\n    x += i');
  assert.match(traceProbe({ code: 'int n = 1;\nn++; //>', vars: ['n'] }, 'csharp'), /Console\.WriteLine\(\(n\)\.ToString\(\)\);/);
});
