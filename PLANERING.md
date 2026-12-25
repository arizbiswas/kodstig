# Kodstigs projektplan

Utgår från rapporten "Kodstig jämfört med Mimo och andra kodappar" (20 oktober 2026, `research/kodstig-jamforelse.md` i projektmappen). Rapporten skrevs mot commit 97348a4 (71 lektioner, 264 övningar). Siffran inom parentes efter en punkt är förslagets nummer i rapporten.

## Fas 0: Avstämning
- [x] Gå igenom rapportens 14 kritikpunkter och 16 förslag mot appen som den är nu och bocka av det som redan är gjort. Se [Avstämning](#avstämning-20-oktober-2026) längst ner.

## Fas 1: Snabba vinster (klar 20 oktober 2026)
- [x] Ledtrådar steg för steg (trappan från Kodlabbet) i alla lektionsövningar (2)
- [x] Rad med kodtecken ovanför mobilens tangentbord (4)
- [x] Förklaring till varje fel svar i alla flervalsfrågor (5)
- [x] Korta stegrubriker i kodexemplen (16)

## Fas 2: Daglig repetition (klar 20 oktober 2026)
- [x] Repetitionskö per begrepp: fel och gamla begrepp kommer tillbaka efter 1, 3, 7 och 14 dagar i ett kort dagligt pass. Ersätter repetitionsbonusen (1)
- [x] Snällare svit med frysningar eller veckomål, där repetitionen räknas (12)

Så blev det: varje klarad lektion är ett begrepp i en kö som kommer tillbaka efter 1, 3, 7, 14 och 30 dagar. Övningar som gick fel kommer först. Dagens pass har högst fem frågor och ger 10 XP en gång per dag. Rena projektlektioner utan korta övningar repeteras inte. Sviten räknar lektion, dagsmål, repetition och dagens utmaning, och två missade dagar per vecka fryses automatiskt.

## Fas 3: Nya sätt att öva (klar 20 oktober 2026)
- [x] Ordningspussel där man lägger kodrader i rätt ordning, med knappar (3). Ett per lektion utom miniprojekten, 113 st, ofta med en felaktig rad att välja bort.
- [x] Nivåtest i början och "testa ut" per kapitel (10). Nivåtestet: två frågor per grundkapitel tills något blir fel. Testa ut: 4 av 5 rätt. Ger ingen XP, lektionerna finns kvar.
- [x] Trappan förutsäg, pussel, lucka, tom editor i lektioner som saknar den (6). Övningarna visas i den ordningen i alla lektioner, och 16 lektioner fick en "Vad skrivs ut?"-fråga.
- [x] Stegvis körning som visar variablernas värden rad för rad (15). Knappen "Kör steg för steg" i Kodlabbet, för Python och C#.

## Fas 4: Vägen till riktig utvecklare (klar 20 oktober 2026)
- [x] Ta med dig koden: köra koden i VS Code och terminalen, ladda ner sin kod (9). Kodlabbet har "Ladda ner" och en guide per språk, C#-kapitlet har en lektion om riktiga .NET-projekt.
- [x] Det som fortfarande saknas för egna program, till exempel input()/ReadLine, import random och lite JavaScript (7). Nya kapitel "Program som pratar med dig" i Python och C#, och "Lite JavaScript" i HTML/CSS. JavaScript körs isolerat i en sandlåda utan nätverk, med loopskydd.
- [x] Grunderna i Git. Nytt spår "Git och terminalen" med tre kapitel: terminalen, Git på datorn, grenar och GitHub.

## Fas 5: Milo och delning (klar 21 oktober 2026)
- [x] Milo får uppgiften, facit och testresultatet och ger bara ledtrådar, aldrig hela lösningen (8). Bara när eleven själv kryssar i "Ta med uppgiften". Facit sparas inte i samtalet, och svar som avslöjar lösningen filtreras bort.
- [x] Dela ett projekt med en länk (13). Kodlabbet har "Dela med länk". Koden ligger bara i länken, inget sparas hos Kodstig, och mottagaren behöver inget konto. Varning om att inte skriva personuppgifter i koden.
- [x] Anonym statistik över var elever fastnar (14): **nej, inte nu** (zira, 21 oktober 2026). Kodstig samlar ingen statistik.

## Fas 6: Kvalitetsrunda (10 november 2026)
- [x] Python-tolken jämförd mot riktig Python (CPython 3.13). Allt kursinnehåll gav redan samma utskrift, men fri kod i Kodlabbet kunde ge tyst fel svar: `1e20`, `0.00001`, `-0.0`, `f"{7:03d}"`, `round(2.675, 2)`, `round(1234, -2)` och `2 ** 100`. Nu rätt, och 44 program med facit från CPython ligger som test.
- [x] Python klarar mer: hela formatspråket, `%`-formatering, `str.format`, `*args`/`**kwargs`, `print(*lista)`, `del`, `nonlocal`, `else` efter loopar, stora heltal, `hex`/`bin`/`oct`, `type(x) == int` och `key=str.lower`. Standardvärden räknas ut en gång, som i Python.
- [x] C#-tolken: `long` räknar med 64 bitar (slog tidigare runt som `int`), `char c; c++` ger nästa tecken (blev `"A1"`), och double skrivs ut som i .NET (`1E+20`). Kodlabbet säger ärligt att `float` och `decimal` räknas som `double`.
- [x] Mobil: utskriften i Kodlabbet och feedbacken i lektionerna scrollas fram efter Kör och Kontrollera i stället för att hamna under skärmkanten eller bakom bottenmenyn.
- [x] Snabbare start: lektionsinnehållet laddas per spår i stället för allt på en gång. Det som laddas vid start gick från 1 304 KB till 223 KB (gzip från 358 KB till 73 KB). Python-motorn laddas först i introduktionens demo. Resten hämtas i bakgrunden efter start, så att allt fungerar offline.
- [ ] Kvar att fundera på: generatorer med `yield` i Python och riktig `decimal` i C#.

## Fas 7: Pixelvärlden (påbörjad 10 november 2026)
Eleven skriver riktig Python eller C# som styr en figur i en liten värld i pixelstil, ritar pixelkonst och gör till sist små spel. Byggt efter forskningen: tydliga mål där man ser varje steg, förutsäg innan man kör (PRIMM), figurens ruta och riktning syns alltid, och riktad återkoppling på vanliga fel.
- [x] Steg 1: motorn. Värld, hjälte, pixelrutnät och turtle i `src/engine/pixel/`. Allt eleven gör spelas in som händelser med radnummer. Målen kontrolleras mot världens slutläge i alla startvärldar, så att en hårdkodad väg inte räcker. Vänliga svenska fel (vägg, vatten, låst dörr, fel färg, utanför rutnätet) med ledtrådar, och tak på 50 000 händelser. API i Python (`hjalte`, `world`, `Canvas`, `import turtle`) och C# (`Hjalte`, `World`, `PixelGrid`, `Turtle`, `Color`, `Dir`).
- [x] Steg 2: läget Pixelvärlden i Kodlabbet. Ny flik med koden till vänster och världen till höger (under på mobilen). Kör, Steg för steg, Paus, Ett steg, Börja om och hastighet, och raden som körs lyses upp. Egen pixelgrafik i 16×16 (hjälte, nyckel, ädelsten, mynt, dörr, vägg, gräs, vatten, flagga) där rutorna skiljs åt med form och inte bara färg. Hjälten visar alltid riktningen med en pil. Rutnät med koordinater, textbeskrivning för skärmläsare, och allt spelas upp direkt vid minskad rörelse. Sex banor att leka med, delning med länk och nedladdning.
- [x] Steg 3: kapitlet Pixelvärlden sist i Python och C#, 10 lektioner och 48 övningar per språk: kommandon i följd, egna funktioner, for-loopar, if med sensorer, while, variabler, listor, loopar i loopar för pixelkonst, turtle-figurer och ett slutprojekt. Kapitlet är fristående och öppet direkt, och räknas inte som fortsättningskapitel för nivåerna. Nya övningar: förutsäg var hjälten hamnar (och kör sedan), styr hjälten, rätta buggen och rita som målbilden. Rättningen kollar målen i alla startvärldar, jämför turtle-streck med tolerans och ger riktad återkoppling (gissad vinkel, inre i stället för yttre vinkel, sida för kort, glömd penup). Frivillig extrastjärna för få rader. Milo får veta API:t.
- [x] Steg 4: animation och små spel. Samma modell som Pygame Zero: eleven skriver update() och draw() (C#: void Update() och void Draw() utan static, så att de når programmets variabler som i riktig C#), och Kodstig anropar dem ungefär 30 gånger per sekund. En egen while True på toppnivå upptäcks och förklaras. En egen worker håller programmet vid liv mellan bildrutorna, varje bildruta har en egen stegbudget, och en vakthund stoppar spelet om en bildruta tar mer än 1,5 sekunder. Tangenterna gäller bara när spelytan har fokus, med tydlig fokusram, och på pekskärm finns pilknappar. Fyra spellektioner sist i kapitlet (bildrutor, tangenter, krockar och poäng, ett första spel) och två spel att leka med. Spelövningar rättas genom att spelet körs utan skärm med tangenttryck enligt ett schema.
- [ ] Kvar att fundera på: textbeskrivning av spelets bild för skärmläsare, och fler bilder att rita med i spelen.

## Fas 8: Läs medan du gör (18 december 2026)
zira bad om en genomgång av futurecoder.io från början till slut och att det som gör den pedagogisk ska in i Kodstig, utan att bli överdrivet. futurecoders hela kurs (12 kapitel) och funktioner gicks igenom via dess öppna källkod. Det som skiljer: man läser lite, provar direkt, ser vad som hände och får förklaringen efteråt. Teorin finns alltid kvar bredvid koden.
- [x] Teorin syns medan man övar. Under övningarna ligger lektionens text och exempel i rutan "Teorin och exemplet": bredvid övningen på breda skärmar, ihopfälld ovanför på mobil. Valet att ha den öppen eller stängd sparas.
- [x] Exemplet går att ändra och köra. Läsdelen heter nu "Läs och prova": exemplet ligger i ett kodfält med Kör, Kör steg för steg och Återställ. En rad påminner om att gissa vad som skrivs ut innan man kör.
- [x] "Prova själv": två eller tre små experiment per lektion i nybörjarkapitlen (Python 1–3, C# 1–3, HTML/CSS 1–2, 33 lektioner), till exempel "ta bort citattecknet och läs felet" eller "vad händer om du tar bort i += 1?". Övriga lektioner får en allmän uppmaning.
- [x] Förutsäg och kör: efter en "Vad skrivs ut?"-fråga kan man köra koden och se vad som verkligen händer.
- [x] Kör steg för steg i alla kodövningar i Python och C#, inte bara i Kodlabbet.
- [x] Lösningsförslaget visas en rad i taget ("kan du skriva nästa rad själv?"), eller som ett pussel där man lägger raderna i ordning.
- [x] Jämför med vårt förslag: när ens egen kod är rätt men skriven annorlunda kan man se Kodstigs lösning.
- [x] Begrepp i texten: första gången ett ord ur ordlistan står i lektionstexten kan man trycka på det och läsa förklaringen på plats (högst fyra per text). Ordlistan fick tio nya grundbegrepp: uttryck, sats, tilldelning, anrop, indrag, block, kommentar, felmeddelande, undantag, klass och objekt.
- [x] Sidan "Fastnat?" (#/fastnat): läs felet, jämför, gissa först, steg för steg, gör problemet mindre, ledtrådar, fråga Milo på ett bra sätt och sök själv. Länkad från lektionerna och ledtrådarna.
- [x] Rättat: C#-tolkens steg för steg kraschade när ett objekt hade en egen ToString().
- Fanns redan och behölls: trappan förutsäg, pussel, lucka, skriv själv i varje lektion, ledtrådar en i taget, förklaring per fel svar, riktade felmeddelanden på svenska, svårare nivåer ju längre man kommer.
- [ ] Kvar att fundera på: "Prova själv" även i de senare kapitlen, och en kort sammanfattning ("det här kan du nu") i slutet av varje lektion.

## Masterplanen: fas 9–16 (från 19 december 2026)
Masterplanen (`research/masterplan.md` i projektmappen) slår ihop lärdomarna från Duolingo, Mimo, Brilliant och futurecoder till åtta steg. Här blir de fas 9–16. zira svarade "kör på rekommendationerna" på planens sju frågor, se Beslut nedan.

### Fas 9: Förstaintryck och förtroende (steg 1)
- [x] Demons resultat följer med. "Det du gjorde följer med", och demons två steg markeras som klara i de första Python-lektionerna (Variabler och Din första kodrad). Ger inga XP. Fungerar även om man redan har en profil.
- [x] Ingen teknisk inloggningstext. Utan inloggning finns ingen Logga in-knapp alls, bara "Börja direkt, inget konto behövs" och "Hoppa till lärstigen". Inställningar säger "Dina framsteg sparas på den här enheten".
- [x] Löfte och förtroendemärken på första sidan: gratis för alltid, ingen gräns per dag, ingen reklam, ingen spårning, fungerar offline, för alla åldrar.
- [x] Sidan "Vårt löfte" (#/lofte): gratis, ingen spårning, Milo, konto, under 13 år, offline. Nås utan konto, från sidfoten på första sidan och från sidomenyn.
- [x] Milo-löftet: "Milo arbetar med dig, inte åt dig. Han ger ledtrådar, aldrig svaret, och körs i din webbläsare." På första sidan, i Milo-panelen och på löftessidan.
- [x] Typsnittet till Minecraft-temat ligger nu i appen i stället för att hämtas från Google, så att löftet om ingen spårning håller.

### Fas 10: Varje lektion känns bättre (steg 2)
- [x] Svarspanel: raden längst ner i övningen ligger kvar i bild och blir grön med ✓ och ett kort beröm vid rätt svar, och mjukt gul med ↻ vid fel. Aldrig röd larmkänsla, även återkopplingen vid fel är gul. Kort ljud och vibration (på mobilen) som följer ljudvalet.
- [x] Ljud på från början men lågt (ungefär halva volymen mot förut), med en ljudknapp 🔊/🔇 överst i varje lektion och under Inställningar. Fel svar ger en mjuk låg ton.
- [x] Slutskärm i tre delar: "Snyggt!" (eller "Du gav inte upp!" när hälften av övningarna gick fel först), "Det här kan du nu" med lektionens viktigaste meningar, och sviten som räknas upp i en veckoremsa med de sju senaste dagarna. Ersätter GIF:en, och firandeljudet spelas en gång i stället för i slinga.
- [x] Fokusläge: bottenmenyn göms i lektionen på mobilen, ett stort ✕ tar en ut, och framstegsraden är segmenterad (ett segment per steg) i spårets färg. Enter kontrollerar, och Enter igen går vidare.
- [x] Gissa först: en ny lektion börjar med förutsäg-frågan innan Läs och prova. Fel gissning räknas inte ("Bra gissning, nu ska vi se varför"), rätt gissning räknas som löst. Går att hoppa över.
- [x] Felraden markeras i kodfältet, och felrutan ligger direkt under koden, aldrig över den.
- [x] Småfel: ett kort besked överst i återkopplingen för vanliga missar, till exempel "Menade du print?" (stora och små bokstäver eller en felstavning), saknat kolon eller semikolon, = i stället för ==, krokiga citattecken och utskrift som bara skiljer i stora bokstäver, mellanslag, skiljetecken eller en rad för mycket. Knappen "Varför blev det fel? Fråga Milo" öppnar Milo med frågan ifylld och uppgiften bifogad.
- [x] Spårfärger: Python blå, C# grön, HTML/CSS orange, Git rödorange (GitHubs språkfärger). Används mer i fas 11.

### Fas 11: Den stora utseendelyftet (steg 3)
- [x] Designsystem (`src/styles/system.css`): rundat rubriktypsnitt (Nunito, ligger i appen), typskala, avstånd, mjukare skuggor, större rundning, "tryckbara" knappar med kant som trycks ner, och tydliga lägen: låst, öppen, nästa, klar och guld. Den dolda sidan `#/stil` visar alla delar. Minecraft är samma system med kantiga block och egna färger.
- [x] Mörkt läge för Klassisk: följer enheten från början, och går att välja Ljust, Mörkt eller Som enheten under Inställningar. Sätts före första ritningen så att sidan inte blinkar.
- [x] Lärstigen som spelbräde överst på Lär dig: kapitlet du är i med en rund nod per lektion i sicksack, ett märke per kapitel med spårets färg och nummer, en framstegsrad, guld och krona när kapitlet är klart, och Milo som vinkar vid nästa nod med en Starta-bubbla (sover efter en vecka utan övning). Alla kapitel finns kvar under, och klara kapitel blir guld.
- [x] Toppfält på alla sidor: svit 🔥, dagsmålsring (minuter i dag av målet) och XP. På mobilen i den övre raden, på datorn uppe till höger. Göms i lektionernas fokusläge.
- [x] Färg och märke per spår (Py, C#, </>, git) i spårvalet, på brädet, i lektionens framstegsrad och på designsystemsidan. Lila är märkesfärgen.
- [x] Milo i sex lägen i SVG och CSS: vinkar, funderar, nickar, firar, "det är okej" och sover. Han funderar i svarspanelen, nickar vid rätt, tröstar vid fel och firar på slutskärmen. Karaktärsbibel för tonen i `docs/milo.md`.
- [x] Levande startsida: "Prova direkt, här" med demons första fråga direkt på första skärmen (Milo firar eller tröstar), och små animerade bilder i "Så fungerar det".
- [x] Tillgänglighet: ett nytt webbläsartest kör axe (WCAG 2.2 AA) på tio sidor i ljust och mörkt läge och stoppar vid allvarliga fel. Rättat: kontrast för spårmärken och Fara-knappen i mörkt läge, kodexempel i ordlistan som gick att scrolla men inte nå med tangentbordet, och ett felaktigt aria-pressed på kodfältet i Kodlabbet (som också kunde byta språk vid klick i koden). Rätt och fel visas alltid med symbol och text, inte bara färg, och minskad rörelse respekteras överallt.

### Fas 12: Plan och dag 2 (steg 4)
- [x] Snällare svit: en dag räknas när en lektion blir klar eller dagens repetition eller utmaning görs (dagsmålet i minuter är en egen bonus). Två missade dagar per vecka fryses automatiskt, och varje dag med repetition ger en extra frysning (högst två sparade, går aldrig ut). Rekordet sparas och visas.
- [x] Milstolpar vid 3, 7, 14, 30, 50 och 100 dagar i rad, på slutskärmen och efter repetitionen. Min utveckling visar nästa milstolpe.
- [x] Demon finns i Python, webb och C#. Man väljer först, och det man gör följer med in i spårets första lektioner. Demons spår blir förvalt.
- [x] Kom igång (`#/start`) efter demon: tre frågor som går att hoppa över (vad vill du göra, har du kodat förut, minuter per dag), sedan Din plan med spår, dagsmål, vad som händer första veckan och nivåtestet för den som kodat förut. Ny elev ser en länk till planen på lärstigen, och planen kan göras om från Inställningar.
- [x] Välkommen tillbaka efter en vecka eller mer: ett kort överst med repetition först (eller en kort lektion), utan skuld.
- [x] Påminnelse i kalendern: erbjuds en gång efter den första klara lektionen (morgon, eftermiddag eller kväll), och finns under Inställningar. Det är en vanlig kalenderfil (.ics) som laddas ner. Inget skickas till oss. Riktiga notiser från webbläsaren kräver en server och görs inte.
- [x] Din vecka: lektioner, aktiva minuter och dagar med övning, jämfört med förra veckan. På Min utveckling, och på lärstigen på måndagar.
- [x] Nyfikenhetskrokar: slutskärmen säger vad nästa lektion låter dig göra, för de första lektionerna i varje spår (`src/content/hooks.js`).

### Fas 13: Mer och bättre övning (steg 5)
- [x] Kontroller i bygget: GitHub kör `npm test` före varje publicering, och testerna kör varje facit, lucka, pussel och förutsägelse mot kodmotorn. Nytt: varje "Hitta raden" kontrolleras (koden är fel, och den lagade raden ger rätt), varje "Spåra"-tabell räknas fram genom att köra koden, och i "Granska koden" får bara rätt test avslöja felet.
- [x] Två nya övningstyper: **Hitta raden** (peka ut raden med felet) och **Spåra** (fyll i variablernas värden efter varje varv). Hitta raden skapas också automatiskt före varje felsökning där felet sitter på en rad, så eleven först hittar och sedan lagar.
- [x] 50 nya övningar i Python och C# (`*-practice.js`): Hitta raden, Spåra, Laga och **Granska koden** (Milo har skrivit kod med ett fel, vilket test avslöjar det?). Plus 17 automatiska Hitta raden, alltså 67 nya. Totalt 1276 övningar.
- [x] **Öva** i menyn: Mina fel (rätt svar tar bort frågan), Blandat (8 frågor från olika lektioner), Kapitelkoll per kapitel (hälften från tidigare kapitel, inget betyg) och **Mästarutmaning** när kapitlet är klart (5 svårare uppgifter, alla rätt ger en krona 👑, ingen XP).
- [x] Dagens repetition blandar begreppen så att samma spår och kapitel inte kommer i följd.
- [x] **Fusklapp** per kapitel (`#/fusklapp/<kapitel>`): det viktigaste och exemplet från varje lektion, går att skriva ut. Länk i lektionen och i kapitlet.
- [x] Prova själv i fler kapitel (Python och C# kapitel 4–5, webb kapitel 3).
- [x] Kortare Läs: två stycken syns, resten under "Läs mer". Hela texten finns kvar bredvid övningarna.
- [x] "Varför stämmer det?" efter rätt svar i snabba frågor: tänk själv först, öppna sedan förklaringen.
- [x] Hoppa hit: en låst lektion går att öppna ändå, med en rekommendation om vad man bör göra först.
- [x] Kapitlets uppdrag: en röd tråd per kapitel (Milos bambubutik, ett eget spel, en egen sida) överst på lärstigen.
- [ ] Senare: ännu fler felsökningsövningar (målet var cirka 200; nu finns 100 Hitta raden och Laga) och Spåra för webb.

### Fas 14: En motor som gör att Kodstig kan växa (steg 6)
- [x] **Begreppstaggar** på alla övningar (`src/content/concepts.js`, 35 begrepp i Python, C# och webb), framräknade ur koden. Testerna kontrollerar att varje lektion har begrepp och att förkunskaperna kommer före (till exempel jämförelser före if).
- [x] **Minneskurva per begrepp** (`src/state/memory.js`): p = 2^(−dagar/h), rätt dubblar h, fel halverar den. Varje första försök i lektioner, repetition och Öva räknas. Dagens repetition väljer övningen vars begrepp är närmast att glömmas, och fyller på passet med lektioner vars begrepp håller på att glömmas. Synkas mellan enheter.
- [x] **Varianter i repetitionen** (`src/engine/variants.js`): Spåra och förutsägelser byter tal, och facit och felalternativ (typiska missförstånd) räknas fram av kodmotorn. 16 övningar har varianter, och testerna kör varje kombination.
- [x] **Lagom svårt:** en enkel Elo-skattning per spår. Blandat väljer övningar strax över din nivå, och Min utveckling visar vilket kapitel som är lagom svårt just nu.
- [x] **Innehållsrecept** (`docs/innehallsrecept.md`): lärandemål, aha-ögonblick och missuppfattningar först, sedan övningar i ett format som testerna kontrollerar.
- [x] **Milo frågar tillbaka först** ("Vad tror du att rad 2 gör?") när eleven frågar om en övning första gången, och ger ledtråden först efter det. Facit sparas aldrig i samtalet.
- [x] **Kunskapskarta** på Min utveckling: varje begrepp som Sitter, På väg, Repetera eller Inte än.
- [ ] Senare: adaptivt nivåtest som letar efter luckan med nivåskattningen, och varianter för fler övningstyper.

### Fas 15: Visa vad du kan och nå ut (steg 7)
- [x] **Begreppssidor:** en vanlig HTML-sida per ord i ordlistan (`begrepp/`), med förklaring, exempel och vilken lektion som lär ut det. Byggs av `scripts/static-pages.mjs` efter `vite build`, utan skript och utan något som hämtas utifrån.
- [x] **Vad du lär dig** (`innehall.html`): alla spår, kapitel och lektioner, och ärligt vad Kodstig inte lär ut än.
- [x] **Om Kodstig** (`om.html`), **llms.txt**, **robots.txt** och **sitemap.xml**. Länkar till sidorna finns på första sidan och i Ordlistan.
- [x] **Mina projekt** på Min utveckling: koden från avklarade miniprojekt, att visa och köra, dela med länk (koden ligger i länken) eller ladda ner. Inget nytt sparas, koden finns redan i lektionens svar.
- [x] **Diplom** som PNG när grundkursen (eller hela spåret) är klar. Ritas på enheten, namnet sparas inte.
- [x] **Märken** (13 st) ersätter milstolparna: saker man har gjort, aldrig något man har missat.
- [x] **Ditt år i kod:** lektioner, dagar, miniprojekt och minuter för året, och en bild att spara.
- [x] Service workern sparar de statiska sidorna under egen adress, så att de aldrig ersätter appen offline.
- [ ] Senare (zira har sagt senare): föräldra- och lärarsidor, och samarbeten med skolor och kreatörer.

### Fas 16: SQL och Så fungerar AI (steg 8, sist)
- [x] **SQL-spåret** (`src/content/sql-chapters.js`): 4 kapitel och 20 lektioner. Hämta och filtrera, räkna och gruppera, flera tabeller (JOIN), ändra data. Fyra miniprojekt.
- [x] **Riktig SQLite i webbläsaren** (sql.js, WebAssembly, i en egen worker). Laddas bara när SQL-spåret används, sparas för offline, och varje körning får en ny databas, så inget kan gå sönder.
- [x] **Ny övningstyp `sql`:** skriv en fråga, kör den och se resultatet som tabell. Rättas mot facit: kolumnnamn spelar ingen roll, ordningen bara om facit sorterar. SQLite-felen förklaras på svenska.
- [x] **Så fungerar AI** (`src/content/ai.js`): 6 lektioner utan kod. Mönster i exempel, gissa nästa ord, träning och parametrar, när AI har fel, Milo på din egen dator och att använda AI klokt.
- [x] Testerna kör varje SQL-lösning, lucka, pussel och exempel i riktig SQLite.
- [ ] Senare: SQL i Kodlabbet och delningslänkar för SQL.

**Masterplanen (fas 9–16) är klar** 20 december 2026.

## Masterplan V3: fas 17 (från 20 december 2026)
zira lät ChatGPT granska masterplanen (60 förslag, 110 källor, en testfallsfil). Granskningen, motsägelserna och den nya planen finns i `docs/masterplan-v3.md`. Den viktigaste ändringen: mindre fokus på räknare, mer på att eleven själv hittar felet, förstår det och kan komma tillbaka efter en paus.

### Fas 17: Från första felet till egen kod
- [x] **Rättning av villkor** (`src/engine/rule.js`): elevens villkor körs i Kodstigs egen Python-tolk för varje heltal i uppgiftens intervall. Alla rätta sätt godkänns (`antal > 2` är samma sak som `antal >= 3`), och varje fel visas med ett motexempel. Testfallsfilen från granskningen ligger i `src/content/rule-tasks.json` och körs vid varje bygge: alla 42 exempel ger rätt svar.
- [x] **Uppdrag** (`#/uppdrag/<id>`): Laga porten, Hissens regel, Ryms gruppen?, Matchrapporten, Varningslampan, Ingen vinnare och Biljettkontrollen. Välj själv ett värde att prova, följ jämförelsen (`3 > 3` blir `False`), laga, se skillnaden före och efter, gör en egen version, ta med koden som en Python-fil med tester. Öppnas direkt från första sidan utan konto. Spela om från Öva.
- [x] **Belägg i stället för bara poäng:** "Du hittade själv värdet som avslöjade felet", "Du löste det med ett exempel", "Du skrev hela villkoret själv", "Du löste det igen en annan dag".
- [x] **Fortsätt där du var:** nästa steg sparas som en mening ("Vid 5 personer säger koden för många, men målet är får plats.") och visas överst på lärstigen, både för uppdrag och lektioner. Välkommen tillbaka börjar med nästa steg, repetitionen är ett val.
- [x] **Jag vill ha hjälp** i lektionerna: eleven väljer vilken hjälp som passar (var börjar jag, vad händer, hur skrivs det, mitt svar ser rätt ut, lösningsförslag, ont om tid). Slutskärmen säger ärligt om hjälp användes.
- [x] **Jag tror att mitt svar fungerar:** visar vilket test som skiljer sig och låter eleven kopiera en anonym rapport. Inget skickas.
- [x] **Ta med dina framsteg:** ladda ner en kopia och läs in den i en annan webbläsare (Inställningar). Inläsningen lägger ihop, skriver aldrig över, och en trasig fil ändrar ingenting.
- [x] **Ärligt sparande:** "Sparat på den här enheten" visas först när det är sparat. Går det inte att spara sägs det, med en väg att spara en kopia.
- [x] **Ärligare löften:** "Gratis" i stället för "Gratis för alltid". Milo "ger ledtrådar en i taget", inte "aldrig svaret". Milo sover inte efter en paus. Frysningar beskrivs utan räknare. Toppfältet går att stänga av.
- [x] **Ljud av från början** för nya besökare (zira, 20 december 2026).
- [x] **Milo** ger ledtråden direkt när man ber om en, i stället för att alltid fråga tillbaka först.
- [x] **Python-tolken:** `assert` finns, och `len` och index räknar tecken (`len('🌱')` är 1). ChatGPT:s tolv referensprogram från CPython ligger som test.
- [x] Samma uppdragsmönster i C# (4), webbspåret med JavaScript (4) och Git med .gitignore (4). Klart 2026-12-20.
- [ ] Senare: Tänd hamnen (`range`), kunskapskartan med datum, lärarhandledning för Porten (när zira vill), tillfälligt pass för delade datorer.

## Beslut för zira
- [x] Målgrupp (11): **alla åldrar** (zira, 20 oktober 2026). Det betyder: enkelt språk som fungerar för både tonåringar och vuxna, projekt som lockar båda (spel och praktiska verktyg), och teman som Minecraft som ett val, inte appens grundidentitet. Allt som rör konton och delning ska fungera för elever under 13 år (GDPR), till exempel utan krav på att visa namn eller e-post för andra.
- [x] Standardtema: **Klassisk** för nya besökare (zira, 21 oktober 2026). Minecraft finns kvar som val i sidomenyn och under Inställningar, och den som redan valt ett tema behåller det.
- [x] Anonym statistik (14): **nej, inte nu** (zira, 21 oktober 2026).
- [x] Masterplanens frågor (zira, 19 december 2026, "kör på rekommendationerna"): steg 1 och 2 först, sedan utseendelyftet, sedan resten i ordning. Ljud på för nya besökare, lågt, med tydlig av/på-knapp (ändrat 20 december 2026: ljud av från början). SQL-spår ja, men sist. Ingen Pyodide nu. Inget eget domännamn nu. Sidor för föräldrar och lärare senare. Påminnelser avstängda från början och erbjuds först efter första klara lektionen.

## Behålls hela tiden
Inga hjärtan eller energi, ingen betalvägg, inga globala topplistor, lokalt först utan spårning, svenska felmeddelanden och testrättning med gränsfall.

## Arbetssätt
En fas i taget. Efter varje fas: alla tester gröna, publicerat på sidan, sparat framsteg kvar och en kort rapport till zira.

---

## Avstämning 20 oktober 2026

Läget efter läroplansutbyggnaden samma dag (commit 1af57c5): 130 lektioner, 723 övningar, 17 miniprojekt, 12 nivåer. Uppmätt ur koden.

### Kritikpunkterna

| # | Kritik | Läge nu |
| --- | --- | --- |
| 1 | Innehållet tar slut för tidigt | **Till stor del åtgärdat.** Python har nu undantag, klasser, samlingar, algoritmer och slutprojekt. C# har undantag, egna klasser, arv, interface, Dictionary, LINQ och slutprojekt. Kvar: `input()`/`ReadLine`, `import`, filer och JavaScript (fas 4). |
| 2 | För få övningar per begrepp | **Delvis åtgärdat.** 5,6 övningar per lektion (var 3,7). Flerval är 28 % (var 41 %), skriv kod och hitta felet är 45 %. |
| 3 | Ingen repetition som fungerar | **Åtgärdat i fas 2.** Daglig repetitionskö med 1, 3, 7, 14 och 30 dagar. |
| 4 | Svag återkoppling i flerval | **Åtgärdat i fas 1.** Alla 206 flervalsfrågor förklarar varje fel svar, och ett test kräver det för nya frågor. |
| 5 | Ledtrådstrappan bara i Kodlabbet | **Åtgärdat i fas 1.** Alla lektionsövningar har trappan, lösningen först efter två försök. |
| 6 | Jobbigt att skriva kod i mobilen | **Åtgärdat.** Rad med kodtecken på pekskärm (fas 1) och ordningspussel som bara kräver tryck (fas 3). |
| 7 | Ingen väg ut ur appen | **Åtgärdat i fas 4.** Ladda ner koden, guide för egen dator, Git och terminalen. |
| 8 | Egna tolkar kan lära ut fel saker | **Delvis.** Tolkarna klarar mycket mer nu och skillnaderna står i Kodlabbet och README. Byte till Pyodide är inte planerat. |
| 9 | Milo når få och är osäker | **Delvis åtgärdat i fas 5.** Milo ser uppgiften, facit och testresultatet och ger träffsäkrare ledtrådar. Kräver fortfarande WebGPU. |
| 10 | Strikt linjär stig utan nivåtest | **Åtgärdat i fas 3.** Nivåtest per spår och "Testa ut" per låst kapitel. |
| 11 | Mycket korta lektionstexter | **Delvis.** Snitt 361 tecken (var 221), fortsättningskapitlen har längre texter. Stegrubriker kvar (fas 1). |
| 12 | Ingen social del | **Delvis åtgärdat i fas 5.** Dela kod med länk, utan konton eller topplistor. |
| 13 | Profilen spretar | **Beslutat:** alla åldrar (se Beslut). |
| 14 | Ingen mätning av var elever fastnar | Kvar, bara om zira säger ja (fas 5). |

### Förslagen

| # | Förslag | Läge nu |
| --- | --- | --- |
| 1 | Daglig repetitionskö | **Gjort** (fas 2) |
| 2 | Ledtrådstrappan i alla övningar | **Gjort** (fas 1) |
| 3 | Ordningspussel | **Gjort** (fas 3) |
| 4 | Symbolrad på mobil | **Gjort** (fas 1) |
| 5 | Förklaring per fel svar | **Gjort** (fas 1) |
| 6 | Fler övningar och en trappa per lektion | **Gjort** (158 extraövningar i grundlektionerna, trappan förutsäg, pussel, lucka, kod i fas 3) |
| 7 | Fler kapitel för egna program | **Gjort** (klasser och undantag, sedan inläsning, slump, moduler och lite JavaScript i fas 4). Filer finns inte, eftersom allt körs i webbläsaren. |
| 8 | Milo får facit och testresultat | **Gjort** (fas 5) |
| 9 | Ta med dig koden | **Gjort** (fas 4) |
| 10 | Nivåtest och testa ut | **Gjort** (fas 3) |
| 11 | Bestäm målgrupp | **Beslutat:** alla åldrar |
| 12 | Förlåtande svit med frysningar | **Gjort** (fas 2) |
| 13 | Dela projekt med länk | **Gjort** (fas 5) |
| 14 | Anonym statistik | **Beslutat:** nej, inte nu |
| 15 | Stegvis körning | **Gjort** (fas 3) |
| 16 | Stegetiketter i exemplen | **Gjort** (fas 1) |

## Blockvärld (20 december 2026)

- [x] Minecraft-temat är omgjort till ett eget, originellt pixeltema, **Blockvärld**: egenritade texturer i kod, värld med fyra dygnslägen, Milo i pixelform, block som noder och knappar, blockregn vid firande. Inga texturer, figurer, typsnitt, ljud eller namn från Minecraft. Temaval och framsteg är oförändrade, Klassisk är fortfarande standard.

## Fler märken (21 december 2026)

- [x] zira bad om fler märken att samla. Märkena gick från 13 till **45**, i sju grupper: lektioner och nivåer, miniprojekt, språk och spår, vanor, repetition och minne, utmaningar och uppdrag, och tre **hemliga märken** som bara visar en ledtråd tills de är upplåsta.
- [x] Låsta märken med räknare visar hur långt man har kommit ("4 av 10"), och "Snart upplåsta" visar de tre närmaste.
- [x] Ett nytt märke visas en gång: på lektionens slutskärm, annars som en notis. Upplåsta märken sparas i profilen med datum (fältet `badges`), följer med mellan enheter och kan aldrig förloras. Gamla profiler får sina redan förtjänade märken tyst, utan en hög notiser.
- [x] Samma regler som förut: märken är saker man har gjort, aldrig något man har missat. Ingen tidsgräns, inga säsongsmärken och ingen jämförelse med andra.

## Vilja fortsätta (25 december 2026)

zira bad om en genomgång av hela appen med målet att den ska vara så lätt och rolig att man bara vill fortsätta. Appen användes som tre personer (en 12-åring som aldrig kodat, en stressad vuxen med fem minuter och någon som kommer tillbaka efter en veckas paus), på mobil och dator, i båda temana och i mörkt läge. Det mesta från expertgranskningen var redan lagat. De tio viktigaste sakerna som fanns kvar:

- [x] **Lektionen på mobil får hela skärmen.** Appens rubrikrad göms under lektionen. Krysset i lektionsraden leder tillbaka.
- [x] **Svarsraden längst ner säger inte samma sak två gånger.** På smal skärm visar den bara en ikon och knapparna, eftersom beskedet redan står ovanför. Inget radbryts längre till tre rader.
- [x] **Förklaringen efter rätt svar syns direkt.** "Säg det med egna ord först" kommer en gång per lektion, sedan står förklaringen ("Därför: …") utan ett extra tryck.
- [x] **Felmarkeringen i kodfältet hamnar på rätt rad.** På mobil hamnade den en rad för lågt när symbolraden försvann (bugg).
- [x] **Nästa lektion först på lärstigen på mobil.** Man ser Fortsätt direkt, i stället för att rulla förbi lektionerna som redan är klara. Uppdraget ligger nu bland de andra korten.
- [x] **Slutskärmen har ett enda nästa steg.** Ett kort med nästa lektions namn, hur lång tid den tar och vad man får göra, och en stor knapp Fortsätt. "Klar för nu, till lärstigen" ligger lugnt under.
- [x] **Ordningspusslet på mobil är kompaktare.** Varje kodrad tar en rad i stället för två.
- [x] **Börja öva syns alltid på mobil.** Knappen ligger kvar längst ner medan man läser.
- [x] **Pixelvärlden är märkt som bonus.** Den såg ut som nästa kapitel mitt bland de låsta.
- [x] **Dagsmålet visar siffror på mobil** ("3/10"), så att ringen i rubrikraden förklarar sig själv.

Kvar till senare: lektionerna längre in är 14–16 minuter, vilket är långt för den som bara har fem minuter. Det kräver att innehållet delas upp, och bör vänta på pilottestet.
