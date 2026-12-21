// Milo i sex lägen, ritad i SVG och animerad med CSS. Samma kropp och huvud,
// men ögon, mun, armar och små tecken ändras. Se docs/milo.md för tonen.
//   wave    vinkar (hälsar, startsidan, nästa lektion)
//   think   funderar (medan eleven läser och svarar)
//   nod     nickar (rätt svar)
//   cheer   firar (lektionen klar)
//   comfort det är okej, försök igen (fel svar)
//   sleep   sover (efter en lång paus)
//
// Utseende (version 2, dec 2026): stort huvud och liten kropp, mjuk skuggning
// med gradienter, stora blanka ögon i droppformade ögonfläckar, ett litet
// bambuskott på huvudet, stickad grön halsduk med fransar och rosa trampdynor.
// Klasserna milo-body, milo-wave, milo-head, milo-eyes, milo-extra och
// milo-arm-left används av CSS-animationerna och måste finnas kvar.

export const MOODS = ['wave', 'think', 'nod', 'cheer', 'comfort', 'sleep'];

export const MOOD_LABEL = {
  wave: 'Milo vinkar',
  think: 'Milo funderar',
  nod: 'Milo nickar',
  cheer: 'Milo firar',
  comfort: 'Milo säger att det är okej',
  sleep: 'Milo sover',
};

const INK = '#2b2733';
const FUR_DARK = '#2f2a38';
const PINK = '#f4a3b5';

// Varje SVG får egna id:n för sina gradienter. Annars kan en dold Milo
// (display: none) ta gradienterna med sig för alla andra på sidan.
let seq = 0;

function defs(id) {
  return `<defs>
    <radialGradient id="${id}f" cx="42%" cy="30%" r="75%"><stop offset="0" stop-color="#ffffff"/><stop offset=".65" stop-color="#f7f4f8"/><stop offset="1" stop-color="#ddd6e6"/></radialGradient>
    <radialGradient id="${id}d" cx="38%" cy="28%" r="80%"><stop offset="0" stop-color="#4a4356"/><stop offset="1" stop-color="${FUR_DARK}"/></radialGradient>
    <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fd39a"/><stop offset="1" stop-color="#3e9a62"/></linearGradient>
    <radialGradient id="${id}c"><stop offset="0" stop-color="${PINK}" stop-opacity=".95"/><stop offset="1" stop-color="${PINK}" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}i" cx="50%" cy="65%" r="60%"><stop offset="0" stop-color="#8a6fd1"/><stop offset=".55" stop-color="#4b3a7a"/><stop offset="1" stop-color="#1c1626"/></radialGradient>
  </defs>`;
}

// Ögonen sitter i (46, 48) och (74, 48).
function eyes(kind, id) {
  const open = (dx = 0, dy = 0) => [46, 74].map((x) => `
      <circle cx="${x}" cy="48" r="6.2" fill="#fff"/>
      <circle cx="${x + dx}" cy="${48.6 + dy}" r="4.7" fill="url(#${id}i)"/>
      <circle cx="${x + dx}" cy="${49 + dy}" r="2.3" fill="#120e18"/>
      <circle cx="${x + dx + 1.7}" cy="${46.6 + dy}" r="1.8" fill="#fff"/>
      <circle cx="${x + dx - 1.8}" cy="${51 + dy}" r=".8" fill="#fff" opacity=".85"/>`).join('');
  switch (kind) {
    case 'up': return open(.9, -1.6);
    case 'happy': return `<path d="M40.5 50q5.5-7.5 11 0M68.5 50q5.5-7.5 11 0" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/>`;
    case 'soft': return `${open(0, .8)}
      <path d="M39.4 46.4q6.6-4 13.2 0V41h-13.2zM67.4 46.4q6.6-4 13.2 0V41h-13.2z" fill="${FUR_DARK}"/>`;
    case 'closed': return `<path d="M40.5 48q5.5 5 11 0M68.5 48q5.5 5 11 0" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>`;
    default: return open();
  }
}

const MOUTH = {
  smile: `<path d="M54.5 63.5q2.75 3.2 5.5 0q2.75 3.2 5.5 0" fill="none" stroke="${INK}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
  big: `<path d="M53.5 63q6.5 1.2 13 0q-1 8.5-6.5 8.5T53.5 63z" fill="#c9405e" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"/>
    <path d="M56.3 68.6q3.7-2.6 7.4 0q-1.5 2.6-3.7 2.6t-3.7-2.6z" fill="#ff8fa6"/>`,
  hmm: `<path d="M55.5 65q1.6-1.6 3.2 0t3.2 0t3.2 0" fill="none" stroke="${INK}" stroke-width="1.9" stroke-linecap="round"/>`,
  gentle: `<path d="M56 64c1.6 1.8 6.4 1.8 8 0" fill="none" stroke="${INK}" stroke-width="1.9" stroke-linecap="round"/>`,
  o: `<ellipse cx="60" cy="65.5" rx="2.1" ry="2.5" fill="${INK}"/>`,
};

// Armar ritas som tjocka, rundade streck från axeln till handen.
const limb = (d, id) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="12.6" stroke-linecap="round"/><path d="${d}" fill="none" stroke="url(#${id}d)" stroke-width="9.4" stroke-linecap="round"/>`;
// Rosa trampdyna: en stor dyna och tre tår. k skalar den.
const pad = (x, y, k = 1) => `<ellipse cx="${x}" cy="${y}" rx="${3.4 * k}" ry="${2.8 * k}" fill="${PINK}"/>
    <circle cx="${x - 3.2 * k}" cy="${y - 3.8 * k}" r="${1.25 * k}" fill="${PINK}"/><circle cx="${x}" cy="${y - 4.8 * k}" r="${1.25 * k}" fill="${PINK}"/><circle cx="${x + 3.2 * k}" cy="${y - 3.8 * k}" r="${1.25 * k}" fill="${PINK}"/>`;

// Den högra armen: vinkar (med trampdynan mot oss), handen vid hakan, sträcks upp, kramar, vilar.
const ARM = {
  wave: (id) => `${limb('M83 88Q97 80 104 60', id)}${pad(104, 61.5, .62)}`,
  chin: (id) => limb('M85 93Q86 76 71 71', id),
  up: (id) => `${limb('M83 86Q98 76 100 50', id)}${pad(100, 51.5, .62)}`,
  down: (id) => limb('M83 84Q90 92 86 101', id),
  hug: (id) => limb('M84 85Q81 97 66 96', id),
};

const sparkle = (x, y, r, fill) => `<path d="M${x} ${y - r}q${r * .18} ${r * .82} ${r} ${r}q-${r * .82} ${r * .18}-${r} ${r}q-${r * .18}-${r * .82}-${r}-${r}q${r * .82}-${r * .18} ${r}-${r}z" fill="${fill}"/>`;

const EXTRA = {
  think: `<g class="milo-extra"><circle cx="99" cy="32" r="2.6" fill="#d9d0f0" stroke="#b6a8e0" stroke-width="1"/><circle cx="106" cy="22" r="4" fill="#d9d0f0" stroke="#b6a8e0" stroke-width="1"/><ellipse cx="111" cy="9.5" rx="7" ry="6" fill="#d9d0f0" stroke="#b6a8e0" stroke-width="1"/><text x="111" y="12.5" font-family="ui-monospace, monospace" font-size="8" font-weight="800" fill="#6b5aa8" text-anchor="middle">?</text></g>`,
  cheer: `<g class="milo-extra">${sparkle(16, 34, 9, '#f6c445')}${sparkle(106, 40, 6, '#f6c445')}${sparkle(24, 12, 4.5, '#8fd6a8')}${sparkle(98, 14, 4, '#f4a3b5')}<circle cx="10" cy="54" r="1.8" fill="#8a6fd1"/><circle cx="112" cy="58" r="1.6" fill="#8fd6a8"/></g>`,
  comfort: `<g class="milo-extra"><path d="M103 30c-3.4-5.6-12.4-3.4-10.2 3.4 1.2 3.4 6.8 6.8 10.2 10.2 3.4-3.4 9-6.8 10.2-10.2 2.2-6.8-6.8-9-10.2-3.4z" fill="#f28b9b" stroke="#d9677b" stroke-width="1.2"/><circle cx="99.5" cy="32.5" r="1.6" fill="#fff" opacity=".8"/></g>`,
  sleep: `<g class="milo-extra" font-family="system-ui, sans-serif" font-weight="800" fill="#8b7fc0"><text x="92" y="34" font-size="11">z</text><text x="100" y="24" font-size="14">z</text><text x="108" y="15" font-size="16">Z</text></g>`,
};

const PARTS = {
  wave: { eyes: 'open', mouth: 'smile', arm: 'wave' },
  think: { eyes: 'up', mouth: 'hmm', arm: 'chin' },
  nod: { eyes: 'happy', mouth: 'smile', arm: 'down' },
  cheer: { eyes: 'happy', mouth: 'big', arm: 'up' },
  comfort: { eyes: 'soft', mouth: 'gentle', arm: 'hug' },
  sleep: { eyes: 'closed', mouth: 'o', arm: 'down' },
};

/**
 * Milo som SVG i ett av sex lägen.
 * decorative: utan namn för skärmläsare. label: eget namn i stället för lägets.
 * standalone: med xmlns, för en egen .svg-fil.
 */
export function miloSvg(mood = 'wave', { decorative = false, label = '', standalone = false } = {}) {
  const m = PARTS[mood] ? mood : 'wave';
  const p = PARTS[m];
  const id = `milo${++seq}`;
  const a11y = decorative ? 'aria-hidden="true" focusable="false"' : `role="img" aria-label="${label || MOOD_LABEL[m]}"`;
  const ns = standalone ? ' xmlns="http://www.w3.org/2000/svg"' : '';
  return `<svg${ns} class="milo mood-${m}" viewBox="0 0 120 120" ${a11y}>
  ${defs(id)}
  <ellipse cx="60" cy="115" rx="27" ry="3.6" fill="${INK}" opacity=".13"/>
  <g class="milo-body">
    <path d="M60 72c19 0 29 15 28.5 29.5C88 111 77 116 60 116s-28-5-28.5-14.5C31 87 41 72 60 72z" fill="url(#${id}f)" stroke="${INK}" stroke-width="2.2"/>
    <path d="M38 82c6-6 14-8 22-8s16 2 22 8c-1 5-4 8-8 9-4-4-9-5-14-5s-10 1-14 5c-4-1-7-4-8-9z" fill="url(#${id}d)"/>
    <ellipse cx="60" cy="101" rx="13" ry="10" fill="#fff" opacity=".75"/>
    <ellipse cx="45" cy="111" rx="11" ry="7" fill="url(#${id}d)" stroke="${INK}" stroke-width="1.6"/>
    <ellipse cx="75" cy="111" rx="11" ry="7" fill="url(#${id}d)" stroke="${INK}" stroke-width="1.6"/>
    ${pad(45, 113)}
    ${pad(75, 113)}
    <path d="M70 80l3.5 17.5 8.5-2.5-4.5-16.5z" fill="url(#${id}s)" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M73.5 97.5l-.6 3.4M76.4 96.7l-.2 3.4M79.3 95.8l.3 3.3M82 95l.9 3.2" stroke="#3e9a62" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M71.6 86.5l7.6-2.2M72.9 91.8l7.7-2.2" stroke="#d6f2df" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M33 73c9 7.5 45 7.5 54 0l2.6 8.4c-11 8.6-48 8.6-59.2 0z" fill="url(#${id}s)" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M40 79.6v5.4M48 81.6v5.4M56 82.4v5.4M64 82.4v5.4M72 81.6v5.4M80 79.6v5.4" stroke="#d6f2df" stroke-width="1.4" stroke-linecap="round" opacity=".75"/>
  </g>
  <g class="milo-head">
    <circle cx="30" cy="22" r="13" fill="url(#${id}d)" stroke="${INK}" stroke-width="2"/>
    <circle cx="90" cy="22" r="13" fill="url(#${id}d)" stroke="${INK}" stroke-width="2"/>
    <circle cx="31.5" cy="23.5" r="6" fill="#5d4f6e"/>
    <circle cx="88.5" cy="23.5" r="6" fill="#5d4f6e"/>
    <path d="M60 15c26 0 38 16 37.5 35C97 68 81 79 60 79S23 68 22.5 50C22 31 34 15 60 15z" fill="url(#${id}f)" stroke="${INK}" stroke-width="2.4"/>
    <path d="M60 16c1-4.5 3-8 6.5-10.5" fill="none" stroke="#3e9a62" stroke-width="2" stroke-linecap="round"/>
    <path d="M66 6c4.5-3.6 10.5-3.2 13 .2-4 3.2-9.6 3.4-13-.2z" fill="url(#${id}s)" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M62.5 10.5c-4.5-2.3-9.5-.8-11 2.3 3.8 2 8.6 1.2 11-2.3z" fill="url(#${id}s)" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M32 40c3-11 13-19 24-20" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>
    <path d="M51 39.5c5 4.5 4 15.5-4 18.6-8 3-14.6-4-12.4-11.4 2-6.6 10.4-12.2 16.4-7.2z" fill="url(#${id}d)"/>
    <path d="M69 39.5c-5 4.5-4 15.5 4 18.6 8 3 14.6-4 12.4-11.4-2-6.6-10.4-12.2-16.4-7.2z" fill="url(#${id}d)"/>
    <g class="milo-eyes">${eyes(p.eyes, id)}</g>
    <circle cx="34.5" cy="62" r="7" fill="url(#${id}c)"/>
    <circle cx="85.5" cy="62" r="7" fill="url(#${id}c)"/>
    <ellipse cx="60" cy="62.5" rx="11" ry="8" fill="#fff"/>
    <path d="M55.2 57.4q4.8-2.4 9.6 0q-.8 4.6-4.8 5.4q-4-.8-4.8-5.4z" fill="${INK}" stroke="${INK}" stroke-width="1" stroke-linejoin="round"/>
    <ellipse cx="58.4" cy="57.9" rx="1.8" ry=".9" fill="#fff" opacity=".7"/>
    ${MOUTH[p.mouth]}
  </g>
  <g class="milo-arm-left">${limb('M37 84Q30 92 34 101', id)}</g>
  <g class="milo-wave">${ARM[p.arm](id)}</g>
  ${EXTRA[m] || ''}
</svg>`;
}
