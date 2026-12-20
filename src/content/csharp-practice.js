// Fas 13: mer felsökning och spårning i C#. Samma format som python-practice.js.
// //> markerar raden där värdena läses av i en spåra-övning.
export default {
  'cs-math': [
    { type: 'findline', prompt: 'Medelvärdet av 4 och 8 är 6. Programmet ska skriva ut `6`, men skriver `8`. Vilken rad har felet?', code: 'int a = 4;\nint b = 8;\nint medel = a + b / 2;\nConsole.WriteLine(medel);', line: 3, fix: 'int medel = (a + b) / 2;', output: '6',
      explain: 'Division räknas före addition, så det blev 4 + 4. Parenteser gör att summan räknas först.', hint: 'I vilken ordning räknar C# + och /?' },
    { type: 'choice', out: true, prompt: 'Vad skriver programmet ut?', code: 'int a = 7;\nint b = 2;\nConsole.WriteLine(a / b);', options: ['3', '3.5', '1'], answer: 0,
      vary: [{ find: '7', options: ['7', '9', '11'] }], mutants: [['a / b', '(double)a / b'], ['a / b', 'a % b'], ['a / b', 'a * b']],
      why: { 1: 'a och b är int. Division mellan två int ger ett heltal, och decimalerna försvinner.', 2: '1 är resten, och den får man med %, inte med /.' },
      explain: '7 / 2 med två heltal blir 3. Decimalerna kapas bort.' },
  ],
  'cs-string': [
    { type: 'findline', prompt: 'Programmet ska skriva ut `Hej Sam!`, men skriver `Hej namn!`. Vilken rad har felet?', code: 'string namn = "Sam";\nConsole.WriteLine("Hej namn!");', line: 2, fix: 'Console.WriteLine("Hej " + namn + "!");', output: 'Hej Sam!',
      explain: 'Inuti citattecken är namn bara text. Variabeln måste stå utanför och sättas ihop med +.', hint: 'Var ska värdet i variabeln namn hamna?' },
  ],
  'cs-bool': [
    { type: 'findline', prompt: '7 är ett udda tal, så programmet ska skriva ut `True`. Det skriver `False`. Vilken rad har felet?', code: 'int tal = 7;\nbool udda = tal % 2 == 0;\nConsole.WriteLine(udda);', line: 2, fix: 'bool udda = tal % 2 == 1;', output: 'True',
      explain: 'tal % 2 är resten vid delning med 2. Udda tal har resten 1.', hint: 'Vilken rest får ett udda tal när man delar med 2?' },
  ],
  'cs-if': [
    { type: 'findline', prompt: 'Den som är 15 år eller äldre får se filmen. För `ålder = 15` ska programmet skriva `Välkommen`. Vilken rad har felet?', code: 'int ålder = 15;\nif (ålder > 15)\n{\n    Console.WriteLine("Välkommen");\n}\nelse\n{\n    Console.WriteLine("Tyvärr");\n}', line: 2, fix: 'if (ålder >= 15)', output: 'Välkommen',
      explain: '> betyder större än, så 15 räknas inte. >= betyder större än eller lika med.', hint: 'Är 15 större än 15?' },
  ],
  'cs-while': [
    { type: 'trace', prompt: 'Spåra loopen. Vilket värde har `n` efter varje varv?', code: 'int n = 1;\nwhile (n < 20)\n{\n    n = n * 2; //>\n}', vary: [{ find: '20', options: ['20', '40', '100'] }], vars: ['n'], rows: [['2'], ['4'], ['8'], ['16'], ['32']],
      explain: 'Villkoret kontrolleras före varje varv. När n är 16 är det fortfarande mindre än 20, så ett varv till körs.', hint: 'Kontrollera n < 20 före varje varv.' },
    { type: 'findline', prompt: 'Programmet ska räkna ner `3`, `2`, `1` och sedan skriva `Kör!`. Det skriver också ut en nolla. Vilken rad har felet?', code: 'int i = 3;\nwhile (i >= 0)\n{\n    Console.WriteLine(i);\n    i--;\n}\nConsole.WriteLine("Kör!");', line: 2, fix: 'while (i > 0)', output: '3\n2\n1\nKör!',
      explain: 'Med >= körs loopen en gång till när i är 0. Med > stannar den efter 1.', hint: 'Vad händer när i har blivit 0?' },
  ],
  'cs-for': [
    { type: 'trace', prompt: 'Spåra loopen. Vilka värden har `i` och `summa` efter varje varv?', code: 'int summa = 0;\nfor (int i = 1; i < 5; i++)\n{\n    summa = summa + i; //>\n}', vary: [{ find: '5', options: ['5', '4', '6'] }], vars: ['i', 'summa'], rows: [['1', '1'], ['2', '3'], ['3', '6'], ['4', '10']],
      explain: 'Loopen körs så länge i < 5, alltså för 1, 2, 3 och 4. summa växer med i varje varv.' },
    { type: 'findline', prompt: 'Programmet ska skriva ut talen `1` till `5`, men skriver `0` till `4`. Vilken rad har felet?', code: 'for (int i = 0; i < 5; i++)\n{\n    Console.WriteLine(i);\n}', line: 1, fix: 'for (int i = 1; i <= 5; i++)', output: '1\n2\n3\n4\n5',
      explain: 'Loopen börjar där i sätts och fortsätter så länge villkoret gäller. Börja på 1 och ta med 5.', hint: 'Vilket värde börjar i på?' },
    { type: 'debug', prompt: 'Programmet ska skriva ut 3-gångertabellen (3, 6, 9 och så vidare upp till 30), men skriver bara ut `30`. Laga det.', starter: 'int svar = 0;\nfor (int i = 1; i <= 10; i++)\n{\n    svar = 3 * i;\n}\nConsole.WriteLine(svar);', output: '3\n6\n9\n12\n15\n18\n21\n24\n27\n30',
      solution: 'int svar = 0;\nfor (int i = 1; i <= 10; i++)\n{\n    svar = 3 * i;\n    Console.WriteLine(svar);\n}',
      explain: 'Utskriften låg efter loopens }, så den kördes en gång. Inuti klamrarna körs den varje varv.', hint: 'Ligger WriteLine innanför eller utanför loopens klamrar?' },
    { type: 'choice', out: true, prompt: 'Vad skriver programmet ut?', code: 'int summa = 0;\nfor (int i = 1; i < 4; i++)\n{\n    summa += i;\n}\nConsole.WriteLine(summa);', options: ['6', '10', '3'], answer: 0,
      vary: [{ find: '4', options: ['4', '5', '6'] }], mutants: [['i < (\\d+)', 'i <= $1'], ['summa \\+= i', 'summa = i'], ['summa \\+= i', 'summa += 1']],
      why: { 1: 'i < 4 betyder att 4 inte kommer med.', 2: 'summa samlar ihop alla tal, inte bara det sista.' },
      explain: '1 + 2 + 3 = 6. Loopen körs för i = 1, 2 och 3.' },
  ],
  'cs-double': [
    { type: 'findline', prompt: 'Du hade 7 rätt av 8. Programmet ska skriva ut andelen `0.875`, men skriver `0`. Vilken rad har felet?', code: 'int rätt = 7;\nint frågor = 8;\ndouble andel = rätt / frågor;\nConsole.WriteLine(andel);', line: 3, fix: 'double andel = (double)rätt / frågor;', output: '0.875',
      explain: 'int delat med int ger ett heltal, och 7 / 8 blir 0. Gör om ett av talen till double först.', hint: 'Vilken typ har rätt och frågor?' },
  ],
  'cs-array': [
    { type: 'findline', prompt: 'Programmet ska skriva ut den sista frukten, `päron`, men kraschar. Vilken rad har felet?', code: 'string[] frukter = { "äpple", "banan", "päron" };\nConsole.WriteLine(frukter[3]);', line: 2, fix: 'Console.WriteLine(frukter[2]);', output: 'päron',
      explain: 'Index börjar på 0. En array med tre saker har index 0, 1 och 2.', hint: 'Vilket index har första frukten?' },
  ],
  'cs-foreach': [
    { type: 'trace', prompt: 'Spåra loopen. Vilka värden har `antal` och `summa` efter varje varv?', code: 'int antal = 0;\nint summa = 0;\nforeach (int p in new int[] { 5, 3, 8 })\n{\n    antal++;\n    summa += p; //>\n}', vary: [{ find: '8', options: ['8', '4', '10'] }], vars: ['antal', 'summa'], rows: [['1', '5'], ['2', '8'], ['3', '16']],
      explain: 'antal räknar varven och summa lägger ihop talen. Med båda kan man räkna ut ett medelvärde.' },
  ],
  'cs-strmethods': [
    { type: 'findline', prompt: 'Programmet ska skriva ut `KIM`, men skriver `kim`. Vilken rad har felet?', code: 'string namn = "kim";\nnamn.ToUpper();\nConsole.WriteLine(namn);', line: 2, fix: 'namn = namn.ToUpper();', output: 'KIM',
      explain: 'ToUpper() ändrar inte texten i variabeln. Den ger en ny text, som man måste spara.', hint: 'Vart tar den nya texten från ToUpper() vägen?' },
  ],
  'cs-andor': [
    { type: 'findline', prompt: 'Man får bada om det är varmt och soligt. Här är det varmt men molnigt, så programmet ska skriva `Nej`. Vilken rad har felet?', code: 'bool varmt = true;\nbool soligt = false;\nif (varmt || soligt)\n{\n    Console.WriteLine("Bada!");\n}\nelse\n{\n    Console.WriteLine("Nej");\n}', line: 3, fix: 'if (varmt && soligt)', output: 'Nej',
      explain: '|| räcker med att en sak är sann. && kräver att båda är sanna.', hint: 'Ska det räcka att en av dem är sann?' },
  ],
  'cs-accum': [
    { type: 'findline', prompt: 'Programmet ska räkna hur många tal som är större än 10. Svaret är `2`, men programmet skriver `1`. Vilken rad har felet?', code: 'int[] tal = { 12, 5, 30, 8 };\nint antal = 0;\nforeach (int t in tal)\n{\n    if (t > 10)\n    {\n        antal = 1;\n    }\n}\nConsole.WriteLine(antal);', line: 7, fix: '        antal++;', output: '2',
      explain: 'antal = 1 sätter alltid värdet till 1. För att räkna behöver man öka det som redan finns.', hint: 'Räknar raden uppåt, eller sätter den bara ett värde?' },
    { type: 'trace', prompt: 'Spåra loopen. Vad är `bokstav` och `text` efter varje varv?', code: 'string text = "";\nforeach (char bokstav in "kod")\n{\n    text = bokstav + text; //>\n}', vary: [{ find: 'kod', options: ['kod', 'sol', 'bit'] }], vars: ['bokstav', 'text'], rows: [['k', 'k'], ['o', 'ok'], ['d', 'dok']],
      explain: 'Den nya bokstaven läggs först, så texten blir baklänges.', hint: 'Läggs den nya bokstaven före eller efter det som redan finns?' },
  ],
  'cs-index': [
    { type: 'findline', prompt: 'Programmet ska skriva ut varje bokstav i `hej` på en egen rad, men `h` saknas. Vilken rad har felet?', code: 'string ord = "hej";\nfor (int i = 1; i < ord.Length; i++)\n{\n    Console.WriteLine(ord[i]);\n}', line: 2, fix: 'for (int i = 0; i < ord.Length; i++)', output: 'h\ne\nj',
      explain: 'Första bokstaven har index 0.', hint: 'Vilket index har den första bokstaven?' },
  ],
  'cs-dict': [
    { type: 'findline', prompt: 'Programmet ska skriva ut Annas ålder, `14`, men kraschar. Vilken rad har felet?', code: 'var åldrar = new Dictionary<string, int>();\nåldrar["Anna"] = 14;\nåldrar["Bo"] = 15;\nConsole.WriteLine(åldrar["anna"]);', line: 4, fix: 'Console.WriteLine(åldrar["Anna"]);', output: '14',
      explain: 'Nycklar skiljer på stora och små bokstäver. "anna" och "Anna" är olika nycklar.', hint: 'Jämför nyckeln bokstav för bokstav.' },
  ],
  'cs-search': [
    { type: 'trace', prompt: 'Binärsökning efter talet 5 bland 0 till 7. Vad är `mitt`, `låg` och `hög` efter varje varv?', code: 'int låg = 0;\nint hög = 8;\nint mål = 5;\nint steg = 0;\nwhile (låg < hög)\n{\n    int mitt = (låg + hög) / 2;\n    if (mitt < mål)\n    {\n        låg = mitt + 1;\n    }\n    else\n    {\n        hög = mitt;\n    }\n    steg++; //>\n}', vary: [{ find: '5', options: ['5', '2', '7'] }], vars: ['mitt', 'låg', 'hög'], rows: [['4', '5', '8'], ['6', '5', '6'], ['5', '5', '5']],
      explain: 'Varje varv halverar området som kan innehålla svaret. Efter tre varv är låg och hög lika.', hint: 'Heltalsdivision avrundar nedåt. (5 + 8) / 2 blir 6.' },
  ],
  'cs-return': [
    { type: 'choice', review: true, prompt: '**Granska koden.** Metoden ska ge det största talet i en array. Den har ett fel. Vilket test avslöjar det?', code: 'static int Störst(int[] tal)\n{\n    int bäst = 0;\n    foreach (int t in tal)\n    {\n        if (t > bäst)\n        {\n            bäst = t;\n        }\n    }\n    return bäst;\n}',
      options: ['Störst(new int[] { 3, 8, 2 }) ska ge 8', 'Störst(new int[] { 5 }) ska ge 5', 'Störst(new int[] { -4, -2 }) ska ge -2'], answer: 2,
      checks: [{ call: 'Störst(new int[] { 3, 8, 2 })', expect: '8' }, { call: 'Störst(new int[] { 5 })', expect: '5' }, { call: 'Störst(new int[] { -4, -2 })', expect: '-2' }],
      why: { 0: 'Det testet går igenom. Vad händer om alla tal är mindre än startvärdet 0?', 1: 'Det testet går igenom. Vad händer om alla tal är mindre än startvärdet 0?' },
      explain: 'bäst börjar på 0, så om alla tal är negativa blir svaret 0. Börja med bäst = tal[0]. Negativa tal är ett klassiskt gränsfall.' },
  ],
  'cs-methods': [
    { type: 'choice', review: true, prompt: '**Granska koden.** Metoden ska ge summan av alla tal i en array. Den har ett fel. Vilket test avslöjar det?', code: 'static int Summa(int[] tal)\n{\n    int s = 0;\n    for (int i = 1; i < tal.Length; i++)\n    {\n        s += tal[i];\n    }\n    return s;\n}',
      options: ['Summa(new int[] { 0, 5 }) ska ge 5', 'Summa(new int[] { }) ska ge 0', 'Summa(new int[] { 2, 3 }) ska ge 5'], answer: 2,
      checks: [{ call: 'Summa(new int[] { 0, 5 })', expect: '5' }, { call: 'Summa(new int[] { })', expect: '0' }, { call: 'Summa(new int[] { 2, 3 })', expect: '5' }],
      why: { 0: 'Det testet går igenom av en slump: talet som hoppas över är 0. Välj ett test där det första talet inte är 0.', 1: 'En tom array ger 0, och det blir rätt.' },
      explain: 'Loopen börjar på index 1 och hoppar över det första talet. Ett test där första talet är 0 avslöjar inte det. Bra tester väljer värden som syns.' },
  ],
};
