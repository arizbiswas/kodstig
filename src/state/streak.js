// En förlåtande svit (fas 12, masterplanens steg 4).
// - En dag räknas när en lektion blev klar eller dagens repetition eller utmaning
//   gjordes. Dagsmålet i minuter är en separat bonus och påverkar inte sviten.
// - Upp till två missade dagar per vecka (måndag till söndag) fryses automatiskt.
// - Varje dag med dagens repetition ger dessutom en förtjänad frysning, högst två i
//   lager. De går aldrig ut och används först när veckans automatiska är slut.
// - Sviten räknas fram genom historiken från första dagen, så den blir alltid
//   densamma på alla enheter.
import { activityByDay, pref } from './model.js';
import { today } from './progression.js';

export const FREEZES_PER_WEEK = 2;
export const EARNED_MAX = 2;
export const MILESTONES = [3, 7, 14, 30, 50, 100];
const DAY_NAMES = ['sön', 'mån', 'tis', 'ons', 'tor', 'fre', 'lör'];

function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
const weekOf = (d) => today(addDays(d, -((d.getDay() + 6) % 7)));
const noon = (key) => new Date(`${key}T12:00:00`);

export function streakInfo(profile, now = new Date()) {
  const goal = pref(profile, 'goal') * 60;
  const act = activityByDay(profile);
  const doneDays = new Set(Object.values(profile.completed || {}).map((c) => today(new Date(c.at))));
  const bonusKeys = Object.keys(profile.bonuses || {});
  const reviewDays = new Set(bonusKeys.filter((k) => /^review:/.test(k)).map((k) => k.split(':')[1]));
  const dailyDays = new Set(bonusKeys.filter((k) => /^daily:/.test(k)).map((k) => k.split(':')[1]));
  // Ett löst uppdrag räknas som en lektion.
  for (const k of bonusKeys) if (/^mission:/.test(k) && profile.bonuses[k].at) doneDays.add(today(new Date(profile.bonuses[k].at)));
  const counts = (d) => doneDays.has(d) || reviewDays.has(d) || dailyDays.has(d);
  const t = today(now);
  const countDays = [...doneDays, ...reviewDays, ...dailyDays].filter((d) => d <= t).sort();
  const first = countDays[0] || null;

  // Gå framåt dag för dag från första dagen till och med i går, sedan i dag om den räknas.
  let run = 0;
  let longest = 0;
  let stock = 0;
  const frozen = new Set();
  const earnedUsed = new Set();
  const autoUsed = {};
  if (first) {
    let d = noon(first);
    const end = noon(t);
    for (let guard = 0; guard < 3700 && d <= end; guard++, d = addDays(d, 1)) {
      const key = today(d);
      if (counts(key)) {
        run++;
        longest = Math.max(longest, run);
        if (reviewDays.has(key)) stock = Math.min(EARNED_MAX, stock + 1);
      } else if (key === t) {
        // I dag är inte slut än: inget gjort i dag bryter inte sviten.
      } else if (run > 0) {
        const w = weekOf(d);
        if ((autoUsed[w] || 0) < FREEZES_PER_WEEK) { autoUsed[w] = (autoUsed[w] || 0) + 1; frozen.add(key); }
        else if (stock > 0) { stock--; frozen.add(key); earnedUsed.add(key); }
        else { run = 0; frozen.clear(); earnedUsed.clear(); }
      }
    }
  }
  // Frysningar som inte längre binder ihop en levande svit visas inte.
  if (run === 0) frozen.clear();
  const thisWeek = weekOf(now);
  const autoThisWeek = autoUsed[thisWeek] || 0;

  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(now, i - 6);
    const key = today(d);
    return { key, name: DAY_NAMES[d.getDay()], ok: counts(key), frozen: frozen.has(key), earned: earnedUsed.has(key), secs: act[key] || 0, isToday: key === t };
  });
  return {
    // Huvudmåttet: hur många olika dagar man har kodat. Det kan bara växa.
    daysCoded: countDays.length ? new Set(countDays).size : 0,
    streak: run,
    longest,
    todayDone: counts(t),
    todaySecs: act[t] || 0,
    goalSecs: goal,
    goalDone: goal > 0 && (act[t] || 0) >= goal,
    week,
    everActive: !!first || Object.keys(act).length > 0,
    freezesLeft: Math.max(0, FREEZES_PER_WEEK - autoThisWeek),
    earnedFreezes: stock,
  };
}

/** Den högsta milstolpen som sviten har nått, eller 0. */
export function milestoneReached(streak) {
  let m = 0;
  for (const x of MILESTONES) if (streak >= x) m = x;
  return m;
}

/**
 * Den här veckan jämfört med förra (måndag till söndag): lektioner, aktiva
 * minuter och dagar med övning. Används i "Din vecka".
 */
export function weekSummary(profile, now = new Date()) {
  const thisStart = weekOf(now);
  const lastStart = today(addDays(noon(thisStart), -7));
  const bucket = (day) => (day >= thisStart ? 'cur' : day >= lastStart ? 'prev' : null);
  const out = { cur: { lessons: 0, minutes: 0, days: 0 }, prev: { lessons: 0, minutes: 0, days: 0 } };
  const days = { cur: new Set(), prev: new Set() };
  for (const c of Object.values(profile.completed || {})) {
    const day = String(c && c.at).slice(0, 10);
    const b = bucket(day);
    if (b) { out[b].lessons++; days[b].add(day); }
  }
  for (const [day, secs] of Object.entries(activityByDay(profile))) {
    const b = bucket(day);
    if (b) { out[b].minutes += secs / 60; if (secs >= 60) days[b].add(day); }
  }
  for (const k of Object.keys(profile.bonuses || {})) {
    const m = k.match(/^(?:review|daily):(\d{4}-\d{2}-\d{2})$/);
    const b = m && bucket(m[1]);
    if (b) days[b].add(m[1]);
  }
  for (const b of ['cur', 'prev']) { out[b].minutes = Math.round(out[b].minutes); out[b].days = days[b].size; }
  out.isMonday = now.getDay() === 1;
  return out;
}
