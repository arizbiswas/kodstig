// Uppdrag (Masterplan V3): små sammanhängande problem där eleven hittar ett fel
// med ett eget test, lagar det och sedan använder samma idé i en ny situation.
// Rättningen och testfallen kommer ur rule-tasks.json (se src/engine/rule.js).
import DATA from './rule-tasks.json' with { type: 'json' };

export const RULE_TASKS = DATA.tasks;
export const ruleTask = (id) => RULE_TASKS.find((t) => t.id === id) || EXTRA_TASKS.find((t) => t.id === id) || GIT_TASKS.find((t) => t.id === id);

// Egna varianter för "Gör en egen version". Testerna räknas fram ur regeln.
const derived = (id, goal, v, [lo, hi], fn, hint) => ({
  id, version: 1, goal, concept: 'own_variant', integerDomain: { [v]: [lo, hi] },
  tests: Array.from({ length: hi - lo + 1 }, (_, k) => ({ input: { [v]: lo + k }, expected: fn(lo + k) })),
  acceptedExamples: [], rejectedExamples: [], hint,
});
const EXTRA_TASKS = [
  derived('port-precis', 'Porten öppnas bara med precis tre nycklar.', 'antal', [0, 8], (n) => n === 3, 'Vilket tecken betyder "lika med" i Python?'),
  derived('hiss-tom', 'Hissen kör bara när någon står i den, och högst fem.', 'personer', [0, 8], (n) => n >= 1 && n <= 5, 'Två villkor som båda ska stämma kan bindas ihop med and.'),
];

/**
 * Varje uppdrag:
 *  task       id i rule-tasks.json
 *  scene      'port', 'hiss' eller null (inget spel, en vanlig uppgift)
 *  unit       [en, flera] för talet, till exempel ['nyckel', 'nycklar']
 *  yes / no   hur målet låter när villkoret är sant / falskt
 *  starter    koden från början ('' = tomt fält)
 *  probes     värden att prova först (det första avslöjande värdet ska finnas med)
 *  boundary   värdet som skiljer en vanlig felregel från rätt regel
 *  word       ordet i uppgiften som är lätt att missförstå
 *  variant    frivillig egen version (Skapa)
 *  next       nästa uppdrag och vad som sägs om det vid pausen
 */
const PY_MISSIONS = [
  {
    id: 'porten',
    task: 'port',
    title: 'Laga porten',
    teaser: 'Porten fastnar ibland. Hitta när, och laga den.',
    minutes: 2,
    scene: 'port',
    unit: ['nyckel', 'nycklar'],
    yes: 'Öppen',
    no: 'Stängd',
    story: 'Porten ska öppnas med **minst tre nycklar**. Ibland fastnar den, fast man har tillräckligt många.',
    action: 'öppna_porten()',
    starter: 'antal > 3',
    intro: 'Variabeln `antal` är hur många nycklar du har. Tecknet `>` betyder större än.',
    probes: [2, 3, 4],
    boundary: 3,
    word: { term: 'minst', text: 'Minst tre betyder tre eller fler. Tre räknas alltså med, precis som "från 7 år" gäller den som fyller 7.' },
    variant: { task: 'port-precis', title: 'Precis tre nycklar', text: 'Vill du att porten bara ska öppnas med precis tre nycklar, inte fler? Prova i en egen kopia. Din lagade port finns kvar.' },
    next: { id: 'hissen', pause: 'Nästa gång skriver du hissens regel själv.' },
  },
  {
    id: 'hissen',
    task: 'hiss',
    title: 'Hissens regel',
    teaser: 'Skriv regeln själv: högst fem personer.',
    minutes: 3,
    scene: 'hiss',
    unit: ['person', 'personer'],
    yes: 'Får plats',
    no: 'För många',
    story: 'Hissen får ta **högst fem personer**. Skriv villkoret som är sant när alla får plats.',
    action: 'stäng_dörrarna()',
    starter: '',
    intro: 'Variabeln `personer` är hur många som står i hissen. Den här gången skriver du hela villkoret själv.',
    probes: [4, 5, 6],
    boundary: 5,
    word: { term: 'högst', text: 'Högst fem betyder fem eller färre. Den femte får åka med, den sjätte får vänta.' },
    variant: { task: 'hiss-tom', title: 'Ingen åker i en tom hiss', text: 'Hissen ska inte köra när den är tom. Kan du skriva ett villkor som är sant för 1 till 5 personer?' },
    next: { id: 'bokningen', pause: 'Nästa gång lämnar vi spelet: en bokning med två värden.' },
  },
  {
    id: 'bokningen',
    task: 'bokning',
    title: 'Ryms gruppen?',
    teaser: 'Samma idé utan spel: två värden som jämförs.',
    minutes: 3,
    scene: null,
    unit: ['gäst', 'gäster'],
    yes: 'Ryms',
    no: 'Ryms inte',
    story: 'En restaurang tar emot bokningar. Gruppen **ryms om alla gäster får en plats**. Du får två värden: hur många `gaster` som kommer och hur många `platser` som är lediga.',
    action: 'boka()',
    starter: '',
    intro: 'Nu är gränsen inte ett fast tal. Den beror på ett annat värde.',
    probes: [{ gaster: 3, platser: 3 }, { gaster: 4, platser: 3 }, { gaster: 2, platser: 5 }],
    boundary: { gaster: 3, platser: 3 },
    word: { term: 'alla får en plats', text: 'Om det kommer lika många gäster som det finns platser får alla sitta. Det är gränsfallet.' },
    fn: { name: 'ryms', args: ['gaster', 'platser'] },
    next: { id: 'matchen', pause: 'Nästa gång: fyra korta gränsfall där du själv väljer rätt jämförelse.' },
  },
  // Gränsfall som en familj (etapp 5). Rubrikerna avslöjar inte vilket tecken som
  // behövs, så eleven måste välja jämförelse själv och inte bara känna igen den.
  {
    id: 'matchen',
    task: 'match',
    title: 'Matchrapporten',
    teaser: 'Vann laget? Bara målskillnaden att gå på.',
    minutes: 2,
    scene: null,
    label: 'målskillnad {n}',
    yes: 'Vinst',
    no: 'Ingen vinst',
    story: 'Matchrapporten visar bara `skillnad`, alltså egna mål minus motståndarnas. Laget **vann om målskillnaden är positiv**.',
    action: 'skriv_vinst()',
    starter: '',
    intro: 'Skriv villkoret själv. Tänk på vad som händer vid noll.',
    probes: [-1, 0, 1],
    boundary: 0,
    word: { term: 'positiv', text: 'Positiv betyder större än noll. Noll är varken positiv eller negativ, och 0 i målskillnad betyder oavgjort.' },
    fn: { name: 'vann', args: ['skillnad'] },
    next: { id: 'ljuset', pause: 'Nästa gång: en lampa som varnar vid fel tillfälle.' },
  },
  {
    id: 'ljuset',
    task: 'ljus',
    title: 'Varningslampan',
    teaser: 'Lampan varnar ibland i onödan. Varför?',
    minutes: 2,
    scene: null,
    label: 'styrka {n}',
    yes: 'Varnar',
    no: 'Varnar inte',
    story: 'En lampa ska varna för **svagt ljus, alltså styrka under tre**. Men den varnar ibland när ljuset räcker.',
    action: 'varna()',
    starter: 'styrka <= 3',
    intro: 'Variabeln `styrka` är ett heltal från 0 till 5.',
    probes: [2, 3, 4],
    boundary: 3,
    word: { term: 'under', text: 'Under tre betyder mindre än tre. Tre är inte under tre.' },
    fn: { name: 'svagt_ljus', args: ['styrka'] },
    next: { id: 'oavgjort', pause: 'Nästa gång: när ingen vinner.' },
  },
  {
    id: 'oavgjort',
    task: 'oavgjort',
    title: 'Ingen vinnare',
    teaser: 'Samma målskillnad, en annan fråga.',
    minutes: 2,
    scene: null,
    label: 'målskillnad {n}',
    yes: 'Oavgjort',
    no: 'Inte oavgjort',
    story: 'Samma matchrapport som förut, men nu är frågan en annan: matchen blev **oavgjord om målskillnaden är noll**.',
    action: 'skriv_oavgjort()',
    starter: '',
    intro: 'Det här är inte samma regel som för vinst. Vilken jämförelse passar nu?',
    probes: [-1, 0, 1],
    boundary: 0,
    word: { term: 'oavgjord', text: 'Oavgjord betyder lika många mål för båda lagen. Då blir skillnaden precis noll.' },
    fn: { name: 'oavgjord', args: ['skillnad'] },
    next: { id: 'platsnummer', pause: 'Nästa gång: ett intervall med två ändar.' },
  },
  {
    id: 'platsnummer',
    task: 'sista',
    title: 'Biljettkontrollen',
    teaser: 'En biljett nekas fast den gäller. Vilken?',
    minutes: 3,
    scene: null,
    label: 'nummer {n}',
    yes: 'Gäller',
    no: 'Gäller inte',
    story: 'Biljetterna har nummer. Nummer **från och med 3 till och med 8** gäller i kväll. Men kontrollen nekar en biljett som borde gälla.',
    action: 'släpp_in()',
    starter: '3 < nummer <= 8',
    intro: 'I Python kan man skriva två jämförelser i ett svep: `3 < nummer <= 8`.',
    probes: [3, 5, 8],
    boundary: 3,
    word: { term: 'från och med', text: 'Från och med 3 betyder att 3 räknas med. Till och med 8 betyder att 8 också räknas med.' },
    fn: { name: 'giltig', args: ['nummer'] },
    next: null,
  },
];

// ---------- Samma mönster i C#, JavaScript (webbspåret) och Git ----------
// Villkoren i C# och JavaScript rättas med samma testfall som Python (rule-tasks.json),
// men skrivs och förklaras med språkets egna tecken. Se src/engine/rule-clike.js.
const PY = new Map(PY_MISSIONS.map((m) => [m.id, m]));
const like = (id, patch) => {
  const { variant, next, ...base } = PY.get(id);
  return { ...base, ...patch };
};

const CS_MISSIONS = [
  like('porten', {
    id: 'cs-porten', action: 'ÖppnaPorten();', example: 'antal >= 3',
    intro: 'I C# står villkoret inom parentes efter `if`. Variabeln `antal` är hur många nycklar du har, och `>` betyder större än.',
    next: { id: 'cs-hissen', pause: 'Nästa gång skriver du hissens villkor själv.' },
  }),
  like('hissen', {
    id: 'cs-hissen', action: 'StängDörrarna();', example: 'personer <= 5',
    next: { id: 'cs-bokningen', pause: 'Nästa gång: en bokning med två värden.' },
  }),
  like('bokningen', {
    id: 'cs-bokningen', action: 'Boka();', example: 'gaster <= platser', fn: { name: 'Ryms', args: ['gaster', 'platser'] },
    next: { id: 'cs-biljetten', pause: 'Nästa gång: ett intervall med två ändar, och hur C# vill ha det skrivet.' },
  }),
  like('platsnummer', {
    id: 'cs-biljetten', action: 'SläppIn();', example: 'nummer >= 3 && nummer <= 8', fn: { name: 'Giltig', args: ['nummer'] },
    starter: '3 < nummer && nummer <= 8',
    intro: 'I C# binder man ihop två jämförelser med `&&`, som betyder "och". Båda måste stämma.',
    next: null,
  }),
];

const JS_MISSIONS = [
  like('ljuset', {
    id: 'js-ljuset', action: 'varna();', example: 'styrka < 3', fn: { name: 'svagtLjus', args: ['styrka'] },
    intro: 'Det här är JavaScript, språket som gör webbsidor levande. Koden i `if ( )` körs bara när villkoret blir `true`. Variabeln `styrka` är ett heltal från 0 till 5.',
    next: { id: 'js-matchen', pause: 'Nästa gång: en matchrapport där du skriver villkoret själv.' },
  }),
  like('matchen', {
    id: 'js-matchen', action: 'visaVinst();', example: 'skillnad > 0', fn: { name: 'vann', args: ['skillnad'] },
    next: { id: 'js-oavgjort', pause: 'Nästa gång: när ingen vinner, och tre likhetstecken.' },
  }),
  like('oavgjort', {
    id: 'js-oavgjort', action: 'visaOavgjort();', example: 'skillnad === 0', fn: { name: 'oavgjord', args: ['skillnad'] },
    intro: 'I JavaScript jämför man helst med `===`, tre likhetstecken. Det betyder "exakt lika", och då blandas inte tal och text ihop.',
    next: { id: 'js-biljetten', pause: 'Nästa gång: kod som ser rätt ut, men som JavaScript läser på ett eget sätt.' },
  }),
  like('platsnummer', {
    id: 'js-biljetten', action: 'släppIn();', example: 'nummer >= 3 && nummer <= 8', fn: { name: 'giltig', args: ['nummer'] },
    teaser: 'Kontrollen släpper in fel biljetter. Koden ser ju rätt ut?',
    story: 'Biljetterna har nummer. Nummer **från och med 3 till och med 8** gäller i kväll. Men kontrollen släpper in biljetter som inte gäller.',
    starter: '3 <= nummer <= 8',
    intro: 'Det här ser ut som matte, och i Python hade det fungerat. Men JavaScript läser det på sitt eget sätt. Använd `&&` för "och".',
    probes: [5, 9, 2],
    boundary: 9,
    aha: 'JavaScript räknar från vänster. Först blir 3 <= nummer true eller false. Sedan jämförs det med 8, och då räknas true som 1 och false som 0. Både 1 och 0 är mindre än 8, så svaret blir alltid true.',
    next: null,
  }),
];

// Git: en rad i .gitignore testas mot alla filer i ett litet projekt.
const gitTask = (id, goal, files, accepted, hint) => ({
  id, version: 1, goal, concept: 'gitignore', vars: ['fil'], domainNoun: 'filer i projektet',
  tests: files.map(([fil, expected]) => ({ input: { fil }, expected })),
  acceptedExamples: accepted, rejectedExamples: [], hint,
});
const GIT_TASKS = [
  gitTask('git-loggar', 'Alla loggfiler, och bara de, ska ignoreras.',
    [['app.log', true], ['fel.log', true], ['server/app.log', true], ['logg.txt', false], ['blogg.md', false], ['katalog.md', false]],
    ['*.log'], 'Vad har alla loggfilerna gemensamt i slutet av namnet?'),
  gitTask('git-hemligt', 'Alla .env-filer med lösenord ska ignoreras, var de än ligger.',
    [['.env', true], ['.env.local', true], ['config/.env', true], ['env.md', false], ['src/environment.js', false], ['README.md', false]],
    ['.env*'], 'Filerna börjar likadant men slutar olika. Vilket tecken betyder "vad som helst, eller ingenting"?'),
  gitTask('git-bygg', 'Bara mappen build i projektets rot ska ignoreras.',
    [['build/app.js', true], ['build/css/stil.css', true], ['src/build/verktyg.js', false], ['build.md', false], ['index.html', false]],
    ['/build/', '/build', 'build/**'], 'Hur säger man att ett mönster bara gäller från projektets rot?'),
  gitTask('git-tmp', 'Textfilerna i mappen tmp ska ignoreras, men inga andra filer.',
    [['tmp/a.txt', true], ['tmp/b.txt', true], ['anteckningar.txt', false], ['docs/tmp.txt', false], ['tmp/bild.png', false]],
    ['tmp/*.txt', '/tmp/*.txt'], 'Ett mönster kan innehålla både en mapp och en stjärna, med / emellan.'),
];

const git = (m) => ({ track: 'git', lang: 'gitignore', scene: null, label: '{n}', yes: 'Ignoreras', no: 'Sparas', action: '', ...m });
const GIT_MISSIONS = [
  git({
    id: 'git-loggar', task: 'git-loggar', title: 'Bort med loggarna', teaser: 'Git sparar fel filer. Hitta vilka.', minutes: 2,
    story: 'Programmet skriver loggfiler som slutar på `.log`. De ska **inte sparas** i git. Men raden i `.gitignore` tar bort andra filer också.',
    starter: '*log*',
    intro: 'Varje rad i filen `.gitignore` är ett mönster. `*` betyder "vilka tecken som helst". Filer som mönstret passar ignoreras, och git sparar dem inte.',
    probes: [{ fil: 'app.log' }, { fil: 'blogg.md' }, { fil: 'logg.txt' }], boundary: { fil: 'blogg.md' },
    word: { term: 'slutar på', text: 'Att ett namn slutar på .log betyder att .log är det allra sista i namnet. blogg.md innehåller log, men slutar på .md.' },
    next: { id: 'git-hemligt', pause: 'Nästa gång: lösenord som inte får hamna på nätet.' },
  }),
  git({
    id: 'git-hemligt', task: 'git-hemligt', title: 'Hemliga filer', teaser: 'Ett lösenord är på väg att sparas.', minutes: 2,
    story: 'Filer som heter `.env` innehåller lösenord. **Alla .env-filer** ska ignoreras, också `.env.local`. Men en av dem sparas ändå.',
    starter: '.env',
    intro: 'Ett mönster utan `*` måste passa hela filnamnet exakt.',
    probes: [{ fil: '.env' }, { fil: '.env.local' }, { fil: 'env.md' }], boundary: { fil: '.env.local' },
    word: { term: 'alla .env-filer', text: 'Alla filer vars namn börjar med .env, till exempel .env och .env.local. env.md börjar inte med en punkt, så den räknas inte.' },
    next: { id: 'git-bygg', pause: 'Nästa gång: två mappar med samma namn.' },
  }),
  git({
    id: 'git-bygg', task: 'git-bygg', title: 'Två mappar som heter build', teaser: 'Git glömmer en mapp med riktig kod.', minutes: 3,
    story: 'Mappen `build` i projektets rot skapas av datorn och ska **inte sparas**. Men det finns också en mapp `src/build` med kod som du har skrivit, och den ska sparas.',
    starter: 'build/',
    intro: 'Ett `/` i slutet betyder att mönstret bara gäller mappar. Allt i en ignorerad mapp ignoreras också.',
    probes: [{ fil: 'build/app.js' }, { fil: 'src/build/verktyg.js' }, { fil: 'build.md' }], boundary: { fil: 'src/build/verktyg.js' },
    word: { term: 'projektets rot', text: 'Roten är den översta mappen i projektet, där .gitignore ligger. Ett / i början av mönstret betyder "räknat från roten".' },
    next: { id: 'git-tmp', pause: 'Nästa gång skriver du hela raden själv.' },
  }),
  git({
    id: 'git-tmp', task: 'git-tmp', title: 'Tillfälliga textfiler', teaser: 'Skriv raden själv: bara textfilerna i tmp.', minutes: 3,
    story: 'Textfilerna i mappen `tmp` är tillfälliga och ska **inte sparas**. Andra textfiler och bilden i `tmp` ska sparas.',
    starter: '',
    intro: 'Den här gången skriver du hela raden själv. Prova en fil först om du vill se målet.',
    probes: [{ fil: 'tmp/a.txt' }, { fil: 'anteckningar.txt' }, { fil: 'docs/tmp.txt' }], boundary: { fil: 'anteckningar.txt' },
    word: { term: 'i mappen tmp', text: 'Filer som ligger direkt i mappen tmp, som tmp/a.txt. docs/tmp.txt är en fil som heter tmp.txt, och den ligger i mappen docs.' },
    next: null,
  }),
];

export const MISSIONS = [
  ...PY_MISSIONS.map((m) => ({ track: 'python', lang: 'python', ...m })),
  ...CS_MISSIONS.map((m) => ({ ...m, track: 'csharp', lang: 'csharp' })),
  ...JS_MISSIONS.map((m) => ({ ...m, track: 'web', lang: 'js' })),
  ...GIT_MISSIONS,
];
export const MISSION_BY_ID = new Map(MISSIONS.map((m) => [m.id, m]));
/** Uppdragen i ett spår, i ordning. */
export const missionsFor = (track) => MISSIONS.filter((m) => m.track === track);
/** Spår som har uppdrag, med namn för listor. */
export const MISSION_TRACKS = [['python', 'Python'], ['csharp', 'C#'], ['web', 'Webb (JavaScript)'], ['git', 'Git']];
export const MISSION_XP = 15;
