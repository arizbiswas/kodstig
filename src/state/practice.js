// Öva (fas 13): Mina fel, Blandat, Kapitelkoll och Mästarutmaning.
// Allt är frivillig extraträning. Det ger ingen XP och ändrar inte sviten, men
// en rätt besvarad fråga i Mina fel tas bort från listan.
import { LESSONS, LESSON_BY_ID, TRACKS } from '../content/index.js';
import { fitsReview } from '../content/assemble.js';
import { difficulty } from './memory.js';

export const SESSION = 8;
export const CHECK = { size: 8, earlier: 4 };
export const MASTER = { size: 5, need: 5 };

// Samma blandning varje gång för samma frö, så att ett pass går att ladda om.
export function seeded(seed) {
  let x = 2166136261;
  for (const c of String(seed)) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619); }
  return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 100000) / 100000; };
}
function shuffle(list, rand) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/** Blandar så att samma lektion inte kommer två gånger i rad, om det går. */
export function interleave(items, rand = Math.random) {
  const groups = new Map();
  for (const it of shuffle(items, rand)) {
    const k = it.lesson.id;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(it);
  }
  const out = [];
  const lists = [...groups.values()];
  while (lists.some((l) => l.length)) {
    for (const l of lists) if (l.length) out.push(l.shift());
  }
  return out;
}

const quick = (ex, lesson) => fitsReview(ex, lesson) && ex.type !== 'web' && !ex.pixel && !ex.game && ex.type !== 'world';
const pool = (lesson, test = quick) => (lesson.exercises || []).map((ex, i) => ({ lesson, i, ex })).filter((x) => test(x.ex, lesson));

/** Övningar som gick fel, i klara lektioner (repetitionens lista) och i påbörjade. */
export function mistakes(profile) {
  const out = [];
  const seen = new Set();
  const add = (id, i) => {
    const lesson = LESSON_BY_ID.get(id);
    const key = `${id}#${i}`;
    if (!lesson || seen.has(key)) return;
    seen.add(key);
    out.push({ lessonId: id, i });
  };
  for (const [id, it] of Object.entries(profile.review || {})) for (const i of it.miss || []) add(id, i);
  for (const [id, st] of Object.entries(profile.lessons || {})) if (!profile.completed?.[id]) for (const i of st.missed || []) add(id, i);
  return out;
}

/** Spåren vars övningar behövs för Öva. */
export function practiceTracks(profile) {
  const ids = new Set([...Object.keys(profile.completed || {}), ...mistakes(profile).map((m) => m.lessonId)]);
  return [...new Set([...ids].map((id) => LESSON_BY_ID.get(id)?.trackId).filter(Boolean))];
}

/** Mina fel som ett pass (kräver att spåren är laddade). */
export function mistakeSession(profile, rand = Math.random) {
  const items = mistakes(profile)
    .map(({ lessonId, i }) => { const lesson = LESSON_BY_ID.get(lessonId); return { lesson, i, ex: lesson.exercises?.[i] }; })
    .filter((x) => x.ex && x.ex.type !== 'world' && x.ex.type !== 'game');
  return interleave(items, rand).slice(0, SESSION);
}

/** Tar bort en övning från Mina fel (när den är rätt på första försöket). */
export function clearMistake(p, lessonId, i, ts = Date.now()) {
  const it = p.review?.[lessonId];
  if (it && (it.miss || []).includes(i)) p.review[lessonId] = { ...it, miss: it.miss.filter((x) => x !== i), ts };
  const st = p.lessons?.[lessonId];
  if (st && (st.missed || []).includes(i)) p.lessons[lessonId] = { ...st, missed: st.missed.filter((x) => x !== i), ts };
  return p;
}

/** Blandat: korta frågor från klara lektioner, i alla spår, blandade. */
export function mixedSession(profile, rand = Math.random) {
  const done = LESSONS.filter((l) => profile.completed?.[l.id] && l.exercises);
  const picked = [];
  for (const lesson of shuffle(done, rand)) {
    const p = pool(lesson);
    if (!p.length) continue;
    // Lagom svårt: med en skattad nivå väljs övningen närmast strax över den.
    const s = profile.skill?.[lesson.trackId];
    if (s && s.n >= 5) {
      const target = s.r + 0.3;
      const best = p.slice().sort((a, b) => Math.abs(difficulty(a.lesson, a.ex) - target) - Math.abs(difficulty(b.lesson, b.ex) - target) || rand() - 0.5)[0];
      picked.push(best);
    } else picked.push(p[Math.floor(rand() * p.length)]);
    if (picked.length >= SESSION) break;
  }
  return interleave(picked, rand);
}

/** Kapitel man kan göra Kapitelkoll i: minst en klar lektion. */
export function checkableChapters(profile) {
  return TRACKS.flatMap((t) => t.chapters.filter((ch) => !ch.standalone && ch.lessons.some((l) => profile.completed?.[l.id])));
}

/**
 * Kapitelkoll: hälften från kapitlet, hälften från tidigare kapitel i spåret
 * (det man redan gjort). Inget betyg, bara en koll.
 */
export function chapterCheck(chapter, profile, rand = Math.random) {
  const track = TRACKS.find((t) => t.id === chapter.trackId);
  const own = shuffle(chapter.lessons.filter((l) => l.tier !== 5).flatMap((l) => pool(l)), rand);
  const before = track.chapters.slice(0, chapter.index).filter((c) => !c.standalone);
  const earlier = shuffle(before.flatMap((c) => c.lessons.filter((l) => l.tier !== 5 && profile.completed?.[l.id]).flatMap((l) => pool(l))), rand);
  const take = [];
  const nEarlier = Math.min(CHECK.earlier, earlier.length);
  // Högst en fråga per lektion först, sedan fylls det på.
  const spread = (list, n) => {
    const used = new Set();
    const out = [];
    for (const x of list) { if (out.length >= n) break; if (!used.has(x.lesson.id)) { used.add(x.lesson.id); out.push(x); } }
    for (const x of list) { if (out.length >= n) break; if (!out.includes(x)) out.push(x); }
    return out;
  };
  take.push(...spread(earlier, nEarlier));
  take.push(...spread(own, CHECK.size - take.length));
  return interleave(take, rand);
}

/**
 * Mästarutmaning: fem svårare uppgifter ur kapitlet (felsökning, spåra, hitta
 * raden och korta kodövningar först). Alla rätt på första försöket gör kapitlet till mästat.
 */
export function masterChallenge(chapter, rand = Math.random) {
  const hard = (ex, l) => ['debug', 'trace', 'findline', 'code', 'order'].includes(ex.type) && quick(ex, l);
  const lessons = chapter.lessons.filter((l) => l.tier !== 5);
  const list = shuffle(lessons.flatMap((l) => pool(l, hard)), rand);
  const used = new Set();
  const out = [];
  for (const x of list) { if (out.length >= MASTER.size) break; if (!used.has(x.lesson.id)) { used.add(x.lesson.id); out.push(x); } }
  for (const x of list) { if (out.length >= MASTER.size) break; if (!out.includes(x)) out.push(x); }
  return out;
}

export const masterKey = (chapterId) => `master:${chapterId}`;
export const isMastered = (profile, chapterId) => !!profile.bonuses?.[masterKey(chapterId)];
export const chapterDone = (profile, chapter) => chapter.lessons.every((l) => profile.completed?.[l.id]);
