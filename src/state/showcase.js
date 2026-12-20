// Fas 15, visa vad du kan: mina projekt, diplom, märken och året i kod.
// Allt räknas fram ur profilen som redan finns. Inget nytt sparas och inget
// skickas någonstans: bilder och länkar skapas i webbläsaren.
import { LESSONS, TRACKS } from '../content/index.js';
import { BASE_CHAPTERS } from './progression.js';
import { recall, SOLID } from './memory.js';
import { streakInfo } from './streak.js';
import { activityByDay } from './model.js';


const CODE_LANGS = { python: 'python', csharp: 'csharp', web: 'web' };
const COMMENT = { python: '#', csharp: '//' };

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const doneOrSkipped = (p, l) => !!(p.completed?.[l.id] || p.skipped?.[l.chapterId]);

/**
 * Koden från ett avklarat miniprojekt. Python får alla lösta delar i ordning
 * (en senare def ersätter en tidigare). C# och webb får sista lösta delen,
 * eftersom delarna där oftast bygger vidare på varandra i samma fil.
 */
export function projectCode(lesson, state) {
  if (!lesson?.exercises || !state) return '';
  const parts = [];
  lesson.exercises.forEach((ex, i) => {
    const code = state.answers?.[i];
    if ((ex.type !== 'code' && ex.type !== 'web') || typeof code !== 'string' || !code.trim()) return;
    if (!state.solved?.[i]) return;
    parts.push({ i, code: code.trimEnd() });
  });
  if (!parts.length) return '';
  if (lesson.lang !== 'python') return parts[parts.length - 1].code;
  if (parts.length === 1) return parts[0].code;
  return parts.map((x, n) => `${COMMENT.python} Del ${n + 1}\n${x.code}`).join('\n\n');
}

/** Avklarade miniprojekt med sparad kod, nyast först. Kräver att spåret är laddat. */
export function myProjects(profile, lessons = LESSONS) {
  const out = [];
  for (const l of lessons) {
    if (l.tier !== 5 || l.pixel || !CODE_LANGS[l.trackId] || !profile.completed?.[l.id]) continue;
    const code = projectCode(l, profile.lessons?.[l.id]);
    out.push({ id: l.id, title: cap(l.title.replace(/^Miniprojekt:\s*/, '')), trackId: l.trackId, lang: CODE_LANGS[l.trackId], at: profile.completed[l.id].at, code });
  }
  return out.sort((a, b) => String(b.at).localeCompare(String(a.at)));
}

/** Grundkursen i ett spår: de första kapitlen, utan Pixelvärlden. */
export function baseLessons(trackId, lessons = LESSONS) {
  return lessons.filter((l) => l.trackId === trackId && l.chapterIndex < BASE_CHAPTERS && !l.pixel);
}

/**
 * Diplomstatus per spår. "grund" när grundkursen är klar, "hela" när varje
 * lektion i spåret är klar. Uttestade kapitel räknas, för de visar kunskapen.
 */
export function diplomaStatus(profile, trackId, lessons = LESSONS) {
  const base = baseLessons(trackId, lessons);
  const all = lessons.filter((l) => l.trackId === trackId && !l.pixel);
  const baseDone = base.filter((l) => doneOrSkipped(profile, l)).length;
  const allDone = all.filter((l) => doneOrSkipped(profile, l)).length;
  const kind = all.length && allDone === all.length ? 'hela' : base.length && baseDone === base.length ? 'grund' : null;
  const dates = all.map((l) => profile.completed?.[l.id]?.at).filter(Boolean).sort();
  return { kind, baseDone, baseTotal: base.length, allDone, allTotal: all.length, at: dates[dates.length - 1] || null };
}

// Märken: saker man har gjort, aldrig saker man har missat. Ingen jämförelse med andra.
export const BADGES = [
  { id: 'first', icon: '🌱', label: 'Första steget', desc: 'Klarade din första lektion.' },
  { id: 'ten', icon: '📗', label: 'Tio lektioner', desc: 'Tio lektioner klara.' },
  { id: 'fifty', icon: '📚', label: 'Femtio lektioner', desc: 'Femtio lektioner klara.' },
  { id: 'project', icon: '🛠️', label: 'Projektbyggare', desc: 'Byggde ditt första miniprojekt.' },
  { id: 'projects5', icon: '🏗️', label: 'Fem projekt', desc: 'Fem miniprojekt klara.' },
  { id: 'polyglot', icon: '🌍', label: 'Tre språk', desc: 'Har provat Python, C# och HTML/CSS.' },
  { id: 'git', icon: '🌿', label: 'Versionshanterare', desc: 'Klarade en lektion om Git.' },
  { id: 'streak7', icon: '🔥', label: 'En vecka i rad', desc: 'Övade sju dagar i rad.' },
  { id: 'streak30', icon: '☀️', label: 'En månad i rad', desc: 'Övade trettio dagar i rad.' },
  { id: 'review7', icon: '🔁', label: 'Repetitionsvan', desc: 'Gjorde dagens repetition sju gånger.' },
  { id: 'memory10', icon: '🧠', label: 'Det sitter', desc: 'Tio begrepp sitter ordentligt i minnet.' },
  { id: 'master', icon: '👑', label: 'Mästare', desc: 'Klarade en mästarutmaning.' },
  { id: 'diploma', icon: '🎓', label: 'Grundkurs klar', desc: 'Gick igenom grundkursen i ett spår.' },
];

export function earnedBadges(profile, lessons = LESSONS, now = new Date()) {
  const done = lessons.filter((l) => profile.completed?.[l.id]);
  const bonusKeys = Object.keys(profile.bonuses || {});
  const st = streakInfo(profile, now);
  const solid = Object.values(profile.memory || {}).filter((m) => recall(m) >= SOLID).length;
  const ok = {
    first: done.length >= 1,
    ten: done.length >= 10,
    fifty: done.length >= 50,
    project: done.some((l) => l.tier === 5),
    projects5: done.filter((l) => l.tier === 5).length >= 5,
    polyglot: ['python', 'csharp', 'web'].every((t) => done.some((l) => l.trackId === t)),
    git: done.some((l) => l.trackId === 'git'),
    streak7: Math.max(st.longest || 0, st.streak) >= 7,
    streak30: Math.max(st.longest || 0, st.streak) >= 30,
    review7: bonusKeys.filter((k) => k.startsWith('review:')).length >= 7,
    memory10: solid >= 10,
    master: bonusKeys.some((k) => k.startsWith('master:')),
    diploma: TRACKS.some((t) => diplomaStatus(profile, t.id, lessons).kind),
  };
  return BADGES.map((b) => ({ ...b, ok: !!ok[b.id] }));
}

const MONTHS = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december'];

/** Året i kod: en sammanfattning av ett kalenderår, bara från din egen profil. */
export function yearInCode(profile, year = new Date().getFullYear(), lessons = LESSONS) {
  const y = String(year);
  const inYear = (iso) => typeof iso === 'string' && iso.startsWith(y);
  const done = lessons.filter((l) => inYear(profile.completed?.[l.id]?.at));
  const act = activityByDay(profile);
  const days = new Set(Object.keys(act).filter((d) => d.startsWith(y) && act[d] > 0));
  for (const l of done) days.add(profile.completed[l.id].at.slice(0, 10));
  const minutes = Math.round(Object.entries(act).filter(([d]) => d.startsWith(y)).reduce((n, [, s]) => n + s, 0) / 60);
  const perMonth = new Array(12).fill(0);
  for (const l of done) perMonth[Number(profile.completed[l.id].at.slice(5, 7)) - 1]++;
  const best = perMonth.indexOf(Math.max(...perMonth));
  const tracks = TRACKS.filter((t) => done.some((l) => l.trackId === t.id)).map((t) => t.name);
  const concepts = Object.values(profile.memory || {}).filter((m) => m.ts && new Date(m.ts).getFullYear() === Number(year)).length;
  const reviews = Object.keys(profile.bonuses || {}).filter((k) => k.startsWith(`review:${y}`)).length;
  const first = done.map((l) => profile.completed[l.id].at).sort()[0] || null;
  return {
    year: Number(year),
    lessons: done.length,
    projects: done.filter((l) => l.tier === 5).length,
    days: days.size,
    minutes,
    bestMonth: done.length ? MONTHS[best] : null,
    perMonth,
    tracks,
    concepts,
    reviews,
    first,
  };
}
