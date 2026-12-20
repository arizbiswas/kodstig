// Delar som både hela läroplanen (full.js) och appens lata laddning (index.js) använder.

export const TIER_NAMES = {
  1: 'Grundlektion',
  2: 'Fördjupning',
  3: 'Funktioner och struktur',
  4: 'Tillämpning',
  5: 'Miniprojekt',
};

// Visningsordning i en lektion: först förutsäga, sedan pussla, fylla i och sist
// skriva egen kod. Sparade svar använder fortfarande övningens index i listan.
const STAIR = { choice: 0, order: 1, fill: 2, trace: 2.5, findline: 2.6 };
export function stairOrder(exercises) {
  return exercises.map((ex, i) => i).sort((a, b) => (STAIR[exercises[a].type] ?? 3) - (STAIR[exercises[b].type] ?? 3) || a - b);
}

// Första lektionen i varje spår är kort: högst fem lätta övningar (expertgranskningen,
// etapp B). Övningarna som inte visas finns kvar i listan, så sparade index håller,
// och de kan dyka upp i repetitionen senare.
export const FIRST_STEPS = {
  'py-print': [0, 2, 6, 1, 3],
  'cs-hello': [0, 1, 6, 2, 3],
  'web-headings': [0, 1, 6, 2, 3],
  'git-terminal': [0, 4, 1, 2, 3],
  'sql-intro': [0, 1, 2, 3, 4],
};

// Korta övningar passar i ett repetitionspass. Stora projektdelar gör det inte.
export function fitsReview(ex, lesson) {
  if (ex.type === 'choice' || ex.type === 'fill' || ex.type === 'findline' || ex.type === 'trace') return true;
  if (lesson.tier === 5) return false;
  return (ex.starter || '').split('\n').length <= 12;
}

// Det som bara behövs när man öppnar en lektion. Resten står i innehållsförteckningen.
export const BODY_KEYS = ['text', 'example', 'exampleInput', 'exercises', 'tryIt', 'setup'];

// Lektionens övningar: grundövningarna, sedan extraövningar och sist förutsägelser
// och ordningspussel. Index för gamla övningar ändras alltså aldrig.
// tryIt: förslag på saker att ändra i exemplet ("Prova själv"), om lektionen har några.
// practice: övningar från fas 13 (Hitta raden, Spåra, fler felsökningar), allra sist.
export function lessonBody(l, extra = {}, order = {}, tryIt = {}, practice = {}) {
  const before = [...l.exercises, ...(extra[l.id] || []), ...(order[l.id] || [])];
  const exercises = [...before, ...findLinesFrom(before), ...(practice[l.id] || [])];
  const short = FIRST_STEPS[l.id];
  const body = { exercises, sequence: short ? stairOrder(exercises).filter((i) => short.includes(i)) : stairOrder(exercises) };
  if (tryIt[l.id]) body.tryIt = tryIt[l.id];
  for (const k of BODY_KEYS) if (k !== 'exercises' && l[k] !== undefined) body[k] = l[k];
  return body;
}

// "Hitta raden" före en felsökning: när buggen sitter på exakt en rad får eleven
// först peka ut raden och sedan laga den. Skapas ur felsökningsövningen själv.
export function findLinesFrom(exercises) {
  const out = [];
  for (const ex of exercises) {
    if (ex.type !== 'debug' || !ex.starter || !ex.solution || ex.pixel || ex.game) continue;
    const a = ex.starter.split('\n');
    const b = ex.solution.split('\n');
    if (a.length !== b.length) continue;
    const diff = a.map((x, i) => (x.trim() !== b[i].trim() ? i : -1)).filter((i) => i >= 0);
    if (diff.length !== 1) continue;
    const ask = ex.prompt.split(/(?<=[.!?])\s+/).filter((t) => !/^(Rätta|Hitta|Laga)\b/.test(t)).join(' ');
    // Det som rättar felsökningen (utskrift, tester, indata) följer med, så att
    // testerna kan kontrollera att just den raden är felet.
    const { type, prompt, starter, solution, explain, hint, ...check } = ex;
    out.push({
      ...check,
      type: 'findline', derived: true,
      prompt: `${ask} Vilken rad har felet? Du lagar den i nästa övning.`,
      code: ex.starter, line: diff[0] + 1, fix: b[diff[0]],
      explain: 'Bra spårat! Att hitta raden är halva jobbet. Nu vet du var du ska laga.',
      hint: ex.hint,
    });
  }
  return out;
}

/** Innehållet för alla lektioner i ett spår: { lektions-id: { text, example, exercises, ... } }. */
export function trackBodies(track, extra, order, tryIt, practice) {
  const out = {};
  for (const ch of track.chapters) for (const l of ch.lessons) out[l.id] = lessonBody(l, extra, order, tryIt, practice);
  return out;
}

/** Fyller i fälten som resten av appen räknar med: spår, kapitel, ordning och krav. */
export function decorate(tracks, { keepRequires = false } = {}) {
  const LESSONS = [];
  const LESSON_BY_ID = new Map();
  for (const track of tracks) {
    let prev = null;
    track.chapters.forEach((ch, ci) => {
      ch.trackId = track.id;
      ch.index = ci;
      // Ett fristående kapitel (Pixelvärlden) kräver inte kapitlen före det.
      if (ch.standalone) prev = null;
      ch.lessons.forEach((l, li) => {
        l.trackId = track.id;
        l.chapterId = ch.id;
        l.lang = track.lang;
        l.order = LESSONS.length;
        l.numberInChapter = li + 1;
        l.chapterIndex = ci;
        // Förkunskapskrav: föregående lektion i spåret, plus eventuella extra krav.
        if (!keepRequires) l.requires = [...new Set([...(prev ? [prev.id] : []), ...(l.requires || [])])];
        LESSONS.push(l);
        LESSON_BY_ID.set(l.id, l);
        prev = l;
      });
    });
  }
  return { LESSONS, LESSON_BY_ID };
}
