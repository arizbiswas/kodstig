// Uppdragens sparade läge och elevens belägg (Masterplan V3).
//
// Vi sparar bara det som behövs för att fortsätta: utkastet, vilka värden eleven
// har provat, vilken hjälp som visades och nästa steg som en mening. Ingen
// tangentlogg och ingen historik över varje fel.
//
// Belägg hålls isär, eftersom de betyder olika saker:
//   found        eleven valde själv ett värde som avslöjade felet
//   solved       villkoret klarar alla testvärden ({ at, help: 'none' | 'hint' | 'example' })
//   independent  löst utan exempel, i ett uppdrag som inte hade någon startkod
//   again        löst igen utan hjälp en senare dag (Spela om)
import { MISSIONS, MISSION_BY_ID, MISSION_XP } from '../content/missions.js';

const MAX_DRAFT = 200;

export const missionState = (p, id) => (p.missions && p.missions[id]) || {};

/** Sparar arbetsläget (utkast, provade värden, hjälp). Muterar p. */
export function saveMission(p, id, patch, ts = Date.now()) {
  const cur = missionState(p, id);
  const next = { ...cur, ...patch, ts };
  if (typeof next.draft === 'string') next.draft = next.draft.slice(0, MAX_DRAFT);
  if (Array.isArray(next.tested)) next.tested = next.tested.slice(-12);
  // Belägg tas aldrig bort av en senare ändring.
  next.proofs = { ...(cur.proofs || {}), ...(patch.proofs || {}) };
  for (const [k, v] of Object.entries(cur.proofs || {})) if (v) next.proofs[k] = v;
  (p.missions ||= {})[id] = next;
  return p;
}

/** Markerar uppdraget som löst. Ger XP en gång (som bonus) och returnerar true första gången. */
export function solveMission(p, id, help, at = new Date().toISOString()) {
  const m = MISSION_BY_ID.get(id);
  const prev = missionState(p, id).proofs || {};
  const proofs = { solved: { at, help } };
  if (help === 'none' && m && !m.starter) proofs.independent = { at };
  // Löst igen, utan hjälp, en annan dag än första gången: ett starkare belägg.
  if (help === 'none' && prev.solved && String(prev.solved.at).slice(0, 10) !== String(at).slice(0, 10)) proofs.again = { at };
  saveMission(p, id, { proofs });
  const key = `mission:${id}`;
  if (p.bonuses[key]) return false;
  p.bonuses[key] = { at, xp: MISSION_XP };
  return true;
}

/** "Fortsätt där du var": en mening om nästa steg och vart den leder. */
export function setResume(p, resume, ts = Date.now()) {
  p.resume = resume ? { ...resume, ts } : { ts, cleared: true };
  return p;
}
export const resumeOf = (p) => (p.resume && !p.resume.cleared && p.resume.href ? p.resume : null);

/** Nästa uppdrag att erbjuda i ett spår: det första som inte är löst. */
export function nextMission(p, track = 'python') {
  return MISSIONS.find((m) => m.track === track && !missionState(p, m.id).proofs?.solved) || null;
}

/** Belägg som meningar, för slutet av uppdraget och Min utveckling. */
export function proofLines(p, id) {
  const m = MISSION_BY_ID.get(id);
  const pr = missionState(p, id).proofs || {};
  const out = [];
  if (pr.found) out.push('Du hittade själv värdet som avslöjade felet.');
  if (pr.solved) {
    out.push(pr.solved.help === 'example' ? `Du fick ${m ? m.title.toLowerCase() : 'uppdraget'} att fungera med ett exempel.`
      : pr.solved.help === 'hint' ? 'Du löste det med en ledtråd.'
        : 'Du löste det utan hjälp.');
  }
  if (pr.independent) out.push(m?.lang === 'gitignore' ? 'Du skrev hela raden själv, utan startkod.' : 'Du skrev hela villkoret själv, utan startkod.');
  if (pr.again) out.push('Du löste det igen en annan dag, utan hjälp.');
  return out;
}
