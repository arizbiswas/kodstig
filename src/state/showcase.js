// Fas 15, visa vad du kan: mina projekt, diplom, märken och året i kod.
// Allt räknas fram ur profilen som redan finns. Inget nytt sparas och inget
// skickas någonstans: bilder och länkar skapas i webbläsaren.
import { LESSONS, TRACKS } from '../content/index.js';
import { BASE_CHAPTERS, levelInfo, today } from './progression.js';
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
// Ett märke med `need` har en räknare och visar hur långt man har kommit.
// Hemliga märken (`secret`) visar bara en ledtråd tills de är upplåsta.
// Nya märken läggs alltid sist i sin grupp, och ett id byts aldrig (de sparas i profilen).
export const BADGE_GROUPS = [
  { id: 'lessons', label: 'Lektioner' },
  { id: 'projects', label: 'Miniprojekt' },
  { id: 'tracks', label: 'Språk och spår' },
  { id: 'habits', label: 'Vanor' },
  { id: 'memory', label: 'Repetition och minne' },
  { id: 'challenges', label: 'Utmaningar och uppdrag' },
  { id: 'secret', label: 'Hemliga märken' },
];

export const BADGES = [
  { id: 'first', group: 'lessons', icon: '🌱', label: 'Första steget', desc: 'Klarade din första lektion.' },
  { id: 'ten', group: 'lessons', icon: '📗', label: 'Tio lektioner', desc: 'Tio lektioner klara.', need: 10 },
  { id: 'l25', group: 'lessons', icon: '📘', label: 'Tjugofem lektioner', desc: 'Tjugofem lektioner klara.', need: 25 },
  { id: 'fifty', group: 'lessons', icon: '📚', label: 'Femtio lektioner', desc: 'Femtio lektioner klara.', need: 50 },
  { id: 'l100', group: 'lessons', icon: '🏛️', label: 'Hundra lektioner', desc: 'Hundra lektioner klara.', need: 100 },
  { id: 'l200', group: 'lessons', icon: '🗻', label: 'Tvåhundra lektioner', desc: 'Tvåhundra lektioner klara.', need: 200 },
  { id: 'level5', group: 'lessons', icon: '⭐', label: 'Nivå 5', desc: 'Nådde nivå 5.', need: 5 },
  { id: 'level10', group: 'lessons', icon: '🌟', label: 'Nivå 10', desc: 'Nådde nivå 10.', need: 10 },

  { id: 'project', group: 'projects', icon: '🛠️', label: 'Projektbyggare', desc: 'Byggde ditt första miniprojekt.' },
  { id: 'projects5', group: 'projects', icon: '🏗️', label: 'Fem projekt', desc: 'Fem miniprojekt klara.', need: 5 },
  { id: 'projects10', group: 'projects', icon: '🏘️', label: 'Tio projekt', desc: 'Tio miniprojekt klara.', need: 10 },
  { id: 'projects20', group: 'projects', icon: '🏙️', label: 'Byggmästare', desc: 'Tjugo miniprojekt klara.', need: 20 },
  { id: 'lab', group: 'projects', icon: '🧪', label: 'Experimenterare', desc: 'Skrev egen kod i Kodlabbet.' },

  { id: 'py1', group: 'tracks', icon: '🐍', label: 'Hej Python', desc: 'Klarade en lektion i Python.' },
  { id: 'cs1', group: 'tracks', icon: '🎯', label: 'Hej C#', desc: 'Klarade en lektion i C#.' },
  { id: 'web1', group: 'tracks', icon: '🖼️', label: 'Första webbsidan', desc: 'Klarade en lektion i HTML/CSS.' },
  { id: 'git', group: 'tracks', icon: '🌿', label: 'Versionshanterare', desc: 'Klarade en lektion om Git.' },
  { id: 'sql1', group: 'tracks', icon: '🔎', label: 'Databasdetektiv', desc: 'Klarade en lektion i SQL.' },
  { id: 'ai1', group: 'tracks', icon: '🤖', label: 'AI-nyfiken', desc: 'Klarade en lektion om AI.' },
  { id: 'polyglot', group: 'tracks', icon: '🌍', label: 'Tre språk', desc: 'Har provat Python, C# och HTML/CSS.', need: 3 },
  { id: 'alltracks', group: 'tracks', icon: '🧭', label: 'Världsresenär', desc: 'Klarade en lektion i alla sex spår.', need: 6 },
  { id: 'pixel', group: 'tracks', icon: '👾', label: 'Pixelkonstnär', desc: 'Klarade en lektion i Pixelvärlden.' },
  { id: 'diploma', group: 'tracks', icon: '🎓', label: 'Grundkurs klar', desc: 'Gick igenom grundkursen i ett spår.' },
  { id: 'diplomas3', group: 'tracks', icon: '📜', label: 'Tre grundkurser', desc: 'Gick igenom grundkursen i tre spår.', need: 3 },
  { id: 'wholetrack', group: 'tracks', icon: '🏆', label: 'Hela spåret', desc: 'Klarade varenda lektion i ett spår.' },

  { id: 'days7', group: 'habits', icon: '📅', label: 'Sju dagar med kod', desc: 'Har kodat sju olika dagar.', need: 7 },
  { id: 'days30', group: 'habits', icon: '☀️', label: 'Trettio dagar med kod', desc: 'Har kodat trettio olika dagar.', need: 30 },
  { id: 'days100', group: 'habits', icon: '🌳', label: 'Hundra dagar med kod', desc: 'Har kodat hundra olika dagar.', need: 100 },
  { id: 'hour1', group: 'habits', icon: '⏱️', label: 'En timme kod', desc: 'Sextio aktiva minuter sammanlagt.', need: 60 },
  { id: 'hour10', group: 'habits', icon: '⌛', label: 'Tio timmar kod', desc: 'Sexhundra aktiva minuter sammanlagt.', need: 600 },

  { id: 'review7', group: 'memory', icon: '🔁', label: 'Repetitionsvan', desc: 'Gjorde dagens repetition sju gånger.', need: 7 },
  { id: 'review30', group: 'memory', icon: '♻️', label: 'Repetitionsmästare', desc: 'Gjorde dagens repetition trettio gånger.', need: 30 },
  { id: 'daily1', group: 'memory', icon: '🎲', label: 'Dagens utmaning', desc: 'Klarade en dagens utmaning.' },
  { id: 'daily10', group: 'memory', icon: '🎯', label: 'Utmaningsjägare', desc: 'Klarade dagens utmaning tio gånger.', need: 10 },
  { id: 'memory10', group: 'memory', icon: '🧠', label: 'Det sitter', desc: 'Tio begrepp sitter ordentligt i minnet.', need: 10 },
  { id: 'memory25', group: 'memory', icon: '💡', label: 'Starkt minne', desc: 'Tjugofem begrepp sitter ordentligt i minnet.', need: 25 },
  { id: 'memory50', group: 'memory', icon: '🔮', label: 'Minnesmästare', desc: 'Femtio begrepp sitter ordentligt i minnet.', need: 50 },

  { id: 'master', group: 'challenges', icon: '👑', label: 'Mästare', desc: 'Klarade en mästarutmaning.' },
  { id: 'master5', group: 'challenges', icon: '💎', label: 'Kronsamlare', desc: 'Klarade fem mästarutmaningar.', need: 5 },
  { id: 'mission1', group: 'challenges', icon: '🗝️', label: 'Uppdragstagare', desc: 'Löste ditt första uppdrag.' },
  { id: 'missions5', group: 'challenges', icon: '🧩', label: 'Uppdragsproffs', desc: 'Löste fem uppdrag.', need: 5 },
  { id: 'skip', group: 'challenges', icon: '🚀', label: 'Hoppade framåt', desc: 'Testade ut ett kapitel du redan kunde.' },

  { id: 'morning', group: 'secret', icon: '🌅', label: 'Morgonpigg', desc: 'Klarade en lektion före klockan åtta.', hint: 'Har med tiden på dygnet att göra.' },
  { id: 'weekend', group: 'secret', icon: '🛋️', label: 'Helgkodare', desc: 'Klarade en lektion på en lördag eller söndag.', hint: 'Har med veckodagen att göra.' },
  { id: 'comeback', group: 'secret', icon: '🪃', label: 'Välkommen tillbaka', desc: 'Kom tillbaka och kodade efter minst en veckas paus.', hint: 'Pauser är okej.' },
];

export const BADGE_BY_ID = new Map(BADGES.map((b) => [b.id, b]));

const DAY_MS = 864e5;

/** Alla märken med `ok` och, för märken med räknare, `have` och `need`. */
export function earnedBadges(profile, lessons = LESSONS, now = new Date()) {
  const done = lessons.filter((l) => profile.completed?.[l.id]);
  const bonusKeys = Object.keys(profile.bonuses || {});
  const prefixed = (pre) => bonusKeys.filter((k) => k.startsWith(pre)).length;
  const st = streakInfo(profile, now);
  const solid = Object.values(profile.memory || {}).filter((m) => recall(m) >= SOLID).length;
  const projects = done.filter((l) => l.tier === 5).length;
  const inTrack = (t) => done.some((l) => l.trackId === t);
  const diplomas = TRACKS.map((t) => diplomaStatus(profile, t.id, lessons).kind);
  const minutes = Math.round(Object.values(activityByDay(profile)).reduce((n, s) => n + s, 0) / 60);
  const times = done.map((l) => new Date(profile.completed[l.id].at)).filter((d) => !Number.isNaN(d.getTime()));
  // Dagar med kod (lektioner, uppdrag, repetition, utmaning) i ordning, för att hitta en paus.
  const days = [...new Set([
    ...times.map((d) => today(d)),
    ...bonusKeys.map((k) => profile.bonuses[k]?.at).filter(Boolean).map((a) => today(new Date(a))),
  ])].sort();
  const comeback = days.some((d, i) => i > 0 && (new Date(`${d}T12:00:00`) - new Date(`${days[i - 1]}T12:00:00`)) / DAY_MS >= 7);
  const level = levelInfo(profile).level;
  const count = {
    first: done.length, ten: done.length, l25: done.length, fifty: done.length, l100: done.length, l200: done.length,
    level5: level, level10: level,
    project: projects, projects5: projects, projects10: projects, projects20: projects,
    polyglot: ['python', 'csharp', 'web'].filter(inTrack).length,
    alltracks: TRACKS.filter((t) => inTrack(t.id)).length,
    diplomas3: diplomas.filter(Boolean).length,
    days7: st.daysCoded, days30: st.daysCoded, days100: st.daysCoded,
    hour1: minutes, hour10: minutes,
    review7: prefixed('review:'), review30: prefixed('review:'),
    daily1: prefixed('daily:'), daily10: prefixed('daily:'),
    memory10: solid, memory25: solid, memory50: solid,
    master: prefixed('master:'), master5: prefixed('master:'),
    mission1: prefixed('mission:'), missions5: prefixed('mission:'),
  };
  const flag = {
    lab: Object.values(profile.lab || {}).some((x) => typeof x?.code === 'string' && x.code.trim()),
    py1: inTrack('python'), cs1: inTrack('csharp'), web1: inTrack('web'), git: inTrack('git'), sql1: inTrack('sql'), ai1: inTrack('ai'),
    pixel: done.some((l) => l.pixel),
    diploma: diplomas.some(Boolean),
    wholetrack: diplomas.includes('hela'),
    skip: Object.keys(profile.skipped || {}).length > 0,
    morning: times.some((d) => d.getHours() >= 4 && d.getHours() < 8),
    weekend: times.some((d) => d.getDay() === 0 || d.getDay() === 6),
    comeback,
  };
  const seen = profile.badges || {};
  return BADGES.map((b) => {
    const need = b.need || 1;
    const have = b.id in count ? count[b.id] : flag[b.id] ? 1 : 0;
    const ok = b.id in count ? have >= need : !!flag[b.id];
    return { ...b, ok, have: Math.min(have, need), need, at: ok ? seen[b.id]?.at || null : null };
  });
}

/**
 * Märken som är upplåsta men inte sparade i profilen än. När en gammal profil
 * får märkeslistan för första gången sparas de tysta (`quiet`), så att ingen får
 * en hel hög "Nytt märke" på en gång.
 */
export function unseenBadges(profile, lessons = LESSONS, now = new Date()) {
  const seen = profile.badges || {};
  return earnedBadges(profile, lessons, now).filter((b) => b.ok && !seen[b.id]);
}

/** Sparar märken som upplåsta. Muterar profilen (använd i store.update). */
export function recordBadges(profile, ids, at = new Date().toISOString()) {
  profile.badges ||= {};
  for (const id of ids) if (!profile.badges[id]) profile.badges[id] = { at };
  profile.badgesReady = true;
  return profile;
}

export function badgeToastText(list) {
  if (list.length === 1) return `${list[0].icon} Nytt märke: ${list[0].label}! Alla märken finns under Min utveckling.`;
  if (list.length <= 3) return `🏅 Nya märken: ${list.map((b) => b.label).join(', ')}! Alla märken finns under Min utveckling.`;
  return `🏅 ${list.length} nya märken! Se dem under Min utveckling.`;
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
