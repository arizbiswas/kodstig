// Spåret SQL och databaser: frågor mot riktiga tabeller med SQLite i webbläsaren.
// Fyra kapitel: hämta och filtrera, räkna och gruppera, flera tabeller, ändra data.
import { DJUR, FILMER, BUTIK, MEDLEMMAR, BOCKER } from './sql-data.js';

// Lektionernas exempel kan använda både djur och filmer.
const DJUR_FILMER = `${DJUR}\n${FILMER}`;
const R = (re, msg) => ({ re, msg });
const Q = (prompt, setup, solution, more = {}) => ({ type: 'sql', prompt, setup, solution, starter: more.starter ?? '', ...more });

export default [
  {
    id: 'sql1',
    title: 'Hämta och filtrera',
    lessons: [
      {
        id: 'sql-intro', title: 'Vad är en databas?', tier: 1,
        text: 'En **databas** sparar information i **tabeller**. En tabell ser ut som ett kalkylark: varje **rad** är en sak, till exempel ett djur, och varje **kolumn** är en egenskap, som namn eller ålder.\n\nFör att hämta något ur databasen skriver du en **fråga** i språket SQL. Den enklaste frågan är `SELECT * FROM djur`. Den betyder ungefär "ge mig alla kolumner från tabellen djur". Stjärnan betyder alla kolumner.\n\nNästan alla appar du använder har en databas bakom sig: spellistor, chattar, webbutiker. SQL har funnits sedan 1970-talet och används fortfarande överallt.',
        setup: DJUR_FILMER,
        example: '-- 1. Hämta alla kolumner och alla rader\nSELECT * FROM djur;',
        exercises: [
          { type: 'choice', prompt: 'Vad är en **rad** i tabellen `djur`?', options: ['Ett djur, med alla sina egenskaper', 'En egenskap, till exempel ålder', 'Hela databasen'], answer: 0,
            explain: 'Varje rad är en sak, här ett djur. Kolumnerna är egenskaperna, som namn, art och ålder.',
            why: { 1: 'En egenskap, som ålder, är en kolumn. Den går uppifrån och ner genom tabellen.', 2: 'Databasen kan ha många tabeller, och varje tabell har många rader.' } },
          { type: 'choice', prompt: 'Vad betyder `*` i frågan nedanför?', code: 'SELECT * FROM djur;', options: ['Alla kolumner', 'Gånger, som i matte', 'Bara den första raden'], answer: 0,
            explain: '* efter SELECT betyder alla kolumner. Frågan ger alltså hela tabellen.',
            why: { 1: 'I SQL kan * betyda gånger i en uträkning, men direkt efter SELECT betyder den alla kolumner.', 2: 'Utan något filter kommer alla rader med.' } },
          { type: 'order', prompt: 'Ordna orden så att frågan hämtar allt från tabellen `djur`.',
            lines: ['SELECT', '*', 'FROM djur;'],
            distractors: [{ line: 'GET', why: 'SQL använder SELECT för att hämta, inte GET.' }],
            explain: 'Först SELECT, sedan vilka kolumner (* för alla), sist FROM och tabellens namn.',
            hint: 'En fråga börjar alltid med SELECT.' },
          { type: 'fill', prompt: 'Fyll i ordet som säger vilken tabell frågan ska läsa från.', code: 'SELECT * ___ djur;', answers: [['FROM', 'from']],
            explain: 'FROM är engelska för ”från”. Det talar om vilken tabell raderna ska hämtas från.', hint: 'Ett engelskt ord som betyder från.' },
          Q('Skriv en fråga som hämtar **alla kolumner** och **alla rader** från tabellen `djur`.', DJUR, 'SELECT * FROM djur;', {
            starter: 'SELECT ', explain: 'SELECT * FROM djur ger hela tabellen. Kör den gärna och titta på resultatet.', hint: 'SELECT, stjärna, FROM och tabellens namn.' }),
          Q('Tabellen heter `filmer` den här gången. Hämta alla kolumner och alla rader.', FILMER, 'SELECT * FROM filmer;', {
            explain: 'Samma fråga fungerar på vilken tabell som helst. Bara namnet efter FROM byts.', hint: 'Byt djur mot filmer.' }),
        ],
      },
      {
        id: 'sql-columns', title: 'Välj kolumner', tier: 1,
        text: 'Oftast vill du inte ha alla kolumner. Skriv då kolumnernas namn efter **SELECT**, med kommatecken emellan: `SELECT namn, art FROM djur`.\n\nResultatet får kolumnerna i den ordning du skriver dem. Med **AS** kan du ge en kolumn ett nytt namn i resultatet, till exempel `SELECT namn AS djurnamn FROM djur`.\n\nDu kan också räkna i SELECT. `SELECT namn, vikt * 1000 AS gram FROM djur` visar vikten i gram. Själva tabellen ändras inte.',
        setup: DJUR_FILMER,
        example: '-- 1. Bara namn och art\nSELECT namn, art FROM djur;\n\n-- 2. Räkna om vikten till gram och döp kolumnen till gram\nSELECT namn, vikt * 1000 AS gram FROM djur;',
        exercises: [
          { type: 'choice', prompt: 'Vilka kolumner får du med den här frågan?', code: 'SELECT art, namn FROM djur;', options: ['art och namn, i den ordningen', 'namn och art, i tabellens ordning', 'Alla kolumner'], answer: 0,
            explain: 'Kolumnerna kommer i den ordning du skriver dem efter SELECT.',
            why: { 1: 'SQL följer din ordning, inte tabellens.', 2: 'Bara de kolumner du namnger kommer med. Alla får du med *.' } },
          { type: 'fill', prompt: 'Fyll i tecknet som ska stå mellan kolumnnamnen.', code: 'SELECT namn___ alder FROM djur;', answers: [[',']],
            explain: 'Kommatecken betyder ”och en till”, precis som i en uppräkning på svenska.', hint: 'Samma tecken som i en uppräkning.' },
          { type: 'order', prompt: 'Ordna raderna så att frågan visar namn och vikt från `djur`.',
            lines: ['SELECT namn,', '  vikt', 'FROM djur;'],
            distractors: [{ line: 'FROM djur, vikt;', why: 'Kolumnerna står efter SELECT, inte efter FROM.' }],
            explain: 'Alla kolumner står efter SELECT, och tabellen kommer sist efter FROM.',
            hint: 'SELECT först, FROM sist.' },
          Q('Visa bara kolumnerna `namn` och `alder` från `djur`.', DJUR, 'SELECT namn, alder FROM djur;', {
            starter: 'SELECT ', explain: 'Två kolumner, med kommatecken emellan.', hint: 'SELECT namn, alder FROM ...' }),
          Q('Visa `titel` och `minuter` från `filmer`, i den ordningen.', FILMER, 'SELECT titel, minuter FROM filmer;', {
            explain: 'Ordningen efter SELECT bestämmer ordningen i resultatet.', hint: 'Titel först, sedan minuter.' }),
          Q('Visa `titel` och filmens längd i **timmar** (minuter delat med 60.0). Kalla den nya kolumnen `timmar`.', FILMER, 'SELECT titel, minuter / 60.0 AS timmar FROM filmer;', {
            require: [R(/\bas\s+timmar\b/i, 'Döp den nya kolumnen med AS timmar.')],
            explain: 'Du kan räkna i SELECT. Med 60.0 i stället för 60 får du decimaler.', hint: 'minuter / 60.0 AS timmar' }),
        ],
      },
      {
        id: 'sql-where', title: 'Filtrera med WHERE', tier: 1,
        text: 'Med **WHERE** väljer du vilka rader som ska vara med. `SELECT * FROM djur WHERE art = \'katt\'` ger bara katterna.\n\nText skrivs inom **enkla citattecken**: `\'katt\'`. Tal skrivs utan: `alder > 5`. Du kan jämföra med `=`, `<>` (inte lika med), `<`, `>`, `<=` och `>=`.\n\nWHERE kommer efter FROM. Tänk på ordningen: vilka kolumner, från vilken tabell, och vilka rader.',
        setup: DJUR_FILMER,
        example: "-- 1. Bara katterna\nSELECT namn FROM djur WHERE art = 'katt';\n\n-- 2. Djur som är äldre än 5 år\nSELECT namn, alder FROM djur WHERE alder > 5;",
        exercises: [
          { type: 'choice', prompt: 'Hur många rader ger frågan? Titta i tabellen `djur`.', code: "SELECT namn FROM djur WHERE art = 'hund';", options: ['3', '8', '1'], answer: 0,
            explain: 'Bella, Max och Doris är hundar. WHERE släpper bara igenom de raderna.',
            why: { 1: '8 är hela tabellen. WHERE tar bort raderna som inte är hundar.', 2: 'Det finns fler än en hund. Räkna raderna där art är hund.' } },
          { type: 'choice', prompt: 'Varför ger frågan ett fel?', code: 'SELECT * FROM djur WHERE art = katt;', options: ["katt saknar citattecken, så SQL tror att det är en kolumn", 'WHERE måste stå före FROM', 'Man kan inte jämföra text'], answer: 0,
            explain: "Text måste stå inom enkla citattecken: 'katt'. Utan dem letar SQL efter en kolumn som heter katt.",
            why: { 1: 'WHERE kommer efter FROM.', 2: 'Text går utmärkt att jämföra, bara den står inom citattecken.' } },
          { type: 'order', prompt: 'Ordna raderna: visa namnen på djur som väger mer än 5 kilo.',
            lines: ['SELECT namn', 'FROM djur', 'WHERE vikt > 5;'],
            distractors: [{ line: 'IF vikt > 5', why: 'SQL filtrerar med WHERE, inte IF.' }],
            explain: 'SELECT, FROM och sist WHERE med villkoret.', hint: 'WHERE kommer efter FROM.' },
          { type: 'fill', prompt: 'Fyll i jämförelsen så att bara djur som är **exakt** 1 år gamla kommer med.', code: 'SELECT namn FROM djur WHERE alder ___ 1;', answers: [['=', '==']],
            explain: 'I SQL betyder ett likhetstecken ”är lika med”. Frågan läses ”där ålder är 1”.', hint: 'Ett tecken.' },
          Q('Visa `namn` på alla **katter**.', DJUR, "SELECT namn FROM djur WHERE art = 'katt';", {
            starter: 'SELECT namn FROM djur\n', explain: "Text inom enkla citattecken: 'katt'.", hint: "WHERE art = 'katt'" }),
          Q('Visa `namn` och `alder` på djur som är **yngre än 3 år**.', DJUR, 'SELECT namn, alder FROM djur WHERE alder < 3;', {
            explain: 'Tal skrivs utan citattecken.', hint: 'WHERE alder < 3' }),
          Q('Visa `titel` på alla filmer som kom ut **2023**.', FILMER, 'SELECT titel FROM filmer WHERE utgiven = 2023;', {
            explain: 'Kolumnen utgiven är ett tal, så 2023 skrivs utan citattecken.', hint: 'WHERE utgiven = 2023' }),
        ],
      },
      {
        id: 'sql-andor', title: 'AND, OR och NOT', tier: 2,
        text: 'Med **AND** måste båda villkoren gälla. `WHERE art = \'katt\' AND alder > 5` ger gamla katter.\n\nMed **OR** räcker det att ett av dem gäller. `WHERE art = \'katt\' OR art = \'kanin\'` ger både katter och kaniner.\n\n**NOT** vänder på ett villkor. Om du blandar AND och OR, sätt parenteser runt det som hör ihop, så blir det tydligt vad du menar.',
        setup: DJUR_FILMER,
        example: "-- 1. Katter som är äldre än 3 år\nSELECT namn FROM djur WHERE art = 'katt' AND alder > 3;\n\n-- 2. Hundar eller kaniner\nSELECT namn, art FROM djur WHERE art = 'hund' OR art = 'kanin';",
        exercises: [
          { type: 'choice', prompt: 'Vilka djur ger frågan?', code: "SELECT namn FROM djur WHERE art = 'hund' AND vikt < 25;", options: ['Bella och Doris', 'Bella, Max och Doris', 'Alla djur som väger under 25 kilo'], answer: 0,
            explain: 'Båda villkoren måste gälla: hund och lättare än 25 kilo. Max väger 30,5 och faller bort.',
            why: { 1: 'Max väger 30,5 kilo, så andra villkoret stämmer inte för honom.', 2: 'Med AND måste det också vara en hund. Katterna kommer inte med.' } },
          { type: 'choice', prompt: 'Du vill ha katter och hundar. Vilken fråga stämmer?', options: ["WHERE art = 'katt' OR art = 'hund'", "WHERE art = 'katt' AND art = 'hund'", "WHERE art = 'katt, hund'"], answer: 0,
            explain: 'Ett djur kan inte vara både katt och hund. OR betyder att ett av villkoren räcker.',
            why: { 1: 'Ingen rad kan ha art katt och hund samtidigt, så AND ger noll rader.', 2: "Det letar efter arten som heter exakt 'katt, hund', och den finns inte." } },
          { type: 'fill', prompt: 'Fyll i ordet så att frågan ger djur som **inte** är hundar.', code: "SELECT namn FROM djur WHERE ___ art = 'hund';", answers: [['NOT', 'not']],
            explain: "NOT vänder villkoret. Det går också att skriva art <> 'hund'.", hint: 'Tre bokstäver som betyder inte.' },
          { type: 'order', prompt: 'Ordna raderna: namnen på katter som väger mindre än 5 kilo.',
            lines: ['SELECT namn FROM djur', "WHERE art = 'katt'", 'AND vikt < 5;'],
            distractors: [{ line: 'OR vikt < 5;', why: 'Med OR kommer alla lätta djur med, inte bara katterna.' }],
            explain: 'WHERE med första villkoret, AND med det andra.', hint: 'Båda villkoren ska gälla.' },
          Q('Visa `namn` på **hundar som är äldre än 5 år**.', DJUR, "SELECT namn FROM djur WHERE art = 'hund' AND alder > 5;", {
            explain: 'AND: båda villkoren måste stämma.', hint: "art = 'hund' AND alder > 5" }),
          Q('Visa `titel` och `genre` på filmer som är **komedi eller drama**.', FILMER, "SELECT titel, genre FROM filmer WHERE genre = 'komedi' OR genre = 'drama';", {
            explain: 'OR: det räcker att ett av villkoren stämmer.', hint: "genre = 'komedi' OR genre = ..." }),
          Q('Visa `titel` på filmer som kom ut **2020 eller senare** och har **betyg över 7**.', FILMER, 'SELECT titel FROM filmer WHERE utgiven >= 2020 AND betyg > 7;', {
            explain: '>= betyder större än eller lika med, så 2020 kommer med.', hint: 'utgiven >= 2020 AND betyg > 7' }),
        ],
      },
      {
        id: 'sql-order', title: 'Sortera med ORDER BY och LIMIT', tier: 2,
        text: 'En tabell har ingen bestämd ordning. Vill du ha raderna sorterade skriver du **ORDER BY** och en kolumn: `ORDER BY alder`. Det sorterar från minst till störst.\n\nLägg till **DESC** för att vända ordningen, alltså från störst till minst: `ORDER BY betyg DESC`.\n\n**LIMIT** begränsar hur många rader du får. `ORDER BY betyg DESC LIMIT 3` ger de tre bästa. ORDER BY kommer efter WHERE, och LIMIT allra sist.',
        setup: DJUR_FILMER,
        example: '-- 1. Alla filmer, kortast först\nSELECT titel, minuter FROM filmer ORDER BY minuter;\n\n-- 2. De tre filmerna med högst betyg\nSELECT titel, betyg FROM filmer ORDER BY betyg DESC LIMIT 3;',
        exercises: [
          { type: 'choice', prompt: 'Vilken film kommer först?', code: 'SELECT titel FROM filmer ORDER BY utgiven DESC;', options: ['En av filmerna från 2024', 'Den sista vågen från 2017', 'Rymdresan, eftersom den har id 1'], answer: 0,
            explain: 'DESC sorterar från störst till minst, så de nyaste filmerna kommer först.',
            why: { 1: '2017 är det minsta året. Utan DESC hade den kommit först.', 2: 'ORDER BY sorterar på utgiven, inte på id.' } },
          { type: 'order', prompt: 'Ordna raderna: de två längsta filmerna.',
            lines: ['SELECT titel, minuter FROM filmer', 'ORDER BY minuter DESC', 'LIMIT 2;'],
            distractors: [{ line: 'LIMIT 2 ORDER BY minuter', why: 'LIMIT står alltid allra sist.' }],
            explain: 'Sortera först, längst först med DESC, och ta sedan bara två rader.', hint: 'LIMIT kommer sist.' },
          { type: 'fill', prompt: 'Fyll i så att filmerna sorteras från **högst** betyg till lägst.', code: 'SELECT titel FROM filmer ORDER BY betyg ___;', answers: [['DESC', 'desc']],
            explain: 'DESC är kort för descending, ”fallande”. Då kommer det största först, som när man går nedför en trappa.', hint: 'Fyra bokstäver, kort för descending.' },
          Q('Visa `titel` och `minuter` för alla filmer, sorterade från **kortast till längst**.', FILMER, 'SELECT titel, minuter FROM filmer ORDER BY minuter;', {
            explain: 'Utan DESC sorterar ORDER BY från minst till störst.', hint: 'ORDER BY minuter' }),
          Q('Visa `titel` och `betyg` för de **tre** filmerna med **högst betyg**.', FILMER, 'SELECT titel, betyg FROM filmer ORDER BY betyg DESC LIMIT 3;', {
            explain: 'Sortera fallande och ta de tre första.', hint: 'ORDER BY betyg DESC LIMIT 3' }),
          Q('Visa `namn` och `vikt` på alla djur, **tyngst först**.', DJUR, 'SELECT namn, vikt FROM djur ORDER BY vikt DESC;', {
            explain: 'DESC ger de största värdena först.', hint: 'ORDER BY vikt DESC' }),
        ],
      },
      {
        id: 'sql-mini1', title: 'Miniprojekt: filmkvällen', tier: 5,
        text: 'Nu planerar du en filmkväll med tabellen `filmer`. Varje del är en egen fråga, och du använder allt från kapitlet: välja kolumner, filtrera, kombinera villkor och sortera.\n\nTips: kör frågan ofta och titta på resultatet. Det är det snabbaste sättet att se om du är på rätt väg.',
        setup: DJUR_FILMER,
        example: '-- 1. Vilka kolumner finns?\nSELECT * FROM filmer LIMIT 2;\n\n-- 2. Bygg sedan frågan bit för bit: kolumner, WHERE, ORDER BY\nSELECT titel FROM filmer WHERE genre = \'drama\' ORDER BY betyg DESC;',
        exercises: [
          Q('Del 1: Ni har högst 100 minuter. Visa `titel` och `minuter` för filmer som är **100 minuter eller kortare**, kortast först.', FILMER, 'SELECT titel, minuter FROM filmer WHERE minuter <= 100 ORDER BY minuter;', {
            explain: 'WHERE tar bort de långa, ORDER BY sorterar resten.', hint: 'WHERE minuter <= 100 ORDER BY minuter' }),
          Q('Del 2: Någon vill se **thriller eller sci-fi** med **betyg minst 7.5**. Visa `titel`, `genre` och `betyg`.', FILMER, "SELECT titel, genre, betyg FROM filmer WHERE (genre = 'thriller' OR genre = 'sci-fi') AND betyg >= 7.5;", {
            explain: 'Parenteserna gör att OR räknas först, och sedan måste betyget också stämma.', hint: "Sätt parenteser runt genre = ... OR genre = ..." }),
          Q('Del 3: Visa **titeln** på den **nyaste** filmen med högst betyg. Sortera på `utgiven` fallande och sedan `betyg` fallande, och ta en rad.', FILMER, 'SELECT titel FROM filmer ORDER BY utgiven DESC, betyg DESC LIMIT 1;', {
            explain: 'Du kan sortera på flera kolumner. Den andra avgör när den första är lika.', hint: 'ORDER BY utgiven DESC, betyg DESC LIMIT 1' }),
        ],
      },
    ],
  },
  {
    id: 'sql2',
    title: 'Räkna och gruppera',
    lessons: [
      {
        id: 'sql-count', title: 'COUNT, SUM och AVG', tier: 1,
        text: 'SQL kan räkna åt dig. **COUNT(*)** räknar rader, **SUM** lägger ihop, **AVG** räknar ut medelvärdet, och **MIN** och **MAX** hittar minsta och största värdet.\n\nDe kallas **räknefunktioner**. De gör många rader till ett enda svar: `SELECT COUNT(*) FROM djur` ger talet 8.\n\nDu kan kombinera dem med WHERE. Då räknas bara raderna som släpps igenom: `SELECT AVG(vikt) FROM djur WHERE art = \'katt\'`.',
        setup: DJUR_FILMER,
        example: "-- 1. Hur många djur finns det?\nSELECT COUNT(*) FROM djur;\n\n-- 2. Medelvikten för katterna\nSELECT AVG(vikt) FROM djur WHERE art = 'katt';\n\n-- 3. Det äldsta djurets ålder\nSELECT MAX(alder) FROM djur;",
        exercises: [
          { type: 'choice', prompt: 'Vad blir svaret?', code: "SELECT COUNT(*) FROM djur WHERE art = 'katt';", options: ['3', '8', 'Sixten, Luna och Morris'], answer: 0,
            explain: 'COUNT räknar raderna efter WHERE. Det finns tre katter.',
            why: { 1: '8 är alla djur. WHERE tar bort de som inte är katter först.', 2: 'COUNT ger ett tal, inte namnen.' } },
          { type: 'choice', prompt: 'Vilken funktion ger den **högsta** vikten?', options: ['MAX(vikt)', 'SUM(vikt)', 'COUNT(vikt)'], answer: 0,
            explain: 'MAX är kort för maximum, ”det största”. Den hittar det högsta värdet i kolumnen.',
            why: { 1: 'SUM lägger ihop alla vikter.', 2: 'COUNT räknar hur många rader som har en vikt.' } },
          { type: 'fill', prompt: 'Fyll i funktionen som räknar ut **medelåldern**.', code: 'SELECT ___(alder) FROM djur;', answers: [['AVG', 'avg']],
            explain: 'AVG är kort för average, som betyder medelvärde.', hint: 'Tre bokstäver, engelska för medel.' },
          { type: 'order', prompt: 'Ordna raderna: hur mycket väger alla hundar tillsammans?',
            lines: ['SELECT SUM(vikt)', 'FROM djur', "WHERE art = 'hund';"],
            distractors: [{ line: 'SELECT COUNT(vikt)', why: 'COUNT räknar hundarna. Du vill lägga ihop vikterna, med SUM.' }],
            explain: 'SUM lägger ihop vikterna för raderna som WHERE släpper igenom.', hint: 'SUM för att lägga ihop.' },
          Q('Hur många **filmer** finns det? Svara med en rad och en kolumn.', FILMER, 'SELECT COUNT(*) FROM filmer;', {
            explain: 'COUNT(*) räknar alla rader.', hint: 'SELECT COUNT(*) FROM ...' }),
          Q('Vad är **medelbetyget** för filmer i genren **thriller**?', FILMER, "SELECT AVG(betyg) FROM filmer WHERE genre = 'thriller';", {
            explain: 'WHERE först, sedan räknar AVG på de raderna som blev kvar.', hint: "AVG(betyg) ... WHERE genre = 'thriller'" }),
          Q('Visa den **kortaste** och den **längsta** filmens längd i minuter, i samma fråga.', FILMER, 'SELECT MIN(minuter), MAX(minuter) FROM filmer;', {
            explain: 'Flera räknefunktioner kan stå i samma SELECT.', hint: 'MIN(minuter), MAX(minuter)' }),
        ],
      },
      {
        id: 'sql-group', title: 'GROUP BY', tier: 2,
        text: 'Ibland vill du räkna per grupp, till exempel hur många djur det finns **av varje art**. Då använder du **GROUP BY**: `SELECT art, COUNT(*) FROM djur GROUP BY art`.\n\nSQL delar först upp raderna i grupper med samma värde i kolumnen, och räknar sedan för varje grupp. Du får en rad per grupp.\n\nKolumnen du grupperar på brukar också stå i SELECT, så att du ser vilken grupp varje svar hör till.',
        setup: DJUR_FILMER,
        example: '-- 1. Antal djur per art\nSELECT art, COUNT(*) AS antal FROM djur GROUP BY art;\n\n-- 2. Medelvikt per art, tyngst först\nSELECT art, AVG(vikt) AS medelvikt FROM djur GROUP BY art ORDER BY medelvikt DESC;',
        exercises: [
          { type: 'choice', prompt: 'Hur många rader ger frågan?', code: 'SELECT art, COUNT(*) FROM djur GROUP BY art;', options: ['4, en per art', '8, en per djur', '1, med totalen'], answer: 0,
            explain: 'Det finns fyra arter: katt, hund, kanin och hamster. GROUP BY ger en rad per grupp.',
            why: { 1: 'GROUP BY slår ihop djuren med samma art till en rad.', 2: 'Utan GROUP BY hade du fått en rad. Nu blir det en per art.' } },
          { type: 'order', prompt: 'Ordna raderna: antal filmer per genre.',
            lines: ['SELECT genre, COUNT(*)', 'FROM filmer', 'GROUP BY genre;'],
            distractors: [{ line: 'WHERE genre', why: 'WHERE filtrerar rader. För att dela in i grupper används GROUP BY.' }],
            explain: 'GROUP BY kommer efter FROM (och efter WHERE om det finns).', hint: 'GROUP BY sist.' },
          { type: 'fill', prompt: 'Fyll i så att medelbetyget räknas **per genre**.', code: 'SELECT genre, AVG(betyg) FROM filmer GROUP BY ___;', answers: [['genre']],
            explain: 'GROUP BY betyder ”dela in i grupper efter”. Du vill ha ett svar per genre, så grupperna görs på genre.', hint: 'Samma kolumn som står först i SELECT.' },
          Q('Visa **antal filmer per genre**: kolumnerna `genre` och antalet.', FILMER, 'SELECT genre, COUNT(*) FROM filmer GROUP BY genre;', {
            explain: 'En rad per genre, med antalet bredvid.', hint: 'GROUP BY genre' }),
          Q('Visa **medelvikten per art**: kolumnerna `art` och medelvikten.', DJUR, 'SELECT art, AVG(vikt) FROM djur GROUP BY art;', {
            explain: 'AVG räknas för varje grupp för sig.', hint: 'AVG(vikt) ... GROUP BY art' }),
          Q('Visa `utgiven` och **antal filmer per år**, med det **senaste året först**.', FILMER, 'SELECT utgiven, COUNT(*) FROM filmer GROUP BY utgiven ORDER BY utgiven DESC;', {
            explain: 'ORDER BY kommer efter GROUP BY.', hint: 'GROUP BY utgiven ORDER BY utgiven DESC' }),
        ],
      },
      {
        id: 'sql-having', title: 'HAVING: filtrera grupper', tier: 2,
        text: 'WHERE filtrerar **rader** innan de grupperas. Vill du filtrera **grupper** efter att de har räknats använder du **HAVING**.\n\n`SELECT art, COUNT(*) FROM djur GROUP BY art HAVING COUNT(*) >= 2` ger bara arter som har minst två djur.\n\nEn bra tumregel: står det en räknefunktion i villkoret, som COUNT eller AVG, ska det vara HAVING. Annars WHERE.',
        setup: DJUR_FILMER,
        example: '-- 1. Arter med minst två djur\nSELECT art, COUNT(*) AS antal FROM djur GROUP BY art HAVING COUNT(*) >= 2;\n\n-- 2. WHERE och HAVING tillsammans: bara vuxna djur, sedan arter med medelvikt över 5\nSELECT art, AVG(vikt) FROM djur WHERE alder >= 2 GROUP BY art HAVING AVG(vikt) > 5;',
        exercises: [
          { type: 'choice', prompt: 'Varför ger frågan ett fel?', code: 'SELECT art FROM djur WHERE COUNT(*) > 1 GROUP BY art;', options: ['COUNT kan inte stå i WHERE. Det ska vara HAVING efter GROUP BY', 'GROUP BY måste stå först', 'art måste skrivas med citattecken'], answer: 0,
            explain: 'WHERE körs innan grupperna finns. Villkor på grupper skrivs med HAVING.',
            why: { 1: 'Ordningen är SELECT, FROM, WHERE, GROUP BY, HAVING.', 2: 'art är en kolumn och skrivs utan citattecken.' } },
          { type: 'order', prompt: 'Ordna raderna: genrer med medelbetyg över 7.',
            lines: ['SELECT genre, AVG(betyg)', 'FROM filmer', 'GROUP BY genre', 'HAVING AVG(betyg) > 7;'],
            distractors: [{ line: 'WHERE AVG(betyg) > 7', why: 'Ett villkor med AVG gäller grupper, och skrivs med HAVING.' }],
            explain: 'HAVING kommer efter GROUP BY och filtrerar grupperna.', hint: 'HAVING sist.' },
          { type: 'fill', prompt: 'Fyll i ordet som filtrerar grupperna.', code: 'SELECT art, COUNT(*) FROM djur GROUP BY art ___ COUNT(*) = 1;', answers: [['HAVING', 'having']],
            explain: 'HAVING betyder ”som har”. WHERE kollar enskilda rader, HAVING kollar grupperna efter att de har räknats.', hint: 'Sex bokstäver.' },
          Q('Visa de **genrer** som har **två eller fler** filmer, med antalet.', FILMER, 'SELECT genre, COUNT(*) FROM filmer GROUP BY genre HAVING COUNT(*) >= 2;', {
            explain: 'Alla genrer har två filmer här, men villkoret skulle ta bort en genre med bara en.', hint: 'HAVING COUNT(*) >= 2' }),
          Q('Visa `art` och medelvikt för arter där **medelvikten är under 5 kilo**.', DJUR, 'SELECT art, AVG(vikt) FROM djur GROUP BY art HAVING AVG(vikt) < 5;', {
            explain: 'Villkoret gäller gruppens medelvärde, alltså HAVING.', hint: 'HAVING AVG(vikt) < 5' }),
        ],
      },
      {
        id: 'sql-like', title: 'LIKE, IN och BETWEEN', tier: 2,
        text: 'Tre genvägar för WHERE:\n\n**LIKE** söker efter mönster i text. `%` betyder vilka tecken som helst. `WHERE namn LIKE \'M%\'` ger alla namn som börjar på M.\n\n**IN** jämför med en lista: `WHERE art IN (\'katt\', \'kanin\')` är kortare än två OR.\n\n**BETWEEN** väljer ett intervall, med båda ändarna: `WHERE alder BETWEEN 2 AND 7`.',
        setup: DJUR_FILMER,
        example: "-- 1. Namn som börjar på M\nSELECT namn FROM djur WHERE namn LIKE 'M%';\n\n-- 2. Katter och kaniner\nSELECT namn, art FROM djur WHERE art IN ('katt', 'kanin');\n\n-- 3. Djur mellan 2 och 7 år\nSELECT namn, alder FROM djur WHERE alder BETWEEN 2 AND 7;",
        exercises: [
          { type: 'choice', prompt: 'Vilka namn passar mönstret?', code: "SELECT namn FROM djur WHERE namn LIKE '%e';", options: ['Pelle och Kurre', 'Namn som börjar på e', 'Bara namn som är exakt %e'], answer: 0,
            explain: '%e betyder vad som helst, följt av e sist. Pelle och Kurre slutar på e.',
            why: { 1: "Det hade varit 'e%'. Här står % först, så det är slutet som ska vara e.", 2: '% är ett jokertecken med LIKE. Det betyder vilka tecken som helst.' } },
          { type: 'choice', prompt: 'Vilka åldrar kommer med?', code: 'SELECT namn FROM djur WHERE alder BETWEEN 3 AND 7;', options: ['3, 4, 5, 6 och 7', '4, 5 och 6', 'Bara 3 och 7'], answer: 0,
            explain: 'BETWEEN betyder ”mellan”, och i SQL räknas båda ändarna med.',
            why: { 1: 'BETWEEN räknar med gränserna också.', 2: 'BETWEEN är ett intervall, allt mellan 3 och 7.' } },
          { type: 'fill', prompt: 'Fyll i ordet så att både hundar och hamstrar kommer med.', code: "SELECT namn FROM djur WHERE art ___ ('hund', 'hamster');", answers: [['IN', 'in']],
            explain: 'IN betyder ”i”. Frågan läses ”där arten finns i listan”, så du slipper skriva flera OR.', hint: 'Två bokstäver.' },
          { type: 'order', prompt: 'Ordna raderna: djur vars namn innehåller "rr" någonstans, sorterade på namn.',
            lines: ['SELECT namn FROM djur', "WHERE namn LIKE '%rr%'", 'ORDER BY namn;'],
            distractors: [{ line: "WHERE namn = '%rr%'", why: 'Med = letar SQL efter exakt den texten. Mönster kräver LIKE.' }],
            explain: '% på båda sidor betyder att rr får stå var som helst i namnet. Det blir Kurre och Morris.', hint: 'LIKE för mönster.' },
          Q('Visa `titel` på filmer vars titel **börjar på S**.', FILMER, "SELECT titel FROM filmer WHERE titel LIKE 'S%';", {
            explain: "'S%' betyder S följt av vad som helst.", hint: "LIKE 'S%'" }),
          Q('Visa `titel` och `genre` för filmer i genrerna **drama, komedi eller äventyr**. Använd IN.', FILMER, "SELECT titel, genre FROM filmer WHERE genre IN ('drama', 'komedi', 'äventyr');", {
            require: [R(/\bin\s*\(/i, 'Använd IN med en lista inom parentes.')],
            explain: 'IN med en lista är kortare och tydligare än tre OR.', hint: "genre IN ('drama', ...)" }),
          Q('Visa `titel` och `utgiven` för filmer från **2019 till 2021**, med båda åren.', FILMER, 'SELECT titel, utgiven FROM filmer WHERE utgiven BETWEEN 2019 AND 2021;', {
            explain: 'BETWEEN tar med båda gränserna.', hint: 'BETWEEN 2019 AND 2021' }),
        ],
      },
      {
        id: 'sql-null', title: 'NULL: när ett värde saknas', tier: 2,
        text: 'Ibland saknas ett värde, till exempel om någon inte har lämnat sitt telefonnummer. Då står det **NULL** i rutan. NULL betyder "vet inte", och det är inte samma sak som 0 eller en tom text.\n\nEftersom NULL betyder "vet inte" kan du inte jämföra med `=`. Skriv i stället **IS NULL** eller **IS NOT NULL**: `WHERE telefon IS NULL`.\n\nRäknefunktioner hoppar över NULL. `COUNT(telefon)` räknar bara rader som har ett nummer, medan `COUNT(*)` räknar alla rader.',
        setup: MEDLEMMAR,
        example: '-- 1. Medlemmar som saknar telefonnummer\nSELECT namn FROM medlemmar WHERE telefon IS NULL;\n\n-- 2. Alla rader, och de som har ett nummer\nSELECT COUNT(*), COUNT(telefon) FROM medlemmar;',
        exercises: [
          { type: 'choice', prompt: 'Varför ger frågan inga rader, fast två medlemmar saknar telefon?', code: 'SELECT namn FROM medlemmar WHERE telefon = NULL;', options: ['Man kan inte jämföra med = NULL. Det ska vara IS NULL', 'NULL måste stå inom citattecken', 'Tabellen har inga NULL'], answer: 0,
            explain: 'NULL betyder vet inte, och "vet inte = vet inte" är aldrig sant. Därför finns IS NULL.',
            why: { 1: "'NULL' inom citattecken är texten NULL, inte ett saknat värde.", 2: 'Bea och Dani saknar telefon. Det är jämförelsen som är fel.' } },
          { type: 'choice', prompt: 'Vad ger frågan?', code: 'SELECT COUNT(lag) FROM medlemmar;', options: ['3', '5', '2'], answer: 0,
            explain: 'COUNT(lag) hoppar över NULL. Ali, Bea och Eva har ett lag.',
            why: { 1: '5 är COUNT(*), alla rader. COUNT(kolumn) räknar bara värden som finns.', 2: '2 är antalet som saknar lag.' } },
          { type: 'fill', prompt: 'Fyll i så att bara medlemmar **med** ett lag kommer med.', code: 'SELECT namn FROM medlemmar WHERE lag IS ___ NULL;', answers: [['NOT', 'not']],
            explain: 'NOT betyder ”inte”, och NULL betyder ”inget värde”. IS NOT NULL läses alltså ”har ett värde”.', hint: 'Ordet för inte.' },
          { type: 'order', prompt: 'Ordna raderna: namnen på medlemmar som saknar lag, i bokstavsordning.',
            lines: ['SELECT namn FROM medlemmar', 'WHERE lag IS NULL', 'ORDER BY namn;'],
            distractors: [{ line: "WHERE lag = ''", why: 'En tom text är inte samma sak som NULL. Saknade värden hittar du med IS NULL.' }],
            explain: 'IS NULL hittar raderna där värdet saknas.', hint: 'IS NULL, inte = NULL.' },
          Q('Visa `namn` på medlemmar som **saknar telefonnummer**.', MEDLEMMAR, 'SELECT namn FROM medlemmar WHERE telefon IS NULL;', {
            explain: 'IS NULL hittar de saknade värdena.', hint: 'WHERE telefon IS NULL' }),
          Q('Visa `namn` och `lag` på medlemmar som **har ett lag**, sorterade på namn.', MEDLEMMAR, 'SELECT namn, lag FROM medlemmar WHERE lag IS NOT NULL ORDER BY namn;', {
            explain: 'IS NOT NULL släpper bara igenom rader där lag finns.', hint: 'WHERE lag IS NOT NULL ORDER BY namn' }),
        ],
      },
      {
        id: 'sql-mini2', title: 'Miniprojekt: butikens rapport', tier: 5,
        text: 'Butiken vill ha en liten rapport om sina varor i tabellen `varor`. Du räknar, grupperar och filtrerar, precis som en dataanalytiker gör varje dag.\n\nTabellen `varor` har namn, kategori, pris och hur många som finns i lager.',
        setup: BUTIK,
        example: '-- 1. Titta på tabellen först\nSELECT * FROM varor;\n\n-- 2. Antal varor per kategori\nSELECT kategori, COUNT(*) FROM varor GROUP BY kategori;',
        exercises: [
          Q('Del 1: Vilka varor är **slut i lager**? Visa `namn`.', BUTIK, 'SELECT namn FROM varor WHERE lager = 0;', {
            explain: 'Lager 0 betyder att varan är slut.', hint: 'WHERE lager = 0' }),
          Q('Del 2: Visa `kategori` och **medelpriset** per kategori, **dyrast först**.', BUTIK, 'SELECT kategori, AVG(pris) AS medelpris FROM varor GROUP BY kategori ORDER BY medelpris DESC;', {
            explain: 'Ett namn med AS kan användas i ORDER BY.', hint: 'AVG(pris) AS medelpris ... GROUP BY kategori ORDER BY medelpris DESC' }),
          Q('Del 3: Hur mycket är **hela lagret värt**? Räkna ihop pris gånger lager för alla varor.', BUTIK, 'SELECT SUM(pris * lager) FROM varor;', {
            explain: 'SUM kan lägga ihop en uträkning, rad för rad.', hint: 'SUM(pris * lager)' }),
          Q('Del 4: Visa de **kategorier** som har **mer än en vara**, med antalet.', BUTIK, 'SELECT kategori, COUNT(*) FROM varor GROUP BY kategori HAVING COUNT(*) > 1;', {
            explain: 'HAVING filtrerar grupperna efter räkningen.', hint: 'HAVING COUNT(*) > 1' }),
        ],
      },
    ],
  },
  {
    id: 'sql3',
    title: 'Flera tabeller',
    lessons: [
      {
        id: 'sql-keys', title: 'Nycklar som kopplar ihop', tier: 1,
        text: 'I en riktig databas ligger saker i olika tabeller. Butiken har en tabell för **kunder**, en för **varor** och en för **ordrar**. Det gör att samma kund inte behöver skrivas in igen för varje köp.\n\nVarje rad har ett unikt **id**, som kallas **primärnyckel**. I tabellen `ordrar` står `kund_id` och `vara_id`. De pekar på rätt rad i de andra tabellerna och kallas **främmande nycklar**.\n\nOrder 1 har `kund_id = 1`. Då letar du upp kunden med id 1, Amira, i tabellen `kunder`.',
        setup: BUTIK,
        example: '-- 1. Alla ordrar, med nycklarna\nSELECT * FROM ordrar;\n\n-- 2. Vem är kund 1?\nSELECT namn FROM kunder WHERE id = 1;',
        exercises: [
          { type: 'choice', prompt: 'Varför ligger kunderna i en egen tabell och inte i varje order?', options: ['Så att samma kund bara skrivs in en gång, och ändringar bara görs på ett ställe', 'För att SQL bara klarar tre kolumner per tabell', 'För att det går snabbare att skriva'], answer: 0,
            explain: 'Om Amira flyttar ändrar du hennes stad på ett ställe, i stället för i varje order.',
            why: { 1: 'En tabell kan ha många kolumner.', 2: 'Det handlar om att undvika dubbletter och fel, inte om skrivtid.' } },
          { type: 'choice', prompt: 'Order 6 har `kund_id = 4` och `vara_id = 7`. Vad köpte vem?', options: ['Jonas köpte ett tangentbord', 'Erik köpte en pannlampa', 'Kund 7 köpte vara 4'], answer: 0,
            explain: 'Kund 4 är Jonas, vara 7 är Tangentbord.',
            why: { 1: 'Erik är kund 2. Titta efter id 4 i kunder.', 2: 'kund_id pekar på kunder och vara_id på varor, i den ordningen.' } },
          { type: 'fill', prompt: 'Fyll i namnet på kolumnen i `ordrar` som pekar på en vara.', code: 'SELECT ___ FROM ordrar WHERE id = 1;', answers: [['vara_id']],
            explain: 'id betyder identitet. vara_id är en främmande nyckel: den pekar på id i tabellen varor.', hint: 'Den slutar på _id.' },
          { type: 'order', prompt: 'Ordna stegen för att ta reda på vad order 3 innehöll.',
            lines: ['SELECT vara_id FROM ordrar WHERE id = 3;', '-- svaret är 5', 'SELECT namn FROM varor WHERE id = 5;'],
            distractors: [{ line: 'SELECT namn FROM kunder WHERE id = 5;', why: 'vara_id pekar på tabellen varor, inte kunder.' }],
            explain: 'Först nyckeln i ordern, sedan raden den pekar på. Nästa lektion gör det i en enda fråga med JOIN.', hint: 'Börja i ordrar.' },
          Q('Visa alla ordrar (`id`, `antal`) som **kund 1** har gjort.', BUTIK, 'SELECT id, antal FROM ordrar WHERE kund_id = 1;', {
            explain: 'kund_id = 1 är Amiras ordrar.', hint: 'WHERE kund_id = 1' }),
          Q('Hur många ordrar finns det **per kund_id**? Visa `kund_id` och antalet.', BUTIK, 'SELECT kund_id, COUNT(*) FROM ordrar GROUP BY kund_id;', {
            explain: 'GROUP BY fungerar på nycklar också.', hint: 'GROUP BY kund_id' }),
        ],
      },
      {
        id: 'sql-join', title: 'JOIN: slå ihop tabeller', tier: 2,
        text: 'Med **JOIN** hämtar du från flera tabeller i samma fråga. Du talar om hur raderna hör ihop med **ON**: `FROM ordrar JOIN kunder ON ordrar.kund_id = kunder.id`.\n\nNär två tabeller har kolumner med samma namn, som `id` och `namn`, skriver du tabellens namn framför: `kunder.namn`.\n\nEn vanlig JOIN tar bara med rader som har en partner i båda tabellerna. Kunder som aldrig har handlat kommer alltså inte med.',
        setup: BUTIK,
        example: '-- 1. Varje order med kundens namn\nSELECT ordrar.id, kunder.namn, ordrar.antal\nFROM ordrar\nJOIN kunder ON ordrar.kund_id = kunder.id;\n\n-- 2. Tre tabeller: kund, vara och antal\nSELECT kunder.namn, varor.namn, ordrar.antal\nFROM ordrar\nJOIN kunder ON ordrar.kund_id = kunder.id\nJOIN varor ON ordrar.vara_id = varor.id;',
        exercises: [
          { type: 'choice', prompt: 'Vad saknas för att frågan ska fungera bra?', code: 'SELECT kunder.namn, ordrar.antal\nFROM ordrar\nJOIN kunder;', options: ['ON som säger hur raderna hör ihop', 'WHERE med ett tal', 'GROUP BY kunder'], answer: 0,
            explain: 'Utan ON paras varje order ihop med varje kund, och det blir fel och för många rader.',
            why: { 1: 'Det är kopplingen mellan tabellerna som saknas, och den skrivs med ON.', 2: 'Inget behöver räknas här.' } },
          { type: 'order', prompt: 'Ordna raderna: varje order med varans namn.',
            lines: ['SELECT ordrar.id, varor.namn', 'FROM ordrar', 'JOIN varor', 'ON ordrar.vara_id = varor.id;'],
            distractors: [{ line: 'ON ordrar.kund_id = varor.id;', why: 'kund_id pekar på kunder. För varor är det vara_id.' }],
            explain: 'FROM den ena tabellen, JOIN den andra, och ON med nyckeln som binder ihop dem.', hint: 'ON kommer direkt efter JOIN.' },
          { type: 'fill', prompt: 'Fyll i kopplingen mellan ordrar och kunder.', code: 'SELECT kunder.namn FROM ordrar\nJOIN kunder ON ordrar.___ = kunder.id;', answers: [['kund_id']],
            explain: 'ON betyder ”där”. kund_id i ordrar pekar på id i kunder, så raderna paras ihop när de två är lika.', hint: 'Den främmande nyckeln för kunder.' },
          Q('Visa **ordernumret** (`ordrar.id`) och **kundens namn** för alla ordrar.', BUTIK, 'SELECT ordrar.id, kunder.namn FROM ordrar JOIN kunder ON ordrar.kund_id = kunder.id;', {
            require: [R(/\bjoin\b/i, 'Använd JOIN för att hämta kundens namn.')],
            explain: 'JOIN med ON parar ihop varje order med rätt kund.', hint: 'JOIN kunder ON ordrar.kund_id = kunder.id' }),
          Q('Visa **varans namn** och **antal** för varje order.', BUTIK, 'SELECT varor.namn, ordrar.antal FROM ordrar JOIN varor ON ordrar.vara_id = varor.id;', {
            explain: 'Samma idé, men med vara_id och tabellen varor.', hint: 'JOIN varor ON ordrar.vara_id = varor.id' }),
          Q('Visa **kundens namn** och **varans namn** för alla ordrar från **Malmö**.', BUTIK, "SELECT kunder.namn, varor.namn FROM ordrar JOIN kunder ON ordrar.kund_id = kunder.id JOIN varor ON ordrar.vara_id = varor.id WHERE kunder.stad = 'Malmö';", {
            explain: 'Två JOIN och sedan WHERE, precis som vanligt.', hint: "Två JOIN, sedan WHERE kunder.stad = 'Malmö'" }),
        ],
      },
      {
        id: 'sql-leftjoin', title: 'LEFT JOIN och gruppering över tabeller', tier: 2,
        text: 'En vanlig JOIN tappar rader som saknar partner. Med **LEFT JOIN** behålls alla rader från den vänstra tabellen, den som står efter FROM. Där partnern saknas blir värdena **NULL**.\n\n`FROM kunder LEFT JOIN ordrar ON ordrar.kund_id = kunder.id` ger alla kunder, även Lina som aldrig har handlat.\n\nJOIN och GROUP BY går bra ihop. Du kan till exempel räkna hur många ordrar varje kund har gjort, med kundens namn i stället för ett id.',
        setup: BUTIK,
        example: '-- 1. Alla kunder och deras ordrar, även de utan\nSELECT kunder.namn, ordrar.id\nFROM kunder\nLEFT JOIN ordrar ON ordrar.kund_id = kunder.id;\n\n-- 2. Antal ordrar per kund, med namn\nSELECT kunder.namn, COUNT(ordrar.id) AS antal\nFROM kunder\nLEFT JOIN ordrar ON ordrar.kund_id = kunder.id\nGROUP BY kunder.namn;',
        exercises: [
          { type: 'choice', prompt: 'Vad står det i `ordrar.id` för Lina, som aldrig har handlat?', code: 'SELECT kunder.namn, ordrar.id\nFROM kunder\nLEFT JOIN ordrar ON ordrar.kund_id = kunder.id;', options: ['NULL', '0', 'Lina kommer inte med alls'], answer: 0,
            explain: 'LEFT JOIN behåller Lina, och där det inte finns någon order blir värdet NULL.',
            why: { 1: 'Ett saknat värde är NULL, inte 0.', 2: 'Det är vanlig JOIN som tappar henne. LEFT JOIN behåller alla från vänstra tabellen.' } },
          { type: 'choice', prompt: 'Varför står det `COUNT(ordrar.id)` och inte `COUNT(*)` i exemplet?', options: ['COUNT(*) räknar också Linas rad, så hon skulle få 1 i stället för 0', 'COUNT(*) fungerar inte med JOIN', 'Det är samma sak'], answer: 0,
            explain: 'COUNT(kolumn) hoppar över NULL, så kunder utan ordrar får 0.',
            why: { 1: 'COUNT(*) fungerar, men räknar fel här.', 2: 'Skillnaden syns för kunder utan ordrar.' } },
          { type: 'fill', prompt: 'Fyll i så att alla varor kommer med, även de som aldrig har sålts.', code: 'SELECT varor.namn, ordrar.id FROM varor\n___ JOIN ordrar ON ordrar.vara_id = varor.id;', answers: [['LEFT', 'left']],
            explain: 'LEFT betyder ”vänster”. Tabellen till vänster om JOIN, varor, får behålla alla sina rader, även de utan order.', hint: 'Vänster på engelska.' },
          { type: 'order', prompt: 'Ordna raderna: antal ordrar per kund, med namn.',
            lines: ['SELECT kunder.namn, COUNT(ordrar.id)', 'FROM kunder', 'LEFT JOIN ordrar ON ordrar.kund_id = kunder.id', 'GROUP BY kunder.namn;'],
            distractors: [{ line: 'GROUP BY ordrar.id', why: 'Du vill ha en rad per kund, så grupperingen görs på kunden.' }],
            explain: 'Först kopplingen, sedan grupperingen per kund.', hint: 'GROUP BY sist.' },
          Q('Visa **namnen på kunder som aldrig har handlat**. Använd LEFT JOIN och IS NULL.', BUTIK, 'SELECT kunder.namn FROM kunder LEFT JOIN ordrar ON ordrar.kund_id = kunder.id WHERE ordrar.id IS NULL;', {
            require: [R(/\bleft\s+join\b/i, 'Använd LEFT JOIN så att kunder utan ordrar kommer med.')],
            explain: 'Kunder utan partner får NULL i ordrar.id, och de hittar du med IS NULL.', hint: 'WHERE ordrar.id IS NULL' }),
          Q('Visa **varje kunds namn** och **antal ordrar**, även 0 för den som inte har handlat.', BUTIK, 'SELECT kunder.namn, COUNT(ordrar.id) FROM kunder LEFT JOIN ordrar ON ordrar.kund_id = kunder.id GROUP BY kunder.id;', {
            explain: 'LEFT JOIN plus COUNT(ordrar.id) ger 0 för kunder utan ordrar.', hint: 'COUNT(ordrar.id) ... GROUP BY kunder.id' }),
        ],
      },
      {
        id: 'sql-mini3', title: 'Miniprojekt: vem köpte vad?', tier: 5,
        text: 'Butiksägaren har frågor, och svaren finns utspridda i tre tabeller. Nu kopplar du ihop `kunder`, `varor` och `ordrar` för att svara.\n\nRita gärna upp hur tabellerna hänger ihop innan du skriver: ordrar i mitten, kunder åt ena hållet och varor åt det andra.',
        setup: BUTIK,
        example: '-- ordrar.kund_id -> kunder.id\n-- ordrar.vara_id -> varor.id\nSELECT kunder.namn, varor.namn, ordrar.antal\nFROM ordrar\nJOIN kunder ON ordrar.kund_id = kunder.id\nJOIN varor ON ordrar.vara_id = varor.id;',
        exercises: [
          Q('Del 1: Visa **kundens namn** och **hur mycket varje order kostade** (pris gånger antal). Kalla kolumnen `summa`.', BUTIK, 'SELECT kunder.namn, varor.pris * ordrar.antal AS summa FROM ordrar JOIN kunder ON ordrar.kund_id = kunder.id JOIN varor ON ordrar.vara_id = varor.id;', {
            explain: 'Priset finns i varor och antalet i ordrar. Med JOIN kan du räkna med båda.', hint: 'varor.pris * ordrar.antal AS summa' }),
          Q('Del 2: Hur mycket har **varje kund handlat för totalt**? Visa namn och summa, **störst först**. Ta bara med kunder som har handlat.', BUTIK, 'SELECT kunder.namn, SUM(varor.pris * ordrar.antal) AS total FROM ordrar JOIN kunder ON ordrar.kund_id = kunder.id JOIN varor ON ordrar.vara_id = varor.id GROUP BY kunder.id ORDER BY total DESC;', {
            explain: 'SUM per kund, och ORDER BY på summan.', hint: 'SUM(...) AS total ... GROUP BY kunder.id ORDER BY total DESC' }),
          Q('Del 3: Vilka **varor har aldrig sålts**? Visa varans namn.', BUTIK, 'SELECT varor.namn FROM varor LEFT JOIN ordrar ON ordrar.vara_id = varor.id WHERE ordrar.id IS NULL;', {
            explain: 'LEFT JOIN från varor och IS NULL, precis som med kunderna i förra lektionen.', hint: 'FROM varor LEFT JOIN ordrar ... WHERE ordrar.id IS NULL' }),
        ],
      },
    ],
  },
  {
    id: 'sql4',
    title: 'Ändra data',
    lessons: [
      {
        id: 'sql-create', title: 'Skapa en tabell', tier: 1,
        text: 'Med **CREATE TABLE** bygger du en ny tabell. Du skriver namnet och sedan kolumnerna inom parentes, var och en med en **datatyp**: `INTEGER` för heltal, `REAL` för decimaltal och `TEXT` för text.\n\n`id INTEGER PRIMARY KEY` ger varje rad ett unikt nummer. `NOT NULL` betyder att kolumnen måste ha ett värde.\n\nI Kodstig börjar varje körning om från början, så du kan prova hur mycket du vill. På en riktig server ska man vara försiktig.',
        setup: '',
        example: '-- 1. Skapa tabellen\nCREATE TABLE spel (\n  id INTEGER PRIMARY KEY,\n  namn TEXT NOT NULL,\n  poang INTEGER\n);\n\n-- 2. Titta på den (den är tom än så länge)\nSELECT * FROM spel;',
        exercises: [
          { type: 'choice', prompt: 'Vilken datatyp passar för ett **pris med ören**, till exempel 19.90?', options: ['REAL', 'INTEGER', 'TEXT'], answer: 0,
            explain: 'REAL betyder ”reellt tal”, alltså ett tal som kan ha decimaler, som 19.90.',
            why: { 1: 'INTEGER är heltal, så ören skulle försvinna.', 2: 'Som text går det inte att räkna med priset.' } },
          { type: 'choice', prompt: 'Vad betyder `NOT NULL` efter en kolumn?', code: 'namn TEXT NOT NULL', options: ['Kolumnen måste ha ett värde', 'Kolumnen får inte vara text', 'Kolumnen är tom'], answer: 0,
            explain: 'Försöker du lägga in en rad utan namn blir det ett fel.',
            why: { 1: 'TEXT är datatypen. NOT NULL handlar om att värdet måste finnas.', 2: 'Tvärtom: värdet får aldrig saknas.' } },
          { type: 'order', prompt: 'Ordna raderna så att tabellen `husdjur` skapas.',
            lines: ['CREATE TABLE husdjur (', '  id INTEGER PRIMARY KEY,', '  namn TEXT NOT NULL', ');'],
            distractors: [{ line: 'NEW TABLE husdjur (', why: 'Det heter CREATE TABLE.' }],
            explain: 'CREATE TABLE, namnet, och kolumnerna inom parentes med kommatecken emellan.', hint: 'Parentesen stängs sist.' },
          { type: 'fill', prompt: 'Fyll i datatypen för kolumnen `antal`, som är ett heltal.', code: 'CREATE TABLE lager (\n  id INTEGER PRIMARY KEY,\n  antal ___\n);', answers: [['INTEGER', 'integer', 'INT', 'int']],
            explain: 'INTEGER betyder heltal. Databasen vill veta vilken sorts värde kolumnen ska hålla.', hint: 'Samma typ som id har.' },
          Q('Skapa en tabell `elever` med kolumnerna `id` (INTEGER PRIMARY KEY), `namn` (TEXT) och `klass` (TEXT).', '', 'CREATE TABLE elever (id INTEGER PRIMARY KEY, namn TEXT, klass TEXT);', {
            starter: 'CREATE TABLE elever (\n  \n);',
            check: "SELECT name, type FROM pragma_table_info('elever') ORDER BY cid;",
            explain: 'Tre kolumner med datatyper, kommatecken emellan.', hint: 'id INTEGER PRIMARY KEY, namn TEXT, klass TEXT' }),
        ],
      },
      {
        id: 'sql-insert', title: 'Lägg till rader med INSERT', tier: 1,
        text: 'Med **INSERT INTO** lägger du till en rad: `INSERT INTO bocker (titel, forfattare) VALUES (\'Pippi\', \'Astrid Lindgren\')`.\n\nFörst kommer kolumnerna du fyller i, sedan **VALUES** med värdena i samma ordning. Kolumner du hoppar över får sitt standardvärde, eller NULL. `id` räknas upp av sig själv.\n\nDu kan lägga till flera rader på en gång: `VALUES (...), (...)`.',
        setup: BOCKER,
        example: "-- 1. Lägg till en bok\nINSERT INTO bocker (titel, forfattare, sidor) VALUES ('Pippi Långstrump', 'Astrid Lindgren', 160);\n\n-- 2. Titta på tabellen igen\nSELECT * FROM bocker;",
        exercises: [
          { type: 'choice', prompt: 'Vilket `id` får den nya boken?', code: "INSERT INTO bocker (titel) VALUES ('Nils Holgersson');", options: ['5, nästa lediga nummer', '0', 'Inget, det blir ett fel'], answer: 0,
            explain: 'id INTEGER PRIMARY KEY räknas upp av sig själv. Det finns fyra böcker, så den nya får 5.',
            why: { 1: 'SQLite väljer nästa nummer efter det största som finns.', 2: 'Det räcker att ge titel, eftersom den är NOT NULL. Resten får standardvärden.' } },
          { type: 'order', prompt: 'Ordna raderna så att en bok läggs till.',
            lines: ['INSERT INTO bocker', '  (titel, sidor)', 'VALUES', "  ('Muminpappans memoarer', 200);"],
            distractors: [{ line: "  (200, 'Muminpappans memoarer');", why: 'Värdena måste komma i samma ordning som kolumnerna: titel först, sedan sidor.' }],
            explain: 'Tabell, kolumner, VALUES och värdena i samma ordning.', hint: 'VALUES kommer före värdena.' },
          { type: 'fill', prompt: 'Fyll i ordet som kommer före värdena.', code: "INSERT INTO bocker (titel) ___ ('Ronja Rövardotter');", answers: [['VALUES', 'values']],
            explain: 'VALUES betyder ”värden”. Det kommer före parentesen med värdena som ska sparas.', hint: 'Engelska för värden.' },
          Q("Lägg till boken **'Ronja Rövardotter'** av **'Astrid Lindgren'** med **240** sidor.", BOCKER, "INSERT INTO bocker (titel, forfattare, sidor) VALUES ('Ronja Rövardotter', 'Astrid Lindgren', 240);", {
            starter: 'INSERT INTO bocker (titel, forfattare, sidor)\nVALUES ',
            check: 'SELECT titel, forfattare, sidor, utlanad FROM bocker ORDER BY id;',
            explain: 'Raden finns nu i tabellen, och utlanad fick standardvärdet 0.', hint: "VALUES ('Ronja Rövardotter', 'Astrid Lindgren', 240)" }),
          Q("Lägg till **två** böcker på en gång: **'Momo'** (300 sidor) och **'Kalle Stropp'** (120 sidor). Ange titel och sidor.", BOCKER, "INSERT INTO bocker (titel, sidor) VALUES ('Momo', 300), ('Kalle Stropp', 120);", {
            check: 'SELECT titel, sidor FROM bocker ORDER BY id;',
            explain: 'Flera rader skiljs åt med kommatecken efter VALUES.', hint: "VALUES ('Momo', 300), ('Kalle Stropp', 120)" }),
        ],
      },
      {
        id: 'sql-update', title: 'UPDATE och DELETE', tier: 2,
        text: 'Med **UPDATE** ändrar du rader som redan finns: `UPDATE bocker SET utlanad = 1 WHERE id = 3`.\n\nMed **DELETE** tar du bort rader: `DELETE FROM bocker WHERE id = 4`.\n\nViktigast av allt: glöm inte **WHERE**. Utan WHERE ändras eller tas **alla** rader bort. Ett bra knep är att först skriva en SELECT med samma WHERE och se vilka rader som träffas.',
        setup: BOCKER,
        example: "-- 1. Låna ut boken med id 3\nUPDATE bocker SET utlanad = 1 WHERE id = 3;\n\n-- 2. Ta bort boken av okänd författare\nDELETE FROM bocker WHERE forfattare = 'Okänd';\n\n-- 3. Hur ser det ut nu?\nSELECT * FROM bocker;",
        exercises: [
          { type: 'choice', prompt: 'Vad händer?', code: 'UPDATE bocker SET utlanad = 1;', options: ['Alla böcker blir utlånade', 'Bara första boken blir utlånad', 'Ett fel, WHERE måste finnas'], answer: 0,
            explain: 'Utan WHERE gäller UPDATE varenda rad. Därför är WHERE så viktigt.',
            why: { 1: 'SQL har ingen "första" här. Utan WHERE ändras alla.', 2: 'SQL tillåter det, och det är just därför det är farligt.' } },
          { type: 'choice', prompt: 'Du ska ta bort en bok. Vad är ett klokt första steg?', options: ['Kör en SELECT med samma WHERE och se vilka rader som träffas', 'Kör DELETE utan WHERE och lägg tillbaka det som behövs', 'Ta bort hela tabellen och skapa en ny'], answer: 0,
            explain: 'Då ser du exakt vad som kommer att tas bort innan det är för sent.',
            why: { 1: 'Då försvinner allt, och det går inte alltid att få tillbaka.', 2: 'Det är onödigt riskabelt. En vanlig DELETE med WHERE räcker.' } },
          { type: 'fill', prompt: 'Fyll i ordet som anger det nya värdet.', code: 'UPDATE bocker ___ sidor = 250 WHERE id = 2;', answers: [['SET', 'set']],
            explain: 'SET betyder ”sätt”. Raden läses ”uppdatera bocker, sätt sidor till 250”.', hint: 'Tre bokstäver.' },
          { type: 'order', prompt: 'Ordna raderna: lämna tillbaka alla böcker av Astrid Lindgren.',
            lines: ['UPDATE bocker', 'SET utlanad = 0', "WHERE forfattare = 'Astrid Lindgren';"],
            distractors: [{ line: 'DELETE FROM bocker', why: 'Att lämna tillbaka är en ändring, inte att ta bort boken.' }],
            explain: 'UPDATE, SET med det nya värdet och WHERE med vilka rader.', hint: 'SET före WHERE.' },
          Q('Boken med **id 1** har blivit utlånad. Sätt `utlanad` till **1** för den.', BOCKER, 'UPDATE bocker SET utlanad = 1 WHERE id = 1;', {
            check: 'SELECT id, utlanad FROM bocker ORDER BY id;',
            require: [R(/\bwhere\b/i, 'Glöm inte WHERE, annars ändras alla böcker.')],
            explain: 'Bara rad 1 ändrades, tack vare WHERE.', hint: 'UPDATE bocker SET utlanad = 1 WHERE id = 1' }),
          Q('Ta bort alla böcker som har **färre än 100 sidor**.', BOCKER, 'DELETE FROM bocker WHERE sidor < 100;', {
            check: 'SELECT id, titel FROM bocker ORDER BY id;',
            explain: 'Bara Hitta hem hade under 100 sidor.', hint: 'DELETE FROM bocker WHERE sidor < 100' }),
        ],
      },
      {
        id: 'sql-mini4', title: 'Miniprojekt: ett eget bibliotek', tier: 5,
        text: 'Nu bygger du ett litet utlåningssystem från grunden. Varje del körs på en ny databas, så skriv alla satser som behövs i samma ruta, med semikolon efter varje.\n\nDu använder allt i kapitlet: skapa en tabell, lägga till, ändra och ta bort rader.',
        setup: '',
        example: "-- Flera satser i rad, med semikolon emellan\nCREATE TABLE lan (id INTEGER PRIMARY KEY, bok TEXT, vem TEXT);\nINSERT INTO lan (bok, vem) VALUES ('Momo', 'Ali');\nSELECT * FROM lan;",
        exercises: [
          Q("Del 1: Skapa tabellen `lan` med `id` (INTEGER PRIMARY KEY), `bok` (TEXT) och `vem` (TEXT). Lägg sedan in två lån: **'Momo'** till **'Ali'** och **'Mio, min Mio'** till **'Bea'**.", '', "CREATE TABLE lan (id INTEGER PRIMARY KEY, bok TEXT, vem TEXT);\nINSERT INTO lan (bok, vem) VALUES ('Momo', 'Ali'), ('Mio, min Mio', 'Bea');", {
            check: 'SELECT id, bok, vem FROM lan ORDER BY id;',
            explain: 'Först tabellen, sedan raderna. Semikolon skiljer satserna åt.', hint: 'CREATE TABLE ...; INSERT INTO lan (bok, vem) VALUES (...), (...);' }),
          Q("Del 2: Med samma tabell och samma två lån: Bea har lämnat tillbaka sin bok. Ta bort **hennes** lån, och lägg sedan till ett nytt lån: **'Kometen kommer'** till **'Cleo'**.", '', "CREATE TABLE lan (id INTEGER PRIMARY KEY, bok TEXT, vem TEXT);\nINSERT INTO lan (bok, vem) VALUES ('Momo', 'Ali'), ('Mio, min Mio', 'Bea');\nDELETE FROM lan WHERE vem = 'Bea';\nINSERT INTO lan (bok, vem) VALUES ('Kometen kommer', 'Cleo');", {
            starter: "CREATE TABLE lan (id INTEGER PRIMARY KEY, bok TEXT, vem TEXT);\nINSERT INTO lan (bok, vem) VALUES ('Momo', 'Ali'), ('Mio, min Mio', 'Bea');\n",
            check: 'SELECT id, bok, vem FROM lan ORDER BY id;',
            explain: 'Den nya raden får id 3, eftersom id räknas upp även om en rad har tagits bort.', hint: "DELETE FROM lan WHERE vem = 'Bea'; sedan en INSERT." }),
          Q('Del 3: Arbeta med tabellen `bocker`. Markera **alla böcker av Astrid Lindgren** som utlånade, och visa sedan `titel` för alla böcker som är **utlånade**, i bokstavsordning.', BOCKER, "UPDATE bocker SET utlanad = 1 WHERE forfattare = 'Astrid Lindgren';\nSELECT titel FROM bocker WHERE utlanad = 1 ORDER BY titel;", {
            explain: 'En ändring följd av en fråga. Resultatet är den sista SELECT-satsen.', hint: "UPDATE ... WHERE forfattare = 'Astrid Lindgren'; SELECT titel FROM bocker WHERE utlanad = 1 ORDER BY titel;" }),
        ],
      },
    ],
  },
];
