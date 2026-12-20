# Innehållsrecept för Kodstig

Så skrivs en ny lektion eller övning. Receptet finns för att allt nytt ska hålla samma kvalitet, och för att testerna (`npm test`) ska kunna kontrollera det mesta automatiskt. Bygget publiceras inte om testerna fallerar.

## 1. Börja med lärandet, inte övningarna

Skriv först, i en kommentar ovanför lektionen:

- **Lärandemål:** en mening. "Efter lektionen kan du ..."
- **Aha-ögonblicket:** det som ska klicka. Exempel: "range(1, 5) slutar före 5."
- **Typiska missuppfattningar:** 2–4 stycken. De blir felalternativ (med `why`), Hitta raden-övningar och Laga-övningar.
- **Felhypotes och minsta avslöjande indata** (Masterplan V3): för varje missuppfattning, vilket värde visar att den är fel? Exempel: `antal > 3` i stället för `antal >= 3` avslöjas av exakt 3. Det värdet ska finnas bland testerna, och gärna bland det eleven själv kan välja att prova.
- **Alla rätta sätt:** skriv minst två korrekta lösningar som ser olika ut. Testerna ska godkänna båda. Ett uppdrag med villkor rättas över hela intervallet (`src/engine/rule.js`), så där sker det automatiskt.

## 2. Texten

- Högst två korta stycken syns direkt. Resten hamnar under "Läs mer".
- Ett exempel som går att köra och ändra. Numrerade kommentarer (`# 1.`, `# 2.`) för stegen.
- Enkel svenska som fungerar för både 12-åringar och vuxna. Inga anglicismer när det finns ett bra svenskt ord.
- Begrepp som finns i ordlistan blir klickbara automatiskt.

## 3. Övningarna, i den här ordningen

Lektionen visar övningarna som en trappa: förutsäg, pussla, fyll i, spåra, hitta raden, skriv själv.

| Typ | Fält | Testerna kontrollerar |
|---|---|---|
| `choice` | `options`, `answer`, `why` för varje fel svar, `out: true` om det är en förutsägelse | att rätt alternativ är den verkliga utskriften och att varje fel svar har en förklaring |
| `choice` med `review` | `checks: [{ call, expect }]`, ett per alternativ | att bara rätt test avslöjar felet |
| `order` | `lines`, ev. `distractors` och `alt` | att raderna i rätt ordning kör utan fel och ger `output` |
| `fill` | `code` med `___`, `answers` | att varje godkänt svar kör och ger `output` |
| `trace` | `code` med `#>` (Python) eller `//>` (C#) där värdena läses av, `vars`, `rows` | att tabellen stämmer när koden körs |
| `findline` | `code`, `line`, `fix`, `output` | att koden är fel och att den lagade raden ger rätt |
| `debug` | `starter`, `solution`, `output` eller `tests` | att lösningen godkänns och startkoden inte gör det |
| `code` | `starter`, `solution`, `output`/`tests`/`runs`, ev. `require` | samma |

En felsökning där felet sitter på exakt en rad får automatiskt en Hitta raden-övning före sig.

## 4. Varianter

Förutsägelser och Spåra-övningar kan få `vary: [{ find: '20', options: ['20', '40', '100'] }]`. I repetitionen byts talet, och facit räknas fram genom att köra koden. För förutsägelser anges också `mutants: [[regex, ersättning], ...]`: typiska missförstånd som ger felalternativen. Testerna kör alla kombinationer.

## 5. Begrepp och förkunskaper

Begreppen (`src/content/concepts.js`) räknas fram ur koden. Testerna kontrollerar att varje lektion har minst ett begrepp och att begrepp som kräver något annat (till exempel `if` kräver jämförelser) inte används innan det andra har kommit i spåret. Ett nytt begrepp läggs till i `CONCEPTS` med ett mönster per språk.

## 6. Nya saker läggs alltid sist

Sparade svar använder övningens plats i listan. Lägg därför nya övningar sist i en lektion (eller i en ny fil som läggs till sist i `lessonBody`), och nya kapitel sist i ett spår.

## 7. Klart när

- `npm test` är grönt (alla facit körs mot kodmotorn).
- `npm run build && node tests/e2e/run.mjs` är grönt.
- Antalen i `tests/unit/content.test.mjs` och README är uppdaterade.
