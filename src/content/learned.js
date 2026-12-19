// Sammanfattningen "Det här kan du nu" på slutskärmen.

/** "Det här kan du nu": lektionens egna sammanfattning, annars första meningen i varje stycke. */
export function learnedFrom(lesson, max = 3) {
  if (Array.isArray(lesson.summary) && lesson.summary.length) return lesson.summary.slice(0, max);
  return String(lesson.text || '').split(/\n{2,}/)
    .map((p) => p.trim()).filter((p) => p && !p.startsWith('```') && !p.startsWith('- '))
    .map((p) => { const m = /^(.+?[.!?])(\s|$)/s.exec(p.replace(/\n/g, ' ')); return (m ? m[1] : p).trim(); })
    .filter((s) => s.length >= 12 && s.length <= 220)
    .slice(0, max);
}
