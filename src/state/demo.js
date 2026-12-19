// Demon på första sidan ger inga XP, men det eleven gjorde där ska följa med.
// Demons steg 2 och 3 är samma uppgifter som övningar i spårets första
// lektioner. När profilen startar markeras de som gjorda där.

export const DEMO_KEY = 'kodstig.demo';

// Uppgifterna i demon per spår, och hur motsvarande övning känns igen i lektionen.
export const DEMO_TRACK_STEPS = {
  python: [
    { lesson: 'py-var', match: (ex) => ex.type === 'choice' && ex.code === 'steg = 1\nprint(steg + 2)', answer: (ex) => ex.answer },
    { lesson: 'py-print', match: (ex) => ex.type === 'fill' && ex.answers.length === 1 && ex.answers[0].includes('print'), answer: () => ['print'] },
  ],
  web: [
    { lesson: 'web-headings', match: (ex) => ex.type === 'choice' && /huvudrubrik/.test(ex.prompt) && ex.options[ex.answer] === '<h1>', answer: (ex) => ex.answer },
    { lesson: 'web-headings', match: (ex) => ex.type === 'fill' && ex.code === '<h2>Om mig___', answer: () => ['</h2>'] },
  ],
  csharp: [
    { lesson: 'cs-hello', match: (ex) => ex.type === 'fill' && ex.answers.length === 1 && ex.answers[0].includes('WriteLine'), answer: () => ['WriteLine'] },
  ],
};
export const DEMO_STEPS = DEMO_TRACK_STEPS.python;

/** Sparar att demon är klar (i webbläsaren, tills en profil tar emot den). */
export function rememberDemo(storage, track = 'python', at = new Date().toISOString()) {
  try { storage.setItem(DEMO_KEY, JSON.stringify({ at, track: DEMO_TRACK_STEPS[track] ? track : 'python' })); } catch { /* privat läge */ }
}

/** Vilket spår demon gjordes i (äldre sparningar saknar spår och var Python). */
export function demoTrack(storage) {
  try {
    const raw = storage && storage.getItem(DEMO_KEY);
    if (!raw) return null;
    const t = JSON.parse(raw).track;
    return DEMO_TRACK_STEPS[t] ? t : 'python';
  } catch { return null; }
}

export function pendingDemo(storage) {
  try { return Boolean(storage && storage.getItem(DEMO_KEY)); } catch { return false; }
}

export function forgetDemo(storage) {
  try { storage.removeItem(DEMO_KEY); } catch { /* ignore */ }
}

/**
 * Markerar demons övningar som lösta i profilen. Rör inte lektioner som redan är
 * avklarade eller övningar som redan är lösta. Returnerar antalet nya steg.
 * @param p profilen (muteras)
 * @param lessonById (id) => lektion med övningar
 */
export function applyDemo(p, lessonById, ts = Date.now(), track = 'python') {
  let n = 0;
  for (const step of DEMO_TRACK_STEPS[track] || DEMO_STEPS) {
    if (p.completed[step.lesson]) continue;
    const lesson = lessonById(step.lesson);
    if (!lesson || !lesson.exercises) continue;
    const i = lesson.exercises.findIndex(step.match);
    if (i < 0) continue;
    const cur = p.lessons[step.lesson] || { step: 0, answers: {}, solved: {}, missed: [] };
    if (cur.solved && cur.solved[i]) continue;
    p.lessons[step.lesson] = {
      step: cur.step || 0,
      answers: { ...(cur.answers || {}), [i]: step.answer(lesson.exercises[i]) },
      solved: { ...(cur.solved || {}), [i]: true },
      missed: cur.missed || [],
      ts,
    };
    n++;
  }
  return n;
}
