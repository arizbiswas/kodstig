// Toppfältet: svit, dagsmålsring och XP. Syns på alla sidor i appen.
import { streakInfo } from '../state/streak.js';
import { levelInfo } from '../state/progression.js';

const R = 15;
const C = 2 * Math.PI * R;

export function goalRing(frac, { size = 36 } = {}) {
  const f = Math.max(0, Math.min(1, frac));
  return `<svg class="goal-ring${f >= 1 ? ' full' : ''}" viewBox="0 0 36 36" width="${size}" height="${size}" aria-hidden="true" focusable="false">
    <circle class="gr-bg" cx="18" cy="18" r="${R}"/>
    <circle class="gr-fg" cx="18" cy="18" r="${R}" stroke-dasharray="${(C * f).toFixed(2)} ${C.toFixed(2)}" transform="rotate(-90 18 18)"/>
    ${f >= 1 ? '<path class="gr-check" d="M12 18.5l4 4 8-8.5"/>' : ''}
  </svg>`;
}

export function hudHtml(profile, now = new Date()) {
  const s = streakInfo(profile, now);
  const info = levelInfo(profile);
  const mins = Math.round(s.todaySecs / 60);
  const goal = Math.round(s.goalSecs / 60);
  const frac = s.goalSecs ? s.todaySecs / s.goalSecs : 0;
  const streakLabel = `Svit: ${s.streak} ${s.streak === 1 ? 'dag' : 'dagar'} i rad${s.todayDone ? ', i dag är klar' : ''}`;
  return `<a class="hud-item hud-streak${s.todayDone ? ' lit' : ''}" href="#/utveckling" aria-label="${streakLabel}" title="${streakLabel}">
      <span class="hud-ico" aria-hidden="true">🔥</span><span class="hud-num">${s.streak}</span></a>
    <a class="hud-item hud-goal" href="#/installningar" aria-label="Dagsmål: ${Math.min(mins, goal)} av ${goal} minuter" title="Dagsmål: ${Math.min(mins, goal)} av ${goal} minuter">
      ${goalRing(frac, { size: 30 })}<span class="hud-num">${Math.min(mins, goal)}/${goal}<small> min</small></span></a>
    <a class="hud-item hud-xp" href="#/utveckling" aria-label="${info.xp} XP, nivå ${info.level}" title="Nivå ${info.level}, ${info.title}">
      <span class="hud-ico xp" aria-hidden="true">★</span><span class="hud-num">${info.xp}<small> XP</small></span></a>`;
}
