// Appens egna ord (jargong) får inte bli fler i texterna. Se src/content/app-words.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { APP_WORDS } from '../../src/content/app-words.js';

const ROOT = new URL('../../src/', import.meta.url).pathname;
const files = (dir) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? files(p) : p.endsWith('.js') ? [p] : [];
});

// Bara texter: kommentarer räknas inte, och inte heller ord som ingår i kod (data-attribut, id:n).
function textOf(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n').filter((l) => !/^\s*(\/\/|\*)/.test(l)).map((l) => l.replace(/\s\/\/ .*$/, '')).join('\n');
}

test('appens egna ord blir inte fler', () => {
  const src = [...files(join(ROOT, 'ui')), ...files(join(ROOT, 'state'))].map((f) => textOf(readFileSync(f, 'utf8'))).join('\n');
  for (const w of APP_WORDS) {
    const first = w.word[0];
    const re = new RegExp(`(?<![\\p{L}\\-_.])${w.exact ? first : `[${first.toLowerCase()}${first.toUpperCase()}]`}${w.word.slice(1)}(?![\\p{L}\\-_])`, 'gu');
    const n = (src.match(re) || []).length;
    assert.ok(n <= w.max, `"${w.word}" står ${n} gånger (högst ${w.max}). Skriv hellre "${w.plain}", eller förklara ordet och höj max i app-words.js.`);
  }
});

test('varje eget ord har en förklaring', () => {
  for (const w of APP_WORDS) assert.ok(w.text.length > 20 && w.plain, w.word);
});
