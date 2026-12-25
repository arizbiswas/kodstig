// Små DOM-hjälpare. All text som kommer från användare eller innehåll escapas.

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Enkel formatering av lektionstext: stycken, `kod` och **fetstil**.
export function rich(text) {
  return String(text || '').split(/\n\n+/).map((para) => {
    const parts = para.split(/(`[^`]+`)/g).map((p) => {
      if (p.startsWith('`') && p.endsWith('`') && p.length > 1) return `<code>${esc(p.slice(1, -1))}</code>`;
      return esc(p).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');
    });
    return `<p>${parts.join('')}</p>`;
  }).join('');
}

// Kort text med `kod` och **fetstil**, utan stycken.
export function inline(t) {
  return esc(t).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
}

export function h(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

export function qs(root, sel) { return root.querySelector(sel); }
export function qsa(root, sel) { return [...root.querySelectorAll(sel)]; }

export function on(root, type, selector, fn) {
  const handler = (e) => {
    const t = e.target.closest(selector);
    if (t && root.contains(t)) fn(e, t);
  };
  root.addEventListener(type, handler);
  return () => root.removeEventListener(type, handler);
}

export const reducedMotion = () => {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
};

// Scrollar så att det som just dök upp syns, även på mobilen där den klistrade
// toppraden och bottenmenyn täcker delar av skärmen. Gör inget om det redan syns.
export function reveal(first, last = first, { align = 'bottom' } = {}) {
  if (!first || !first.isConnected || !last || !last.isConnected) return;
  const barH = (sel) => {
    const b = document.querySelector(sel);
    return b && getComputedStyle(b).display !== 'none' && getComputedStyle(b).position !== 'static' ? b.getBoundingClientRect().height : 0;
  };
  const viewTop = barH('.topbar') + 12;
  const viewBottom = window.innerHeight - barH('.bottom-nav') - barH('.answer-bar') - 12;
  const top = first.getBoundingClientRect().top, bottom = last.getBoundingClientRect().bottom;
  let delta = 0;
  if (align === 'top') { if (top < viewTop || top > viewBottom - 96) delta = top - viewTop; }
  else if (bottom > viewBottom) delta = Math.min(bottom - viewBottom, top - viewTop);
  else if (top < viewTop) delta = top - viewTop;
  if (Math.abs(delta) < 2) return;
  window.scrollBy({ top: delta, behavior: reducedMotion() ? 'auto' : 'smooth' });
}

export function announce(text) {
  const live = document.getElementById('live');
  if (!live) return;
  live.textContent = '';
  setTimeout(() => { live.textContent = text; }, 30);
}

// Kodfält: en textarea med Tab-indrag och radnummer.
// Tecken och ord som är krångliga att nå på en mobils tangentbord. "|" visar var
// markören hamnar efter infogningen.
const KEY_ROWS = {
  python: ['⇥', '(|)', '[|]', ':', '"|"', '=', '==', '<', '>', '+', '#', 'print(|)', 'if ', 'for ', ' in ', 'range(|)', 'def ', 'return '],
  csharp: ['⇥', '{', '}', '(|)', ';', '"|"', '=', '==', '<', '>', '[|]', '+', 'Console.WriteLine(|);', 'if (|)', 'for (|)', 'int ', 'string ', 'return '],
  web: ['⇥', '<', '>', '</', '=', '"|"', '{', '}', ':', ';', '#', '.', 'class="|"', 'px', '%'],
  sql: ["'|'", '*', ',', ';', '(|)', '=', '<', '>', 'SELECT ', 'FROM ', 'WHERE ', 'ORDER BY ', 'GROUP BY ', 'COUNT(|)', 'AND ', 'JOIN ', ' ON '],
};
const KEY_NAMES = { '⇥': 'Indrag', '(|)': 'Parenteser', '[|]': 'Hakparenteser', '"|"': 'Citattecken', "'|'": 'Enkla citattecken', '*': 'Stjärna, alla kolumner', ',': 'Kommatecken', '{': 'Vänster klammer', '}': 'Höger klammer', ';': 'Semikolon', ':': 'Kolon', '=': 'Likhetstecken', '==': 'Är lika med', '<': 'Mindre än', '>': 'Större än', '#': 'Fyrkant', '.': 'Punkt', '+': 'Plus', '%': 'Procent', '</': 'Sluttagg' };

export function codeEditor({ value = '', lang = 'python', label = 'Kod', onInput, rows = 10, id }) {
  const keys = KEY_ROWS[lang] || KEY_ROWS.python;
  const wrap = h(`<div class="editor" data-lang="${esc(lang)}">
    <div class="key-row" role="toolbar" aria-label="Kodtecken">${keys.map((k, i) => `<button type="button" class="key" data-key="${i}" aria-label="${esc(KEY_NAMES[k] || k.replace('|', '').trim())}">${esc(k.replace('|', '').trim() || k)}</button>`).join('')}</div>
    <div class="editor-lines" aria-hidden="true"></div>
    <textarea class="editor-input" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" rows="${rows}" aria-label="${esc(label)}" ${id ? `id="${esc(id)}"` : ''}></textarea>
  </div>`);
  const ta = wrap.querySelector('textarea');
  const lines = wrap.querySelector('.editor-lines');
  ta.value = value;
  const indent = lang === 'web' || lang === 'sql' ? '  ' : '    ';
  const syncLines = () => {
    const n = ta.value.split('\n').length;
    lines.textContent = Array.from({ length: n }, (_, i) => i + 1).join('\n');
    lines.scrollTop = ta.scrollTop;
  };
  ta.addEventListener('scroll', () => { lines.scrollTop = ta.scrollTop; });
  ta.addEventListener('input', () => { syncLines(); onInput && onInput(ta.value); });
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) {
      // Esc följt av Tab lämnar fältet, så tangentbordsanvändare fastnar inte.
      if (wrap.dataset.escaped === '1') { wrap.dataset.escaped = '0'; return; }
      e.preventDefault();
      const { selectionStart: s, selectionEnd: en } = ta;
      ta.setRangeText(indent, s, en, 'end');
      ta.dispatchEvent(new Event('input'));
    } else if (e.key === 'Escape') {
      wrap.dataset.escaped = '1';
    } else if (e.key === 'Enter' && !e.shiftKey) {
      const s = ta.selectionStart;
      const lineStart = ta.value.lastIndexOf('\n', s - 1) + 1;
      const cur = ta.value.slice(lineStart, s);
      let ws = (cur.match(/^[ \t]*/) || [''])[0];
      if (/[:{]\s*$/.test(cur)) ws += indent;
      if (ws) { e.preventDefault(); ta.setRangeText('\n' + ws, s, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); }
    } else {
      wrap.dataset.escaped = '0';
    }
  });
  // Raden visas medan man skriver. Den döljs med en kort fördröjning så att sidan
  // inte hoppar under fingret när man trycker på en knapp under kodfältet.
  let hideTimer = null;
  // Symbolraden flyttar kodfältet när den visas eller döljs, så en markerad rad
  // (till exempel raden med felet) placeras om efteråt.
  const setTyping = (on) => { wrap.classList.toggle('is-typing', on); placeHl(); };
  wrap.addEventListener('focusin', () => { clearTimeout(hideTimer); setTyping(true); });
  wrap.addEventListener('focusout', () => { clearTimeout(hideTimer); hideTimer = setTimeout(() => { if (!wrap.contains(document.activeElement)) setTyping(false); }, 400); });
  // Knapparna tar inte fokus från textfältet, så mobilens tangentbord stannar uppe.
  const keyRow = wrap.querySelector('.key-row');
  keyRow.addEventListener('pointerdown', (e) => { if (e.target.closest('.key')) e.preventDefault(); });
  keyRow.addEventListener('click', (e) => {
    const b = e.target.closest('.key');
    if (!b) return;
    const k = keys[Number(b.dataset.key)];
    const text = k === '⇥' ? indent : k.replace('|', '');
    const caret = k.includes('|') ? k.indexOf('|') : text.length;
    const s = ta.selectionStart;
    ta.focus({ preventScroll: true });
    ta.setRangeText(text, s, ta.selectionEnd, 'end');
    ta.setSelectionRange(s + caret, s + caret);
    ta.dispatchEvent(new Event('input'));
  });
  syncLines();
  // Markerar en rad, till exempel raden som körs i Pixelvärlden. null tar bort markeringen.
  let hl = null, hlLine = null;
  const placeHl = () => {
    if (!hl || hlLine === null) return;
    const cs = getComputedStyle(ta);
    const lh = parseFloat(cs.lineHeight) || 20, pad = parseFloat(cs.paddingTop) || 0;
    hl.style.top = `${ta.offsetTop + pad + (hlLine - 1) * lh - ta.scrollTop}px`;
    hl.style.height = `${lh}px`;
    const visible = ta.offsetTop + pad + (hlLine - 1) * lh - ta.scrollTop;
    hl.hidden = visible < ta.offsetTop - 2 || visible > ta.offsetTop + ta.clientHeight - lh / 2;
  };
  ta.addEventListener('scroll', placeHl);
  const highlight = (line, { scroll = true } = {}) => {
    hlLine = Number.isInteger(line) && line > 0 ? line : null;
    if (hlLine === null) { if (hl) hl.remove(); hl = null; return; }
    if (!hl) { hl = h('<div class="editor-hl" aria-hidden="true"></div>'); wrap.append(hl); }
    if (scroll) {
      const cs = getComputedStyle(ta);
      const lh = parseFloat(cs.lineHeight) || 20, pad = parseFloat(cs.paddingTop) || 0;
      const y = pad + (hlLine - 1) * lh;
      if (y < ta.scrollTop || y + lh > ta.scrollTop + ta.clientHeight) ta.scrollTop = Math.max(0, y - ta.clientHeight / 3);
    }
    placeHl();
  };
  return {
    el: wrap,
    textarea: ta,
    highlight,
    get value() { return ta.value; },
    set value(v) { ta.value = v; syncLines(); },
  };
}

// Dialog med fokushantering. Fokus återgår till det som var fokuserat innan.
export function openDialog({ title, body, className = '', onClose, labelledBy, dismissible = true }) {
  const prev = document.activeElement;
  const dlg = h(`<dialog class="dialog ${esc(className)}" aria-labelledby="dlg-title">
    <div class="dialog-inner">
      ${title ? `<header class="dialog-head"><h2 id="dlg-title">${esc(title)}</h2>${dismissible ? '<button class="icon-btn" data-close aria-label="Stäng">✕</button>' : ''}</header>` : ''}
      <div class="dialog-body"></div>
    </div>
  </dialog>`);
  if (labelledBy) dlg.setAttribute('aria-labelledby', labelledBy);
  const bodyEl = dlg.querySelector('.dialog-body');
  if (typeof body === 'string') bodyEl.innerHTML = body; else if (body) bodyEl.append(body);
  document.body.append(dlg);
  let closed = false;
  const close = (reason) => {
    if (closed) return;
    closed = true;
    try { dlg.close(); } catch { /* redan stängd */ }
    dlg.remove();
    onClose && onClose(reason);
    if (prev && prev.isConnected && typeof prev.focus === 'function') prev.focus();
  };
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); if (dismissible) close('escape'); });
  dlg.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) close('button');
    else if (e.target === dlg && dismissible) close('backdrop');
  });
  dlg.showModal();
  const first = dlg.querySelector('[autofocus]') || dlg.querySelector('.dialog-body button, .dialog-body input, .dialog-body a, .dialog-body [tabindex="0"]') || dlg.querySelector('[data-close]');
  if (first) first.focus();
  return { el: dlg, body: bodyEl, close };
}

export function toast(text, kind = 'info') {
  const host = document.getElementById('toasts');
  if (!host) return;
  const t = h(`<div class="toast toast-${esc(kind)}" role="status">${esc(text)}</div>`);
  host.append(t);
  setTimeout(() => t.classList.add('out'), 3200);
  setTimeout(() => t.remove(), 3700);
}
