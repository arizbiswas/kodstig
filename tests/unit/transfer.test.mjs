// Masterplan V3, etapp 2: ta med dina framsteg som en fil.
import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyProfile, completeLesson, claimBonus, setPref } from '../../src/state/model.js';
import { exportProfile, parseImport, applyImport, summarize } from '../../src/state/transfer.js';
import { solveMission } from '../../src/state/missions.js';
import { xpOf } from '../../src/state/progression.js';
import { LESSONS } from '../../src/content/index.js';

test('ta med framsteg: export och import ger tillbaka samma framsteg', () => {
  const a = emptyProfile(3);
  completeLesson(a, LESSONS[0].id, '2026-12-01T10:00:00.000Z');
  solveMission(a, 'porten', 'hint', '2026-12-02T10:00:00.000Z');
  setPref(a, 'name', 'Zia', 5);
  const res = parseImport(exportProfile(a));
  assert.equal(res.ok, true);
  assert.deepEqual(res.summary, summarize(a));
  const b = emptyProfile(7);
  const out = applyImport(b, res.profile);
  assert.equal(out.epoch, 7, 'en fil nollställer aldrig');
  assert.ok(out.completed[LESSONS[0].id]);
  assert.equal(xpOf(out).total, xpOf(a).total);
  // Samma fil två gånger ger inga extra XP.
  const twice = applyImport(out, res.profile);
  assert.equal(xpOf(twice).total, xpOf(a).total);
});

test('ta med framsteg: inget skrivs över, och det nyare utkastet vinner', () => {
  const here = emptyProfile();
  completeLesson(here, LESSONS[1].id);
  claimBonus(here, 'review:2026-12-10');
  const file = emptyProfile();
  completeLesson(file, LESSONS[2].id);
  const out = applyImport(here, parseImport(exportProfile(file)).profile);
  assert.ok(out.completed[LESSONS[1].id] && out.completed[LESSONS[2].id]);
  assert.ok(out.bonuses['review:2026-12-10']);
});

test('ta med framsteg: trasiga, främmande och nyare filer ändrar ingenting', () => {
  assert.equal(parseImport('').ok, false);
  assert.equal(parseImport('inte json').ok, false);
  assert.equal(parseImport('{"app":"annan","profile":{}}').ok, false);
  assert.equal(parseImport('{"app":"kodstig","format":99,"profile":{}}').ok, false);
  assert.match(parseImport('{"app":"kodstig","format":99,"profile":{}}').message, /nyare version/);
  assert.equal(parseImport('{"app":"kodstig","format":1,"profile":null}').ok, false);
  // Konstiga fält städas bort av normalize.
  const r = parseImport('{"app":"kodstig","format":1,"profile":{"completed":[1,2],"missions":"x","resume":5}}');
  assert.equal(r.ok, true);
  assert.deepEqual(r.profile.completed, {});
  assert.deepEqual(r.profile.missions, {});
  assert.equal(r.profile.resume, null);
});
