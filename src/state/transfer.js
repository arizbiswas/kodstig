// Ta med dina framsteg (Masterplan V3, etapp 2): en fil att ladda ner och läsa in
// på en annan enhet eller i en annan webbläsare. Utan konto finns annars ingen
// väg att flytta det man har gjort.
//
// Inläsningen slår ihop filen med det som redan finns (samma säkra sammanslagning
// som mellan två enheter), så ingenting skrivs över och en klarad lektion kan inte
// ge XP två gånger. En trasig eller främmande fil ändrar ingenting.
import { normalize, merge, clone } from './model.js';
import { xpOf } from './progression.js';

export const EXPORT_FORMAT = 1;
const MAX_BYTES = 1500000;

/** Filens innehåll som text. */
export function exportProfile(p, now = new Date()) {
  const profile = clone(p);
  return JSON.stringify({ app: 'kodstig', format: EXPORT_FORMAT, exportedAt: now.toISOString(), profile }, null, 1);
}

export const exportName = (now = new Date()) => `kodstig-framsteg-${now.toISOString().slice(0, 10)}.json`;

/** Kort sammanfattning att visa innan något läses in. */
export function summarize(p) {
  return {
    lessons: Object.keys(p.completed || {}).length,
    missions: Object.keys(p.missions || {}).filter((k) => p.missions[k]?.proofs?.solved).length,
    drafts: Object.keys(p.lessons || {}).length + Object.keys(p.lab || {}).length,
    xp: xpOf(p).total,
  };
}

/**
 * Läser en exporterad fil. Kör aldrig något ur filen: den tolkas bara som data.
 * @returns {{ok:true, profile:object, summary:object, exportedAt:string} | {ok:false, message:string}}
 */
export function parseImport(text) {
  if (typeof text !== 'string' || !text.trim()) return { ok: false, message: 'Filen är tom.' };
  if (text.length > MAX_BYTES) return { ok: false, message: 'Filen är för stor för att vara en Kodstig-fil.' };
  let data;
  try { data = JSON.parse(text); } catch { return { ok: false, message: 'Det här är inte en Kodstig-fil. Ingenting har ändrats.' }; }
  if (!data || data.app !== 'kodstig' || typeof data.profile !== 'object' || data.profile === null) {
    return { ok: false, message: 'Det här är inte en Kodstig-fil. Ingenting har ändrats.' };
  }
  if (!Number.isInteger(data.format) || data.format > EXPORT_FORMAT) {
    return { ok: false, message: 'Filen kommer från en nyare version av Kodstig. Ladda om sidan och försök igen. Ingenting har ändrats.' };
  }
  const profile = normalize(data.profile);
  return { ok: true, profile, summary: summarize(profile), exportedAt: String(data.exportedAt || '') };
}

/** Slår ihop en inläst profil med den som finns. Muterar och returnerar en ny profil. */
export function applyImport(current, imported) {
  const incoming = clone(imported);
  // Filen får aldrig nollställa något: den räknas som samma "epok" som profilen här.
  incoming.epoch = current.epoch;
  const out = merge(current, incoming);
  out.epoch = current.epoch;
  return out;
}
