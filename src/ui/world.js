// Blockvärldens lilla dekorvärld högst upp på lärstigen. Allt är egenritad
// pixelkonst: himlen följer dygnet (gryning, dag, skymning, natt), berg och
// kullar ligger i lager, och tre saker går att klicka på: kistan med tips,
// Milo i pixelform och hönan. Allt är dekor och kan hoppas över.
import { h, esc, on, reducedMotion } from './dom.js';
import { gridSvg, svgUrl, mountainTile, hillTile, rng } from './blocks.js';

const TIPS = [
  'Läs felmeddelandet nerifrån och upp. Radnumret pekar ofta precis på problemet.',
  'Kör koden ofta. Små steg gör det lättare att se vad som ändrades.',
  'Fastnat? Förklara koden högt för dig själv, rad för rad. Det kallas gummianka-felsökning.',
  'Ge variabler namn som säger vad de innehåller, till exempel poang i stället för p.',
  'Det är helt normalt att något inte fungerar första gången. Så ser programmering ut för alla.',
  'Repetera en gammal lektion dagen efter. Då fastnar kunskapen bättre, och du får en liten bonus.',
  'Kopiera inte bara en lösning. Stäng den och skriv den själv, då lär du dig mer.',
  'I Python bestämmer indraget vad som hör ihop. Använd fyra mellanslag.',
  'I C# avslutas de flesta satser med semikolon.',
  'I CSS: väljare, klammer, egenskap, kolon, värde, semikolon.',
];

// Ritar en sprite från textrader: varje tecken är en färg, punkt är tomt.
export const px = (rows, colors, dy = 0) => rows.flatMap((row, y) => {
  const out = [];
  let x = 0;
  while (x < row.length) {
    const c = row[x];
    let run = 1;
    while (x + run < row.length && row[x + run] === c) run++;
    if (c !== '.' && colors[c]) out.push(`<rect x="${x}" y="${y + dy}" width="${run}" height="1" fill="${colors[c]}"/>`);
    x += run;
  }
  return out;
}).join('');

// Kistan: rundat lock med guldband och ett lås. Locket ritas för sig så att det kan öppnas.
const CHEST_COLORS = { k: '#2b1a0c', b: '#8a5a2b', d: '#a8733b', g: '#d9a72e', y: '#f5d45a' };
const CHEST_LID = px([
  '..kkkkkkkkkk..',
  '.kdgddddddgdk.',
  'kddgddddddgddk',
  'kbbgbbbbbbgbbk',
  'kggggggggggggk',
  'kkkkkyyyykkkkk',
], CHEST_COLORS);
const CHEST_BASE = px([
  'kbbgbykkybgbbk',
  'kddgdyyyydgddk',
  'kbbgbbbbbbgbbk',
  'kddgddddddgddk',
  'kbbgbbbbbbgbbk',
  'kkkkkkkkkkkkkk',
], CHEST_COLORS, 6);
const CHEST_GLOW = px([
  '....y....y....',
  '..y...yy...y..',
], { y: '#fff3a8' }, -2);

// Hönan: krämvit med brun stjärt och röd kam.
const HEN = px([
  '..rr.......',
  '.rrww......',
  '.wkwww.....',
  'owwwww...t.',
  '.Rwwwwwwwtt',
  '..wwwwwwwwt',
  '..wwbbbwwww',
  '..wwwbbwww.',
  '...wwwwww..',
  '....y..y...',
  '...yy.yy...',
], { r: '#d8392b', w: '#fbf3e0', k: '#1d1d1d', o: '#f0a020', R: '#e0523f', b: '#e1c99c', t: '#a86a32', y: '#e8a21b' });

// Milo, kompisen från resten av appen, här i pixelform med sin gröna halsduk.
const MILO = px([
  '.kk......kk.',
  'kkkwwwwwwkkk',
  '.kwwwwwwwwk.',
  'wkkkwwwwkkkw',
  'wkWkwwwwkWkw',
  'wkkwwwwwwkkw',
  'wwwwwkkwwwww',
  '.wwwwwwwwww.',
  '..gggggggg..',
  '.kkwwgGwwkk.',
  'kkkwwgGwwkkk',
  '.kkwwwwwwkk.',
  '..kkk..kkk..',
], { k: '#1c1c22', w: '#f5f5f0', W: '#ffffff', g: '#3fae5a', G: '#2c8a45' });

// Ett äppelträd med rund krona.
const TREE = px([
  '.....llll.....',
  '...llLLlllll..',
  '..lLLllllall..',
  '.lLlllllllllL.',
  '.lllllalllllll',
  'llllllllllllLl',
  'lllllllllalllL',
  '.lllllllllllL.',
  '..llllllllll..',
  '...lll..lll...',
  '......tt......',
  '......tT......',
  '......tt......',
  '.....tTtt.....',
  '....tt..tt....',
], { l: '#3f8a2e', L: '#5fb043', a: '#e04a3a', t: '#6b4a2b', T: '#55391f' });

const FLOWER = (c) => px(['.c.', 'cyc', '.c.', '.g.', 'gg.'], { c, y: '#ffe066', g: '#3f8a2e' });
const TUFT = px(['g...g', '.g.g.', 'gGgGg'], { g: '#4c9a30', G: '#6cc449' });
const LANTERN = px([
  '.kkk.',
  'kyyyk',
  'kyYyk',
  'kyyyk',
  '.kkk.',
  '..k..',
  '..k..',
  '..k..',
  '..k..',
  '..k..',
  '..k..',
  '.kkk.',
], { k: '#2a2420', y: '#f6c64a', Y: '#fff3b0' });
const BUTTERFLY = px(['p.p', 'pkp', '.k.'], { p: '#f28ab8', k: '#3a2a2a' });

const SUN = px([
  '....y..y....',
  '..y......y..',
  '....SSSS....',
  '...SsssSS...',
  'y.SssssssS.y',
  '..SsssssSS..',
  '..SssssSSS..',
  'y.SSssSSSS.y',
  '...SSSSSS...',
  '....SSSS....',
  '..y......y..',
  '....y..y....',
], { y: '#ffe9a0', S: '#ffcf3a', s: '#fff0a0' });
const MOON = px([
  '...mmmm...',
  '.mmMMm....',
  'mmMMm.....',
  'mMMm......',
  'mMMm......',
  'mMMm......',
  'mMMMm.....',
  '.mMMMmm...',
  '..mmMMMmm.',
  '....mmmm..',
], { m: '#c9d3ea', M: '#eef2fb' });
const CLOUD = px([
  '.....wwww.......',
  '...wwwwwwww.ww..',
  '.wwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwww',
  '.ssssssssssssss.',
], { w: '#ffffff', s: '#dfe9f3' });

// Dygnets fyra lägen.
export function phaseOf(d = new Date()) {
  const hr = d.getHours();
  if (hr >= 5 && hr < 8) return 'dawn';
  if (hr >= 8 && hr < 18) return 'day';
  if (hr >= 18 && hr < 21) return 'dusk';
  return 'night';
}
export function isNight(d = new Date()) { return phaseOf(d) === 'night'; }
const PHASE_TEXT = { dawn: 'Det gryr i världen.', day: 'Det är dag i världen.', dusk: 'Solen går ner i världen.', night: 'Det är natt i världen.' };

let layers = null;
const sceneLayers = () => {
  if (!layers) {
    layers = {
      far: svgUrl(gridSvg(mountainTile())),
      hills: svgUrl(gridSvg(hillTile())),
    };
  }
  return layers;
};

const sprite = (cls, w, hgt, body, attrs = '') => `<svg class="${cls}" viewBox="0 0 ${w} ${hgt}" shape-rendering="crispEdges" aria-hidden="true" ${attrs}>${body}</svg>`;

const BUBBLE_MS = 180;

const MILO_LINES = (info) => [
  info ? `Hej! Du är på nivå ${info.level}. En lektion i dag räcker gott.` : 'Hej! En lektion i dag räcker gott.',
  'Vet du vad? Alla som kodar fastnar ibland. Det är så man lär sig.',
  'Jag gillar bambu, och kod som går att läsa.',
  'Klicka på kistan om du vill ha ett tips.',
  'Prova att ändra något litet i koden och kör igen. Vad hände?',
];

export function renderWorld(info = null) {
  const phase = phaseOf();
  const night = phase === 'night';
  const L = sceneLayers();
  const r = rng(Date.now() % 100000);
  const stars = night ? Array.from({ length: 22 }, () => `<span class="star" style="left:${(r() * 98).toFixed(1)}%;top:${(r() * 55).toFixed(1)}%;--d:${(r() * 4).toFixed(2)}s"></span>`).join('') : '';
  const flies = night ? Array.from({ length: 6 }, (_, i) => `<span class="firefly" style="left:${8 + i * 15 + r() * 6}%;bottom:${30 + r() * 50}px;--d:${(r() * 3).toFixed(2)}s"></span>`).join('') : '';
  const el = h(`<section class="world ${phase}${night ? ' night' : ''}" aria-label="Dekorativ värld">
    <div class="sky" aria-hidden="true">
      ${stars}
      ${night ? '<span class="shooting"></span>' : ''}
      ${night ? sprite('moon', 10, 10, MOON) : sprite('sun', 12, 12, SUN)}
      ${sprite('cloud c1', 16, 5, CLOUD)}${sprite('cloud c2', 16, 5, CLOUD)}${sprite('cloud c3', 16, 5, CLOUD)}
      <div class="far" style="background-image:${esc(L.far)}"></div>
      <div class="hills" style="background-image:${esc(L.hills)}"></div>
    </div>
    <div class="ground" aria-hidden="true"><span class="pond"></span></div>
    <div class="props" aria-hidden="true">
      ${sprite('tree', 14, 15, TREE)}
      ${sprite('flower f1', 3, 5, FLOWER('#e8504a'))}${sprite('flower f2', 3, 5, FLOWER('#5b8def'))}${sprite('flower f3', 3, 5, FLOWER('#f2f2f2'))}${sprite('flower f4', 3, 5, FLOWER('#c779e8'))}
      ${sprite('tuft t1', 5, 3, TUFT)}${sprite('tuft t2', 5, 3, TUFT)}${sprite('tuft t3', 5, 3, TUFT)}
      ${night || phase === 'dusk' ? sprite('lantern', 5, 12, LANTERN) : ''}
      ${phase === 'day' ? sprite('butterfly', 3, 3, BUTTERFLY) : ''}
      ${info ? `<div class="sign"><span>Nivå ${esc(String(info.level))}</span><small>${esc(String(info.xp))} XP</small></div>` : ''}
      ${flies}
    </div>
    <button class="chest" type="button" aria-label="Öppna kistan och få ett tips" aria-expanded="false" aria-controls="chest-bubble">
      <svg viewBox="0 -3 14 15" shape-rendering="crispEdges" aria-hidden="true"><g class="chest-glow">${CHEST_GLOW}</g><g class="chest-base">${CHEST_BASE}</g><g class="chest-lid">${CHEST_LID}</g></svg>
    </button>
    <button class="milo-w" type="button" aria-label="Säg hej till Milo" aria-controls="milo-bubble">${sprite('', 12, 13, MILO)}</button>
    <button class="chicken" type="button" aria-label="Klappa hönan" aria-controls="chicken-bubble">${sprite('', 11, 11, HEN)}</button>
    <p class="bubble-w" id="chest-bubble" role="status" aria-live="polite" hidden></p>
    <p class="bubble-w" id="milo-bubble" role="status" aria-live="polite" hidden></p>
    <p class="bubble-w" id="chicken-bubble" role="status" aria-live="polite" hidden></p>
    <p class="world-time sr-only">${PHASE_TEXT[phase]}</p>
  </section>`);

  const owners = { chest: el.querySelector('.chest'), milo: el.querySelector('.milo-w'), chicken: el.querySelector('.chicken') };
  const bubbles = { chest: el.querySelector('#chest-bubble'), milo: el.querySelector('#milo-bubble'), chicken: el.querySelector('#chicken-bubble') };
  const timers = { chest: null, milo: null, chicken: null };
  const autoHide = { milo: null, chicken: null };
  let tipIndex = Math.floor(Math.random() * TIPS.length);
  let clucks = 0;
  let miloIndex = -1;
  const { chest } = owners;

  // Startar om en CSS-animation på ett element.
  const replay = (node, cls) => {
    node.classList.remove(cls);
    void node.getBoundingClientRect();
    node.classList.add(cls);
  };

  // Placerar bubblan ovanför sin ägare men inom världens kanter, med pilen mot ägaren.
  const place = (key) => {
    const b = bubbles[key];
    const w = el.getBoundingClientRect();
    const o = owners[key].getBoundingClientRect();
    const cx = o.left + o.width / 2 - w.left;
    const bw = b.offsetWidth;
    const left = Math.max(8, Math.min(w.width - bw - 8, cx - bw / 2));
    b.style.left = `${left}px`;
    b.style.bottom = `${w.bottom - o.top + 10}px`;
    b.style.setProperty('--tail', `${Math.max(14, Math.min(bw - 14, cx - left))}px`);
  };

  const showBubble = (key, html) => {
    const b = bubbles[key];
    clearTimeout(timers[key]);
    b.innerHTML = html;
    b.hidden = false;
    place(key);
    b.classList.remove('out');
    replay(b, 'in');
  };
  const hideBubble = (key) => {
    const b = bubbles[key];
    if (b.hidden || b.classList.contains('out')) return;
    clearTimeout(timers[key]);
    b.classList.remove('in');
    if (reducedMotion()) { b.hidden = true; } else {
      b.classList.add('out');
      timers[key] = setTimeout(() => { b.hidden = true; b.classList.remove('out'); }, BUBBLE_MS);
    }
    if (key === 'chest') { chest.setAttribute('aria-expanded', 'false'); chest.classList.remove('open'); }
  };
  const hideOthers = (keep) => Object.keys(bubbles).forEach((k) => { if (k !== keep) hideBubble(k); });
  const hideAll = () => hideOthers(null);
  const later = (key, ms) => { clearTimeout(autoHide[key]); autoHide[key] = setTimeout(() => hideBubble(key), ms); };

  const offs = [
    on(el, 'click', '.chest', () => {
      if (chest.getAttribute('aria-expanded') === 'true') { hideBubble('chest'); return; }
      hideOthers('chest');
      tipIndex = (tipIndex + 1) % TIPS.length;
      chest.setAttribute('aria-expanded', 'true');
      chest.classList.add('open');
      if (!reducedMotion()) replay(chest, 'pop');
      showBubble('chest', `<strong>Tips från kistan:</strong> ${esc(TIPS[tipIndex])}`);
    }),
    on(el, 'click', '.milo-w', () => {
      hideOthers('milo');
      const lines = MILO_LINES(info);
      miloIndex = (miloIndex + 1) % lines.length;
      if (!reducedMotion()) replay(owners.milo, 'jump');
      showBubble('milo', `<strong>Milo:</strong> ${esc(lines[miloIndex])}`);
      later('milo', 4200);
    }),
    on(el, 'click', '.chicken', () => {
      clucks++;
      hideOthers('chicken');
      if (!reducedMotion()) replay(owners.chicken, 'hop');
      showBubble('chicken', clucks % 7 === 0 ? 'Kluck! Du har klappat hönan sju gånger. Hon tycker om dig.' : ['Kluck!', 'Kluck kluck!', 'Pip?', 'Kluck! 🥚'][clucks % 4]);
      later('chicken', 2200);
    }),
  ];

  // Ett klick var som helst utanför figurerna och pratbubblorna stänger bubblorna.
  const onDocDown = (e) => {
    if (e.target.closest('.chest, .chicken, .milo-w, .bubble-w')) return;
    hideAll();
  };
  const onKey = (e) => {
    if (e.key === 'Escape' && Object.values(bubbles).some((b) => !b.hidden)) {
      const wasChest = !bubbles.chest.hidden;
      hideAll();
      if (wasChest && el.contains(document.activeElement)) chest.focus();
    }
  };
  document.addEventListener('pointerdown', onDocDown);
  document.addEventListener('keydown', onKey);

  return {
    el,
    destroy() {
      Object.values(autoHide).forEach(clearTimeout);
      Object.values(timers).forEach(clearTimeout);
      document.removeEventListener('pointerdown', onDocDown);
      document.removeEventListener('keydown', onKey);
      offs.forEach((f) => f());
    },
  };
}
