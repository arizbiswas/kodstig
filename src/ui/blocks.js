// Blockvärldens egna pixeltexturer. Allt ritas här i koden, pixel för pixel,
// med en fast slumpföljd så att texturerna ser likadana ut varje gång.
// Texturerna blir SVG-bilder (data-URL) som läggs i CSS-variabler, så att
// stilmallen kan använda dem som bakgrunder utan några bildfiler.

// Liten deterministisk slumpgenerator (mulberry32).
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Gör en SVG av ett rutnät med färger (null = genomskinlig).
// Rutor i rad med samma färg slås ihop så att bilden blir liten.
export function gridSvg(grid) {
  const h = grid.length;
  const w = grid[0].length;
  let rects = '';
  for (let y = 0; y < h; y++) {
    let x = 0;
    while (x < w) {
      const c = grid[y][x];
      let run = 1;
      while (x + run < w && grid[y][x + run] === c) run++;
      if (c) rects += `<rect x="${x}" y="${y}" width="${run}" height="1" fill="${c}"/>`;
      x += run;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" shape-rendering="crispEdges">${rects}</svg>`;
}
export const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

const make = (w, h, fn) => Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => fn(x, y)));
const pick = (r, list) => list[Math.floor(r() * list.length)];

// Brusig yta: vikter styr hur ofta varje färg kommer.
function noise(w, h, seed, colors, weights) {
  const r = rng(seed);
  const total = weights.reduce((a, b) => a + b, 0);
  return make(w, h, () => {
    let v = r() * total;
    for (let i = 0; i < colors.length; i++) { v -= weights[i]; if (v <= 0) return colors[i]; }
    return colors[0];
  });
}

const GRASS = ['#5fb43c', '#55a535', '#6cc449', '#4c9a30', '#79d055'];
const DIRT = ['#7b5534', '#6d4a2c', '#88603b', '#5f3f25', '#94693f'];

function grassTop() {
  return noise(16, 16, 11, GRASS, [5, 4, 3, 2, 1]);
}
function dirt(seed = 7) {
  const g = noise(16, 16, seed, DIRT, [5, 4, 3, 2, 1]);
  const r = rng(seed + 100);
  for (let i = 0; i < 4; i++) { const x = Math.floor(r() * 15); const y = Math.floor(r() * 15); g[y][x] = '#a59a8a'; g[y][x + 1] = '#8a8072'; }
  return g;
}
// Mossa som droppar över jordkanten, med en egen ojämn kontur.
function mossSide() {
  const g = dirt(23);
  const r = rng(41);
  for (let x = 0; x < 16; x++) {
    const depth = 3 + Math.floor(r() * 3) + (x % 5 === 2 ? 1 : 0);
    for (let y = 0; y < depth; y++) g[y][x] = pick(r, GRASS);
    g[depth][x] = '#3f7f25';
  }
  return g;
}
function stone(seed = 5, dark = false) {
  const base = dark ? ['#3d4038', '#363932', '#44473f', '#30322c', '#4b4e45'] : ['#8d918a', '#7f837c', '#999d95', '#72756f', '#a5a9a0'];
  const g = noise(16, 16, seed, base, [6, 4, 3, 2, 1]);
  const r = rng(seed + 9);
  const crack = dark ? '#262823' : '#5e615b';
  // Två korta sprickor och några ljusa korn.
  for (let k = 0; k < 2; k++) {
    let x = 2 + Math.floor(r() * 11); let y = 2 + Math.floor(r() * 11);
    for (let i = 0; i < 4; i++) { g[y][x] = crack; x = Math.min(15, Math.max(0, x + (r() < .5 ? 1 : -1))); y = Math.min(15, y + (r() < .6 ? 1 : 0)); }
  }
  return g;
}
function planks() {
  const r = rng(77);
  const woods = ['#a0713f', '#94673a', '#ad7c48', '#8a5f34'];
  return make(16, 16, (x, y) => {
    const row = Math.floor(y / 4);
    const yy = y % 4;
    if (yy === 3) return '#5c3d1f';
    const seam = row % 2 ? 11 : 4;
    if (x === seam) return '#5c3d1f';
    if (yy === 0) return '#b98a54';
    if ((x === seam + 2 || x === seam - 2) && yy === 1) return '#6e4a27';
    return r() < .18 ? woods[3] : woods[Math.floor(r() * 3)];
  });
}
function gold() {
  const r = rng(3);
  const g = make(16, 16, (x, y) => {
    if (x === 0 || y === 0) return '#fff0a8';
    if (x === 15 || y === 15) return '#b07a10';
    return pick(r, ['#f2c23a', '#eab52c', '#f7cf4e', '#e3a91f']);
  });
  // Små glimtar.
  [[3, 3], [4, 3], [3, 4], [10, 9], [11, 9], [11, 10], [6, 12]].forEach(([x, y]) => { g[y][x] = '#fff6c9'; });
  return g;
}
function leaves() {
  return noise(16, 16, 61, ['#2f7d2b', '#3b8f34', '#276b24', '#4aa33f', null], [5, 4, 3, 2, 1]);
}
function water() {
  const r = rng(91);
  return make(16, 16, (x, y) => {
    if ((y === 3 && x > 2 && x < 8) || (y === 10 && x > 8 && x < 14)) return '#9fe3ef';
    return pick(r, ['#2f8fb8', '#3399c2', '#2a84ab', '#3aa3cb']);
  });
}
function sand() {
  return noise(16, 16, 29, ['#e6d29a', '#dcc68a', '#efdca8', '#cfb877'], [5, 4, 2, 2]);
}

// Bergen långt bort: några toppar i olika höjd, snö överst och skugga på
// den sida som vetter bort från solen. Kanterna möts så att bilden går att upprepa.
export function mountainTile(w = 96, h = 40, seed = 17, colors = { rock: '#6a7ca0', shade: '#53648a', snow: '#eef3fb', snowShade: '#c4d0e6' }) {
  const r = rng(seed);
  const peaks = [{ x: 14, y: 6 }, { x: 40, y: 15 }, { x: 62, y: 3 }, { x: 84, y: 12 }].map((p) => ({ ...p, y: p.y + Math.floor(r() * 3) }));
  const heightAt = (x) => {
    let best = h;
    for (const p of peaks) for (const dx of [0, -w, w]) {
      const d = Math.abs(x - (p.x + dx));
      best = Math.min(best, p.y + Math.floor(d * 0.95) + (d % 3 === 1 ? 1 : 0));
    }
    return best;
  };
  const peakOf = (x) => peaks.reduce((a, p) => (Math.abs(x - p.x) < Math.abs(x - a.x) ? p : a), peaks[0]);
  return make(w, h, (x, y) => {
    const t = heightAt(x);
    if (y < t) return null;
    const p = peakOf(x);
    const right = x > p.x;
    if (y < p.y + 5 && y < t + 3) return right ? colors.snowShade : colors.snow;
    return right ? colors.shade : colors.rock;
  });
}
// Kullar med små granar.
export function hillTile(w = 80, h = 30, seed = 33) {
  const r = rng(seed);
  const tops = [];
  for (let x = 0; x < w; x++) tops.push(Math.round(14 + Math.sin((x / w) * Math.PI * 2) * 5 + Math.sin((x / w) * Math.PI * 6) * 2));
  const g = make(w, h, (x, y) => (y < tops[x] ? null : (y === tops[x] ? '#5caa3f' : ((x * 7 + y * 3) % 13 === 0 ? '#3f7d2e' : '#478b33'))));
  // Granar.
  [8, 29, 51, 66].forEach((cx) => {
    const base = tops[cx];
    const tall = 7 + Math.floor(r() * 4);
    for (let i = 0; i < tall; i++) {
      const half = Math.floor((tall - i) / 2.4);
      for (let dx = -half; dx <= half; dx++) { const x = cx + dx; const y = base - 1 - i; if (x >= 0 && x < w && y >= 0) g[y][x] = dx === -half ? '#2d6a2a' : '#235a22'; }
    }
    if (base < h) g[base][cx] = '#5a3b20';
  });
  return g;
}

let installed = false;
// Lägger texturerna som CSS-variabler på <html>. Görs en gång.
export function installBlockTextures(root = document.documentElement) {
  if (installed || !root) return;
  installed = true;
  const set = (name, grid) => root.style.setProperty(name, svgUrl(gridSvg(grid)));
  set('--tx-grass', grassTop());
  set('--tx-moss', mossSide());
  set('--tx-dirt', dirt());
  set('--tx-stone', stone());
  set('--tx-deep', stone(8, true));
  set('--tx-planks', planks());
  set('--tx-gold', gold());
  set('--tx-leaves', leaves());
  set('--tx-water', water());
  set('--tx-sand', sand());
}

// För tester: alla texturer som rutnät.
export const TEXTURES = { grassTop, mossSide, dirt, stone, planks, gold, leaves, water, sand };
