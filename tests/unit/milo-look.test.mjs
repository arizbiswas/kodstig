import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { miloSvg, MOODS, MOOD_LABEL } from '../../src/ui/milo-moods.js';

test('Milo ritas i alla lägen med klasserna som animationerna behöver', () => {
  for (const m of MOODS) {
    const svg = miloSvg(m);
    for (const cls of ['milo-body', 'milo-head', 'milo-eyes', 'milo-wave', 'milo-arm-left', `mood-${m}`]) {
      assert.ok(svg.includes(cls), `${m} saknar ${cls}`);
    }
    assert.ok(svg.includes(`aria-label="${MOOD_LABEL[m]}"`));
    assert.ok(!svg.includes('undefined'), `${m} har undefined i sig`);
  }
});

test('varje Milo får egna gradient-id:n', () => {
  const ids = (s) => [...s.matchAll(/id="([^"]+)"/g)].map((x) => x[1]);
  const a = ids(miloSvg('wave')), b = ids(miloSvg('wave'));
  assert.ok(a.length >= 4);
  assert.equal(a.filter((x) => b.includes(x)).length, 0);
  // Alla url(#...) pekar på id:n i samma SVG.
  const svg = miloSvg('cheer');
  for (const [, ref] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids(svg).includes(ref), ref);
});

test('dekorativ Milo döljs för skärmläsare', () => {
  const svg = miloSvg('nod', { decorative: true });
  assert.ok(svg.includes('aria-hidden="true"'));
  assert.ok(!svg.includes('role="img"'));
});

test('ikonfilen är en fristående SVG av nya Milo', () => {
  const file = readFileSync(new URL('../../public/companions/milo.svg', import.meta.url), 'utf8');
  assert.ok(file.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
  assert.ok(file.includes('linearGradient') && file.includes('radialGradient'));
});
