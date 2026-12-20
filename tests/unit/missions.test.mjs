// Masterplan V3, etapp 1: uppdragens sparade läge, belägg och "Fortsätt där du var".
import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyProfile, merge, normalize, hasProgress } from '../../src/state/model.js';
import { saveMission, solveMission, missionState, setResume, resumeOf, nextMission, proofLines } from '../../src/state/missions.js';
import { MISSIONS, ruleTask } from '../../src/content/missions.js';
import { xpOf } from '../../src/state/progression.js';
import { streakInfo } from '../../src/state/streak.js';
import { checkRule, domainCases } from '../../src/engine/rule.js';
import { checkIgnore } from '../../src/engine/gitignore.js';
import { missionsFor } from '../../src/content/missions.js';
import { missionFile, jsFile } from '../../src/ui/views/mission-file.js';

const checkFor = (m, task, expr, opts = {}) => (m.lang === 'gitignore' ? checkIgnore(task, expr, opts) : checkRule(task, expr, runPython, { ...opts, lang: m.lang }));
import { runPython } from '../../src/engine/python.js';
import { pythonFile } from '../../src/ui/views/mission-file.js';

test('uppdragen: varje uppdrag har en uppgift, startkoden är fel och avslöjas av ett av de föreslagna värdena', async () => {
  for (const m of MISSIONS) {
    const task = ruleTask(m.task);
    assert.ok(task, m.id);
    const probes = m.probes.map((p) => (typeof p === 'object' ? p : { [Object.keys(task.integerDomain)[0]]: p }));
    if (m.starter) {
      const r = await checkFor(m, task, m.starter);
      assert.equal(r.kind, 'mismatch', `${m.id}: startkoden ska gå att köra men vara fel (${r.kind} ${r.message || ''})`);
      const pr = await checkFor(m, task, m.starter, { only: probes });
      assert.ok(pr.cases.some((c) => !c.ok), `${m.id}: ett av värdena att prova ska avslöja felet`);
    }
    assert.equal((await checkFor(m, task, m.example || task.acceptedExamples[0])).ok, true, `${m.id}: exemplet ska fungera`);
    for (const p of probes) assert.ok(task.tests.some((t) => Object.keys(p).every((k) => t.input[k] === p[k])), `${m.id}: värdet att prova finns bland testerna`);
    assert.ok(m.word?.term && m.title && m.story && m.track && m.lang, m.id);
    if (m.variant) {
      const vt = ruleTask(m.variant.task);
      assert.equal(domainCases(vt).length, vt.tests.length, `${m.id}: egen version täcker domänen`);
    }
  }
});

test('uppdragen: belägg försvinner aldrig, XP ges en gång och räknas i sviten', () => {
  const p = emptyProfile();
  saveMission(p, 'porten', { draft: 'antal > 3', tested: [2, 3], proofs: { found: { at: '2026-12-20T10:00:00.000Z' } } });
  saveMission(p, 'porten', { draft: 'antal >= 3', proofs: {} });
  assert.ok(missionState(p, 'porten').proofs.found);
  assert.equal(solveMission(p, 'porten', 'none', '2026-12-20T10:05:00.000Z'), true);
  assert.equal(solveMission(p, 'porten', 'none', '2026-12-20T10:06:00.000Z'), false);
  assert.equal(xpOf(p).bonusXp, 15);
  // Porten hade startkod, så den räknas inte som helt självständig.
  assert.equal(missionState(p, 'porten').proofs.independent, undefined);
  solveMission(p, 'hissen', 'none', '2026-12-20T10:10:00.000Z');
  assert.ok(missionState(p, 'hissen').proofs.independent);
  solveMission(p, 'bokningen', 'example', '2026-12-20T10:20:00.000Z');
  assert.equal(missionState(p, 'bokningen').proofs.independent, undefined);
  assert.match(proofLines(p, 'bokningen').join(' '), /med ett exempel/);
  assert.equal(nextMission(p).id, 'matchen');
  assert.equal(streakInfo(p, new Date('2026-12-20T18:00:00')).streak, 1);
  assert.ok(hasProgress(p));
});

test('uppdragen: två enheter slås ihop utan att belägg eller utkast går förlorade', () => {
  const a = emptyProfile();
  const b = emptyProfile();
  saveMission(a, 'porten', { draft: 'antal > 3', proofs: { found: { at: '2026-12-20T09:00:00.000Z' } } }, 100);
  saveMission(b, 'porten', { draft: 'antal >= 3', proofs: { solved: { at: '2026-12-20T09:30:00.000Z', help: 'hint' } } }, 200);
  const m1 = merge(a, b);
  const m2 = merge(b, a);
  assert.deepEqual(m1, m2);
  assert.equal(m1.missions.porten.draft, 'antal >= 3');
  assert.ok(m1.missions.porten.proofs.found && m1.missions.porten.proofs.solved);
});

test('fortsätt där du var: sparas, slås ihop och kan tas bort', () => {
  const p = emptyProfile();
  assert.equal(resumeOf(p), null);
  setResume(p, { href: '#/uppdrag/porten', title: 'Laga porten', text: 'Vid 3 nycklar säger koden stängd.' }, 10);
  assert.equal(resumeOf(p).href, '#/uppdrag/porten');
  const q = normalize(JSON.parse(JSON.stringify(p)));
  setResume(q, null, 20);
  assert.equal(resumeOf(merge(p, q)), null);
  assert.equal(resumeOf(normalize({ resume: 'trasig' })), null);
});

test('ta med koden: Python-filen innehåller villkoret och alla tester', () => {
  const m = MISSIONS.find((x) => x.id === 'bokningen');
  const file = pythonFile(m, ruleTask(m.task), 'gaster <= platser');
  assert.match(file, /def ryms\(gaster, platser\):\n {4}return gaster <= platser/);
  assert.equal((file.match(/^ {4}\(\d+, \d+, (True|False)\),$/gm) || []).length, 72);
  // Filen ska gå att köra och klara sina egna tester.
  const r = runPython(file);
  assert.equal(r.error, null, JSON.stringify(r.error));
  assert.match(r.output, /Alla 72 tester gick igenom/);
  const bad = runPython(pythonFile(m, ruleTask(m.task), 'gaster < platser'));
  assert.equal(bad.error.kind, 'AssertionError');
});

test('spela om: en ny lösning utan hjälp en annan dag blir ett eget belägg', () => {
  const p = emptyProfile();
  solveMission(p, 'porten', 'example', '2026-12-20T10:00:00.000Z');
  solveMission(p, 'porten', 'none', '2026-12-20T11:00:00.000Z');
  assert.equal(missionState(p, 'porten').proofs.again, undefined, 'samma dag räknas inte');
  solveMission(p, 'porten', 'none', '2026-12-27T11:00:00.000Z');
  assert.ok(missionState(p, 'porten').proofs.again);
  assert.equal(missionState(p, 'porten').proofs.solved.help, 'example', 'första belägget finns kvar');
  assert.match(proofLines(p, 'porten').join(' '), /igen en annan dag/);
});

test('uppdrag i fler spår: fyra i C#, JavaScript och Git, och nästa uppdrag följer spåret', () => {
  assert.equal(missionsFor('csharp').length, 4);
  assert.equal(missionsFor('web').length, 4);
  assert.equal(missionsFor('git').length, 4);
  const p = emptyProfile();
  assert.equal(nextMission(p, 'csharp').id, 'cs-porten');
  assert.equal(nextMission(p, 'git').id, 'git-loggar');
  solveMission(p, 'git-loggar', 'none', '2026-12-20T10:00:00.000Z');
  assert.equal(nextMission(p, 'git').id, 'git-hemligt');
  assert.equal(nextMission(p).id, 'porten');
  for (const m of MISSIONS) if (m.next) assert.equal(MISSIONS.find((x) => x.id === m.next.id).track, m.track, m.id);
  solveMission(p, 'git-tmp', 'none', '2026-12-20T10:00:00.000Z');
  assert.match(proofLines(p, 'git-tmp').join(' '), /hela raden själv/);
});

test('uppdrag i fler spår: JavaScript-filen klarar sina tester, och felaktig kod fångas', async () => {
  const m = MISSIONS.find((x) => x.id === 'js-biljetten');
  const t = ruleTask(m.task);
  const run = (src) => { const logs = []; new Function('console', src)({ log: (x) => logs.push(x) }); return logs.join('\n'); };
  assert.match(run(jsFile(m, t, 'nummer >= 3 && nummer <= 8')), /Alla 11 tester gick igenom/);
  assert.throws(() => run(jsFile(m, t, m.starter)), /Fel vid/);
  assert.equal(missionFile(MISSIONS.find((x) => x.id === 'cs-porten'), ruleTask('port'), 'antal >= 3').name, 'Program.cs');
  assert.match(missionFile(MISSIONS.find((x) => x.id === 'git-bygg'), ruleTask('git-bygg'), '/build/').text, /^\/build\/$/m);
});
