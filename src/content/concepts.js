// Begrepp (fas 14): varje övning får begreppstaggar som räknas fram ur koden.
// Taggarna används för minneskurvan per begrepp, kunskapskartan och för att
// kontrollera att en lektion inte använder något som inte har lärts ut än.
// requires: begrepp som måste ha dykt upp i en tidigare (eller samma) lektion.

export const CONCEPTS = [
  // Python och C#
  { id: 'print', name: 'Skriva ut', langs: ['python', 'csharp'], re: { python: /\bprint\s*\(/, csharp: /\bConsole\.Write(Line)?\s*\(/ } },
  { id: 'variable', name: 'Variabler', langs: ['python', 'csharp'], re: { python: /^\s*[A-Za-zÅÄÖåäö_]\w*\s*=[^=]/m, csharp: /\b(int|double|string|bool|var|char|float|decimal|long)\s+[A-Za-zÅÄÖåäö_]\w*\s*=/ } },
  { id: 'math', name: 'Räkna', langs: ['python', 'csharp'], re: { python: /\w\s*(\*\*|\/\/|[*/%])\s*\w|\d\s*[+-]\s*\d/, csharp: /\w\s*[*/%]\s*\w|\d\s*[+-]\s*\d/ } },
  { id: 'text', name: 'Text', langs: ['python', 'csharp'], re: { python: /["']/, csharp: /"/ } },
  { id: 'compare', name: 'Jämförelser', langs: ['python', 'csharp'], re: { python: /==|!=|<=|>=|\s<\s|\s>\s/, csharp: /==|!=|<=|>=|\s<\s|\s>\s/ }, requires: ['variable'] },
  { id: 'if', name: 'Villkor (if)', langs: ['python', 'csharp'], re: { python: /^\s*if\b/m, csharp: /\bif\s*\(/ }, requires: ['compare'] },
  { id: 'else', name: 'else och elif', langs: ['python', 'csharp'], re: { python: /^\s*(elif\b|else\s*:)/m, csharp: /\belse\b/ }, requires: ['if'] },
  { id: 'logic', name: 'och, eller, inte', langs: ['python', 'csharp'], re: { python: /\b(and|or|not)\b/, csharp: /&&|\|\||!\w/ }, requires: ['compare'] },
  { id: 'while', name: 'while-loopar', langs: ['python', 'csharp'], re: { python: /^\s*while\b/m, csharp: /\bwhile\s*\(/ }, requires: ['compare'] },
  { id: 'for', name: 'for-loopar', langs: ['python', 'csharp'], re: { python: /^\s*for\b.*\bin\b/m, csharp: /\b(for|foreach)\s*\(/ } },
  { id: 'list', name: 'Listor och arrayer', langs: ['python', 'csharp'], re: { python: /\[[^\]]*,[^\]]*\]|\[\]|\.append\(/, csharp: /\w\[\]\s+\w|new\s+\w+\[|List<|\{\s*[\d"][^}]*,/ } },
  { id: 'index', name: 'Index', langs: ['python', 'csharp'], re: { python: /\w\[[^\]]+\]/, csharp: /\w\[[^\]\s]+\]/ }, requires: ['list'] },
  { id: 'strmethod', name: 'Textmetoder', langs: ['python', 'csharp'], re: { python: /\.(upper|lower|strip|split|replace|startswith|endswith|join|find)\(/, csharp: /\.(ToUpper|ToLower|Trim|Split|Replace|StartsWith|EndsWith|Contains|Substring|IndexOf)\(/ }, requires: ['text'] },
  { id: 'convert', name: 'Typomvandling', langs: ['python', 'csharp'], re: { python: /\b(int|float|str)\(/, csharp: /\b(int|double)\.(Parse|TryParse)\(|Convert\.To|\(double\)|\(int\)/ } },
  { id: 'function', name: 'Funktioner och metoder', langs: ['python', 'csharp'], re: { python: /^\s*def\s+[\wÅÄÖåäö]+\(/m, csharp: /\bstatic\s+[\w<>\[\],\s]+\s+[\wÅÄÖåäö]+\s*\(/ } },
  { id: 'return', name: 'Returvärden', langs: ['python', 'csharp'], re: { python: /^\s*return\b\s*\S/m, csharp: /\breturn\s+[^;]/ }, requires: ['function'] },
  { id: 'dict', name: 'Ordböcker', langs: ['python', 'csharp'], re: { python: /\{\s*["'\w]+\s*:|\.items\(\)|\.get\(/, csharp: /Dictionary</ } },
  { id: 'error', name: 'Fel och undantag', langs: ['python', 'csharp'], re: { python: /^\s*(try|except|raise)\b/m, csharp: /\b(try|catch|throw)\b/ } },
  { id: 'class', name: 'Klasser och objekt', langs: ['python', 'csharp'], re: { python: /^\s*class\s+\w/m, csharp: /\bclass\s+\w/ } },
  { id: 'input', name: 'Indata', langs: ['python', 'csharp'], re: { python: /\binput\s*\(/, csharp: /Console\.ReadLine\s*\(/ } },
  { id: 'random', name: 'Slump', langs: ['python', 'csharp'], re: { python: /\brandom\./, csharp: /\bRandom\b/ } },
  { id: 'lambda', name: 'Lambda och LINQ', langs: ['python', 'csharp'], re: { python: /\blambda\b|\[[^\]]+\bfor\b[^\]]+\]/, csharp: /=>|\.(Where|Select|OrderBy|Sum|Count|Any)\(/ } },
  // Webb
  { id: 'html', name: 'HTML-element', langs: ['web'], re: { web: /<(h[1-6]|p|div|span|section|header|main|footer|article)\b/ } },
  { id: 'link', name: 'Länkar', langs: ['web'], re: { web: /<a\b|href=/ }, requires: ['html'] },
  { id: 'htmllist', name: 'HTML-listor', langs: ['web'], re: { web: /<(ul|ol|li)\b/ }, requires: ['html'] },
  { id: 'image', name: 'Bilder', langs: ['web'], re: { web: /<img\b/ }, requires: ['html'] },
  { id: 'css', name: 'CSS-regler', langs: ['web'], re: { web: /<style\b|\{\s*[\w-]+\s*:/ }, requires: ['html'] },
  { id: 'color', name: 'Färger', langs: ['web'], re: { web: /\b(color|background(-color)?)\s*:/ }, requires: ['css'] },
  { id: 'cssclass', name: 'Klasser i CSS', langs: ['web'], re: { web: /class="|\.[a-zåäö][\w-]*\s*\{/ }, requires: ['css'] },
  { id: 'box', name: 'Boxmodellen', langs: ['web'], re: { web: /\b(margin|padding|border|box-sizing)\b\s*:/ }, requires: ['css'] },
  { id: 'flex', name: 'Flexbox', langs: ['web'], re: { web: /display\s*:\s*(inline-)?flex/ }, requires: ['css'] },
  { id: 'grid', name: 'Grid', langs: ['web'], re: { web: /display\s*:\s*grid|grid-template/ }, requires: ['css'] },
  { id: 'responsive', name: 'Responsiv design', langs: ['web'], re: { web: /@media\b/ }, requires: ['css'] },
  { id: 'form', name: 'Formulär', langs: ['web'], re: { web: /<(form|input|label|button|select|textarea)\b/ }, requires: ['html'] },
  { id: 'js', name: 'JavaScript', langs: ['web'], re: { web: /<script\b/ }, requires: ['html'] },
  // SQL (fas 16)
  { id: 'select', name: 'SELECT och FROM', langs: ['sql'], re: { sql: /\bselect\b[\s\S]*\bfrom\b/i } },
  { id: 'where', name: 'WHERE', langs: ['sql'], re: { sql: /\bwhere\b/i } },
  { id: 'sqllogic', name: 'AND, OR och NOT', langs: ['sql'], re: { sql: /\bwhere\b[\s\S]*\b(and|or|not)\b/i }, requires: ['where'] },
  { id: 'orderby', name: 'Sortera', langs: ['sql'], re: { sql: /\border\s+by\b|\blimit\b/i }, requires: ['select'] },
  { id: 'aggregate', name: 'Räknefunktioner', langs: ['sql'], re: { sql: /\b(count|sum|avg|min|max)\s*\(/i }, requires: ['select'] },
  { id: 'groupby', name: 'GROUP BY och HAVING', langs: ['sql'], re: { sql: /\bgroup\s+by\b/i }, requires: ['aggregate'] },
  { id: 'pattern', name: 'LIKE, IN och BETWEEN', langs: ['sql'], re: { sql: /\b(like|between)\b|\bin\s*\(/i }, requires: ['where'] },
  { id: 'null', name: 'NULL', langs: ['sql'], re: { sql: /\bis\s+(not\s+)?null\b/i }, requires: ['where'] },
  { id: 'join', name: 'JOIN', langs: ['sql'], re: { sql: /\bjoin\b/i }, requires: ['select'] },
  { id: 'create', name: 'Skapa tabeller', langs: ['sql'], re: { sql: /\bcreate\s+table\b/i } },
  { id: 'change', name: 'Ändra data', langs: ['sql'], re: { sql: /\binsert\s+into\b|\bupdate\s+\w+\s+set\b|\bdelete\s+from\b/i } },
];
export const CONCEPT_BY_ID = new Map(CONCEPTS.map((c) => [c.id, c]));

const strip = (code, lang) => (lang === 'python' ? code.replace(/#.*$/gm, '') : lang === 'sql' ? code.replace(/--.*$/gm, '') : lang === 'csharp' ? code.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '') : code.replace(/<!--[\s\S]*?-->/g, ''));

/** Koden som hör till en övning (det eleven läser eller skriver). */
export function exerciseCode(ex) {
  if (ex.type === 'order') return ex.lines.join('\n');
  if (ex.type === 'fill') { let k = 0; return ex.code.replace(/___/g, () => (ex.answers[k++] || [''])[0]); }
  return [ex.code, ex.solution].filter(Boolean).join('\n');
}

/** Begreppen i en kodsnutt. */
export function conceptsIn(code, lang) {
  const src = strip(String(code || ''), lang);
  if (!src.trim()) return [];
  return CONCEPTS.filter((c) => c.re[lang] && c.re[lang].test(src)).map((c) => c.id);
}

/** Begreppen i en övning. Git och terminal (lang 'text') har inga kodbegrepp. */
export const conceptsOf = (ex, lang) => (ex.pixel || ex.game || ex.type === 'world' || ex.type === 'game' ? [] : conceptsIn(exerciseCode(ex), lang));

/** Begreppen i en lektion: exemplet och alla övningar. */
export function lessonConcepts(lesson) {
  const set = new Set(conceptsIn(lesson.example, lesson.lang));
  for (const ex of lesson.exercises || []) for (const c of conceptsOf(ex, lesson.lang)) set.add(c);
  return [...set];
}
