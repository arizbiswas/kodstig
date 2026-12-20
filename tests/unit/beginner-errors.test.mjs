// De vanligaste nybörjarfelen ska få en kort och RÄTT förklaring (expertgranskningen,
// etapp A). Mest kända: text utan citattecken förklarades förut som ett parentesfel.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runPython } from '../../src/engine/python.js';
import { runCSharp } from '../../src/engine/csharp.js';
import { quickFix } from '../../src/engine/quickfix.js';

const PY = [
  ['print(Jag heter Milo)', /citattecken/, /print\("Jag heter Milo"\)/],
  ['print(Hej)', /citattecken/, /print\("Hej"\)/],
  ['namn = "Ada"\nprint(Hej namn)', /citattecken/],
  ['Print("Hej")', /print/, /stora och små/],
  ['prnt("Hej")', /print/, /felstavning/],
  ['if 3 > 2\n    print("ja")', /kolon/],
  ['x = 3\nif x = 3:\n    print("ja")', /==/],
  ['print("Hej)', /slutcitattecken/],
  ['print("Hej"', /parentes/],
  ['print(“Hej”)', /krokiga/],
  ['print("Ålder: " + 12)', /str\(\)/],
];
const CS = [
  ['Console.WriteLine(Hej då);', /citattecken/, /"Hej då"/],
  ['Console.WriteLine("Hej")', /semikolon/],
  ['console.WriteLine("Hej");', /Console/],
];

test('Python: de vanligaste nybörjarfelen får rätt förklaring', async () => {
  for (const [src, fix, msg] of PY) {
    const r = await runPython(src);
    assert.ok(r.error, `${src} ska ge ett fel`);
    const q = quickFix('python', src, { ok: false, error: r.error });
    assert.match(q || '', fix, `${JSON.stringify(src)}: ${q} (${r.error.message})`);
    if (msg) assert.match(`${r.error.message} ${q}`, msg, src);
    // Ett citattecken som saknas ska aldrig förklaras som en parentes.
    if (/citattecken/.test(fix.source)) assert.doesNotMatch(r.error.message, /parentes/, src);
  }
});

test('C#: text utan citattecken, semikolon och stor bokstav', async () => {
  for (const [src, fix, msg] of CS) {
    const r = await runCSharp(src);
    assert.ok(r.error, src);
    const q = quickFix('csharp', src, { ok: false, error: r.error });
    assert.match(q || '', fix, `${src}: ${q} (${r.error.message})`);
    if (msg) assert.match(`${r.error.message} ${q}`, msg, src);
  }
});

test('Riktiga program med två argument påverkas inte', async () => {
  assert.equal((await runPython('a = 1\nb = 2\nprint(a, b)')).output, '1 2\n');
  assert.equal((await runPython('print(max(3, 4))')).output, '4\n');
});
