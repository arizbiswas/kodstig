// Minneskurva per begrepp och skattad nivå per spår (fas 14).
//
// Minne: sannolikheten att man minns ett begrepp är p = 2^(−dagar / h), där h är
// begreppets halveringstid i dagar. Rätt på första försöket dubblar h (högst ett
// halvår), fel halverar den (minst en halv dag). Repetitionen frågar det man håller
// på att glömma, och kunskapskartan visar vad som sitter.
//
// Nivå: en enkel Elo-skattning per spår. Varje övning har en svårighet (kapitel,
// lektionstyp och övningstyp). Rätt mot en svår övning höjer mer än mot en lätt.
import { LESSON_BY_ID, TRACKS } from '../content/index.js';
import { conceptsOf, lessonConcepts, CONCEPT_BY_ID } from '../content/concepts.js';
import { today } from './progression.js';

export const H_START = 1;
export const H_MAX = 180;
export const H_MIN = 0.5;
export const FADING = 0.5;
export const SOLID = 0.8;

const dayNum = (day) => Math.round(new Date(`${day}T12:00:00Z`).getTime() / 86400000);

/** Sannolikheten att begreppet sitter i dag. */
export function recall(entry, day = today()) {
  if (!entry) return 0;
  const days = Math.max(0, dayNum(day) - dayNum(entry.last));
  return 2 ** (-days / entry.h);
}

/** Sparar ett svar för begreppen i en övning. ok = rätt på första försöket. */
export function recordConcepts(p, concepts, ok, day = today(), ts = Date.now()) {
  p.memory ||= {};
  for (const c of concepts) {
    const m = p.memory[c];
    const h = m ? (ok ? Math.min(H_MAX, m.h * 2) : Math.max(H_MIN, m.h / 2)) : (ok ? H_START * 2 : H_START);
    p.memory[c] = { h, last: day, n: (m ? m.n : 0) + 1, ts };
  }
  return p;
}

// ---------- Nivå per spår (Elo) ----------
const TYPE_D = { choice: 0, fill: 0.2, order: 0.3, findline: 0.4, trace: 0.5, code: 0.8, debug: 0.8, web: 0.7 };
/** Övningens svårighet på samma skala som elevens nivå (ungefär kapitelnummer). */
export function difficulty(lesson, ex) {
  return (lesson.chapterIndex || 0) + (lesson.tier - 1) * 0.15 + (TYPE_D[ex.type] ?? 0.5);
}
export const expected = (r, d) => 1 / (1 + Math.exp(-(r - d)));
export const K = 0.6;

/** Uppdaterar spårets nivå efter ett första försök. */
export function recordSkill(p, trackId, d, ok, ts = Date.now()) {
  p.skill ||= {};
  const s = p.skill[trackId] || { r: 0, n: 0 };
  const r = s.r + K * ((ok ? 1 : 0) - expected(s.r, d));
  p.skill[trackId] = { r: Math.round(r * 1000) / 1000, n: s.n + 1, ts };
  return p;
}

/** Ett svar i en lektion, repetition eller på Öva: uppdaterar både minne och nivå. */
export function recordAnswer(p, lesson, ex, ok, day = today(), ts = Date.now()) {
  if (!lesson || !ex) return p;
  const cs = conceptsOf(ex, lesson.lang);
  if (cs.length) recordConcepts(p, cs, ok, day, ts);
  if (lesson.lang !== 'text' && !lesson.pixel) recordSkill(p, lesson.trackId, difficulty(lesson, ex), ok, ts);
  return p;
}

/** Den skattade nivån som ett kapitel i spåret ("lagom svårt just nu"). */
export function levelChapter(profile, trackId) {
  const s = profile.skill?.[trackId];
  const track = TRACKS.find((t) => t.id === trackId);
  if (!s || s.n < 5 || !track) return null;
  const i = Math.max(0, Math.min(track.chapters.length - 1, Math.floor(s.r + 0.3)));
  return track.chapters[i];
}

/** Väljer den övning i en lektion vars begrepp är närmast att glömmas. */
export function weakestExercise(profile, lesson, indices, day = today()) {
  let best = null;
  for (const i of indices) {
    // Begrepp utan något svar än räknas inte: de har inget att glömma.
    const ps = conceptsOf(lesson.exercises[i], lesson.lang).map((c) => profile.memory?.[c]).filter(Boolean).map((m) => recall(m, day));
    const score = ps.length ? Math.min(...ps) : 1;
    if (!best || score < best.score - 1e-9) best = { i, score };
  }
  return best;
}

// ---------- Kunskapskartan ----------
/**
 * Status per begrepp: 'solid' (sitter), 'growing' (på väg), 'fading' (repetera)
 * eller 'new' (inte börjat). Begrepp från klara lektioner utan svar räknas som på väg.
 */
export function knowledgeMap(profile, trackId, day = today()) {
  const track = TRACKS.find((t) => t.id === trackId);
  if (!track) return [];
  const lang = track.lang;
  const order = [];
  const seenInDone = new Set();
  for (const ch of track.chapters) for (const l of ch.lessons) {
    const lesson = LESSON_BY_ID.get(l.id);
    if (!lesson || !lesson.exercises || lesson.pixel || lesson.game) continue;
    for (const c of lessonConcepts(lesson)) {
      if (!order.includes(c)) order.push(c);
      if (profile.completed?.[l.id]) seenInDone.add(c);
    }
  }
  return order.filter((c) => CONCEPT_BY_ID.get(c).langs.includes(lang)).map((c) => {
    const m = profile.memory?.[c];
    const p = recall(m, day);
    let status = 'new';
    if (m) status = p < FADING ? 'fading' : p >= SOLID && m.n >= 3 && m.h >= 4 ? 'solid' : 'growing';
    else if (seenInDone.has(c)) status = 'growing';
    return { id: c, name: CONCEPT_BY_ID.get(c).name, status, recall: m ? Math.round(p * 100) : null };
  });
}

/** Begrepp som sitter (samma regel som kunskapskartan). */
export function solidConcepts(profile, day = today()) {
  return Object.entries(profile.memory || {})
    .filter(([c, m]) => CONCEPT_BY_ID.has(c) && recall(m, day) >= SOLID && m.n >= 3 && m.h >= 4)
    .map(([c]) => c);
}

/** Begrepp som håller på att glömmas, mest glömt först. */
export function fadingConcepts(profile, day = today()) {
  return Object.entries(profile.memory || {})
    .map(([c, m]) => ({ c, p: recall(m, day) }))
    .filter((x) => x.p < FADING)
    .sort((a, b) => a.p - b.p)
    .map((x) => x.c);
}
