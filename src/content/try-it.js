// "Prova själv": små experiment med lektionens exempel. Eleven ändrar exemplet,
// kör igen och ser vad som händer. Tanken kommer från futurecoder: fråga dig själv
// "vad händer om ...?" och svara genom att prova. Inget kan gå sönder.
// Nyckel: lektionens id. Lektioner utan förslag får en allmän uppmaning.
export default {
  // Python, kapitel 1–3
  'py-print': [
    'Byt ut texten i första raden mot ditt eget namn och kör igen.',
    'Ta bort ett av citattecknen runt `"Hej, kodare!"` och kör. Läs felmeddelandet: vilken rad pekar det på?',
    'Skriv `print(4 + 2)` och sedan `print("4 + 2")`. Varför blir det olika?',
  ],
  'py-var': [
    'Byt `steg = 1` mot `steg = 10`. Gissa vad som skrivs ut innan du kör.',
    'Lägg till `steg = steg * 3` och en till `print(steg)` sist. Vad blir det?',
    'Skriv `print(Steg)` med stort S. Python skiljer på stora och små bokstäver, så vad tror du händer?',
  ],
  'py-math': [
    'Byt `7` mot `8` i alla rader. Vilka svar ändras, och varför blir `8 / 2` ändå ett decimaltal?',
    'Prova `print(2 + 3 * 4)` och `print((2 + 3) * 4)`. Vad gör parenteserna?',
  ],
  'py-text': [
    'Byt namnet och året mot någon du känner till.',
    'Prova `print("År: " + år)` utan f-sträng. Läs felet. Hur löser f-strängen det?',
    'Ta bort `f` framför citattecknet i sista raden och kör. Vad skrivs ut nu?',
  ],
  'py-bool': [
    'Ändra `ålder` till 13. Blir `ålder >= 13` fortfarande `True`? Prova också `ålder > 13`.',
    'Prova `print("kod" == "kod")` och `print("Kod" == "kod")`.',
  ],
  'py-if': [
    'Prova poängen 90, 89, 50 och 49. Vilket meddelande får du för varje? Gissa först.',
    'Byt plats på `if` och `elif` så att `poäng >= 50` testas först. Vad händer med 95 poäng nu?',
  ],
  'py-while': [
    'Ändra `i <= 3` till `i < 3`. Hur många rader blir det nu?',
    'Kör med **Kör steg för steg** och titta på hur `i` ändras för varje varv.',
    'Vad tror du händer om du tar bort raden `i += 1`? Kodstig stoppar programmet efter några sekunder, så du kan prova.',
  ],
  'py-for': [
    'Ändra `range(3)` till `range(5)` och sedan till `range(1, 4)`. Vilka tal får du?',
    'Prova `range(10, 0, -2)`. Vad betyder det sista talet?',
  ],
  'py-list': [
    'Lägg till en egen frukt i listan och kör igen. Vad händer med `len(frukter)`?',
    'Prova `print(frukter[1])` och `print(frukter[10])`. Läs felet för det andra.',
  ],
  'py-listloop': [
    'Lägg till fler tal i listan. Stämmer summan fortfarande?',
    'Kör med **Kör steg för steg** och följ hur `t` och `summa` ändras varje varv.',
    'Flytta `print(summa)` in i loopen (med indrag). Vad skrivs ut nu, och varför?',
  ],
  'py-strmeth': [
    'Prova `rent.lower()` och `rent.replace("stig", "väg")`.',
    'Ändra `"a b c".split()` till `"a,b,c".split(",")`.',
  ],
  'py-convert': [
    'Prova `int("tre")`. Vilken sorts fel får du?',
    'Ta bort `str(...)` runt `tal` i raden med "Svar: ". Vad säger felmeddelandet?',
  ],

  // C#, kapitel 1–3
  'cs-hello': [
    'Byt texten i första raden mot ditt eget namn och kör igen.',
    'Ta bort semikolonet i slutet av en rad och kör. Läs felmeddelandet: vilken rad pekar det på?',
    'Prova `Console.WriteLine(4 + 2);` och `Console.WriteLine("4 + 2");`. Varför blir det olika?',
  ],
  'cs-int': [
    'Byt `steg = 5;` mot `steg = steg + 10;`. Gissa först vad som skrivs ut.',
    'Prova `steg = "fem";`. Läs felet. Varför går det inte i C#?',
  ],
  'cs-math': [
    'Byt `a` till 8. Varför blir `a / b` ett heltal?',
    'Ändra `int b = 2;` till `double b = 2;`. Vad händer med divisionen nu?',
  ],
  'cs-string': [
    'Byt namnet och året mot någon du känner till.',
    'Ta bort `$` framför citattecknet i sista raden. Vad skrivs ut nu?',
  ],
  'cs-bool': [
    'Ändra `ålder` till 12 och sedan till 13. När blir `tonåring` sant?',
    'Prova `Console.WriteLine(ålder != 20);`.',
  ],
  'cs-if': [
    'Ändra `temp` till 20. Skrivs "Varmt ute!" ut? Prova sedan `temp >= 20`.',
    'Kör med **Kör steg för steg** och se vilka rader som hoppas över när villkoret är falskt.',
  ],
  'cs-else': [
    'Prova poängen 90, 89, 50 och 49. Gissa först vad som skrivs ut för varje.',
    'Byt ordning så att `poäng >= 50` testas först. Vad händer med 95 poäng nu?',
  ],
  'cs-while': [
    'Ändra `i <= 3` till `i < 3`. Hur många rader blir det?',
    'Kör med **Kör steg för steg** och följ hur `i` växer.',
  ],
  'cs-for': [
    'Ändra `i < 3` till `i < 5`, och sedan `i++` till `i += 2`.',
    'Låt loopen räkna nedåt: `for (int i = 3; i > 0; i--)`.',
  ],
  'cs-double': [
    'Ta bort `(double)` i sista raden. Varför blir svaret 3 i stället för 3,5?',
    'Ändra `pris` till `19.5`. Gissa först vad `pris * antal` blir, och kör sedan.',
  ],
  'cs-array': [
    'Prova `frukter[3]`. Läs felet: varför finns inget element på plats 3?',
    'Lägg till en fjärde frukt i listan. Vad blir `frukter.Length` nu?',
  ],
  'cs-foreach': [
    'Lägg till fler tal i arrayen. Stämmer summan fortfarande?',
    'Kör med **Kör steg för steg** och följ hur `t` och `summa` ändras.',
  ],
  'cs-strmethods': [
    'Prova `rent.ToLower()` och `rent.Replace("stig", "väg")`.',
    'Ta bort `.Trim()`. Vad händer med `Length`?',
  ],

  // HTML och CSS, kapitel 1–2
  'web-headings': [
    'Byt `<h2>` mot `<h3>` (både start och slut). Vad händer med storleken?',
    'Skriv ett eget stycke om dig själv med `<p>`.',
  ],
  'web-links': [
    'Byt adressen mot en annan sida du gillar, och ändra länktexten.',
    'Ta bort `href="..."`. Ser det fortfarande ut som en länk?',
  ],
  'web-lists': [
    'Lägg till en sak i packlistan.',
    'Byt `<ul>` mot `<ol>` i den första listan. Vad ändras?',
  ],
  'web-images': [
    'Byt `/200/150` mot `/300/200` i adressen. Vad händer med bilden?',
    'Skriv fel i adressen så att bilden inte kan laddas. Då syns alt-texten i stället.',
  ],
  'web-css': [
    'Byt `purple` mot `teal` eller `tomato`.',
    'Ändra `18px` till `28px`. Vilken text blir större?',
  ],
  'web-colors': [
    'Prova en egen färgkod, till exempel `#ffd166`, som bakgrund.',
    'Byt rubrikens färg till `rgb(200, 0, 0)`. Det är ett annat sätt att skriva en färg.',
  ],
  'web-classes': [
    'Ge det första stycket också `class="viktig"`.',
    'Lägg till `font-size: 24px;` i regeln för `.viktig`.',
  ],
  'web-spacing': [
    'Ändra `padding` till `40px`. Vad händer inne i rutan?',
    'Ändra `margin` till `0`. Vad händer mellan rutorna?',
  ],
};
