// Bygger statiska sidor som går att hitta och dela utan att appen startar:
// en sida per begrepp i ordlistan, en innehållsförteckning (vad Kodstig lär ut),
// en om-sida, llms.txt, robots.txt och sitemap.xml. Körs efter vite build och
// skriver till dist/. Sidorna har inga skript, inga typsnitt utifrån och ingen spårning.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GLOSSARY, FORMS } from '../src/content/glossary.js';
import { TRACKS } from '../src/content/full.js';
import { PROMISES } from '../src/content/promises.js';

export const SITE = (process.env.SITE_URL || 'https://arizbiswas.github.io/kodstig/').replace(/\/?$/, '/');
const LANG_NAME = { python: 'Python', csharp: 'C#', web: 'HTML/CSS', all: 'Alla språk' };
const TRACK_OF_LANG = { python: 'python', csharp: 'csharp', web: 'web' };

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function slug(term) {
  const s = term.toLowerCase().replace(/[åä]/g, 'a').replace(/ö/g, 'o').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  // "index" är upptaget av begreppslistan själv.
  return s === 'index' ? 'index-i-lista' : s;
}

const lessonsOf = (t) => t.chapters.flatMap((ch) => ch.lessons.map((l) => ({ ...l, chapter: ch.title, track: t })));
const lessonText = (l) => [l.title, l.text, l.theory].filter(Boolean).join('\n');

// Fler sökord än ordlistans böjningsformer, för begrepp som lektionerna sällan nämner ordagrant.
// En del begrepp hör hemma i en viss lektion, oavsett vad texterna råkar nämna.
const LESSON_FOR = { 'Return (returvärde)': 'cs-methods' };

const SEARCH_EXTRA = {
  'Datatyp': ['typ', 'typer', 'int', 'string'],
  'Operator': ['räkna', 'räknesätt'],
  'Oändlig loop': ['while'],
  'Return (returvärde)': ['return', 'returnera', 'returnerar'],
  'Syntaxfel': ['syntax', 'semikolon'],
  'CSS-regel': ['css', 'färg', 'färger'],
  'Tilldelning': ['variabel', 'variabler'],
  'Kommentar': ['kommentarer'],
  'Uttryck': ['räkna'],
  'Sats': ['if-sats', 'if'],
  'Undantag (exception)': ['try', 'undantag'],
  'Funktion / metod': ['egna funktioner', 'metoder'],
};

/**
 * Första lektionen som tar upp begreppet: först en lektion vars titel nämner det,
 * annars en vars text gör det. Begreppets eget spår letas igenom först.
 */
export function firstLesson(entry, tracks = TRACKS) {
  const words = [...(FORMS[entry.term] || [entry.term.toLowerCase()]), ...(SEARCH_EXTRA[entry.term] || [])].map((f) => f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const re = new RegExp(`(^|[^\\wåäöÅÄÖ])(${words.join('|')})(?![\\wåäöÅÄÖ])`, 'i');
  const own = TRACK_OF_LANG[entry.lang];
  if (LESSON_FOR[entry.term]) {
    for (const t of tracks) for (const l of lessonsOf(t)) if (l.id === LESSON_FOR[entry.term]) return l;
  }
  const order = [...tracks].filter((t) => t.id !== 'git').sort((a, b) => (b.id === own) - (a.id === own));
  const all = order.flatMap((t) => lessonsOf(t).filter((l) => !l.pixel));
  const ownLessons = all.filter((l) => l.track.id === own);
  return ownLessons.find((l) => re.test(l.title)) || ownLessons.find((l) => re.test(lessonText(l)))
    || all.find((l) => re.test(l.title)) || all.find((l) => re.test(lessonText(l))) || null;
}

const CSS = `
:root { --bg: #f7f4fd; --card: #fff; --text: #1f1a3d; --muted: #4b4570; --accent: #5b3df5; --line: #ddd6ee; color-scheme: light dark; }
@media (prefers-color-scheme: dark) { :root { --bg: #15122a; --card: #1f1a3d; --text: #f1eeff; --muted: #c9c2ea; --accent: #b9a6ff; --line: #3a335f; } }
* { box-sizing: border-box; }
body { margin: 0; font: 17px/1.6 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; background: var(--bg); color: var(--text); }
a { color: var(--accent); }
a:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
.wrap { max-width: 46rem; margin: 0 auto; padding: 1rem 1.1rem 3rem; }
header.top { display: flex; flex-wrap: wrap; gap: .4rem 1rem; align-items: center; justify-content: space-between; padding: .6rem 0 1rem; }
.brand { font-weight: 800; font-size: 1.2rem; text-decoration: none; color: var(--text); }
nav ul { list-style: none; display: flex; gap: .9rem; margin: 0; padding: 0; flex-wrap: wrap; }
.card { background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 1rem 1.2rem; margin: 1rem 0; }
pre { background: #1f1a3d; color: #f1eeff; border-radius: 12px; padding: .8rem 1rem; overflow-x: auto; font-size: .95rem; }
.muted { color: var(--muted); }
.tag { display: inline-block; font-size: .8rem; font-weight: 600; border: 1px solid var(--line); border-radius: 999px; padding: 0 .55rem; margin-left: .3rem; vertical-align: middle; }
.cta { display: inline-block; background: #5b3df5; color: #fff; padding: .65rem 1.1rem; border-radius: 12px; font-weight: 700; text-decoration: none; }
.cta:focus-visible { outline-color: var(--text); }
.terms { columns: 15rem; padding-left: 1.1rem; }
.terms li { break-inside: avoid; margin: .15rem 0; }
.badges { list-style: none; padding: 0; display: flex; flex-wrap: wrap; gap: .4rem; }
.badges li { border: 1px solid var(--line); border-radius: 999px; padding: .1rem .7rem; font-size: .9rem; }
details summary { cursor: pointer; font-weight: 700; }
footer { margin-top: 2rem; font-size: .9rem; }
`;

function page({ path, title, description, body, rel }) {
  const canonical = SITE + path.replace(/index\.html$/, '');
  return `<!doctype html>
<html lang="sv">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${esc(canonical)}">
<link rel="icon" href="${rel}companions/milo.svg" type="image/svg+xml">
<style>${CSS}</style>
</head>
<body>
<div class="wrap">
<header class="top">
  <a class="brand" href="${rel}">▙ Kodstig</a>
  <nav aria-label="Sidor"><ul>
    <li><a href="${rel}begrepp/">Begrepp</a></li>
    <li><a href="${rel}innehall.html">Vad du lär dig</a></li>
    <li><a href="${rel}om.html">Om Kodstig</a></li>
  </ul></nav>
</header>
<main>
${body}
</main>
<footer class="muted">
  <p>Kodstig är gratis, utan reklam och utan spårning. <a href="${rel}#/lofte">Vårt löfte</a></p>
</footer>
</div>
</body>
</html>
`;
}

const tryCta = (rel) => `<p><a class="cta" href="${rel}#/prova">Prova en lektion, utan konto</a></p>`;

function conceptPage(entry, all) {
  const s = slug(entry.term);
  const lesson = firstLesson(entry);
  const related = all.filter((e) => e !== entry && (e.lang === entry.lang || e.lang === 'all')).slice(0, 6);
  const desc = `Vad är ${entry.term.toLowerCase()} i programmering? ${entry.text}`.slice(0, 160);
  const body = `<p class="muted"><a href="./">Begrepp</a> › ${esc(entry.term)}</p>
<h1>Vad är ${esc(entry.term.toLowerCase())}? <span class="tag">${esc(LANG_NAME[entry.lang] || '')}</span></h1>
<p>${esc(entry.text)}</p>
${entry.example ? `<h2>Exempel</h2>\n<pre><code>${esc(entry.example)}</code></pre>` : ''}
${lesson ? `<div class="card"><h2>Lär dig det i Kodstig</h2><p>Begreppet tas upp i lektionen <strong>${esc(lesson.title)}</strong>, i kapitlet ${esc(lesson.chapter)} i spåret ${esc(lesson.track.name)}. Där skriver du själv kod och får svar direkt.</p>${tryCta('../')}</div>` : tryCta('../')}
${related.length ? `<h2>Fler begrepp</h2>\n<ul>${related.map((e) => `<li><a href="${slug(e.term)}.html">${esc(e.term)}</a></li>`).join('')}</ul>` : ''}`;
  return { path: `begrepp/${s}.html`, html: page({ path: `begrepp/${s}.html`, title: `Vad är ${entry.term.toLowerCase()}? | Kodstig`, description: desc, body, rel: '../' }) };
}

function conceptIndex(all) {
  const sorted = [...all].sort((a, b) => a.term.localeCompare(b.term, 'sv'));
  const body = `<h1>Begrepp i programmering</h1>
<p>Korta förklaringar på svenska av ${all.length} ord som dyker upp när man lär sig koda, med små exempel i Python, C# och HTML/CSS.</p>
<ul class="terms">${sorted.map((e) => `<li><a href="${slug(e.term)}.html">${esc(e.term)}</a></li>`).join('')}</ul>
${tryCta('../')}`;
  return { path: 'begrepp/index.html', html: page({ path: 'begrepp/index.html', title: 'Begrepp i programmering, förklarade på svenska | Kodstig', description: `${all.length} programmeringsbegrepp förklarade på enkel svenska, med exempel i Python, C# och HTML/CSS.`, body, rel: '../' }) };
}

export function counts(tracks = TRACKS) {
  const ls = tracks.flatMap(lessonsOf);
  return { lessons: ls.length, exercises: ls.reduce((n, l) => n + l.exercises.length, 0), projects: ls.filter((l) => l.tier === 5).length };
}

function coveragePage() {
  const c = counts();
  const body = `<h1>Vad du lär dig i Kodstig</h1>
<p>Kodstig har ${c.lessons} lektioner, ${c.exercises} övningar och ${c.projects} miniprojekt i ${TRACKS.length} spår. Här är allt som finns, kapitel för kapitel.</p>
${TRACKS.map((t) => `<section class="card"><h2>${esc(t.name)}</h2>
${t.description ? `<p>${esc(t.description)}</p>` : ''}
${t.chapters.map((ch) => `<details><summary>${esc(ch.title)} <span class="muted">(${ch.lessons.length} lektioner)</span></summary>
<ul>${ch.lessons.map((l) => `<li>${esc(l.title)}</li>`).join('')}</ul></details>`).join('\n')}
</section>`).join('\n')}
<section class="card"><h2>Det här lär Kodstig inte ut än</h2>
<p>Kodstig är en start, inte en hel utbildning. Här finns till exempel inte databaser, ramverk som React eller ASP.NET, mobilappar, eller att jobba i en riktig kodredigerare med egna filer. Efter Kodstig är ett bra nästa steg att bygga ett eget litet projekt på din dator.</p></section>
${tryCta('')}`;
  return { path: 'innehall.html', html: page({ path: 'innehall.html', title: 'Vad du lär dig i Kodstig: alla spår och kapitel', description: `Alla ${c.lessons} lektioner i Kodstig: Python, C#, HTML/CSS, Git och SQL, kapitel för kapitel.`, body, rel: '' }) };
}

function aboutPage() {
  const c = counts();
  const body = `<h1>Om Kodstig</h1>
<p>Kodstig är en gratis app för att lära sig programmera på svenska. Du lär dig i korta lektioner: först gissar du vad koden gör, sedan pusslar du, fyller i och skriver till sist egen kod som rättas direkt i webbläsaren.</p>
<ul class="badges">${PROMISES.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
<h2>Vad finns i appen?</h2>
<ul>
<li>${c.lessons} lektioner och ${c.exercises} övningar i Python, C#, HTML/CSS, Git och SQL. <a href="innehall.html">Se allt innehåll</a>.</li>
<li>${c.projects} miniprojekt där du bygger något eget.</li>
<li>Repetition som kommer tillbaka precis när du håller på att glömma.</li>
<li>Kodlabbet, där du kodar fritt och kan dela koden med en länk.</li>
<li>Ett kort spår om hur AI fungerar, utan kod, med Milo som exempel.</li>
<li>Milo, en AI-kompis som ger ledtrådar i stället för färdiga svar. Han körs i din egen webbläsare.</li>
</ul>
<h2>Vem är Kodstig för?</h2>
<p>Alla åldrar. Språket är enkelt, och du behöver inte kunna något om programmering innan. Du kan börja utan konto, och allt sparas då bara på din enhet.</p>
<h2>Hur fungerar det tekniskt?</h2>
<p>Allt körs i webbläsaren. Python- och C#-koden körs av egna tolkar i appen och SQL i SQLite i webbläsaren, så ingen kod skickas till en server. Appen fungerar offline och kan installeras på mobilen. Källkoden finns på <a href="https://github.com/arizbiswas/kodstig">GitHub</a>.</p>
${tryCta('')}`;
  return { path: 'om.html', html: page({ path: 'om.html', title: 'Om Kodstig: lär dig koda på svenska, gratis', description: 'Kodstig är en gratis app för att lära sig programmera på svenska i korta lektioner. Ingen reklam, ingen spårning, fungerar offline.', body, rel: '' }) };
}

function llmsTxt(conceptPages) {
  const c = counts();
  return `# Kodstig

> Kodstig är en gratis svensk lärapp för nybörjare i programmering: ${c.lessons} korta lektioner och ${c.exercises} övningar i Python, C#, HTML/CSS, Git och SQL. Ingen reklam, ingen spårning, all kod körs i webbläsaren.

Appen är en ensidig webbapp (${SITE}). Sidorna nedan är vanlig HTML och går att läsa utan JavaScript.

## Sidor

- [Om Kodstig](${SITE}om.html): vad appen är, för vem och hur den fungerar
- [Vad du lär dig](${SITE}innehall.html): alla spår, kapitel och lektioner
- [Begrepp](${SITE}begrepp/): programmeringsbegrepp förklarade på svenska

## Begrepp

${conceptPages.map((p) => `- [${p.term}](${SITE}${p.path}): ${p.text}`).join('\n')}
`;
}

/** Alla filer som ska skrivas, som { sökväg: innehåll }. */
export function buildStaticPages() {
  const concepts = GLOSSARY.map((e) => ({ ...conceptPage(e, GLOSSARY), term: e.term, text: e.text }));
  const pages = [conceptIndex(GLOSSARY), ...concepts, coveragePage(), aboutPage()];
  const files = Object.fromEntries(pages.map((p) => [p.path, p.html]));
  const urls = ['', ...pages.map((p) => p.path.replace(/index\.html$/, ''))];
  files['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${esc(SITE + u)}</loc></url>`).join('\n')}\n</urlset>\n`;
  files['robots.txt'] = `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`;
  files['llms.txt'] = llmsTxt(concepts);
  return files;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = fileURLToPath(new URL('../dist/', import.meta.url));
  const files = buildStaticPages();
  for (const [p, content] of Object.entries(files)) {
    mkdirSync(dirname(join(out, p)), { recursive: true });
    writeFileSync(join(out, p), content);
  }
  console.log(`Skrev ${Object.keys(files).length} statiska filer till dist/`);
}
