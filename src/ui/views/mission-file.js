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


const testRows = (task) => {
  const vars = ruleVars(task);
  const want = new Map(task.tests.map((t) => [vars.map((v) => t.input[v]).join(','), t.expected]));
  return domainCases(task).map((c) => ({ args: vars.map((v) => c[v]), want: want.get(vars.map((v) => c[v]).join(',')) }));
};

/** JavaScript-fil att köra med Node: node fil.js */
export function jsFile(m, task, expr) {
  const vars = ruleVars(task);
  const name = m.fn?.name || 'regel';
  return [
    `// Kodstig: ${m.title}`,
    `// ${task.goal}`,
    `// Kör filen på din dator med: node ${m.id}.js`,
    '',
    `function ${name}(${vars.join(', ')}) {`,
    `  return ${norm(expr)};`,
    '}',
    '',
    '// Testerna från Kodstig: indata och det svar som ska komma ut.',
    'const tester = [',
    ...testRows(task).map((r) => `  [${r.args.join(', ')}, ${r.want}],`),
    '];',
    '',
    'for (const rad of tester) {',
    '  const indata = rad.slice(0, -1);',
    '  const mal = rad[rad.length - 1];',
    `  const svar = ${name}(...indata);`,
    '  if (svar !== mal) throw new Error(`Fel vid ${indata}: fick ${svar}, ville ha ${mal}`);',
    '}',
    'console.log(`Alla ${tester.length} tester gick igenom.`);',
    '',
  ].join('\n');
}

/** C#-fil (Program.cs) att köra med: dotnet run */
export function csFile(m, task, expr) {
  const vars = ruleVars(task);
  const name = m.fn?.name || { 'cs-porten': 'PortenÖppnas', 'cs-hissen': 'FårPlats' }[m.id] || 'Regel';
  const rows = testRows(task);
  return [
    `// Kodstig: ${m.title}`,
    `// ${task.goal}`,
    '// Lägg koden i Program.cs i ett nytt konsolprojekt (dotnet new console) och kör: dotnet run',
    '',
    `bool ${name}(${vars.map((v) => `int ${v}`).join(', ')})`,
    '{',
    `    return ${norm(expr)};`,
    '}',
    '',
    '// Testerna från Kodstig: indata och det svar som ska komma ut.',
    `int[][] indata =`,
    '{',
    ...rows.map((r) => `    new[] { ${r.args.join(', ')} },`),
    '};',
    `bool[] mal = { ${rows.map((r) => String(r.want)).join(', ')} };`,
    '',
    'for (int i = 0; i < indata.Length; i++)',
    '{',
    `    bool svar = ${name}(${vars.map((v, k) => `indata[i][${k}]`).join(', ')});`,
    '    if (svar != mal[i])',
    '    {',
    '        string fall = string.Join(", ", indata[i]);',
    '        throw new Exception($"Fel vid {fall}: fick {svar}, ville ha {mal[i]}");',
    '    }',
    '}',
    'Console.WriteLine($"Alla {indata.Length} tester gick igenom.");',
    '',
  ].join('\n');
}

/** .gitignore med raden och en lista över vad den ska göra. */
export function gitignoreFile(m, task, pattern) {
  return [
    `# Kodstig: ${m.title}`,
    `# ${task.goal}`,
    '# Kontrollera på din dator med: git check-ignore -v <filnamn>',
    ...task.tests.map((t) => `#   ${t.input.fil}: ${t.expected ? 'ignoreras' : 'sparas'}`),
    norm(pattern),
    '',
  ].join('\n');
}

/** Rätt fil för uppdragets språk: { name, text, type }. */
export function missionFile(m, task, expr) {
  if (m.lang === 'csharp') return { name: 'Program.cs', text: csFile(m, task, expr), type: 'text/plain' };
  if (m.lang === 'js') return { name: `${m.id}.js`, text: jsFile(m, task, expr), type: 'text/javascript' };
  if (m.lang === 'gitignore') return { name: '.gitignore', text: gitignoreFile(m, task, expr), type: 'text/plain' };
  return { name: `${m.id}.py`, text: pythonFile(m, task, expr), type: 'text/x-python' };
}
