// Kontoprofilens datamodell och sammanslagning. Sammanslagningen är byggd så
// att den alltid är säker att köra igen: avklarade lektioner och bonusar är
// mängder med nyckel, så två enheter kan aldrig ge dubbla XP-belöningar.

export const MODEL_VERSION = 1;
// streak: sviten (dagar i rad) är ett val och av från början. Huvudmåttet är dagar du har kodat.
export const PREF_DEFAULTS = { name: '', track: 'python', goal: 10, sound: false, hud: true, streak: false };
const MAX_DRAFT = 20000;

export function emptyProfile(epoch = 0, prefs = {}) {
  return {
    v: MODEL_VERSION,
    epoch,
    prefs: { ...prefs },
    completed: {},
    lessons: {},
    lab: {},
    activity: {},
    bonuses: {},
    review: {},
    skipped: {},
    // Fas 14: minneskurva per begrepp och en skattad nivå per spår.
    memory: {},
    skill: {},
    // Masterplan V3: uppdrag (utkast, provade värden, belägg) och "Fortsätt där du var".
    missions: {},
    resume: null,
    levelSeen: 1,
    // Upplåsta märken {id: {at}}. badgesReady är false för profiler från före
    // märkeslistan: deras gamla märken sparas då tyst första gången.
    badges: {},
    badgesReady: true,
  };
}

export function clone(p) { return JSON.parse(JSON.stringify(p)); }

export function pref(p, key) {
  const e = p.prefs && p.prefs[key];
  return e && e.v !== undefined ? e.v : PREF_DEFAULTS[key];
}

export function normalize(raw) {
  const p = emptyProfile();
  if (!raw || typeof raw !== 'object') return p;
  const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  p.epoch = Number.isInteger(raw.epoch) ? raw.epoch : 0;
  p.prefs = obj(raw.prefs);
  p.completed = obj(raw.completed);
  p.lessons = obj(raw.lessons);
  p.lab = obj(raw.lab);
  p.activity = obj(raw.activity);
  p.bonuses = obj(raw.bonuses);
  p.review = obj(raw.review);
  p.skipped = obj(raw.skipped);
  p.memory = obj(raw.memory);
  p.skill = obj(raw.skill);
  p.missions = obj(raw.missions);
  p.resume = raw.resume && typeof raw.resume === 'object' && !Array.isArray(raw.resume) ? raw.resume : null;
  p.levelSeen = Number.isInteger(raw.levelSeen) ? raw.levelSeen : 1;
  p.badges = obj(raw.badges);
  p.badgesReady = raw.badgesReady === true || !hasProgress(p);
  return p;
}

const newer = (a, b) => ((b?.ts || 0) > (a?.ts || 0) ? b : a);
const earlier = (a, b) => {
  if (!a) return b;
  if (!b) return a;
  return (b.at || '') < (a.at || '') ? b : a;
};

// Ett uppdrag: det senaste arbetsläget vinner, men belägg från båda enheterna behålls
// (det tidigaste datumet för varje).
function mergeMission(a, b) {
  if (!a) return b;
  if (!b) return a;
  const base = { ...newer(a, b) };
  const pa = a.proofs || {}, pb = b.proofs || {};
  base.proofs = {};
  for (const k of new Set([...Object.keys(pa), ...Object.keys(pb)])) base.proofs[k] = earlier(pa[k], pb[k]);
  return base;
}

/** Slår ihop två profiler med samma epoch. Resultatet är oberoende av ordningen. */
export function merge(a, b) {
  a = normalize(a);
  b = normalize(b);
  const out = emptyProfile(Math.max(a.epoch, b.epoch));
  for (const k of new Set([...Object.keys(a.prefs), ...Object.keys(b.prefs)])) out.prefs[k] = newer(a.prefs[k], b.prefs[k]);
  for (const k of new Set([...Object.keys(a.completed), ...Object.keys(b.completed)])) out.completed[k] = earlier(a.completed[k], b.completed[k]);
  for (const k of new Set([...Object.keys(a.bonuses), ...Object.keys(b.bonuses)])) out.bonuses[k] = earlier(a.bonuses[k], b.bonuses[k]);
  for (const k of new Set([...Object.keys(a.lessons), ...Object.keys(b.lessons)])) out.lessons[k] = newer(a.lessons[k], b.lessons[k]);
  for (const k of new Set([...Object.keys(a.lab), ...Object.keys(b.lab)])) out.lab[k] = newer(a.lab[k], b.lab[k]);
  for (const k of new Set([...Object.keys(a.review), ...Object.keys(b.review)])) out.review[k] = newer(a.review[k], b.review[k]);
  for (const k of new Set([...Object.keys(a.skipped), ...Object.keys(b.skipped)])) out.skipped[k] = earlier(a.skipped[k], b.skipped[k]);
  for (const k of new Set([...Object.keys(a.memory), ...Object.keys(b.memory)])) out.memory[k] = newer(a.memory[k], b.memory[k]);
  for (const k of new Set([...Object.keys(a.skill), ...Object.keys(b.skill)])) out.skill[k] = newer(a.skill[k], b.skill[k]);
  for (const k of new Set([...Object.keys(a.missions), ...Object.keys(b.missions)])) out.missions[k] = mergeMission(a.missions[k], b.missions[k]);
  out.resume = a.resume || b.resume ? newer(a.resume, b.resume) : null;
  // Aktivitet sparas per enhet och dag; samma enhet tar max, olika enheter summeras vid visning.
  for (const dev of new Set([...Object.keys(a.activity), ...Object.keys(b.activity)])) {
    const da = a.activity[dev] || {}, db = b.activity[dev] || {};
    out.activity[dev] = {};
    for (const day of new Set([...Object.keys(da), ...Object.keys(db)])) out.activity[dev][day] = Math.max(da[day] || 0, db[day] || 0);
  }
  out.levelSeen = Math.max(a.levelSeen, b.levelSeen);
  for (const k of new Set([...Object.keys(a.badges), ...Object.keys(b.badges)])) out.badges[k] = earlier(a.badges[k], b.badges[k]);
  // Båda sidor måste ha märkeslistan, annars sparas gamla märken tyst en gång till.
  out.badgesReady = a.badgesReady && b.badgesReady;
  return out;
}

// ---------- Ändringar (muterar en klon) ----------
export function setPref(p, key, value, ts = Date.now()) {
  p.prefs[key] = { v: value, ts };
  return p;
}

export function saveLessonState(p, lessonId, state, ts = Date.now()) {
  const answers = {};
  for (const [k, v] of Object.entries(state.answers || {})) {
    answers[k] = typeof v === 'string' ? v.slice(0, MAX_DRAFT) : v;
  }
  p.lessons[lessonId] = { step: state.step || 0, answers, solved: state.solved || {}, missed: state.missed || [], ts };
  return p;
}

/** Markerar en lektion som avklarad. Returnerar true bara första gången. */
export function completeLesson(p, lessonId, at = new Date().toISOString()) {
  if (p.completed[lessonId]) return false;
  p.completed[lessonId] = { at };
  return true;
}

/** Markerar kapitel som testade ut. De låser upp det som kommer efter men ger ingen XP. */
export function skipChapters(p, chapterIds, at = new Date().toISOString()) {
  for (const id of chapterIds) if (!p.skipped[id]) p.skipped[id] = { at };
  return p;
}

/** Hämtar en bonus. Returnerar true bara om nyckeln inte redan fanns. */
export function claimBonus(p, key, data = {}, at = new Date().toISOString()) {
  if (p.bonuses[key]) return false;
  p.bonuses[key] = { ...data, at };
  return true;
}

export function addActivity(p, deviceId, day, seconds) {
  const dev = (p.activity[deviceId] ||= {});
  dev[day] = Math.min(24 * 3600, (dev[day] || 0) + seconds);
  return p;
}

export function activityByDay(p) {
  const out = {};
  for (const dev of Object.values(p.activity || {})) for (const [day, s] of Object.entries(dev)) out[day] = (out[day] || 0) + s;
  return out;
}

export function setLab(p, lang, code, ts = Date.now()) {
  p.lab[lang] = { code: String(code).slice(0, MAX_DRAFT), ts };
  return p;
}

export function hasProgress(p) {
  return Object.keys(p.completed || {}).length > 0 || Object.keys(p.lessons || {}).length > 0 || Object.keys(p.bonuses || {}).length > 0 || Object.keys(p.review || {}).length > 0 || Object.keys(p.skipped || {}).length > 0 || Object.keys(p.missions || {}).length > 0;
}

/** Ny profil efter nollställning: framsteg bort, inställningar kvar. */
export function resetProfile(p) {
  return emptyProfile(p.epoch + 1, clone(p.prefs));
}
