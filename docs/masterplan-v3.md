# Kodstig Masterplan V3

20 december 2026 · zira · Sammanslagning av min masterplan (19 december, steg 1–8) och ChatGPT:s oberoende granskning (sex AI-forskare, 110 källor, testfallsfilen med sju uppgifter).

## Kort sagt

Masterplanen från 19 december är redan byggd. Alla åtta steg (fas 9–16) är mergade och publicerade, och PR 6 (futurecoder) är mergad sedan 19 december. ChatGPT:s granskning kunde inte läsa koden eller PR 6 och utgår därför från att nästan inget finns. Dess slutsatser behöver alltså läsas som "så här bör det som finns ändras och fördjupas", inte som en byggordning från noll.

Granskningen har ändå rätt i det viktigaste: **Kodstig belönar i dag att man blir klar, men visar för lite av att man faktiskt kan själv.** Den största friktionen sitter före och mitt i ett fel, inte i sviten. V3 flyttar därför tyngdpunkten från fler räknare till tre saker:

1. **Felet blir en upptäckt.** Eleven väljer själv ett test som avslöjar felet, ser vad datorn jämförde, lagar och ser följden.
2. **Ett avbrott blir billigt.** Appen sparar inte bara koden utan också tanken: "Vid 3 är porten fortfarande stängd. Vill du följa jämförelsen?"
3. **Hjälp och självständighet hålls isär.** Att lösa med hjälp är bra och räknas, men "du skrev det själv i en ny situation" är ett eget belägg.

Produktfilosofin styr varje beslut: göra det lättare att börja, fortsätta, förstå, göra fel och komma tillbaka. Gratis, ingen reklam, ingen spårning, ingen skuld.

## Fas 1: Granskning

### Vad som redan finns

Av de 60 förslagen är 55 byggda, 3 delvis byggda (5.2 felsökningsövningar, 5.9 Prova själv i senare kapitel, 7.4 täckning) och 2 inte byggda (4.12 veckoutmaning, 7.5 föräldra- och lärarsidor, som zira har sagt ska vänta). Tabellen längre ner går igenom alla 60.

Testfallsfilen körs nu mot Kodstigs egen Python-tolk vid varje bygge: alla 21 godkända exempel ger rätt svar på hela sin domän (129 testfall), och alla 21 felaktiga exempel faller på sitt motexempel med exakt rätt antal fel. ChatGPT:s tolv referensprogram från CPython gav samma resultat i Kodstig utom ett: `len('🌱')` gav 2 i stället för 1. Det var en riktig bugg i tolken (tecken utanför det grundläggande teckenområdet räknades dubbelt) och den är rättad.

### Motsägelser mellan underlagen, och vem som har rätt

| Fråga | Min masterplan | ChatGPT | Mitt beslut i V3 |
|---|---|---|---|
| Varför satsa på att komma tillbaka? | "Fem gånger större effekt" (Duolingo) | Det var en simulering hos en app där 90 % redan var återkommande. För en ny app sitter hindret före första körningen. | **ChatGPT har rätt.** Siffran stryks som motivering. Första passet och felet går först. |
| Konkurrenternas gratisnivå | "Mimo och Brilliant ger 2 lektioner om dagen" | Mimo ger två nycklar till kapitel per dag, Brilliant har en daglig kvot. | **ChatGPT har rätt.** Påståendet står inte i appen, men stryks ur planen. |
| Effektbetyg | 38 av 60 "hög effekt" | Inget är uppmätt för Kodstig. | **ChatGPT har rätt.** V3 prioriterar efter pedagogiskt värde och friktion, inte gissad effekt. |
| Ljud från början | På, lågt (zira valde detta) | Av från början | **Öppen fråga till zira.** Jag lutar åt ChatGPT: ett oväntat ljud på bussen eller i klassrummet är friktion, och ljudet går att slå på med ett tryck. Men det är zira:s beslut. |
| Milo frågar tillbaka först (6.6) | Alltid en motfråga först | Erbjud direkt hjälp redan första gången, byt form efter två lika fel. | **ChatGPT har rätt.** En tvingande motfråga är ett hinder för den som redan är frustrerad. Eleven väljer. |
| Toppfält med svit, ring och XP överallt (3.3) | Ja | Avstå | **Mellanväg.** Toppfältet är redan dolt i lektioner. Det blir valbart, och Kodlabbet och ordlistan visar det inte. |
| Förtjänade frysningar (4.11) | Ja | Avstå, en missad dag ska aldrig bli skuld | **Mellanväg.** Frysningarna är automatiska och ingen valuta, men räknaren "1 av 2 kvar" byts mot en mening utan siffror. |
| Milo sover efter en veckas paus (3.5) | Ja | Ingen besviken eller övergiven figur efter paus | **ChatGPT har rätt.** En sovande Milo kan läsas som "du var borta för länge". Han vinkar i stället. |
| Milo-löftet "aldrig svaret" (1.5) | Ja | Ett språkmodellslöfte går inte att garantera. | **ChatGPT har rätt.** Ny text: "Milo ger ledtrådar. Du väljer själv om du vill se ett lösningsförslag." |
| "Gratis för alltid" (1.3) | Ja | Lova bara det som går att hålla | **ChatGPT har rätt.** Blir "Gratis" och "Ingen gräns per dag". |
| Svenska konkurrenter (7.1) | "Nästan inget finns på svenska" | Python-rummet, Pythonlabbet, KOD.EXE, Eddler m.fl. finns | **ChatGPT har rätt.** Kodstigs särart är vägen från "jag är fast" till "jag kan själv", inte att det är på svenska. |
| llms.txt (7.7) | Bra för AI-rekommendationer | Google ignorerar den | **Mellanväg.** Filen finns redan och kostar inget. Vi påstår inget om effekt. |
| Målgrupp | Alla åldrar (zira:s beslut) | Börja med vuxna nybörjare | **zira:s beslut står.** Enkelt språk fungerar för både tonåringar och vuxna. ChatGPT:s förslag gäller vem man testar med först, och det är ett bra råd. |

### Där jag utmanar ChatGPT

- **Byt inte till IndexedDB nu.** Profilen är liten och sparas redan med revisioner, sammanslagning mellan flikar och återförsök. En databasflytt är en risk för sparade framsteg utan märkbar vinst. Det viktiga i ChatGPT:s förslag går att få utan flytt: säg bara "Sparat" när det är sant, visa ett ärligt läge när lagringen inte fungerar, och låt eleven ta med en kopia av sina framsteg som fil.
- **Separat webbursprung för kodkörning behövs inte i dag.** Python- och C#-tolkarna är egna tolkar utan `eval` och utan nätverk. JavaScript körs i en iframe utan samma ursprung, med CSP och utan nätverk. Det skyddar elevens sparyta redan.
- **Nedladdning av kapitel för offline är överarbetat.** Hela appen sparas redan för offline efter första besöket. Det som saknas är ett sätt att se att det stämmer.
- **"Ett spår först".** Kodstig har redan sex spår. Mönstret prövas först i Python och sprids sedan, men inga spår tas bort.
- **Pilot med användare.** ChatGPT:s fyra veckor med frivilliga och observationsmallen är bra, men det är zira:s arbete, inte kod. Mallen finns sist i den här planen.

### Det som båda missade

1. **Python-tolken saknade `assert`.** Det är det enklaste sättet att skriva egna tester, och hela ChatGPT:s tanke bygger på att eleven testar själv. Det märktes först när uppdragets Python-fil skulle köras i Kodstig. Nu finns `assert`.
2. **Tolken räknade emoji fel.** `len('🌱')` gav 2. Hittades med ChatGPT:s referensprogram och är rättad.
3. **Inget sätt att flytta sina framsteg.** Utan konto finns ingen export. Det behövs för delade datorer, ny dator och en framtida egen domän.
4. **Ingen väg att säga "jag tror att mitt svar är rätt".** Eleven ska kunna kopiera en anonym felrapport utan kod, och ingenting skickas.
5. **Mental friktion vid "jag har bara två minuter".** Startsidan erbjuder i dag en hel lektion. V3 lägger till ett litet steg som alltid går att göra.

## Fas 2: Masterplan V3

Prioriteringen väger pedagogiskt värde, motivation, användarupplevelse, teknisk komplexitet och långsiktig hållbarhet. Varje etapp är avgränsad, testas på mobil och dator, och bevarar sparade framsteg.

### Etapp 1: Pilotuppdraget Porten och hissen (byggs först)

Ett sammanhängande uppdrag i Python, byggt på testfallsfilen.

1. **Öppna.** "Porten ska öppnas med minst tre nycklar. Ibland fastnar den." Villkoret `antal > 3` syns, ingen enkät.
2. **Undersök.** "Vilket antal är smartast att prova?" 2, 3, 4 eller Visa alla. Portens läge syns för varje prövat värde, även som text.
3. **Förstå.** "Följ jämförelsen" visar `3 > 3 → False`. "Koden säger stängd. Målet säger öppen."
4. **Ändra.** Eleven ändrar villkoret, med symbolrad på mobilen. Rättningen kör hela domänen 0–8 och godkänner alla rätta sätt (`antal >= 3`, `antal > 2`, `3 <= antal`). Den säger alltid vilka värden som prövats.
5. **Skapa.** Frivilligt: "Precis tre eller minst tre?" i en egen kopia.
6. **Pausa.** "Klar för i dag" och "Prova nu" är lika lätta att välja. Appen sparar nästa steg som en mening.
7. **Återkomst.** Hissen: tomt fält, ny variabel, omvänd riktning. "Visa ett exempel" går att välja, och då står det öppet att det löstes med stöd.
8. **Utanför spelet.** Bokningen: två variabler, inget spel. Koden går att ladda ner som en vanlig Python-fil med tester.

Rättningen är en ny övningstyp, `rule`, som kör elevens uttryck i Kodstigs egen tolk (aldrig `eval`) för varje heltal i domänen och kräver True eller False. Testfallsfilen ligger i testerna och kör alla 42 exempel vid varje bygge.

### Etapp 2: Fortsätt där du var, och ärligt sparande

- Ett kort "Fortsätt där du var" överst på lärstigen och startsidan, med senaste resultatet och nästa handling som en mening. Det ersätter repetition först i Välkommen tillbaka. Repetitionen finns kvar som ett val.
- "Sparat" visas bara när det är sant. Om lagringen inte fungerar (privat läge, full lagring) säger appen det och erbjuder kopiera och ladda ner.
- Ta med dina framsteg: ladda ner en fil och läs in den på en annan enhet, med förhandsvisning och bekräftelse. En trasig fil ändrar ingenting.

### Etapp 3: Hjälp som eleven väljer

- Knappen "Jag vill ha hjälp" i lektionerna med val: Jag vet inte var jag ska börja, Jag förstår inte vad som händer, Jag glömmer hur man skriver det, Mitt svar ser rätt ut, Visa ett lösningsförslag. Varje val öppnar något som redan finns (delmål, steg för steg, fusklapp, minsta motexempel, lösningstrappan) i stället för en ny fråga.
- Milo: en knapp "Ge mig en ledtråd direkt" bredvid motfrågan. Efter två lika fel byter hjälpen form.
- "Jag tror att mitt svar fungerar": visar vilket test som skiljer sig och låter eleven kopiera en anonym rapport (övning, version, test, kategori, ingen kod). Inget skickas.

### Etapp 4: Ärlighet och lugnare spelkänsla

- Löftena: "Gratis", "Ingen gräns per dag", "Ingen reklam", "Ingen spårning", "Fungerar offline", "För alla åldrar". Milo-löftet byts.
- Milo vinkar i stället för att sova efter en paus.
- Toppfältet blir valbart (Inställningar). Frysningar beskrivs utan räknare.
- Slutskärmen säger vilken hjälp som användes: "Du klarade det på egen hand" eller "Du klarade det med en ledtråd". Båda är bra, de är bara olika.
- Kontrollerat: av alla luckor i kursen är bara en en jämförelse (`i < 5` i C#), och den godkänner redan tre skrivsätt. Kodövningar rättas på utskriften, så där godkänns alla rätta sätt redan.

### Etapp 5: Gränsfall som en familj

- Resten av testfallsfilen blir uppdrag: matchen (positiv målskillnad), svagt ljus (under tre), oavgjort (lika med noll) och platsnummer 3–8 (båda ändarna).
- "Spela om": återvänd till porten och hitta själv värdet som avslöjar felet, innan koden ändras.
- Uppdragen dyker upp i Öva och i dagens repetition, blandade med varandra, så att eleven måste välja rätt jämförelse och inte bara känna igen den.

### Senare, när ovanstående fungerar

- ~~Samma mönster i C#, webb och Git.~~ Klart 2026-12-20: fyra uppdrag per spår. C# och JavaScript (webbspåret) använder samma testfall som Python men språkets egna regler: C# vägrar `3 < nummer <= 8` som kompilatorn gör, och JavaScript läser det från vänster (uppdraget Biljettkontrollen bygger på just det). Parsern i `src/engine/rule-clike.js` är jämförd med riktig JavaScript (enhetstest) och med riktig C#-kompilator (18 uttryck, 0 skillnader). Git-uppdragen testar en rad i `.gitignore` mot alla filer i ett litet projekt (`src/engine/gitignore.js`, jämförd med riktiga git: 696 fall, 0 skillnader). Valet av .gitignore i stället för arbetskopia/index/commit: det har en tydlig gräns att hitta (en enda fil som avslöjar mönstret) och kan rättas för alla rätta svar.
- Tänd hamnen (`range` som stannar ett steg för tidigt) och Tänd bryggan (räknare i loop).
- Kunskapskartan visar datum och handling bakom varje etikett.
- Lärarhandledning för ett 40-minuterspass med Porten (när zira vill).
- Tillfälligt pass för delade datorer.

### Väntar (zira har sagt senare, eller behovet är oklart)

Egen domän (kräver flytt av framsteg, se Etapp 2), Pyodide, föräldra- och lärarsidor, notiser, IndexedDB, fler spår.

### Det vi fortfarande inte gör

Inga köp, dagsgränser, hjärtan eller energi. Inga ligor eller butiker. Inga skuldbeläggande notiser. Ingen statistik eller A/B-test. Ingen elevkod till AI-tjänster i molnet. Firanden går att stänga av. Sparade framsteg skyddas vid varje ändring.

## Alla 60 förslag

Status: **Finns** (byggt i fas 9–16), **Delvis**, **Saknas**. ChatGPT:s beslut: Nu, Ändra, Därefter, Vänta, Avstå. V3: vad som händer nu.

| ID | Förslag | Status | ChatGPT | V3 |
|---|---|---|---|---|
| 1.1 | Demons resultat följer med | Finns | Nu | Behåll. Ger inga XP, så inget kan räknas dubbelt. |
| 1.2 | Ingen teknisk inloggningstext | Finns | Nu | Etapp 2: ärligt läge när lagringen inte fungerar. |
| 1.3 | Löfte och märken | Finns | Ändra | Etapp 4: "Gratis för alltid" blir "Gratis". |
| 1.4 | Sidan Vårt löfte | Finns | Nu | Etapp 2: hur man tar med eller rensar sina framsteg. |
| 1.5 | Milo-löftet | Finns | Ändra | Etapp 4: ny text utan "aldrig svaret". |
| 2.1 | Svarspanel | Finns | Nu | Fråga till zira om ljud av från början. |
| 2.2 | Slutskärm i tre delar | Finns | Ändra | Etapp 4: säger vilken hjälp som användes. |
| 2.3 | Fokusläge, Enter | Finns | Nu | Behåll. Enter skickar aldrig kod från kodfältet (kontrollerat). |
| 2.4 | Gissa först | Finns | Ändra | Behåll, går att hoppa över och fel räknas inte. Pilotens "Visa alla" följer samma idé. |
| 2.5 | Fel vid raden | Finns | Nu | Behåll. Pilotens rättning visar motexempel utan påhittad rad. |
| 2.6 | Småfel | Finns | Nu | Behåll. |
| 3.1 | Designsystem | Finns | Därefter | Behåll. |
| 3.2 | Lärstigen som spelbräde | Finns | Därefter | Etapp 2: "Fortsätt där du var" överst. |
| 3.3 | Toppfält överallt | Finns | Avstå | Etapp 4: valbart. |
| 3.4 | Färg per spår | Finns | Därefter | Behåll. |
| 3.5 | Milo i sex lägen | Finns | Ändra | Etapp 4: ingen sovande Milo efter paus. |
| 3.6 | Levande startsida | Finns | Nu | Behåll. |
| 3.7 | Tillgänglighet | Finns | Nu | Varje etapp: axe, tangentbord, mobil. Pilotens portscen finns också som text. |
| 4.1 | Snällare svit | Finns | Ändra | Etapp 4: valbart toppfält. |
| 4.2 | Milstolpar och märken | Finns | Därefter | Etapp 1: nya märken för första egna test och första egna lösning i ny situation. |
| 4.3 | Tre frågor | Finns | Ändra | Behåll, går att hoppa över. |
| 4.4 | Din plan | Finns | Därefter | Behåll. |
| 4.5 | Första lektionen på 2 minuter | Finns | Nu | Etapp 1: Porten erbjuds som första uppdrag. |
| 4.6 | Demo i tre språk | Finns | Vänta | Behåll. |
| 4.7 | Välkommen tillbaka | Finns | Nu | Etapp 2: fortsätt där du var först, repetition som val. |
| 4.8 | Kalenderpåminnelse | Finns | Därefter | Behåll. |
| 4.9 | Din vecka | Finns | Därefter | Behåll. |
| 4.10 | Nyfikenhetskrok | Finns | Nu | Etapp 1: uppdraget sparar nästa fråga och börjar med den. |
| 4.11 | Förtjänade frysningar | Finns | Avstå | Etapp 4: ingen räknare. |
| 4.12 | Veckoutmaning | Saknas | Därefter | Senare, som ett mål eleven väljer själv. |
| 5.1 | Kontroller i bygget | Finns | Nu | Etapp 1: testfallsfilen och alternativa svar ingår. |
| 5.2 | Fler felsökningar | Delvis | Ändra | Etapp 5: familjer av gränsfel i stället för en kvot. |
| 5.3 | Spåra | Finns | Nu | Behåll. |
| 5.4 | Öva-sidan | Finns | Därefter | Etapp 5: uppdragen i Öva. |
| 5.5 | Kapitelkoll | Finns | Ändra | Behåll, inget betyg. |
| 5.6 | Blandning | Finns | Därefter | Etapp 5. |
| 5.7 | Granska koden | Finns | Nu | Etapp 1: välj ett test som avslöjar felet. |
| 5.8 | Fusklapp | Finns | Därefter | Etapp 3: nås från "Jag vill ha hjälp". |
| 5.9 | Prova själv i fler kapitel | Delvis | Vänta | Senare. |
| 5.10 | Kortare Läs | Finns | Nu | Behåll. |
| 5.11 | Varför efter rätt | Finns | Därefter | Behåll. |
| 5.12 | Hoppa hit | Finns | Nu | Behåll. |
| 5.13 | Kapitlets uppdrag | Finns | Nu | Etapp 1: porten, hissen och sedan ett vardagsproblem. |
| 6.1 | Begreppstaggar | Finns | Nu | Behåll. |
| 6.2 | Minneskurva | Finns | Vänta | Behåll. Ingen sannolikhet visas för eleven. |
| 6.3 | Varianter | Finns | Nu | Etapp 5. |
| 6.4 | Elo och nivåtest | Finns | Vänta | Behåll internt, visas aldrig som en siffra. |
| 6.5 | Innehållsrecept | Finns | Nu | Etapp 1: felhypotes och minsta avslöjande indata läggs till. |
| 6.6 | Milo frågar tillbaka | Finns | Ändra | Etapp 3: direkt hjälp går alltid att välja. |
| 6.7 | Kunskapskarta | Finns | Därefter | Senare: datum och handling. |
| 7.1 | Begreppssidor | Finns | Därefter | Behåll. |
| 7.2 | Mina projekt | Finns | Ändra | Behåll. Delning lägger bara koden i länken. |
| 7.3 | Diplom | Finns | Vänta | Behåll, utan påstående om certifiering. |
| 7.4 | Täckningssida | Delvis | Nu | Behåll, tolkens gränser står i Kodlabbet. |
| 7.5 | Föräldrar och lärare | Saknas | Därefter | Väntar på zira. |
| 7.6 | Kreatörer och skolor | Saknas (ej kod) | Därefter | zira:s arbete. |
| 7.7 | llms.txt | Finns | Avstå | Behåll filen, inga påståenden. |
| 7.8 | Året i kod | Finns | Vänta | Behåll. |
| 8.1 | SQL | Finns | Vänta | Behåll. |
| 8.2 | Så fungerar AI | Finns | Ändra | Senare: hitta felet i en AI:s förslag med ett test. |

## Pilottest med människor (zira:s del)

Kod kan inte mäta det här, och Kodstig spårar ingenting. Be fem frivilliga nybörjare göra Porten, pausa och komma tillbaka. Anteckna utan namn:

Uppgift och version · var stannade personen · vad försökte hen göra · vilken hjälp fanns · vad fungerade efter hjälpen · vad kunde hen senare välja, skriva och testa själv · föreslagen ändring.

Om två av fem fastnar på samma knapp rättas den först. Om de lagar porten men skriver av det gamla villkoret till hissen behövs mer övning i att välja jämförelse.
