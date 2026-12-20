// Uppdragets kod som en vanlig Python-fil med testerna, att köra på sin egen dator.
import { ruleVars, domainCases } from '../../engine/rule.js';

const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();

/** Python-fil att ta med sig, med uppgiftens tester. */
export function pythonFile(m, task, expr) {
  const vars = ruleVars(task);
  const name = m.fn?.name || { porten: 'porten_oppnas', hissen: 'far_plats' }[m.id] || 'regel';
  const cases = domainCases(task);
  const want = new Map(task.tests.map((t) => [vars.map((v) => t.input[v]).join(','), t.expected]));
  const rows = cases.map((c) => `    (${vars.map((v) => c[v]).join(', ')}, ${want.get(vars.map((v) => c[v]).join(',')) ? 'True' : 'False'}),`);
  return [
    `# Kodstig: ${m.title}`,
    `# ${task.goal}`,
    `# Kör filen på din dator med: python ${m.id}.py`,
    '',
    `def ${name}(${vars.join(', ')}):`,
    `    return ${norm(expr)}`,
    '',
    '',
    '# Testerna från Kodstig: varje rad är indata och det svar som ska komma ut.',
    'TESTER = [',
    ...rows,
    ']',
    '',
    'for rad in TESTER:',
    '    indata = rad[:-1]',
    '    mal = rad[-1]',
    `    svar = ${name}(*indata)`,
    '    assert svar == mal, f"Fel vid {indata}: fick {svar}, ville ha {mal}"',
    `print("Alla", len(TESTER), "tester gick igenom.")`,
    '',
  ].join('\n');
}

