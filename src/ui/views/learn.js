// Lär dig: spårval, nästa steg, dagens utmaning och en slingrande lärstig
// med sex kapitel per spår. Ett kapitel i taget kan vara öppet.
import { h, esc, on, announce, toast } from '../dom.js';
import { ICONS } from '../icons.js';
import { TRACKS, LESSONS, TIER_NAMES, trackById, trackLoaded, loadTrack } from '../../content/index.js';
import { quizPool, TEST_OUT } from '../../state/placement.js';
import { pref, setPref, claimBonus } from '../../state/model.js';
import { isIosBrowserTab } from '../../state/persist.js';
import { dueLessons, nextDue, reviewKey, SESSION_MAX } from '../../state/review.js';
import { DAILY_XP, today, isUnlocked, availableLessons, nextStepAdvice, canClaimDaily, trackProgress, levelInfo, lessonMinutes } from '../../state/progression.js';
import { REMINDER_TIMES, buildIcs, downloadIcs, appUrl } from '../../state/reminder.js';
import { currentTheme } from '../theme.js';
import { renderWorld } from '../world.js';
import { renderExercise } from '../exercise.js';
import { miloSvg } from '../milo-moods.js';
import { weekSummary, streakInfo } from '../../state/streak.js';
import { weekCard } from './progress.js';
import { isMastered } from '../../state/practice.js';
import { SCENARIOS } from '../../content/scenarios.js';
import { activityByDay } from '../../state/model.js';
import { resumeOf, setResume, nextMission } from '../../state/missions.js';

// Ett litet märke per spår: färg och kort tecken, aldrig bara färg.
export const TRACK_BADGE = { python: 'Py', csharp: 'C#', web: '</>', git: 'git', sql: 'SQL', ai: 'AI' };
export const trackBadge = (id, cls = '') => `<span class="track-badge ${cls}" data-tc="${esc(id)}" aria-hidden="true">${esc(TRACK_BADGE[id] || id.slice(0, 2))}</span>`;

// Sicksack för noderna på spelbrädet: -1 till 1, multipliceras med en bredd i CSS.
const ZIG = [0, 0.55, 0.9, 0.55, 0, -0.55, -0.9, -0.55];

// Dagar sedan eleven senast övade (för Välkommen tillbaka).
export function daysAway(profile, now = new Date()) {
  const days = [...Object.keys(activityByDay(profile)), ...Object.values(profile.completed || {}).map((c) => String(c.at).slice(0, 10))].sort();
  const last = days[days.length - 1];
  if (!last) return 0;
  return Math.floor((now - new Date(`${last}T12:00:00`)) / 86400000);
}

// En mjuk kurva genom punkterna (samma som lärstigen).
function curve(pts) {
  return pts.map((p, i) => {
    if (i === 0) return `M${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    const a = pts[i - 1];
    const my = (a.y + p.y) / 2;
    return `C${a.x.toFixed(1)} ${my.toFixed(1)} ${p.x.toFixed(1)} ${my.toFixed(1)} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }).join(' ');
}

function hashStr(s) {
  let x = 2166136261;
  for (const c of s) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619); }
  return x >>> 0;
}

// Dagens utmaning: en kort fråga från något du redan har gjort i spåret.
export function dailyExercise(profile, track, day = today()) {
  const lessons = track.chapters.flatMap((c) => c.lessons);
  const done = lessons.filter((l) => profile.completed?.[l.id]);
  const pool = (done.length ? done : lessons.slice(0, 1)).flatMap((l) => (l.exercises || [])
    .map((ex, i) => ({ ex, lesson: l, i }))
    .filter((x) => x.ex.type === 'choice' || x.ex.type === 'fill'));
  if (!pool.length) return null;
  return pool[hashStr(`${day}:${track.id}`) % pool.length];
}

export function chapterState(profile, ch) {
  const done = ch.lessons.filter((l) => profile.completed?.[l.id]).length;
  if (done === ch.lessons.length) return { status: 'done', done };
  if (profile.skipped?.[ch.id]) return { status: 'skipped', done };
  if (done > 0 || isUnlocked(profile, ch.lessons[0])) return { status: 'open', done };
  return { status: 'locked', done };
}

export function render(ctx, params = {}) {
  const { store } = ctx;
  let track = trackById(pref(store.state, 'track'));
  let openChapter = params.kapitel && track.chapters.some((c) => c.id === params.kapitel) ? params.kapitel : null;
  if (params.kapitel && !openChapter) {
    // Kapitel från ett annat spår: byt spår så att länken fungerar.
    const t = TRACKS.find((x) => x.chapters.some((c) => c.id === params.kapitel));
    if (t) { track = t; openChapter = params.kapitel; store.update((p) => setPref(p, 'track', t.id)); }
  }

  const el = h(`<section class="page learn" aria-labelledby="learn-h">
    <header class="page-head">
      <h1 id="learn-h">Lär dig</h1>
      <p class="muted greeting"></p>
    </header>
    <div class="world-slot"></div>
    <div class="resume-slot"></div>
    <details class="track-fold">
      <summary><span class="tf-now"></span><span class="tf-change">Byt spår</span></summary>
      <div class="track-switch" role="group" aria-label="Välj spår">
        ${TRACKS.map((t) => `<button class="track-btn" type="button" data-track="${t.id}">${trackBadge(t.id)}<span class="tb-text"><span class="tb-name">${esc(t.name)}</span><small></small></span></button>`).join('')}
      </div>
    </details>
    <section class="board-wrap" aria-labelledby="board-h">
      <div class="board-slot"></div>
      <div class="board-side">
        <div class="next-slot"></div>
        <div class="side-cards"><div class="mission-slot"></div><div class="offer-slot"></div><div class="review-slot"></div><div class="daily-slot"></div><div class="week-slot"></div></div>
      </div>
    </section>
    <section class="path-wrap" aria-labelledby="path-h">
      <h2 id="path-h" class="path-h">Alla kapitel i ${esc(track.name)}</h2>
      <div class="path">
        <svg class="path-line" aria-hidden="true" focusable="false"><path class="path-bg"/><path class="path-done"/></svg>
        <ol class="stations"></ol>
      </div>
      <div class="chapter-slot"></div>
    </section>
  </section>`);

  const worldSlot = el.querySelector('.world-slot');
  let world = null;
  let daily = null;
  const mountWorld = () => {
    if (world) { world.destroy(); world = null; }
    worldSlot.replaceChildren();
    if (currentTheme() === 'minecraft') { world = renderWorld(levelInfo(store.state)); worldSlot.append(world.el); }
  };

  const renderGreeting = () => {
    const name = pref(store.state, 'name');
    const info = levelInfo(store.state);
    el.querySelector('.greeting').textContent = beginner()
      ? `${name ? `Hej ${name}! ` : ''}Börja med första lektionen. Du kan byta spår när du vill.`
      : `${name ? `Hej ${name}! ` : ''}Nivå ${info.level}, ${info.title} · ${info.xp} XP`;
  };

  // Ny användare (ingen lektion klar än): en enda huvudknapp. Uppdrag, utmaning,
  // nivåtest och plan visas först efter första lektionen (expertgranskningen, etapp B).
  // Den som redan har löst ett uppdrag räknas inte som ny.
  const beginner = () => !Object.keys(store.state.completed).length && !Object.keys(store.state.bonuses || {}).some((k) => k.startsWith('mission:'));

  const renderTracks = () => {
    el.querySelector('.tf-now').innerHTML = `${trackBadge(track.id)} <span>Spår: <strong>${esc(track.name)}</strong></span>`;
    el.querySelectorAll('.track-btn[data-track]').forEach((b) => {
      const t = trackById(b.dataset.track);
      const tp = trackProgress(store.state, t.id);
      b.setAttribute('aria-pressed', String(t.id === track.id));
      b.querySelector('small').textContent = `${tp.done}/${tp.total} lektioner`;
    });
  };

  const renderNext = () => {
    const slot = el.querySelector('.next-slot');
    const resumeSlot = el.querySelector('.resume-slot');
    resumeSlot.innerHTML = '';
    const next = availableLessons(store.state, track.id)[0];
    const advice = nextStepAdvice(store.state, track.id);
    const missionSlot = el.querySelector('.mission-slot');
    missionSlot.innerHTML = '';
    let adviceHtml = '';
    if (advice && advice.enoughXp) {
      const target = advice.lesson || advice.path;
      adviceHtml = `<div class="advice"><p><strong>Du har XP nog för nästa nivå.</strong> Det som saknas är ${esc(advice.reqs.map((r) => r.text).join(' och '))}.</p>
        ${target ? `<p>Nästa konkreta steg: <a href="#/lektion/${target.id}">${esc(target.title)}</a> (${esc(trackById(target.trackId).name)}, ${esc(TIER_NAMES[target.tier].toLowerCase())}).</p>` : ''}</div>`;
    }
    if (!next) {
      slot.innerHTML = `<article class="card next-card done"><p class="eyebrow">${esc(track.name)}</p><h2>Hela spåret är klart!</h2>
        <p>Fortsätt med den dagliga repetitionen, prova ett annat spår eller bygg något eget i Kodlabbet.</p>${adviceHtml}
        <a class="btn secondary" href="#/labb">Öppna Kodlabbet</a></article>`;
      return;
    }
    const ch = track.chapters.find((c) => c.id === next.chapterId);
    // Nivåtestet erbjuds bara innan man har börjat på spåret.
    const fresh = !LESSONS.some((l) => l.trackId === track.id && (store.state.completed[l.id] || store.state.lessons[l.id])) && !track.chapters.some((c) => store.state.skipped?.[c.id]);
    const started = store.state.lessons[next.id] && (store.state.lessons[next.id].step > 0 || Object.keys(store.state.lessons[next.id].solved || {}).length);
    const newcomer = !pref(store.state, 'onboarded') && !Object.keys(store.state.completed).length;
    slot.innerHTML = `<article class="card next-card">
      <p class="eyebrow">${started ? 'Fortsätt där du var' : 'Nästa steg'} · ${esc(ch.title)}</p>
      <h2>${esc(next.title)}</h2>
      <p class="muted">${next.stepCount || next.exerciseCount} övningar · cirka ${lessonMinutes(next)} minuter</p>
      ${adviceHtml}
      <a class="btn primary" href="#/lektion/${next.id}">${ICONS.play}<span>${started ? 'Fortsätt' : 'Starta lektionen'}</span></a>
      ${fresh && !beginner() ? `<p class="tiny placement-link">Kan du redan lite ${esc(track.name)}? <a href="#/nivatest/${track.id}">Gör nivåtestet</a> och börja på rätt ställe.</p>` : ''}
      ${newcomer && !beginner() ? '<p class="tiny plan-link">Ny här? <a href="#/start">Gör din plan</a>. Tre frågor, en halv minut.</p>' : ''}
    </article>`;
    // Uppdrag (Masterplan V3): ett litet problem att laga, för den som vill.
    const mission = nextMission(store.state, track.id);
    const resume = resumeOf(store.state);
    if (mission && !beginner() && !(resume && resume.href === `#/uppdrag/${mission.id}`)) {
      missionSlot.insertAdjacentHTML('beforeend', `<article class="card mission-card"><p class="eyebrow">Uppdrag · cirka ${mission.minutes} minuter</p>
        <h2>${esc(mission.title)}</h2><p class="muted">${esc(mission.teaser)}</p>
        <a class="btn secondary" href="#/uppdrag/${mission.id}">Öppna uppdraget</a></article>`);
    }
    // Fortsätt där du var: koden och tanken finns kvar, och nästa steg står som en mening.
    if (resume && resume.href === `#/lektion/${next.id}`) {
      // Samma lektion som nästa steg: meningen hamnar i kortet i stället för ett eget kort.
      slot.querySelector('.next-card h2')?.insertAdjacentHTML('afterend', `<p class="resume-text">${esc(resume.text)}</p>`);
    } else if (resume) {
      // Eget kort högst upp, före spårvalet: det första man ser när man kommer tillbaka.
      resumeSlot.innerHTML = `<article class="card resume-card" data-resume>
        <p class="eyebrow">Fortsätt där du var · ${esc(resume.title)}</p>
        <p class="resume-text">${esc(resume.text)}</p>
        <div class="row gap wrap"><a class="btn primary" href="${esc(resume.href)}">Fortsätt</a><button class="btn ghost small" type="button" data-resume-drop>Byt uppgift</button></div>
      </article>`;
    }
    // Välkommen tillbaka efter en lång paus: börja mjukt, utan skuld. Nästa steg
    // går först. Repetitionen är ett val, aldrig ett krav.
    const away = daysAway(store.state);
    if (away >= 7) {
      const due = dueLessons(store.state).length;
      // Överst, före spårvalet, och i stället för Nästa steg: en knapp för samma lektion räcker.
      slot.querySelector('.next-card')?.remove();
      resumeSlot.innerHTML = `<article class="card back-card" data-back>
        <div class="back-milo">${miloSvg('wave', { decorative: true })}</div>
        <div><p class="eyebrow">Välkommen tillbaka!</p><h2>Skönt att se dig igen</h2>
        <p>Allt du har gjort finns kvar. Börja där du var, eller värm upp med några snabba frågor om du vill.</p>
        <div class="row gap wrap"><a class="btn primary" href="${resume ? esc(resume.href) : `#/lektion/${next.id}`}">${resume ? 'Fortsätt där du var' : 'Starta nästa lektion'}</a>${due ? '<a class="btn ghost" href="#/repetition">Värm upp först</a>' : ''}</div></div>
      </article>`;
    }
    // Safari på iPhone kan radera framstegen efter en veckas paus, om Kodstig inte
    // ligger på hemskärmen. Sägs en gång, efter första lektionen.
    if (Object.keys(store.state.completed).length && !pref(store.state, 'homeTipSeen') && isIosBrowserTab()) {
      resumeSlot.insertAdjacentHTML('beforeend', `<aside class="notice info home-tip" data-home-tip>
        <p><strong>Spara säkrare på iPhone och iPad.</strong> Safari kan radera dina framsteg om du inte har öppnat Kodstig på en vecka. Lägg Kodstig på hemskärmen (Dela, sedan Lägg till på hemskärmen), eller <a href="#/installningar#ta-med">spara en kopia</a>.</p>
        <button class="btn ghost small" type="button" data-home-tip-ok>Okej</button>
      </aside>`);
    }
  };

  // Ett erbjudande i taget, och först när det passar: påminnelsen efter andra
  // lektionen (aldrig i slutskärmen), räkningen av dagar i rad från tredje dagen.
  const renderOffer = () => {
    const slot = el.querySelector('.offer-slot');
    const p = store.state;
    const lessons = Object.keys(p.completed).length;
    if (lessons >= 2 && !pref(p, 'reminderAsked')) {
      slot.innerHTML = `<article class="card offer-card" data-remind-box aria-labelledby="offer-h">
        <h2 id="offer-h">Vill du ha en påminnelse?</h2>
        <p class="small">Vi lägger en daglig kodstund i din kalender. Du väljer tid och kan ta bort den när du vill. Inget skickas till oss.</p>
        <div class="row wrap gap">${REMINDER_TIMES.map((t) => `<button class="btn secondary small" type="button" data-remind="${t.hour}">${esc(t.label)}</button>`).join('')}
        <button class="btn ghost small" type="button" data-remind-no>Nej tack</button></div>
      </article>`;
      return;
    }
    if (streakInfo(p).daysCoded >= 3 && !pref(p, 'streakAsked') && !pref(p, 'streak')) {
      slot.innerHTML = `<article class="card offer-card" data-streak-box aria-labelledby="offer-h">
        <h2 id="offer-h">Du har kodat tre olika dagar</h2>
        <p class="small">Vill du också se hur många dagar i rad du kodar? Det är frivilligt. Missar du en dag eller två i veckan fortsätter räkningen ändå.</p>
        <div class="row wrap gap"><button class="btn secondary small" type="button" data-streak-yes>Ja, visa dagar i rad</button>
        <button class="btn ghost small" type="button" data-streak-no>Nej tack</button></div>
      </article>`;
      return;
    }
    slot.replaceChildren();
  };

  // På måndagar: en kort sammanfattning av förra veckan (om man övade då).
  const renderWeek = () => {
    const wk = weekSummary(store.state);
    el.querySelector('.week-slot').innerHTML = wk.isMonday && wk.prev.days > 0 ? weekCard(wk, { compact: true }) : '';
  };

  // Dagens repetition gäller alla spår, eftersom kön innehåller begrepp från alla.
  const renderReview = () => {
    const slot = el.querySelector('.review-slot');
    const due = dueLessons(store.state);
    const claimed = !!store.state.bonuses[reviewKey()];
    if (claimed && !due.length) {
      const next = nextDue(store.state);
      slot.innerHTML = `<article class="card review-card claimed"><p class="eyebrow">Dagens repetition</p><h2>Klar för i dag ${ICONS.check}</h2>
        <p class="muted">${next ? 'Nya frågor väntar när det är dags igen.' : 'Klara fler lektioner så fylls repetitionen på.'}</p></article>`;
      return;
    }
    if (!due.length) { slot.replaceChildren(); return; }
    const n = Math.min(due.length, SESSION_MAX);
    slot.innerHTML = `<article class="card review-card"><p class="eyebrow">Dagens repetition</p>
      <h2>${n} ${n === 1 ? 'fråga' : 'frågor'} att repetera</h2>
      <p class="muted">Några minuter med saker du redan har lärt dig, så att de fastnar på riktigt.</p>
      <a class="btn secondary" href="#/repetition">Starta repetitionen</a></article>`;
  };

  const renderDaily = () => {
    const slot = el.querySelector('.daily-slot');
    if (daily) { daily.destroy(); daily = null; }
    if (beginner()) { slot.replaceChildren(); return; }
    const claim = canClaimDaily(store.state);
    const pick = dailyExercise(store.state, track);
    if (!claim.ok) {
      slot.innerHTML = `<article class="card daily-card claimed"><p class="eyebrow">Dagens utmaning</p><h2>Klar för i dag ${ICONS.check}</h2>
        <p class="muted">En ny utmaning väntar i morgon. Ingen stress om du missar en dag.</p></article>`;
      return;
    }
    if (!trackLoaded(track.id)) {
      // Spårets övningar laddas fortfarande. Visa utmaningen när de är klara.
      slot.replaceChildren();
      const t = track;
      loadTrack(t.id).then(() => { if (t === track && el.isConnected) renderDaily(); }).catch(() => {});
      return;
    }
    if (!pick) { slot.replaceChildren(); return; }
    slot.innerHTML = `<article class="card daily-card"><p class="eyebrow">Dagens utmaning</p>
      <details class="daily"><summary><span>En snabb fråga från ${esc(pick.lesson.title)}</span></summary><div class="daily-host"></div></details></article>`;
    daily = renderExercise(pick.ex, {
      lang: pick.lesson.lang,
      idPrefix: `daily-${track.id}`,
      example: pick.lesson.example,
      soundOn: () => pref(store.state, 'sound'),
      onSolved: () => {
        const c = canClaimDaily(store.state);
        if (c.ok) {
          store.update((p) => { claimBonus(p, c.key, { track: track.id }); });
          toast(`Dagens utmaning klar! +${DAILY_XP} XP`, 'success');
          renderGreeting();
        }
        const b = h('<button class="btn secondary small" type="button" data-daily-done>Klart</button>');
        slot.querySelector('.daily-host').append(b);
      },
    });
    slot.querySelector('.daily-host').append(daily.el);
  };

  // Spelbrädet: kapitlet du är i, med en rund nod per lektion. Milo står vid nästa.
  const boardSlot = el.querySelector('.board-slot');
  const renderBoard = () => {
    el.querySelector('.board-wrap').dataset.tc = track.id;
    el.querySelector('.path-h').textContent = `Alla kapitel i ${track.name}`;
    const next = availableLessons(store.state, track.id)[0];
    const chIdx = next ? track.chapters.findIndex((c) => c.id === next.chapterId) : track.chapters.length - 1;
    const ch = track.chapters[chIdx];
    const st = chapterState(store.state, ch);
    const gold = st.status === 'done';
    const away = daysAway(store.state);
    const nodes = ch.lessons.map((l, i) => {
      const done = !!store.state.completed[l.id];
      const isNext = next && l.id === next.id;
      const open = done || isUnlocked(store.state, l);
      const state = done ? 'done' : isNext ? 'next' : open ? 'open' : 'locked';
      const k = ZIG[i % ZIG.length];
      const word = { done: 'klar', next: 'nästa', open: 'öppen', locked: 'låst' }[state];
      const icon = done ? ICONS.check : state === 'locked' ? ICONS.lock : l.tier === 5 ? '<span class="node-star">★</span>' : ICONS.play;
      const label = `${l.title}, ${word}${l.tier === 5 ? ', miniprojekt' : ''}`;
      return `<li class="node n-${state}${gold ? ' gold' : ''}" style="--k:${k}" data-lesson="${l.id}">
        ${open ? `<a class="node-btn" href="#/lektion/${l.id}" aria-label="${esc(label)}">${icon}</a>` : `<span class="node-btn" role="img" aria-label="${esc(label)}">${icon}</span>`}
        <span class="node-title" aria-hidden="true">${esc(l.title)}</span>
        ${isNext ? `<span class="node-milo ${k > 0 ? 'left' : 'right'}">${miloSvg('wave', { decorative: true })}<span class="node-bubble" aria-hidden="true">${done ? 'Igen?' : 'Här'}</span></span>` : ''}
      </li>`;
    }).join('');
    boardSlot.innerHTML = `<div class="board${gold ? ' gold' : ''}" data-tc="${track.id}">
      <header class="board-head">
        <span class="chapter-badge" aria-hidden="true">${trackBadge(track.id, 'big')}<span class="cb-num">${chIdx + 1}</span>${gold ? '<span class="cb-crown">👑</span>' : ''}</span>
        <div class="board-head-text">
          <p class="eyebrow">${esc(track.name)} · Kapitel ${chIdx + 1} av ${track.chapters.length}</p>
          <h2 id="board-h">${esc(ch.title)}</h2>
          ${SCENARIOS[ch.id] ? `<p class="scenario small"><span aria-hidden="true">🎯</span> ${esc(SCENARIOS[ch.id])}</p>` : ''}
          <div class="bar board-bar" role="progressbar" aria-label="Lektioner klara i kapitlet" aria-valuemin="0" aria-valuemax="${ch.lessons.length}" aria-valuenow="${st.done}" aria-valuetext="${st.done} av ${ch.lessons.length} klara"><span style="width:${(st.done / ch.lessons.length) * 100}%"></span></div>
          <p class="tiny muted">${st.done} av ${ch.lessons.length} lektioner klara${gold ? (isMastered(store.state, ch.id) ? ' · Mästarutmaningen klar 👑' : ` · Kapitlet är guld! <a href="#/ova?lage=mastare&kapitel=${ch.id}">Ta Mästarutmaningen</a>`) : st.done ? ` · <a href="#/ova?lage=koll&kapitel=${ch.id}">Kolla kapitlet</a>` : ''}</p>
        </div>
      </header>
      <div class="board-path">
        <svg class="board-line" aria-hidden="true" focusable="false"><path class="bl-bg"/><path class="bl-done"/></svg>
        <ol class="nodes" aria-label="Lektioner i kapitlet">${nodes}</ol>
      </div>
    </div>`;
    requestAnimationFrame(drawBoard);
  };
  const drawBoard = () => {
    const wrap = boardSlot.querySelector('.board-path');
    if (!wrap) return;
    const box = wrap.getBoundingClientRect();
    if (!box.width) return;
    const pts = [...wrap.querySelectorAll('.node-btn')].map((n) => { const r = n.getBoundingClientRect(); return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2 }; });
    const svgB = wrap.querySelector('.board-line');
    svgB.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    svgB.setAttribute('width', box.width);
    svgB.setAttribute('height', box.height);
    svgB.querySelector('.bl-bg').setAttribute('d', curve(pts));
    const lis = [...wrap.querySelectorAll('.node')];
    let last = -1;
    lis.forEach((li, i) => { if (li.classList.contains('n-done') && last === i - 1) last = i; });
    const upto = pts.slice(0, Math.min(pts.length, last + 2));
    svgB.querySelector('.bl-done').setAttribute('d', last >= 0 && upto.length > 1 ? curve(upto) : '');
  };

  const stations = el.querySelector('.stations');
  const renderStations = () => {
    stations.innerHTML = track.chapters.map((ch, i) => {
      const st = chapterState(store.state, ch);
      // Pixelvärlden är en bonus som är öppen hela tiden. Den märks som bonus så att
      // den inte ser ut som nästa kapitel mitt bland de låsta.
      const bonus = ch.lessons.every((l) => l.pixel || l.game) && st.status === 'open';
      const label = bonus ? `bonus, öppen när du vill${st.done ? `, ${st.done} av ${ch.lessons.length} lektioner klara` : ''}` : { done: 'klart', skipped: 'uttestat', open: st.done ? `${st.done} av ${ch.lessons.length} lektioner klara` : 'öppet', locked: 'låst' }[st.status];
      if (bonus) {
        return `<li class="station s-bonus ${i % 2 ? 'right' : 'left'}" data-ch="${ch.id}">
        <button class="station-btn" type="button" aria-expanded="${openChapter === ch.id}" aria-controls="chapter-panel" data-chapter="${ch.id}">
          <span class="station-node" aria-hidden="true">★</span>
          <span class="station-text"><span class="station-num">Bonus · när du vill</span><span class="station-title">${esc(ch.title)}</span>
          <span class="station-meta">${st.done}/${ch.lessons.length}<span class="sr-only">, ${label}</span></span></span>
        </button>
      </li>`;
      }
      return `<li class="station s-${st.status} ${i % 2 ? 'right' : 'left'}" data-ch="${ch.id}">
        <button class="station-btn" type="button" aria-expanded="${openChapter === ch.id}" aria-controls="chapter-panel" data-chapter="${ch.id}">
          <span class="station-node" aria-hidden="true">${st.status === 'done' || st.status === 'skipped' ? ICONS.check : st.status === 'locked' ? ICONS.lock : `<b>${i + 1}</b>`}</span>
          <span class="station-text"><span class="station-num">Kapitel ${i + 1}</span><span class="station-title">${esc(ch.title)}</span>
          <span class="station-meta">${st.done}/${ch.lessons.length}${isMastered(store.state, ch.id) ? ' <span class="mastered" aria-hidden="true">👑</span>' : ''}<span class="sr-only">, ${label}${isMastered(store.state, ch.id) ? ', mästarutmaningen klar' : ''}</span></span></span>
        </button>
      </li>`;
    }).join('');
    requestAnimationFrame(drawPath);
  };

  // Linjen räknas om från stationernas faktiska positioner, så den träffar
  // dem även när layouten ändras (fönsterstorlek, tema, öppet kapitel).
  const svg = el.querySelector('.path-line');
  const drawPath = () => {
    const box = el.querySelector('.path').getBoundingClientRect();
    if (!box.width) return;
    const nodes = [...stations.querySelectorAll('.station-node')].map((n) => {
      const r = n.getBoundingClientRect();
      return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2 };
    });
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    svg.setAttribute('width', box.width);
    svg.setAttribute('height', box.height);
    const seg = (pts) => pts.map((p, i) => {
      if (i === 0) return `M${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      const a = pts[i - 1];
      const my = (a.y + p.y) / 2;
      return `C${a.x.toFixed(1)} ${my.toFixed(1)} ${p.x.toFixed(1)} ${my.toFixed(1)} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    }).join(' ');
    svg.querySelector('.path-bg').setAttribute('d', seg(nodes));
    let lastDone = -1;
    track.chapters.forEach((ch, i) => { if (['done', 'skipped'].includes(chapterState(store.state, ch).status) && lastDone === i - 1) lastDone = i; });
    const donePts = nodes.slice(0, Math.min(nodes.length, lastDone + 2));
    svg.querySelector('.path-done').setAttribute('d', lastDone >= 0 && donePts.length > 1 ? seg(donePts) : '');
  };
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { drawPath(); drawBoard(); }) : null;
  if (ro) { ro.observe(el.querySelector('.path')); ro.observe(boardSlot); }

  const chapterSlot = el.querySelector('.chapter-slot');
  const renderChapter = ({ focus = false } = {}) => {
    stations.querySelectorAll('[data-chapter]').forEach((b) => b.setAttribute('aria-expanded', String(b.dataset.chapter === openChapter)));
    stations.querySelectorAll('.station').forEach((s) => s.classList.toggle('active', s.dataset.ch === openChapter));
    if (!openChapter) { chapterSlot.replaceChildren(); return; }
    const idx = track.chapters.findIndex((c) => c.id === openChapter);
    const ch = track.chapters[idx];
    const st = chapterState(store.state, ch);
    const items = ch.lessons.map((l) => {
      const done = !!store.state.completed[l.id];
      const open = done || isUnlocked(store.state, l);
      const req = l.requires.map((r) => track.chapters.flatMap((c) => c.lessons).find((x) => x.id === r)).filter(Boolean)[0];
      return `<li class="lesson-item ${done ? 'done' : open ? 'open' : 'locked'}">
        <span class="li-icon" aria-hidden="true">${done ? ICONS.check : open ? ICONS.play : ICONS.lock}</span>
        <span class="li-text">${open ? `<a href="#/lektion/${l.id}">${esc(l.title)}</a>` : `<a class="li-jump" href="#/lektion/${l.id}">${esc(l.title)}</a>`}
          <small>${[l.tier === 5 ? 'Miniprojekt' : '', done ? 'Klar' : '', !open && req ? `Låses upp efter ”${esc(req.title)}”` : ''].filter(Boolean).join(' · ')}</small></span>
      </li>`;
    }).join('');
    chapterSlot.innerHTML = `<section id="chapter-panel" class="card chapter-panel s-${st.status}" aria-labelledby="chapter-h" tabindex="-1">
      <header class="row between"><div><p class="eyebrow">Kapitel ${idx + 1} · ${st.done}/${ch.lessons.length} klara</p><h2 id="chapter-h">${esc(ch.title)}</h2></div>
        <button class="icon-btn" type="button" data-close-chapter aria-label="Stäng kapitlet">${ICONS.close}</button></header>
      ${st.status === 'locked' ? `<div class="notice"><p>Det här kapitlet låses upp när du har klarat kapitlet före. Du kan titta på vad som väntar.</p>
        ${quizPool(ch).length >= TEST_OUT.questions ? `<p>Kan du det här redan? <a class="btn secondary small" href="#/testa/${ch.id}">Testa ut kapitlet</a></p>` : ''}</div>` : ''}
      ${st.status === 'skipped' ? '<p class="notice">Du testade ut det här kapitlet. Lektionerna finns kvar om du vill gå igenom dem och få XP.</p>' : ''}
      <ol class="lesson-list">${items}</ol>
      ${ch.lessons.some((l) => !l.pixel && !l.game) ? `<p class="tiny chapter-links"><a href="#/fusklapp/${ch.id}">Fusklapp för kapitlet</a>${st.done ? ` · <a href="#/ova?lage=koll&kapitel=${ch.id}">Kolla kapitlet</a>` : ''}${st.status === 'done' ? ` · <a href="#/ova?lage=mastare&kapitel=${ch.id}">Mästarutmaning</a>` : ''}</p>` : ''}
    </section>`;
    if (focus) {
      const panel = chapterSlot.querySelector('#chapter-panel');
      panel.focus({ preventScroll: true });
      panel.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    requestAnimationFrame(drawPath);
  };

  const setUrl = () => history.replaceState(null, '', `#/lar${openChapter ? `?kapitel=${openChapter}` : ''}`);

  const renderAll = () => {
    renderGreeting(); renderTracks(); renderBoard(); renderNext(); renderOffer(); renderWeek(); renderReview(); renderDaily(); renderStations(); renderChapter();
  };

  const cleanups = [
    on(el, 'click', '.track-btn[data-track]', (e, b) => {
      if (b.dataset.track === track.id) return;
      track = trackById(b.dataset.track);
      openChapter = null; // byte av spår stänger öppet kapitel
      setUrl();
      store.update((p) => setPref(p, 'track', track.id));
      el.querySelector('.track-fold').open = false;
      renderAll();
      announce(`Spår: ${track.name}`);
    }),
    on(el, 'click', '[data-chapter]', (e, b) => {
      const id = b.dataset.chapter;
      openChapter = openChapter === id ? null : id;
      setUrl();
      renderChapter({ focus: !!openChapter });
    }),
    on(el, 'click', '[data-close-chapter]', () => {
      const id = openChapter;
      openChapter = null;
      setUrl();
      renderChapter();
      const b = stations.querySelector(`[data-chapter="${id}"]`);
      if (b) b.focus();
    }),
    on(el, 'click', '[data-daily-done]', () => renderDaily()),
    on(el, 'click', '[data-remind], [data-remind-no]', (e, b) => {
      const hour = b.dataset.remind ? Number(b.dataset.remind) : null;
      store.update((p) => setPref(p, 'reminderAsked', true));
      if (hour !== null) downloadIcs(buildIcs({ hour, url: appUrl(), minutes: pref(store.state, 'goal') }));
      el.querySelector('[data-remind-box]').innerHTML = hour === null
        ? '<p class="small muted">Okej! Du hittar påminnelsen under Inställningar om du ändrar dig.</p>'
        : '<p class="small"><strong>Klart!</strong> Öppna filen som laddades ner så hamnar kodstunden i din kalender.</p>';
    }),
    on(el, 'click', '[data-streak-yes], [data-streak-no]', (e, b) => {
      const yes = b.matches('[data-streak-yes]');
      store.update((p) => { setPref(p, 'streakAsked', true); if (yes) setPref(p, 'streak', true); });
      el.querySelector('[data-streak-box]').innerHTML = yes
        ? '<p class="small"><strong>Klart!</strong> Dagar i rad syns nu överst. Du kan stänga av det under Inställningar.</p>'
        : '<p class="small muted">Okej! Du kan slå på det under Inställningar om du ändrar dig.</p>';
    }),
    on(el, 'click', '[data-home-tip-ok]', () => { store.update((p) => setPref(p, 'homeTipSeen', true)); el.querySelector('[data-home-tip]')?.remove(); }),
    on(el, 'click', '[data-resume-drop]', () => { store.update((p) => setResume(p, null)); renderNext(); }),
    on(el, 'keydown', '.chapter-panel', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); el.querySelector('[data-close-chapter]').click(); }
    }),
  ];

  const onWin = () => { drawPath(); drawBoard(); };
  window.addEventListener('resize', onWin);
  // Byt spår fälls ut och ihop: linjerna ritas om när sidan har lagt sig.
  el.querySelector('.track-fold').addEventListener('toggle', () => requestAnimationFrame(onWin));
  // Stationerna kan ändra storlek med en övergång (öppet kapitel): rita om efteråt.
  stations.addEventListener('transitionend', drawPath);
  mountWorld();
  renderAll();
  if (openChapter) requestAnimationFrame(() => {
    const p = chapterSlot.querySelector('#chapter-panel');
    if (p) p.scrollIntoView({ block: 'nearest' });
  });

  return {
    el,
    noFocus: !!openChapter,
    onTheme() { mountWorld(); requestAnimationFrame(() => { drawPath(); drawBoard(); }); },
    onReplaced() { openChapter = null; setUrl(); renderAll(); },
    destroy() {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', onWin);
      if (world) world.destroy();
      if (daily) daily.destroy();
      cleanups.forEach((f) => f());
    },
  };
}
