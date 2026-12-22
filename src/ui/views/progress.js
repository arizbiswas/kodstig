// Min utveckling: först en kort sammanfattning (dagar du har kodat, begrepp som
// sitter, nästa sak att öva) och nivån. Resten ligger under "Visa mer" och i
// utfällbara sektioner. Sviten visas bara för den som har valt den.
import { h, esc, on } from '../dom.js';
import { TRACKS, LESSONS, TIER_NAMES, trackLoaded } from '../../content/index.js';
import { knowledgeMap, levelChapter, solidConcepts, fadingConcepts } from '../../state/memory.js';
import { CONCEPT_BY_ID } from '../../content/concepts.js';
import { pref, setPref } from '../../state/model.js';
import { streakInfo, weekSummary } from '../../state/streak.js';
import { myProjects, diplomaStatus, earnedBadges, yearInCode, BADGE_GROUPS } from '../../state/showcase.js';
import { shareUrl, MAX_SHARE_CHARS } from '../../state/share.js';
import { drawDiploma, drawYear, saveCanvas, fileSafe } from '../diploma.js';
import { BASE_CHAPTERS, LEVELS, levelInfo, nextStepAdvice, today, trackProgress, missingReqs, REVIEW_XP, DAILY_XP } from '../../state/progression.js';

const GOALS = [5, 10, 15];

const mins = (s) => Math.round(s / 60); // samma avrundning som Aktiva minuter och toppfältet

const LANG_FILE = { python: 'py', csharp: 'cs', web: 'html' };

// Mina projekt: koden från avklarade miniprojekt, att visa, dela eller ladda ner.
function projectsHtml(list, openAttr) {
  if (!list.length) return '';
  return `<details class="card fold" data-k="proj" ${openAttr}><summary><h2>Mina projekt <span class="muted">${list.length}</span></h2></summary>
    <p class="small muted">Koden du skrev i dina miniprojekt. Delningslänken innehåller själva koden, så den skickas aldrig via Kodstig.</p>
    <ul class="proj-list">${list.map((pr, i) => `<li class="proj">
      <div><strong>${esc(pr.title)}</strong> <span class="tag" data-tc="${pr.trackId}">${esc(TRACKS.find((t) => t.id === pr.trackId)?.name || '')}</span>
      <span class="tiny muted">${new Date(pr.at).toLocaleDateString('sv-SE')}</span></div>
      ${pr.code ? `<div class="row gap wrap">
        <button class="btn secondary small" type="button" data-proj-show="${i}">Visa och kör</button>
        <button class="btn ghost small" type="button" data-proj-copy="${i}">Kopiera delningslänk</button>
        <button class="btn ghost small" type="button" data-proj-dl="${i}">Ladda ner</button>
      </div>` : `<p class="tiny muted">Koden finns inte sparad på den här enheten. <a href="#/lektion/${pr.id}">Öppna projektet</a></p>`}
    </li>`).join('')}</ul>
    <p class="proj-msg small" role="status" aria-live="polite"></p>
  </details>`;
}

// Diplom: när grundkursen eller hela spåret är klart. Bilden ritas på enheten.
function diplomaHtml(p, openAttr) {
  const rows = TRACKS.filter((t) => LESSONS.some((l) => l.trackId === t.id)).map((t) => ({ t, d: diplomaStatus(p, t.id) }));
  const any = rows.some((r) => r.d.kind);
  return `<details class="card fold" data-k="dipl" ${openAttr}><summary><h2>Diplom</h2></summary>
    <p class="small muted">När du har gått igenom grundkursen i ett spår kan du skapa ett diplom som bild. Det skapas på din enhet, och namnet sparas inte.</p>
    ${any ? `<p><label for="dipl-name">Namn på diplomet</label><br><input id="dipl-name" type="text" maxlength="40" autocomplete="name" value="${esc(pref(p, 'name') || '')}"></p>` : ''}
    <ul class="dipl-list">${rows.map(({ t, d }) => `<li class="dipl ${d.kind ? 'ok' : ''}">
      <span aria-hidden="true">${d.kind ? '🎓' : '○'}</span>
      <span><strong>${esc(t.name)}</strong> <span class="tiny muted">grundkursen ${d.baseDone}/${d.baseTotal}${d.kind === 'hela' ? ', hela spåret klart' : ''}</span></span>
      ${d.kind ? `<button class="btn secondary small" type="button" data-dipl="${t.id}">Skapa diplom</button>` : ''}
    </li>`).join('')}</ul>
    <p class="dipl-msg small" role="status" aria-live="polite"></p>
  </details>`;
}

function yearHtml(y, openAttr) {
  if (!y.lessons) return '';
  return `<details class="card fold year-card" data-k="year" ${openAttr}><summary><h2>Ditt år i kod ${y.year}</h2></summary>
    <ul class="year-stats">
      <li><strong>${y.lessons}</strong> ${y.lessons === 1 ? 'lektion' : 'lektioner'}</li>
      <li><strong>${y.days}</strong> ${y.days === 1 ? 'dag med kod' : 'dagar med kod'}</li>
      <li><strong>${y.projects}</strong> miniprojekt</li>
      <li><strong>${y.minutes}</strong> aktiva minuter</li>
    </ul>
    <p class="small">${y.tracks.length ? `Du har kodat i ${esc(y.tracks.join(', '))}. ` : ''}${y.bestMonth ? `Flest lektioner gjorde du i ${y.bestMonth}. ` : ''}${y.concepts ? `Du har övat på ${y.concepts} begrepp${y.reviews ? ` och repeterat ${y.reviews} ${y.reviews === 1 ? 'gång' : 'gånger'}` : ''}.` : ''}</p>
    <button class="btn secondary small" type="button" data-year>Spara som bild</button>
  </details>`;
}

const shortDate = (iso) => new Date(iso).toLocaleDateString('sv-SE', { day: 'numeric', month: 'short', year: 'numeric' });

// Märken i grupper. Låsta märken med räknare visar hur långt man har kommit.
// Hemliga märken visar bara en ledtråd tills de är upplåsta.
function badgeHtml(b) {
  const hidden = b.group === 'secret' && !b.ok;
  const label = hidden ? 'Hemligt märke' : b.label;
  const desc = hidden ? b.hint : b.desc;
  const icon = b.ok ? b.icon : hidden ? '❔' : b.icon;
  const prog = !b.ok && b.need > 1
    ? `<span class="badge-prog"><span class="bar" role="progressbar" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="${b.need}" aria-valuenow="${b.have}"><span style="width:${Math.round((b.have / b.need) * 100)}%"></span></span><span class="tiny muted">${b.have} av ${b.need}</span></span>`
    : '';
  const when = b.ok && b.at ? `<span class="tiny badge-at">Upplåst ${esc(shortDate(b.at))}</span>` : '';
  return `<li class="badge ${b.ok ? 'ok' : 'locked'}${hidden ? ' secret' : ''}" data-badge="${esc(b.id)}"><span class="badge-icon" aria-hidden="true">${icon}${b.ok || hidden ? '' : '<span class="badge-lock">🔒</span>'}</span><span><strong>${esc(label)}</strong><span class="tiny muted">${esc(desc)}</span>${prog}${when}</span><span class="sr-only">${b.ok ? ', upplåst' : ', inte upplåst än'}</span></li>`;
}

function badgesHtml(list, openAttr) {
  const n = list.filter((b) => b.ok).length;
  // Närmast på tur: låsta märken med räknare, sorterade efter hur nära de är.
  const close = list.filter((b) => !b.ok && b.need > 1 && b.have > 0).sort((a, b) => b.have / b.need - a.have / a.need).slice(0, 3);
  return `<details class="card fold" data-k="ms" id="marken" ${openAttr}><summary><h2>Märken <span class="muted">${n} av ${list.length}</span></h2></summary>
    <div class="bar badge-total" role="progressbar" aria-label="Upplåsta märken" aria-valuemin="0" aria-valuemax="${list.length}" aria-valuenow="${n}"><span style="width:${(n / list.length) * 100}%"></span></div>
    <p class="tiny muted">Märken får du för sådant du har gjort. Du kan aldrig förlora ett märke, och det finns ingen tidsgräns.</p>
    ${close.length ? `<h3 class="badge-group">Snart upplåsta</h3><ul class="badges">${close.map(badgeHtml).join('')}</ul>` : ''}
    ${BADGE_GROUPS.map((g) => {
      const items = list.filter((b) => b.group === g.id);
      if (!items.length) return '';
      const got = items.filter((b) => b.ok).length;
      return `<h3 class="badge-group">${esc(g.label)} <span class="muted">${got} av ${items.length}</span></h3><ul class="badges">${items.map(badgeHtml).join('')}</ul>`;
    }).join('')}
  </details>`;
}

const MAP_LABEL = { solid: 'Sitter', growing: 'På väg', fading: 'Repetera', new: 'Inte än' };
// Kunskapskartan: varje begrepp i spåret som sitter, är på väg, behöver repeteras eller inte är börjat.
function mapHtml(p, openAttr) {
  const tracks = TRACKS.filter((t) => t.lang !== 'text' && trackLoaded(t.id) && LESSONS.some((l) => l.trackId === t.id && p.completed[l.id]));
  if (!tracks.length) return '';
  return `<details class="card fold" data-k="map" ${openAttr}><summary><h2>Kunskapskarta</h2></summary>
    <p class="small muted">Varje begrepp du har övat på. Det som sitter kommer tillbaka mer sällan i repetitionen, och det som håller på att glömmas kommer först.</p>
    <p class="map-legend small">${Object.entries(MAP_LABEL).map(([k, v]) => `<span class="km km-${k}">${v}</span>`).join(' ')}</p>
    ${tracks.map((t) => {
      const lvl = levelChapter(p, t.id);
      return `<h3>${esc(t.name)}</h3>
      ${lvl ? `<p class="small">Lagom svårt för dig just nu: <a href="#/lar?kapitel=${lvl.id}">${esc(lvl.title)}</a> (en skattning från dina svar).</p>` : ''}
      <ul class="kmap">${knowledgeMap(p, t.id).map((c) => `<li class="km km-${c.status}"><span>${esc(c.name)}</span><span class="sr-only">: ${MAP_LABEL[c.status]}</span></li>`).join('')}</ul>`;
    }).join('')}
  </details>`;
}

// "Din vecka": den här veckan jämfört med förra, utan att skämmas för en lugn vecka.
export function weekCard(wk, { compact = false } = {}) {
  const row = (label, a, b, unit) => {
    const diff = a - b;
    // Bara en ökning visas. En lugnare vecka är ingen nedgång att skämmas för.
    const trend = diff > 0 ? `<span class="trend up">+${diff}</span>` : '';
    return `<li><span class="wk-label">${label}</span><strong>${a}</strong>${unit ? ` <span class="muted">${unit}</span>` : ''} ${trend}${diff > 0 ? '<span class="sr-only"> mer än förra veckan</span>' : ''}</li>`;
  };
  const { cur, prev } = wk;
  const msg = cur.days === 0 ? 'En ny vecka. Fem minuter i dag är en bra start.'
    : cur.lessons > prev.lessons ? 'Mer än förra veckan. Snyggt!'
      : cur.days >= 3 ? 'Du kommer tillbaka gång på gång, och det är det som gör att man lär sig.'
        : 'Bra jobbat. Varje litet pass räknas.';
  return `<article class="card week-card${compact ? ' compact' : ''}" aria-labelledby="wk-h">
    <h2 id="wk-h">Din vecka</h2>
    <ul class="wk-stats">
      ${row('Lektioner', cur.lessons, prev.lessons)}
      ${row('Aktiva minuter', cur.minutes, prev.minutes)}
      ${row('Dagar med övning', cur.days, prev.days, 'av 7')}
    </ul>
    <p class="small muted">${msg}</p>
  </article>`;
}

export function render(ctx, params = {}) {
  const { store } = ctx;
  const el = h(`<section class="page progress" aria-labelledby="pr-h">
    <header class="page-head"><h1 id="pr-h">Min utveckling</h1></header>
    <div class="progress-body"></div>
  </section>`);
  const body = el.querySelector('.progress-body');
  const openDetails = new Set(params.visa === 'marken' ? ['ms'] : []);
  let projects = [];

  const draw = () => {
    body.querySelectorAll('details[data-k]').forEach((d) => { if (d.open) openDetails.add(d.dataset.k); else openDetails.delete(d.dataset.k); });
    const p = store.state;
    const info = levelInfo(p);
    const track = pref(p, 'track');
    const adv = nextStepAdvice(p, track);
    const st = streakInfo(p);
    const goal = pref(p, 'goal');
    const pct = Math.min(100, Math.round((st.todaySecs / st.goalSecs) * 100));
    const next = info.next;
    const open = (k) => (openDetails.has(k) ? 'open' : '');

    let nextHtml = '<p>Du har nått högsta nivån. Imponerande!</p>';
    if (next) {
      const reqs = next.reqs;
      nextHtml = `<div class="bar" role="progressbar" aria-label="XP mot nivå ${next.level}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(next.progress * 100)}"><span style="width:${Math.round(next.progress * 100)}%"></span></div>
        <p>${next.xpMissing > 0 ? `${next.xpMissing} XP kvar till nivå ${next.level}, ${esc(next.title)}.` : `XP räcker för nivå ${next.level}, ${esc(next.title)}.`}</p>
        ${reqs.length ? `<p>Det här behövs för nivå ${next.level}: ${esc(reqs.map((r) => r.text).join(', '))}.</p>` : ''}
        ${adv && adv.enoughXp ? `<p class="advice">Nästa konkreta steg: ${adv.lesson ? `gör <a href="#/lektion/${adv.lesson.id}">${esc(adv.lesson.title)}</a> (${esc(TIER_NAMES[adv.lesson.tier].toLowerCase())}).` : adv.path ? `fortsätt med <a href="#/lektion/${adv.path.id}">${esc(adv.path.title)}</a> så låser du upp lektioner av rätt sort.` : 'fortsätt på lärstigen.'}</p>` : ''}`;
    }

    const wk = weekSummary(p);
    projects = myProjects(p);
    const solid = solidConcepts(p).length;
    const fading = fadingConcepts(p).map((c) => CONCEPT_BY_ID.get(c)).filter(Boolean);
    const nextLesson = adv && adv.lesson ? adv.lesson : null;
    const practice = fading.length
      ? `<a href="#/repetition">${esc(fading[0].name)}</a> håller på att glömmas. Repetera det.`
      : nextLesson ? `<a href="#/lektion/${nextLesson.id}">${esc(nextLesson.title)}</a>.`
        : '<a href="#/lar">Nästa lektion på lärstigen</a>.';
    const useStreak = pref(p, 'streak');
    body.innerHTML = `
      <article class="card summary-card" aria-labelledby="sum-h">
        <h2 id="sum-h" class="sr-only">Sammanfattning</h2>
        <ul class="summary-stats">
          <li><span class="big-num" data-days-coded>${st.daysCoded}</span><span>${st.daysCoded === 1 ? 'dag' : 'dagar'} du har kodat</span></li>
          <li><span class="big-num">${solid}</span><span>${solid === 1 ? 'begrepp sitter' : 'begrepp sitter'}</span></li>
          ${useStreak ? `<li><span class="big-num">${st.streak}</span><span>${st.streak === 1 ? 'dag i rad' : 'dagar i rad'}</span></li>` : ''}
        </ul>
        <p class="summary-next"><strong>Nästa att öva:</strong> ${practice}</p>
        <p class="tiny muted">Dagarna kan bara bli fler. Pauser är okej, och det du har lärt dig finns kvar.</p>
      </article>
      <article class="card level-card">
        <div class="level-badge" aria-hidden="true">${info.level}</div>
        <div><p class="eyebrow">Nivå ${info.level}</p><h2>${esc(info.title)}</h2><p class="xp-total"><strong>${info.xp}</strong> XP</p></div>
        <div class="level-next">${nextHtml}</div>
      </article>

      <details class="card fold more-fold" data-k="more" ${open('more')}><summary><h2>Visa mer</h2></summary>
      ${wk.cur.days || wk.prev.days || wk.cur.lessons ? weekCard(wk) : ''}
      <div class="two-col">
        <article class="card goal-card" aria-labelledby="goal-h">
          <h2 id="goal-h">Dagsmål</h2>
          <p class="big-num">${mins(st.todaySecs)} <span>av ${goal} min</span></p>
          <div class="bar ${pct >= 100 ? 'full' : ''}" role="progressbar" aria-label="Aktiv tid i dag" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span style="width:${pct}%"></span></div>
          <p class="tiny muted">${pct >= 100 ? 'Dagsmålet är nått. Bra jobbat!' : 'Tiden räknas bara när du faktiskt övar, inte när fliken står öppen.'}</p>
          <fieldset class="goal-pick"><legend>Mitt dagsmål</legend>
            ${GOALS.map((g) => `<label class="chip-radio"><input type="radio" name="goal" value="${g}" ${g === goal ? 'checked' : ''}><span>${g} min</span></label>`).join('')}
          </fieldset>
        </article>

        ${useStreak ? `<article class="card streak-card" aria-labelledby="streak-h">
          <h2 id="streak-h">Dagar i rad</h2>
          <p class="big-num">${st.streak} <span>${st.streak === 1 ? 'dag i rad' : 'dagar i rad'}</span></p>
          <ol class="week" aria-label="Senaste sju dagarna">
            ${st.week.map((d) => `<li class="${d.ok ? 'ok' : ''} ${d.frozen ? 'frozen' : ''} ${d.isToday ? 'today' : ''}"><span class="dot" aria-hidden="true"></span><span>${d.name}</span><span class="sr-only">${d.ok ? 'kodat' : ''}${d.isToday ? ' (i dag)' : ''}</span></li>`).join('')}
          </ol>
          ${st.longest > st.streak ? `<p class="tiny muted">Som mest: ${st.longest} dagar i rad.</p>` : ''}
          <p class="tiny muted">Missar du en dag eller två i veckan fortsätter räkningen ändå. Du kan stänga av den här räkningen under <a href="#/installningar">Inställningar</a>.</p>
        </article>` : `<article class="card streak-card" aria-labelledby="streak-h">
          <h2 id="streak-h">Dagar du har kodat</h2>
          <p class="big-num">${st.daysCoded} <span>${st.daysCoded === 1 ? 'dag' : 'dagar'}</span></p>
          <ol class="week" aria-label="Senaste sju dagarna">
            ${st.week.map((d) => `<li class="${d.ok ? 'ok' : ''} ${d.isToday ? 'today' : ''}"><span class="dot" aria-hidden="true"></span><span>${d.name}</span><span class="sr-only">${d.ok ? 'kodat' : ''}${d.isToday ? ' (i dag)' : ''}</span></li>`).join('')}
          </ol>
          <p class="tiny muted">Vill du räkna dagar i rad? Slå på det under <a href="#/installningar">Inställningar</a>.</p>
        </article>`}
      </div>
      </details>

      <details class="card fold" data-k="levels" ${open('levels')}><summary><h2>Alla nivåer</h2></summary>
        <div class="table-wrap"><table class="levels"><thead><tr><th scope="col">Nivå</th><th scope="col">XP</th><th scope="col">Det här behövs</th><th scope="col">Status</th></tr></thead><tbody>
        ${LEVELS.map((L) => {
          const miss = missingReqs(L, info.knowledge);
          const status = L.level <= info.level ? 'Uppnådd' : L.level === info.level + 1 ? 'Nästa' : '';
          return `<tr class="${L.level <= info.level ? 'reached' : ''}"><th scope="row">${L.level}. ${esc(L.title)}</th><td>${L.xp}</td><td>${esc(L.reqText)}${L.level > info.level && miss.length ? `<br><small class="muted">Saknas: ${esc(miss.map((m) => m.text).join(', '))}</small>` : ''}</td><td>${status}</td></tr>`;
        }).join('')}
        </tbody></table></div>
        <p class="tiny muted">Nivå 9 till 12 kräver lektioner från fortsättningskapitlen, där du skriver kod som en utvecklare gör: felhantering, klasser, algoritmer och större projekt. Den högsta nivån betyder att du har gått igenom de grunder en juniorutvecklare behöver. För ett jobb behövs sedan egna större projekt, verktyg som Git och vana att samarbeta med andra.</p>
      </details>

      ${projectsHtml(projects, open('proj'))}
      ${diplomaHtml(p, open('dipl'))}
      ${mapHtml(p, open('map'))}

      <details class="card fold" data-k="tracks" ${open('tracks')}><summary><h2>Spåren</h2></summary>
        ${TRACKS.map((t) => {
          const tp = trackProgress(p, t.id);
          return `<div class="track-prog"><h3>${esc(t.name)} <span class="muted">${tp.done}/${tp.total}</span></h3>
            <div class="bar" role="progressbar" aria-label="${esc(t.name)}" aria-valuemin="0" aria-valuemax="${tp.total}" aria-valuenow="${tp.done}"><span style="width:${(tp.done / tp.total) * 100}%"></span></div>
            <ul class="ch-list">${t.chapters.map((c) => { const d = c.lessons.filter((l) => p.completed[l.id]).length; return `<li class="${d === c.lessons.length ? 'done' : ''}"><a href="#/lar?kapitel=${c.id}">${esc(c.title)}</a> <span class="muted">${d}/${c.lessons.length}</span></li>`; }).join('')}</ul></div>`;
        }).join('')}
      </details>

      <details class="card fold" data-k="xp" ${open('xp')}><summary><h2>Så har du fått dina XP</h2></summary>
        <ul class="xp-parts">
          <li>Avklarade lektioner: <strong>${info.xpParts.lessonXp} XP</strong></li>
          <li>Daglig repetition (${REVIEW_XP} XP per dag): <strong>${Object.keys(p.bonuses).filter((k) => k.startsWith('review:')).length * REVIEW_XP} XP</strong></li>
          <li>Dagens utmaning (${DAILY_XP} XP per dag): <strong>${Object.keys(p.bonuses).filter((k) => k.startsWith('daily:')).length * DAILY_XP} XP</strong></li>
        </ul>
        <p class="tiny muted">Varje lektion ger XP en gång. Att göra om en lektion kostar ingenting och är alltid bra träning.</p>
      </details>

      ${badgesHtml(earnedBadges(p), open('ms'))}
      ${yearHtml(yearInCode(p), open('year'))}`;
  };

  const offs = [
    on(el, 'click', '[data-proj-show]', async (e, b) => {
      const pr = projects[Number(b.dataset.projShow)];
      try { location.hash = (await shareUrl(pr.lang, pr.code, '')).slice(1); } catch (err) { el.querySelector('.proj-msg').textContent = err.message; }
    }),
    on(el, 'click', '[data-proj-copy]', async (e, b) => {
      const pr = projects[Number(b.dataset.projCopy)];
      const msg = el.querySelector('.proj-msg');
      if (pr.code.length > MAX_SHARE_CHARS) { msg.textContent = 'Koden är för lång för en länk. Ladda ner den i stället.'; return; }
      const url = await shareUrl(pr.lang, pr.code);
      try { await navigator.clipboard.writeText(url); msg.textContent = 'Länken är kopierad. Den som öppnar den ser och kan köra koden.'; } catch { msg.textContent = 'Kunde inte kopiera. Tryck på Visa och kör och kopiera adressen därifrån.'; }
    }),
    on(el, 'click', '[data-proj-dl]', (e, b) => {
      const pr = projects[Number(b.dataset.projDl)];
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([pr.code], { type: 'text/plain;charset=utf-8' }));
      a.download = `${fileSafe(pr.title)}.${LANG_FILE[pr.lang]}`;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }),
    on(el, 'click', '[data-dipl]', async (e, b) => {
      const t = TRACKS.find((x) => x.id === b.dataset.dipl);
      const d = diplomaStatus(store.state, t.id);
      const name = (el.querySelector('#dipl-name')?.value || '').trim().slice(0, 40);
      const chapters = t.chapters.filter((c, i) => d.kind === 'hela' || i < BASE_CHAPTERS).filter((c) => !c.lessons.some((l) => l.pixel)).map((c) => c.title);
      const canvas = document.createElement('canvas');
      await drawDiploma(canvas, { name, trackName: t.name, kind: d.kind, lessons: d.kind === 'hela' ? d.allTotal : d.baseTotal, chapters, at: d.at });
      await saveCanvas(canvas, `kodstig-diplom-${fileSafe(t.name)}.png`);
      el.querySelector('.dipl-msg').textContent = `Diplomet för ${t.name} är nedladdat.`;
    }),
    on(el, 'click', '[data-year]', async () => {
      const canvas = document.createElement('canvas');
      const y = yearInCode(store.state);
      await drawYear(canvas, y, pref(store.state, 'name') || '');
      await saveCanvas(canvas, `kodstig-ar-i-kod-${y.year}.png`);
    }),
    on(el, 'change', 'input[name="goal"]', (e, inp) => {
      store.update((p) => setPref(p, 'goal', Number(inp.value)));
      draw();
      el.querySelector(`input[name="goal"][value="${inp.value}"]`)?.focus();
    }),
  ];
  // Uppdatera när aktiv tid sparas eller en annan flik ändrar profilen,
  // men inte medan användaren står i ett formulärfält.
  const unsub = store.on((type) => {
    if (type !== 'change' && type !== 'replaced') return;
    if (el.contains(document.activeElement) && document.activeElement.matches('input')) return;
    draw();
  });
  draw();
  if (params.visa === 'marken') requestAnimationFrame(() => el.querySelector('#marken')?.scrollIntoView({ block: 'start' }));
  return { el, destroy() { unsub(); offs.forEach((f) => f()); } };
}
