// Uppdrag (Masterplan V3): små sammanhängande problem där eleven hittar ett fel
// med ett eget test, lagar det och sedan använder samma idé i en ny situation.
// Rättningen och testfallen kommer ur rule-tasks.json (se src/engine/rule.js).
import DATA from './rule-tasks.json' with { type: 'json' };

export const RULE_TASKS = DATA.tasks;
export const ruleTask = (id) => RULE_TASKS.find((t) => t.id === id) || EXTRA_TASKS.find((t) => t.id === id);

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
export const MISSIONS = [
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
    next: null,
  },
];

export const MISSION_BY_ID = new Map(MISSIONS.map((m) => [m.id, m]));
export const MISSION_XP = 15;
