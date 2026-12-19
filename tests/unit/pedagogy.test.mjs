// Läs och prova, begrepp i texten och "Prova själv" (idéer från futurecoder).
import test from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS, LESSON_BY_ID } from '../../src/content/full.js';
import { GLOSSARY, FORMS } from '../../src/content/glossary.js';
import TRY_IT from '../../src/content/try-it.js';
import { linkTerms } from '../../src/ui/terms.js';
import { runCSharp } from '../../src/engine/csharp.js';
import { runPython } from '../../src/engine/python.js';

test('Prova själv finns bara för riktiga lektioner, och lektionen får förslagen', () => {
  for (const [id, tips] of Object.entries(TRY_IT)) {
    const l = LESSON_BY_ID.get(id);
    assert.ok(l, `okänd lektion ${id}`);
    assert.ok(Array.isArray(tips) && tips.length >= 2 && tips.length <= 3, `${id}: två eller tre förslag`);
    assert.deepEqual(l.tryIt, tips);
    for (const t of tips) assert.ok(t.length < 160, `${id}: förslagen ska vara korta`);
  }
});

test('nybörjarkapitlen har Prova själv i varje lektion', () => {
  for (const ch of ['py1', 'py2', 'py3', 'cs1', 'cs2', 'cs3', 'web1', 'web2']) {
    const ls = LESSONS.filter((l) => l.chapterId === ch);
    assert.ok(ls.length > 0, ch);
    for (const l of ls) assert.ok(TRY_IT[l.id], `${l.id} saknar Prova själv`);
  }
});

test('exemplen i lektioner med Kör steg för steg går att köra steg för steg', () => {
  for (const l of LESSONS) {
    if (l.pixel || (l.lang !== 'python' && l.lang !== 'csharp')) continue;
    const run = (l.lang === 'python' ? runPython : runCSharp)(l.example, { trace: true, input: l.exampleInput });
    assert.equal(run.error, null, `${l.id}: ${run.error && run.error.message}`);
    assert.ok(run.trace && run.trace.length > 0, `${l.id} har inga steg`);
  }
});

test('alla böjningsformer hör till ett begrepp i ordlistan', () => {
  const terms = new Set(GLOSSARY.map((g) => g.term));
  for (const k of Object.keys(FORMS)) assert.ok(terms.has(k), `okänt begrepp ${k}`);
  for (const g of GLOSSARY) assert.ok(FORMS[g.term], `${g.term} saknar böjningsformer`);
});

test('begrepp i texten blir knappar, men aldrig inuti kod och högst fyra', () => {
  const html = '<p>En <strong>variabel</strong> håller ett värde. Variabeln <code>variabel</code> och en lista, en loop, en funktion och ett index.</p>';
  const out = linkTerms(html, 'python');
  assert.match(out, /<button type="button" class="term-link" data-term="\d+" aria-expanded="false">variabel<\/button>/);
  assert.match(out, /<code>variabel<\/code>/, 'kod ändras inte');
  assert.equal((out.match(/term-link/g) || []).length, 4);
  assert.equal((out.match(/>variabel</g) || []).length, 2, 'samma begrepp bara en gång (knappen och koden)');
});

test('webbord och kodord blandas inte ihop', () => {
  assert.doesNotMatch(linkTerms('<p>Ge elementet en klass.</p>', 'web'), /data-term="\d+"[^>]*>klass</);
  assert.match(linkTerms('<p>Ge elementet en klass.</p>', 'web'), />elementet</);
  assert.doesNotMatch(linkTerms('<p>Ett element i listan.</p>', 'python'), />element</);
  assert.equal(linkTerms('<p>En variabel.</p>', 'text'), '<p>En variabel.</p>');
});

test('å, ä och ö räknas som bokstäver i ordgränser', () => {
  assert.doesNotMatch(linkTerms('<p>Blockerad och återvärde.</p>', 'python'), /term-link/);
});
