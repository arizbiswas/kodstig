// Blockvärldens egenritade texturer och dygnet i världen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TEXTURES, gridSvg, mountainTile, hillTile, rng } from '../../src/ui/blocks.js';

test('texturerna är 16×16 och ser likadana ut varje gång', () => {
  for (const [name, fn] of Object.entries(TEXTURES)) {
    const a = fn();
    assert.equal(a.length, 16, name);
    assert.ok(a.every((row) => row.length === 16), name);
    assert.deepEqual(fn(), a, `${name} är deterministisk`);
  }
});

test('gridSvg slår ihop rutor och ger giltig SVG', () => {
  const svg = gridSvg([['#000', '#000', null], ['#fff', null, '#fff']]);
  assert.match(svg, /^<svg [^>]*viewBox="0 0 3 2"/);
  assert.equal((svg.match(/<rect /g) || []).length, 3);
  assert.match(svg, /width="2" height="1" fill="#000"/);
});

test('bergen och kullarna går att upprepa utan skarv', () => {
  for (const tile of [mountainTile(), hillTile()]) {
    const h = tile.length;
    const top = (x) => tile.findIndex((row) => row[x] !== null);
    const last = tile[0].length - 1;
    assert.ok(Math.abs(top(0) - top(last)) <= 2, `kanterna möts (${top(0)} och ${top(last)})`);
    assert.ok(tile[h - 1].every((c) => c !== null), 'botten är hel');
  }
});

test('slumpföljden är fast för samma frö', () => {
  const a = rng(42); const b = rng(42);
  for (let i = 0; i < 5; i++) assert.equal(a(), b());
});
