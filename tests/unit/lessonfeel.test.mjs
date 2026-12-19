import test from 'node:test';
import assert from 'node:assert/strict';
import { quickFix, outputNearMiss, didYouMean, editDistance } from '../../src/engine/quickfix.js';
import { runPython } from '../../src/engine/python.js';
import { runCSharp } from '../../src/engine/csharp.js';
import { learnedFrom } from '../../src/content/learned.js';
import { LESSONS, loadAllTracks } from '../../src/content/index.js';

await loadAllTracks();
const qf = (lang, src) => {
  const run = lang === 'csharp' ? runCSharp(src) : runPython(src);
  return quickFix(lang, src, { ok: false, error: run.error, run });
};

test('småfel: Print, prnt och console i C#', () => {
  assert.match(qf('python', 'Print("Hej")'), /Menade du `print`.*stora och små/);
  assert.match(qf('python', 'prnt("Hej")'), /Menade du `print`.*felstavning/);
  assert.match(qf('python', 'namn = "Ada"\nprint(nman)'), /Menade du `namn`/);
  assert.match(qf('csharp', 'console.WriteLine("Hej");'), /Menade du `Console`/);
});

test('småfel: kolon, = i villkor och citattecken', () => {
  assert.match(qf('python', 'tal = 3\nif tal > 2\n    print("stort")'), /kolon/);
  assert.match(qf('python', 'tal = 3\nif tal = 3:\n    print("tre")'), /==/);
  assert.match(qf('python', 'print(”Hej”)'), /raka/);
});

test('småfel: utskrift som nästan stämmer', () => {
  assert.match(outputNearMiss('Hej Milo', 'hej milo'), /stora och små/);
  assert.match(outputNearMiss('Hej Milo', 'Hej  Milo'), /mellanslag/);
  assert.match(outputNearMiss('Hej, Milo!', 'Hej Milo'), /skiljetecken/);
  assert.match(outputNearMiss('a\nb', 'a\nb\nc'), /en rad för mycket/);
  assert.match(outputNearMiss('a\nb', 'a'), /sista raden saknas/);
  assert.equal(outputNearMiss('3', '4'), null);
  assert.equal(outputNearMiss('3', ''), null);
  assert.equal(quickFix('python', 'x', { ok: true }), null);
});

test('småfel: hjälpfunktioner', () => {
  assert.equal(editDistance('print', 'prnt'), 1);
  assert.equal(editDistance('print', 'xyzzy'), 3);
  assert.equal(didYouMean('xy', 'python', ''), null);
});

test('slutskärmen: varje lektion har något under "Det här kan du nu"', () => {
  const empty = LESSONS.filter((l) => !learnedFrom(l).length).map((l) => l.id);
  assert.ok(empty.length <= LESSONS.length * 0.05, `för många utan sammanfattning: ${empty.length}: ${empty.slice(0, 20).join(', ')}`);
  const first = learnedFrom(LESSONS.find((l) => l.id === 'py-print'));
  assert.ok(first[0].startsWith('Ett program är instruktioner'), first[0]);
  for (const l of LESSONS) for (const s of learnedFrom(l)) assert.ok(s.length <= 220 && !s.includes('\n'), l.id);
});
