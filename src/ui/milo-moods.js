// Milo i sex lägen, ritad i SVG och animerad med CSS. Samma kropp och huvud,
// men ögon, mun, armar och små tecken ändras. Se docs/milo.md för tonen.
//   wave    vinkar (hälsar, startsidan, nästa lektion)
//   think   funderar (medan eleven läser och svarar)
//   nod     nickar (rätt svar)
//   cheer   firar (lektionen klar)
//   comfort det är okej, försök igen (fel svar)
//   sleep   sover (efter en lång paus)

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

const EYES = {
  open: `<circle cx="47" cy="45" r="3.6" fill="#fff"/><circle cx="73" cy="45" r="3.6" fill="#fff"/>
      <circle cx="47.8" cy="44" r="1.3" fill="${INK}"/><circle cx="73.8" cy="44" r="1.3" fill="${INK}"/>`,
  up: `<circle cx="47" cy="45" r="3.6" fill="#fff"/><circle cx="73" cy="45" r="3.6" fill="#fff"/>
      <circle cx="48.6" cy="42.6" r="1.3" fill="${INK}"/><circle cx="74.6" cy="42.6" r="1.3" fill="${INK}"/>`,
  happy: `<path d="M43 46q4-5 8 0M69 46q4-5 8 0" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>`,
  soft: `<path d="M43.5 44.5q3.5 2.5 7 0M69.5 44.5q3.5 2.5 7 0" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="47" cy="47.5" r="1.2" fill="#fff"/><circle cx="73" cy="47.5" r="1.2" fill="#fff"/>`,
  closed: `<path d="M43 46h8M69 46h8" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>`,
};

const MOUTH = {
  smile: `<path d="M55 62c2 3 8 3 10 0" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`,
  big: `<path d="M54 61q6 8 12 0z" fill="#d9536a" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`,
  hmm: `<path d="M56 63q2-1.5 4 0t4 0" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`,
  gentle: `<path d="M56 62.5c1.5 1.6 6.5 1.6 8 0" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`,
  o: `<ellipse cx="60" cy="63" rx="2.2" ry="1.8" fill="${INK}"/>`,
};

// Den högra armen: vinkar, kliar sig på hakan, sträcks upp, kramar, vilar.
const ARM = {
  wave: `<ellipse cx="90" cy="70" rx="8" ry="12" fill="${INK}" transform="rotate(-35 90 70)"/>`,
  chin: `<ellipse cx="74" cy="72" rx="7" ry="11" fill="${INK}" transform="rotate(-60 74 72)"/>`,
  up: `<ellipse cx="92" cy="62" rx="7.5" ry="13" fill="${INK}" transform="rotate(-20 92 62)"/>`,
  down: `<ellipse cx="86" cy="92" rx="8" ry="12" fill="${INK}"/>`,
  hug: `<ellipse cx="78" cy="88" rx="8" ry="11" fill="${INK}" transform="rotate(35 78 88)"/>`,
};

const EXTRA = {
  think: `<g class="milo-extra"><circle cx="98" cy="30" r="3" fill="#cfc6e6"/><circle cx="106" cy="20" r="4.5" fill="#cfc6e6"/><circle cx="112" cy="8" r="6" fill="#cfc6e6"/></g>`,
  cheer: `<g class="milo-extra"><path d="M14 30l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z" fill="#f2c94c"/><path d="M104 40l2 4 4 .6-3 3 .7 4-3.7-2-3.7 2 .7-4-3-3 4-.6z" fill="#f2c94c"/></g>`,
  comfort: `<g class="milo-extra"><path d="M100 34c-3-5-11-3-9 3 1 3 6 6 9 9 3-3 8-6 9-9 2-6-6-8-9-3z" fill="#f28b9b"/></g>`,
  sleep: `<g class="milo-extra" font-family="system-ui, sans-serif" font-weight="800" fill="#8b7fc0"><text x="90" y="26" font-size="12">z</text><text x="100" y="16" font-size="15">z</text><text x="111" y="6" font-size="18">Z</text></g>`,
};

const PARTS = {
  wave: { eyes: 'open', mouth: 'smile', arm: 'wave' },
  think: { eyes: 'up', mouth: 'hmm', arm: 'chin' },
  nod: { eyes: 'happy', mouth: 'smile', arm: 'down' },
  cheer: { eyes: 'happy', mouth: 'big', arm: 'up' },
  comfort: { eyes: 'soft', mouth: 'gentle', arm: 'hug' },
  sleep: { eyes: 'closed', mouth: 'o', arm: 'down' },
};

/** Milo som SVG i ett av sex lägen. decorative: utan namn för skärmläsare. */
export function miloSvg(mood = 'wave', { decorative = false } = {}) {
  const m = PARTS[mood] ? mood : 'wave';
  const p = PARTS[m];
  const a11y = decorative ? 'aria-hidden="true" focusable="false"' : `role="img" aria-label="${MOOD_LABEL[m]}"`;
  return `<svg class="milo mood-${m}" viewBox="0 0 120 120" ${a11y}>
  <g class="milo-body">
    <ellipse cx="60" cy="92" rx="30" ry="24" fill="#fbfaf7" stroke="${INK}" stroke-width="2.5"/>
    <ellipse cx="44" cy="108" rx="10" ry="7" fill="${INK}"/>
    <ellipse cx="76" cy="108" rx="10" ry="7" fill="${INK}"/>
    <path d="M36 72c8 7 40 7 48 0l3 8c-10 8-44 8-54 0z" fill="#5fae7b" stroke="${INK}" stroke-width="2"/>
    <path d="M70 78l6 16 7-3-5-14z" fill="#4c9a68" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <ellipse class="milo-arm-left" cx="34" cy="92" rx="8" ry="12" fill="${INK}"/>
  </g>
  <g class="milo-wave">${ARM[p.arm]}</g>
  <g class="milo-head">
    <circle cx="32" cy="24" r="12" fill="${INK}"/>
    <circle cx="88" cy="24" r="12" fill="${INK}"/>
    <ellipse cx="60" cy="46" rx="34" ry="30" fill="#fbfaf7" stroke="${INK}" stroke-width="2.5"/>
    <ellipse cx="46" cy="45" rx="9" ry="11" fill="${INK}" transform="rotate(-20 46 45)"/>
    <ellipse cx="74" cy="45" rx="9" ry="11" fill="${INK}" transform="rotate(20 74 45)"/>
    <g class="milo-eyes">${EYES[p.eyes]}</g>
    <ellipse cx="38" cy="58" rx="6" ry="3.5" fill="#f7b6c2" opacity=".85"/>
    <ellipse cx="82" cy="58" rx="6" ry="3.5" fill="#f7b6c2" opacity=".85"/>
    <ellipse cx="60" cy="56" rx="5" ry="3.6" fill="${INK}"/>
    ${MOUTH[p.mouth]}
  </g>
  ${EXTRA[m] || ''}
</svg>`;
}
