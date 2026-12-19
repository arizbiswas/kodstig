// Stegvis körning: visar raden som körs härnäst, variablerna och utskriften så långt.
// Används i Kodlabbet, i lektionernas exempel och i kodövningarna.
import { esc } from './dom.js';

let uid = 0;

/**
 * Ritar steg för steg i `slot`. Ger { el, destroy, go(i) }.
 * `result` kommer från traceCode() och har result.trace.
 */
export function mountTracer(slot, { code, result, onClose, title = 'Steg för steg' }) {
  const id = `tr-h-${++uid}`;
  const steps = result.trace;
  const state = { i: 0 };

  const draw = (focus = null) => {
    const { i } = state;
    const st = steps[i];
    const prev = steps[i - 1];
    const lines = code.replace(/\n$/, '').split('\n');
    const last = i === steps.length - 1;
    const prevVal = (name, k) => prev && prev.frames.find((f) => f.name === name)?.vars.find(([n]) => n === k)?.[1];
    const status = st.line ? `Steg ${i + 1} av ${steps.length}. Rad ${st.line} körs härnäst.`
      : `Steg ${i + 1} av ${steps.length}. ${result.error ? 'Programmet stoppades av ett fel.' : 'Programmet är klart.'}`;
    const out = (result.output || '').slice(0, st.out).replace(/\n$/, '');
    slot.innerHTML = `<section class="tracer" aria-labelledby="${id}">
      <div class="row between"><h2 id="${id}" class="small-h">${esc(title)}</h2><button class="btn ghost small" type="button" data-trace-close>Stäng</button></div>
      <p class="tracer-status" role="status">${esc(status)}</p>
      <div class="tracer-controls row gap wrap">
        <button class="btn ghost small" type="button" data-trace-go="0" ${i === 0 ? 'disabled' : ''} aria-label="Till början">⏮</button>
        <button class="btn secondary small" type="button" data-trace-go="${i - 1}" ${i === 0 ? 'disabled' : ''}>← Bakåt</button>
        <button class="btn primary small" type="button" data-trace-go="${i + 1}" ${last ? 'disabled' : ''}>Framåt →</button>
        <button class="btn ghost small" type="button" data-trace-go="${steps.length - 1}" ${last ? 'disabled' : ''} aria-label="Till slutet">⏭</button>
      </div>
      <input class="tracer-range" type="range" min="0" max="${steps.length - 1}" value="${i}" aria-label="Välj steg">
      <ol class="tracer-code" aria-label="Koden">${lines.map((l, k) => `<li${st.line === k + 1 ? ' class="cur" aria-current="step"' : ''}><code>${esc(l) || ' '}</code></li>`).join('')}</ol>
      <div class="tracer-vars">${st.frames.map((f, fi) => `<table class="vars${fi ? ' waiting' : ''}"><caption>${esc(f.name)}${fi ? ' <span class="muted">väntar</span>' : ''}</caption>
        ${f.vars.length ? `<thead><tr><th scope="col">Variabel</th><th scope="col">Värde</th></tr></thead><tbody>${f.vars.map(([k, v]) => {
          const changed = !fi && prev && prevVal(f.name, k) !== v;
          return `<tr${changed ? ' class="changed"' : ''}><th scope="row"><code>${esc(k)}</code></th><td><code>${esc(v)}</code>${changed ? '<span class="sr-only"> (ändrad)</span>' : ''}</td></tr>`;
        }).join('')}</tbody>` : '<tbody><tr><td class="muted" colspan="2">Inga variabler än</td></tr></tbody>'}</table>`).join('')}</div>
      <div class="output"><span class="output-label">Utskrift hittills</span><pre>${out ? esc(out) : '<span class="muted">(inget än)</span>'}</pre></div>
      ${last && result.error ? `<div class="err" role="alert"><p><strong>${esc(result.error.kind)}${result.error.line ? ` på rad ${result.error.line}` : ''}:</strong> ${esc(result.error.message)}</p></div>` : ''}
      ${steps.length >= 500 ? '<p class="tiny muted">Programmet tog många steg, så bara de första 500 visas.</p>' : ''}
    </section>`;
    const cur = slot.querySelector('.tracer-code .cur');
    if (cur) {
      // Scrolla bara inne i kodlistan, så att sidan inte hoppar.
      const list = cur.parentElement;
      const top = cur.offsetTop - list.offsetTop;
      if (top < list.scrollTop || top + cur.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = Math.max(0, top - list.clientHeight / 3);
    }
    if (focus) slot.querySelector(focus)?.focus();
  };

  const go = (i, focus) => {
    state.i = Math.max(0, Math.min(steps.length - 1, i));
    draw(focus);
    // Fokus kan inte stanna på en avstängd knapp; flytta till den andra riktningen.
    if (focus && (document.activeElement === document.body || document.activeElement?.disabled)) slot.querySelector('[data-trace-go]:not([disabled])')?.focus();
  };

  const onClick = (e) => {
    const b = e.target.closest('[data-trace-go], [data-trace-close]');
    if (!b || !slot.contains(b)) return;
    if (b.matches('[data-trace-close]')) { onClose && onClose(); return; }
    const sel = b.getAttribute('aria-label') ? `[aria-label="${b.getAttribute('aria-label')}"]` : (b.textContent.includes('Bakåt') ? '.tracer-controls .btn.secondary' : '.tracer-controls .btn.primary');
    go(Number(b.dataset.traceGo), sel);
  };
  const onInput = (e) => { if (e.target.matches('.tracer-range')) go(Number(e.target.value), '.tracer-range'); };
  const onKey = (e) => {
    if (e.target.matches('input') || !e.target.closest('.tracer')) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const b = slot.querySelector(e.key === 'ArrowRight' ? '.tracer-controls .btn.primary' : '.tracer-controls .btn.secondary');
      if (b && !b.disabled) b.click();
    }
  };
  slot.addEventListener('click', onClick);
  slot.addEventListener('input', onInput);
  slot.addEventListener('keydown', onKey);
  draw();
  return {
    go,
    focusFirst() { slot.querySelector('[data-trace-go]:not([disabled])')?.focus(); },
    destroy() {
      slot.removeEventListener('click', onClick);
      slot.removeEventListener('input', onInput);
      slot.removeEventListener('keydown', onKey);
      slot.replaceChildren();
    },
  };
}
