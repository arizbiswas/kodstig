// Inställningar: namn, dagsmål, ljud, tema, konto och nollställning.
import { h, esc, on, openDialog, toast, announce } from '../dom.js';
import { pref, setPref } from '../../state/model.js';
import { exportProfile, exportName, parseImport, applyImport, summarize } from '../../state/transfer.js';
import { currentTheme, setTheme, currentScheme, setScheme } from '../theme.js';
import { playSample, startLoop, stopLoop } from '../media.js';
import { authConfigured } from '../../state/auth.js';
import { REMINDER_TIMES, buildIcs, downloadIcs, appUrl } from '../../state/reminder.js';

const CONFIRM_WORD = 'NOLLSTÄLL';

export function render(ctx) {
  const { store, user, app } = ctx;
  const p = store.state;
  const el = h(`<section class="page settings narrow" aria-labelledby="set-h">
    <header class="page-head"><h1 id="set-h">Inställningar</h1></header>

    <form class="card stack" data-name-form>
      <h2>Profil</h2>
      <label for="set-name">Vad vill du att Kodstig och Milo ska kalla dig?</label>
      <div class="row gap"><input id="set-name" maxlength="40" autocomplete="given-name" value="${esc(pref(p, 'name'))}"><button class="btn secondary" type="submit">Spara</button></div>
    </form>

    <section class="card stack">
      <h2>Dagsmål</h2>
      <fieldset class="goal-pick"><legend>Hur många minuter vill du öva per dag?</legend>
        ${[5, 10, 15].map((g) => `<label class="chip-radio"><input type="radio" name="set-goal" value="${g}" ${g === pref(p, 'goal') ? 'checked' : ''}><span>${g} min</span></label>`).join('')}
      </fieldset>
      <p class="small"><a href="#/start">Gör om din plan</a> (spår, mål och dagsmål).</p>
    </section>

    <section class="card stack">
      <h2>Påminnelse</h2>
      <p>Lägg en daglig kodstund i din egen kalender. Du får en fil att öppna, och kalendern påminner dig. Inget skickas till oss, och du tar bort den i kalendern när du vill.</p>
      <div class="row gap wrap">${REMINDER_TIMES.map((t) => `<button class="btn secondary small" type="button" data-remind="${t.hour}">${esc(t.label)}</button>`).join('')}</div>
    </section>

    <section class="card stack">
      <h2>Ljud</h2>
      <label class="switch"><input type="checkbox" data-sound ${pref(p, 'sound') ? 'checked' : ''}><span>Ljud och vibration vid svar och firande (lågt)</span></label>
      <div class="row gap wrap">
        <button class="btn ghost small" type="button" data-preview-correct>Lyssna: rätt svar</button>
        <button class="btn ghost small" type="button" data-preview-loop aria-pressed="false">Lyssna: firande</button>
      </div>
    </section>

    <section class="card stack">
      <h2>Tema</h2>
      <fieldset class="theme-pick"><legend class="sr-only">Välj tema</legend>
        <label class="theme-opt"><input type="radio" name="theme" value="classic" ${currentTheme() === 'classic' ? 'checked' : ''}><span class="swatch cl" aria-hidden="true"></span><span><strong>Klassisk</strong><small>Lugn och ren</small></span></label>
        <label class="theme-opt"><input type="radio" name="theme" value="minecraft" ${currentTheme() === 'minecraft' ? 'checked' : ''}><span class="swatch mc" aria-hidden="true"></span><span><strong>Blockvärld</strong><small>Pixelblock, en levande värld och Milo i pixelform</small></span></label>
      </fieldset>
      <fieldset class="goal-pick scheme-pick"><legend>Ljust eller mörkt (Klassisk)</legend>
        ${[['auto', 'Som enheten'], ['light', 'Ljust'], ['dark', 'Mörkt']].map(([v, t]) => `<label class="chip-radio"><input type="radio" name="scheme" value="${v}" ${currentScheme() === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}
      </fieldset>
    </section>

    <section class="card stack">
      <h2>Konto</h2>
      ${user.guest
        ? `<p>Du övar <strong>utan konto</strong>. Dina framsteg sparas på den här enheten. <a href="#/lofte">Vårt löfte</a></p>
           <div class="row gap wrap">${authConfigured ? '<button class="btn primary" type="button" data-login>Skapa konto eller logga in</button>' : ''}<button class="btn ghost" type="button" data-logout>Lämna profilen</button></div>`
        : `<p>Inloggad som <strong>${esc(user.email || user.name || 'ditt konto')}</strong>. Framstegen sparas på kontot.</p>
           <div class="row gap"><button class="btn secondary" type="button" data-logout>Logga ut</button></div>`}
    </section>

    <section class="card stack" id="ta-med" aria-labelledby="tm-h">
      <h2 id="tm-h">Ta med dina framsteg</h2>
      <p>Spara en kopia av allt du har gjort som en fil. Läs in den i en annan webbläsare eller på en annan dator. ${user.guest ? 'Utan konto är det här enda sättet att flytta dina framsteg.' : 'Med konto flyttas allt ändå, men en kopia skadar aldrig.'}</p>
      <div class="row gap wrap">
        <button class="btn secondary" type="button" data-export>Ladda ner en kopia</button>
        <label class="btn ghost file-btn"><input type="file" accept=".json,application/json" data-import class="sr-only-input"><span>Läs in en kopia…</span></label>
      </div>
      <p class="tiny muted">Filen ligger bara hos dig. Den innehåller dina framsteg, utkast och kod, så dela den inte med andra. En inläst fil läggs ihop med det som finns här, inget skrivs över.</p>
      <div class="import-preview" role="status" aria-live="polite"></div>
    </section>

    <section class="card stack">
      <h2>Visa på skärmen</h2>
      <label class="switch"><input type="checkbox" data-hud ${pref(p, 'hud') ? 'checked' : ''}><span>Dagar, dagsmål och XP överst på sidan</span></label>
      <p class="tiny muted">Stänger du av dem finns de kvar under Min utveckling. Lektioner och uppdrag fungerar precis likadant.</p>
      <label class="switch"><input type="checkbox" data-streak ${pref(p, 'streak') ? 'checked' : ''}><span>Räkna dagar i rad</span></label>
      <p class="tiny muted">Visar hur många dagar i rad du har kodat. Missar du en dag eller två i veckan fortsätter räkningen ändå. Dagarna du har kodat räknas alltid och kan bara bli fler.</p>
    </section>

    <section class="card stack danger-zone">
      <h2>Börja om</h2>
      <p>Tar bort alla avklarade lektioner, XP, bonusar, utkast och kod i Kodlabbet${user.guest ? ' i den här webbläsaren' : ' på kontot, på alla enheter'}. Namn, dagsmål och ljud behålls.</p>
      <div><button class="btn danger" type="button" data-reset>Nollställ framsteg…</button></div>
    </section>
  </section>`);

  let loopOn = false;
  const setLoopBtn = (on_) => {
    loopOn = on_;
    const b = el.querySelector('[data-preview-loop]');
    b.setAttribute('aria-pressed', String(on_));
    b.textContent = on_ ? 'Stoppa firandet' : 'Lyssna: firande';
  };

  const offs = [
    on(el, 'submit', '[data-name-form]', (e) => {
      e.preventDefault();
      const v = el.querySelector('#set-name').value.trim().slice(0, 40);
      store.update((x) => setPref(x, 'name', v));
      toast('Namnet är sparat.');
    }),
    on(el, 'click', '[data-remind]', (e, b) => {
      store.update((x) => setPref(x, 'reminderAsked', true));
      downloadIcs(buildIcs({ hour: Number(b.dataset.remind), url: appUrl(), minutes: pref(store.state, 'goal') }));
      toast('Öppna filen som laddades ner så hamnar kodstunden i din kalender.', 'success');
    }),
    on(el, 'change', 'input[name="set-goal"]', (e, i) => { store.update((x) => setPref(x, 'goal', Number(i.value))); announce(`Dagsmål ${i.value} minuter.`); }),
    on(el, 'change', '[data-sound]', (e, i) => {
      store.update((x) => setPref(x, 'sound', i.checked));
      window.dispatchEvent(new Event('kodstig:sound'));
      if (!i.checked) { stopLoop(); setLoopBtn(false); }
    }),
    on(el, 'click', '[data-preview-correct]', () => playSample()),
    on(el, 'click', '[data-preview-loop]', async () => {
      if (loopOn) { stopLoop(); setLoopBtn(false); return; }
      setLoopBtn(true);
      const r = await startLoop();
      if (r !== 'playing') {
        setLoopBtn(false);
        if (r === 'missing' || r === 'error') toast('Firandeljudet saknas: lägg filen public/audio/level-complete-loop.wav (se README).');
        else if (r === 'blocked') toast('Webbläsaren blockerade ljudet. Försök igen.');
      } else setTimeout(() => { if (loopOn) { stopLoop(); setLoopBtn(false); } }, 8000);
    }),
    on(el, 'change', 'input[name="theme"]', (e, i) => { setTheme(i.value); app.renderThemeToggle(); }),
    on(el, 'change', 'input[name="scheme"]', (e, i) => { setScheme(i.value); announce(i.value === 'dark' ? 'Mörkt läge.' : i.value === 'light' ? 'Ljust läge.' : 'Följer enheten.'); }),
    on(el, 'click', '[data-login]', () => ctx.login()),
    on(el, 'click', '[data-logout]', () => app.logout()),
    on(el, 'click', '[data-reset]', () => confirmReset(ctx)),
    on(el, 'change', '[data-hud]', (e, b) => { store.update((q) => setPref(q, 'hud', b.checked)); app.renderSidebarStats(); }),
    on(el, 'change', '[data-streak]', (e, b) => { store.update((q) => { setPref(q, 'streak', b.checked); setPref(q, 'streakAsked', true); }); app.renderSidebarStats(); }),
    on(el, 'click', '[data-export]', () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([exportProfile(store.state)], { type: 'application/json;charset=utf-8' }));
      a.download = exportName();
      document.body.append(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      announce('Kopian är nedladdad.');
    }),
    on(el, 'change', '[data-import]', async (e, input) => {
      const box = el.querySelector('.import-preview');
      const file = input.files && input.files[0];
      input.value = '';
      if (!file) return;
      const res = parseImport(await file.text().catch(() => ''));
      if (!res.ok) { box.innerHTML = `<p class="notice">${esc(res.message)}</p>`; return; }
      const sm = res.summary;
      const now = summarize(store.state);
      box.innerHTML = `<div class="notice stack"><p><strong>Kopian innehåller</strong> ${sm.lessons} klarade lektioner, ${sm.missions} lösta uppdrag och ${sm.xp} XP${res.exportedAt ? `, sparad ${esc(new Date(res.exportedAt).toLocaleDateString('sv-SE'))}` : ''}.</p>
        <p>Här finns nu ${now.lessons} lektioner och ${now.xp} XP. Allt läggs ihop, inget tas bort.</p>
        <div class="row gap wrap"><button class="btn primary" type="button" data-import-ok>Lägg ihop</button><button class="btn ghost" type="button" data-import-no>Avbryt</button></div></div>`;
      box.importData = res.profile;
    }),
    on(el, 'click', '[data-import-ok]', () => {
      const box = el.querySelector('.import-preview');
      if (!box.importData) return;
      store.update((q) => applyImport(q, box.importData));
      box.importData = null;
      const now = summarize(store.state);
      box.innerHTML = `<p class="notice good">Klart. Nu finns ${now.lessons} klarade lektioner och ${now.xp} XP här.</p>`;
      app.renderSidebarStats();
    }),
    on(el, 'click', '[data-import-no]', () => { const box = el.querySelector('.import-preview'); box.importData = null; box.innerHTML = '<p class="tiny muted">Ingenting ändrades.</p>'; }),
  ];
  return { el, destroy() { stopLoop(); offs.forEach((f) => f()); } };
}

function confirmReset(ctx) {
  const dlg = openDialog({
    title: 'Nollställa alla framsteg?',
    body: `<p>Det här går inte att ångra. Alla avklarade lektioner, XP och sparad kod försvinner${ctx.user.guest ? '' : ' från kontot på alla enheter'}.</p>
      <form class="stack" data-reset-form>
        <label for="reset-word">Skriv <strong>${CONFIRM_WORD}</strong> för att bekräfta</label>
        <input id="reset-word" autocomplete="off" autocapitalize="characters" spellcheck="false">
        <p class="form-msg" role="status" aria-live="polite"></p>
        <div class="row gap end"><button class="btn ghost" type="button" data-close>Avbryt</button><button class="btn danger" type="submit" disabled>Nollställ</button></div>
      </form>`,
  });
  const form = dlg.body.querySelector('form');
  const input = form.querySelector('input');
  const submit = form.querySelector('[type="submit"]');
  const msg = form.querySelector('.form-msg');
  input.focus();
  input.addEventListener('input', () => { submit.disabled = input.value.trim().toUpperCase() !== CONFIRM_WORD; });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (input.value.trim().toUpperCase() !== CONFIRM_WORD) return;
    submit.disabled = true;
    msg.textContent = 'Nollställer…';
    try {
      await ctx.store.reset();
      dlg.close();
      toast('Framstegen är nollställda. Välkommen till en ny start!');
      ctx.navigate('/lar');
    } catch (err) {
      submit.disabled = false;
      msg.textContent = `Det gick inte att nollställa just nu (${err && err.message ? err.message : 'okänt fel'}). Kontrollera anslutningen och försök igen.`;
    }
  });
}
