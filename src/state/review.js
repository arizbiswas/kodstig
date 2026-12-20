// Daglig repetition. Varje avklarad lektion är ett begrepp i en kö. Ett begrepp
// kommer tillbaka efter 1, 3, 7, 14 och 30 dagar. Rätt på första försöket flyttar
// det ett steg längre bort, fel börjar om från en dag. Övningar som gick fel
// i lektionen eller i repetitionen kommer först nästa gång.
import { LESSON_BY_ID } from '../content/index.js';
import { fitsReview as fits } from '../content/assemble.js';
import { today } from './progression.js';
import { recall, weakestExercise, FADING } from './memory.js';
import { lessonConcepts } from '../content/concepts.js';

export const INTERVALS = [1, 3, 7, 14, 30];
export const SESSION_MAX = 5;

export function addDays(day, n) {
  const [y, m, d] = day.split('-').map(Number);
  return today(new Date(y, m - 1, d + n));
}

function hashStr(s) {
  let x = 2166136261;
  for (const c of s) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619); }
  return x >>> 0;
}

// Lektioner som klarades innan kön fanns får ett startläge: dags dagen efter.
export function itemOf(profile, lessonId) {
  const it = profile.review?.[lessonId];
  if (it) return it;
  const c = profile.completed?.[lessonId];
  if (!c) return null;
  return { box: 0, due: addDays(today(new Date(c.at)), 1), miss: [], ts: 0 };
}

/** Lägger in en nyss klarad lektion i kön, med de övningar som gick fel. */
export function scheduleLesson(p, lessonId, missed = [], day = today(), ts = Date.now()) {
  p.review ||= {};
  if (p.review[lessonId]) return p;
  p.review[lessonId] = { box: 0, due: addDays(day, 1), miss: [...new Set(missed)].sort((a, b) => a - b), ts };
  return p;
}

// Om lektionen har korta övningar som passar i ett repetitionspass står i
// innehållsförteckningen, så det går att räkna utan att ladda övningarna.
const reviewable = (id) => !!LESSON_BY_ID.get(id)?.reviewable;

/**
 * Spåren vars övningar behövs för dagens pass. Håller något begrepp på att
 * glömmas och passet inte är fullt, behövs spåren med klara lektioner också.
 */
export function sessionTracks(profile, day = today()) {
  const due = dueLessons(profile, day).slice(0, SESSION_MAX);
  const ids = due.length < SESSION_MAX && hasFading(profile, day) ? Object.keys(profile.completed || {}) : due;
  return [...new Set(ids.map((id) => LESSON_BY_ID.get(id)?.trackId).filter(Boolean))];
}
const hasFading = (profile, day) => Object.values(profile.memory || {}).some((m) => recall(m, day) < FADING);

/**
 * Klara lektioner som inte är dags enligt schemat, men vars begrepp håller på att
 * glömmas (minneskurvan). De fyller på passet, mest glömt först.
 */
export function fadingLessons(profile, day = today(), skip = new Set()) {
  if (!hasFading(profile, day)) return [];
  const out = [];
  for (const id of Object.keys(profile.completed || {})) {
    if (skip.has(id) || !reviewable(id)) continue;
    const lesson = LESSON_BY_ID.get(id);
    if (!lesson || !lesson.exercises) continue;
    const ps = lessonConcepts(lesson).map((c) => profile.memory?.[c]).filter(Boolean).map((m) => recall(m, day));
    if (!ps.length) continue;
    const low = Math.min(...ps);
    if (low < FADING) out.push({ id, low });
  }
  return out.sort((a, b) => a.low - b.low).map((x) => x.id);
}

/** Begrepp som är dags att repetera, äldst först. */
export function dueLessons(profile, day = today()) {
  return Object.keys(profile.completed || {})
    .filter(reviewable)
    .map((id) => ({ id, item: itemOf(profile, id) }))
    .filter((x) => x.item.due <= day)
    .sort((a, b) => (a.item.due < b.item.due ? -1 : a.item.due > b.item.due ? 1 : LESSON_BY_ID.get(a.id).order - LESSON_BY_ID.get(b.id).order))
    .map((x) => x.id);
}

/** Nästa dag då något blir dags, eller null om kön är tom. */
export function nextDue(profile, day = today()) {
  let best = null;
  for (const id of Object.keys(profile.completed || {})) {
    if (!reviewable(id)) continue;
    const d = itemOf(profile, id).due;
    if (d > day && (!best || d < best)) best = d;
  }
  return best;
}

/**
 * Dagens pass: högst SESSION_MAX frågor, en per begrepp. Begreppen blandas
 * (samma ordning hela dagen), så att man inte får spår och kapitel i följd.
 */
export function sessionFor(profile, day = today()) {
  const due = dueLessons(profile, day).slice(0, SESSION_MAX);
  const fill = due.length < SESSION_MAX ? fadingLessons(profile, day, new Set(due)).slice(0, SESSION_MAX - due.length) : [];
  const ids = [...due, ...fill].sort((a, b) => hashStr(`${day}:${a}`) - hashStr(`${day}:${b}`));
  return ids.map((id) => {
    const lesson = LESSON_BY_ID.get(id);
    const item = itemOf(profile, id);
    const missed = (item.miss || []).filter((i) => lesson.exercises[i] && fits(lesson.exercises[i], lesson));
    const pool = lesson.exercises.map((ex, i) => i).filter((i) => fits(lesson.exercises[i], lesson));
    // Utan tidigare fel: övningen vars begrepp är närmast att glömmas. Lika: dagens slump.
    let i = missed.length ? missed[0] : pool[hashStr(`${day}:${id}:${item.box}`) % pool.length];
    if (!missed.length && profile.memory && Object.keys(profile.memory).length) {
      const w = weakestExercise(profile, lesson, pool, day);
      const def = weakestExercise(profile, lesson, [i], day);
      if (w && w.score < def.score - 1e-9) i = w.i;
    }
    return { lesson, i, ex: lesson.exercises[i], missed: missed.includes(i), fading: fill.includes(id) };
  });
}

/** Sparar ett svar i repetitionen. ok = rätt på första försöket. */
export function recordReview(p, lessonId, i, ok, day = today(), ts = Date.now()) {
  const it = itemOf(p, lessonId);
  if (!it) return p;
  const box = ok ? Math.min(it.box + 1, INTERVALS.length - 1) : 0;
  const miss = new Set(it.miss || []);
  if (ok) miss.delete(i); else miss.add(i);
  p.review ||= {};
  p.review[lessonId] = { box, due: addDays(day, ok ? INTERVALS[box] : 1), miss: [...miss].sort((a, b) => a - b), ts };
  return p;
}

export const reviewKey = (day = today()) => `review:${day}`;
