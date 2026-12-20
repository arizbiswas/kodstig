// Kom igång-planen: frågornas svar och vad planen föreslår (utan DOM).
import { pref } from './model.js';

export const AIMS = [
  { id: 'curious', label: 'Jag är nyfiken', small: 'Se vad kod är, i lugn takt', track: 'python' },
  { id: 'games', label: 'Göra spel', small: 'Logik, poäng och figurer som rör sig', track: 'python' },
  { id: 'web', label: 'Bygga webbsidor', small: 'Egen sida med text, bilder och färg', track: 'web' },
  { id: 'apps', label: 'Appar, Unity eller jobb', small: 'Språket bakom många appar och spel', track: 'csharp' },
  { id: 'school', label: 'Skolan', small: 'Programmering 1 och liknande kurser', track: 'python' },
];
export const EXPERIENCE = [
  { id: 'none', label: 'Nej, aldrig', small: 'Perfekt, vi börjar från noll.' },
  { id: 'some', label: 'Lite grann', small: 'Du kan hoppa fram om det går för långsamt.' },
  { id: 'yes', label: 'Ja, jag har kodat', small: 'Gör nivåtestet och hoppa över det du kan.' },
];
export const GOALS = [
  { min: 5, label: '5 minuter', small: 'Lugnt. En kort lektion om dagen.' },
  { min: 10, label: '10 minuter', small: 'Lagom. Lektion och repetition.' },
  { min: 15, label: '15 minuter', small: 'Ambitiöst. Snabbare framåt.' },
];

/** Vilket spår planen föreslår: eget val går före, sedan demons spår, sedan målet, annars Python. */
export function suggestTrack(profile, aim, demo = null) {
  if (profile.prefs && profile.prefs.track) return pref(profile, 'track');
  if (demo) return demo;
  const a = AIMS.find((x) => x.id === aim);
  return a ? a.track : 'python';
}

/** Vad som händer första veckan, i ord. */
export function weekPlan(goal) {
  return [
    { day: 'Idag', text: 'Din första lektion. Fem korta övningar, cirka 8 minuter.' },
    { day: 'Dag 3', text: 'Andra lektionen. Det du lärde dig första dagen kommer tillbaka.' },
    { day: 'Dag 5', text: 'Första repetitionen. Begreppen från dag 1 kommer tillbaka, så att de fastnar.' },
    { day: 'Dag 7', text: 'En hel vecka, och ditt första kapitel är nästan klart.' },
  ];
}
