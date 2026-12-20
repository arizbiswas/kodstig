// Uppdrag i C# och JavaScript: villkoren rättas med samma testfall som Python,
// men med språkets egna regler. JavaScript jämförs här med riktig JavaScript.
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkRule, domainCases, ruleVars } from '../../src/engine/rule.js';
import { lintClike } from '../../src/engine/rule-clike.js';
import { RULE_TASKS, ruleTask } from '../../src/content/missions.js';
import { runPython } from '../../src/engine/python.js';

const toC = (py) => py.replace(/\band\b/g, '&&').replace(/\bor\b/g, '||').replace(/\bnot\b/g, '!');

test('C# och JavaScript: alla godkända exempel (omskrivna med && || !) godkänns', async () => {
  for (const t of RULE_TASKS) {
    for (const ex of t.acceptedExamples) {
      for (const lang of ['csharp', 'js']) {
        const expr = toC(ex);
        const r = await checkRule(t, expr, runPython, { lang });
        if (lang === 'csharp' && /<=?\s*\w+\s*<=?/.test(ex) && !/&&/.test(expr)) { assert.equal(r.kind, 'chain', `${t.id} ${expr}`); continue; }
        if (lang === 'js' && /^\d+ <=? \w+ <=? \d+$/.test(expr)) continue; // se testet om kedjor nedan
        assert.equal(r.ok, true, `${lang} ${t.id}: ${expr} (${r.kind} ${r.message || ''})`);
      }
    }
    for (const ex of t.rejectedExamples) {
      const r = await checkRule(t, toC(ex.example), runPython, { lang: 'js' });
      assert.equal(r.ok, false, `${t.id}: ${ex.example}`);
    }
  }
});

test('JavaScript: samma svar som riktig JavaScript, också för kedjor som 3 <= nummer <= 8', async () => {
  const exprs = {
    sista: ['3 <= nummer <= 8', '2 < nummer < 9', 'nummer >= 3 && nummer <= 8', '!(nummer < 3 || nummer > 8)', '(3 <= nummer) === true', '(3 <= nummer) == 1', '(3 <= nummer) === 1', 'nummer % 2 === 0 || nummer > 7', '-nummer < -2', 'nummer - 3 >= 0 && 8 - nummer >= 0', 'true && nummer > 4', '8 >= nummer >= 3', 'nummer > 3 == nummer < 9', 'nummer == 3 == true', '3 == nummer == 1', 'nummer > 2 != nummer > 8', 'nummer === 3 === true', '1 + (nummer > 3) > 1'],
    bokning: ['gaster <= platser', 'platser - gaster >= 0', 'gaster < platser == false', '!(gaster > platser)'],
    match: ['skillnad > 0', 'skillnad !== 0 && skillnad > -1', '0 < skillnad'],
  };
  for (const [id, list] of Object.entries(exprs)) {
    const t = ruleTask(id);
    const vars = ruleVars(t);
    for (const e of list) {
      const r = await checkRule(t, e, runPython, { lang: 'js' });
      assert.ok(r.kind === 'pass' || r.kind === 'mismatch', `${e}: ${r.kind} ${r.message || ''}`);
      // Bara i testet: riktig JavaScript som facit.
      const real = new Function(...vars, `return (${e});`);
      for (const c of r.cases) assert.equal(c.got, real(...vars.map((v) => c.input[v])), `${e} med ${JSON.stringify(c.input)}`);
      assert.equal(r.cases.length, domainCases(t).length);
    }
  }
});

test('C#: det som inte går att kompilera får ett begripligt besked', () => {
  const t = ruleTask('sista');
  const kind = (e) => lintClike(t, e, 'csharp').kind ?? 'ok';
  assert.equal(kind('3 <= nummer <= 8'), 'chain');
  assert.equal(kind('nummer >= 3 && nummer <= 8'), 'ok');
  assert.equal(kind('!nummer'), 'type');
  assert.equal(kind('nummer && 3'), 'type');
  assert.equal(kind('nummer + 1'), 'notbool');
  assert.equal(kind('nummer === 3'), 'triple');
  assert.equal(kind('nummer and nummer < 3'), 'word');
  assert.equal(kind('nummer = 3'), 'assign');
  assert.equal(kind('nummer => 3'), 'flipped');
  assert.equal(kind('Nummer > 3'), 'case');
  assert.equal(kind('nummer > 3 & nummer < 9'), 'single');
  assert.equal(kind('nummer > 3;'), 'semicolon');
  assert.equal(kind('(nummer > 3'), 'paren');
  assert.equal(kind('nummer >'), 'incomplete');
  assert.equal(kind('5 > 3'), 'novar');
  assert.equal(kind('True'), 'word');
  assert.equal(kind('(nummer > 3) == true'), 'ok');
  // Som i riktig C#: < och > binder hårdare än ==.
  assert.equal(kind('nummer == 3 == true'), 'ok');
  assert.equal(kind('nummer > 3 == nummer < 9'), 'ok');
  assert.equal(kind('3 == nummer == 1'), 'type');
  // Ingenting annat än villkorets egna delar kommer igenom.
  for (const bad of ['alert(1)', 'nummer.constructor', 'nummer[0]', 'globalThis', '`x`', 'nummer ? 1 : 0']) assert.notEqual(kind(bad), 'ok', bad);
});
