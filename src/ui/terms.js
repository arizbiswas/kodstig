// Begrepp i lektionstexten: första gången ett ord ur ordlistan dyker upp blir det en
// knapp som visar förklaringen på plats. Man kan läsa vidare utan att lämna lektionen.
import { esc } from './dom.js';
import { GLOSSARY, FORMS } from '../content/glossary.js';

// Högst så här många begrepp per text, så att texten inte blir full av knappar.
const MAX_TERMS = 4;

const scopeOf = (g) => (g.lang === 'web' ? 'web' : g.lang === 'all' ? 'all' : 'code');

let compiled = null;
function compile() {
  if (compiled) return compiled;
  const forms = [];
  GLOSSARY.forEach((g, i) => {
    for (const f of FORMS[g.term] || []) forms.push({ f, i, scope: scopeOf(g) });
  });
  // Längre former först, så att "oändlig loop" vinner över "loop".
  forms.sort((a, b) => b.f.length - a.f.length);
  const byForm = new Map(forms.map((x) => [x.f, x]));
  const pattern = forms.map((x) => x.f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const re = new RegExp(`(?<![\\p{L}\\p{N}_-])(${pattern})(?![\\p{L}\\p{N}_-])`, 'giu');
  compiled = { re, byForm };
  return compiled;
}

/** Gör om begrepp i redan formaterad lektionstext (från rich()) till knappar. */
export function linkTerms(html, lang) {
  const { re, byForm } = compile();
  const scope = lang === 'web' ? 'web' : lang === 'text' || lang === 'sql' ? 'none' : 'code';
  if (scope === 'none') return html;
  const used = new Set();
  let count = 0;
  let inCode = 0;
  return html.split(/(<[^>]+>)/g).map((part) => {
    if (part.startsWith('<')) {
      if (/^<code\b/i.test(part)) inCode++;
      else if (/^<\/code>/i.test(part)) inCode = Math.max(0, inCode - 1);
      return part;
    }
    if (inCode || count >= MAX_TERMS) return part;
    return part.replace(re, (m) => {
      const hit = byForm.get(m.toLowerCase());
      if (!hit || count >= MAX_TERMS || used.has(hit.i)) return m;
      if (hit.scope !== 'all' && hit.scope !== scope) return m;
      used.add(hit.i);
      count++;
      return `<button type="button" class="term-link" data-term="${hit.i}" aria-expanded="false">${m}</button>`;
    });
  }).join('');
}

/**
 * Klick på ett begrepp visar eller döljer förklaringen direkt efter stycket.
 * Ger en funktion som tar bort lyssnaren.
 */
export function bindTerms(root) {
  const onClick = (e) => {
    const b = e.target.closest('.term-link');
    if (!b || !root.contains(b)) return;
    const para = b.closest('p, li') || b.parentElement;
    const open = b.getAttribute('aria-expanded') === 'true';
    // Bara en förklaring öppen åt gången.
    root.querySelectorAll('.term-link[aria-expanded="true"]').forEach((x) => x.setAttribute('aria-expanded', 'false'));
    root.querySelectorAll('.term-pop').forEach((p) => p.remove());
    if (open) return;
    const g = GLOSSARY[Number(b.dataset.term)];
    if (!g) return;
    const id = `term-pop-${b.dataset.term}-${Math.random().toString(36).slice(2, 7)}`;
    const pop = document.createElement('div');
    pop.className = 'term-pop';
    pop.id = id;
    pop.setAttribute('role', 'note');
    pop.innerHTML = `<p><strong>${esc(g.term)}:</strong> ${esc(g.text)}</p>
      ${g.example ? `<pre class="code-block small"><code>${esc(g.example)}</code></pre>` : ''}
      <p class="tiny"><a href="#/ordlista">Hela ordlistan</a></p>`;
    para.after(pop);
    b.setAttribute('aria-expanded', 'true');
    b.setAttribute('aria-controls', id);
  };
  root.addEventListener('click', onClick);
  return () => root.removeEventListener('click', onClick);
}
