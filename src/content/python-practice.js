// Fas 13: mer felsökning och spårning i Python. Läggs allra sist i lektionerna,
// så index för äldre övningar ändras inte.
// - findline: peka ut raden med felet. `fix` är den lagade raden och `output` det
//   programmet ska skriva ut; testerna kontrollerar att just den raden är felet.
// - trace: fyll i variablernas värden efter varje varv. #> markerar raden där
//   värdena läses av, och testerna kör koden och jämför med facit.
// - debug: laga programmet (som tidigare felsökningsövningar).
export default {
  'py-math': [
    { type: 'findline', prompt: 'Medelvärdet av 4 och 8 är 6. Programmet ska skriva ut `6.0`, men skriver `8.0`. Vilken rad har felet?', code: 'a = 4\nb = 8\nmedel = a + b / 2\nprint(medel)', line: 3, fix: 'medel = (a + b) / 2', output: '6.0',
      explain: 'Division räknas före addition, så det blev 4 + 4. Parenteser runt a + b gör att summan räknas först.', hint: 'I vilken ordning räknar Python + och /?' },
    { type: 'choice', out: true, prompt: 'Vad skriver programmet ut?', code: 'a = 7\nb = 2\nprint(a // b, a % b)', options: ['3 1', '3.5 1', '3 14'], answer: 0,
      vary: [{ find: '7', options: ['7', '9', '11'] }], mutants: [['a // b', 'a / b'], ['a % b', 'a * b'], ['a // b', 'b // a']],
      why: { 1: '// är heltalsdivision. Den ger bara hela delen, utan decimaler.', 2: '% är resten vid division, inte gånger.' },
      explain: '7 // 2 är 3 (hur många hela tvåor) och 7 % 2 är 1 (resten).' },
  ],
  'py-text': [
    { type: 'findline', prompt: 'Programmet ska skriva ut `Hej Sam!`, men skriver `Hej namn!`. Vilken rad har felet?', code: 'namn = "Sam"\nprint("Hej namn!")', line: 2, fix: 'print(f"Hej {namn}!")', output: 'Hej Sam!',
      explain: 'Inuti citattecken är namn bara text. Med en f-sträng och {namn} hämtas värdet ur variabeln.', hint: 'Var ska värdet i variabeln namn hamna?' },
  ],
  'py-bool': [
    { type: 'findline', prompt: '7 är ett udda tal, så programmet ska skriva ut `True`. Det skriver `False`. Vilken rad har felet?', code: 'tal = 7\nudda = tal % 2 == 0\nprint(udda)', line: 2, fix: 'udda = tal % 2 == 1', output: 'True',
      explain: 'tal % 2 är resten vid delning med 2. Udda tal har resten 1, jämna har resten 0.', hint: 'Vilken rest får ett udda tal när man delar med 2?' },
  ],
  'py-if': [
    { type: 'findline', prompt: 'Den som är 15 år eller äldre får se filmen. För `ålder = 15` ska programmet skriva `Välkommen`. Vilken rad har felet?', code: 'ålder = 15\nif ålder > 15:\n    print("Välkommen")\nelse:\n    print("Tyvärr")', line: 2, fix: 'if ålder >= 15:', output: 'Välkommen',
      explain: '> betyder större än, så 15 räknas inte. >= betyder större än eller lika med.', hint: 'Är 15 större än 15?' },
  ],
  'py-while': [
    { type: 'trace', prompt: 'Spåra loopen. Vilket värde har `n` efter varje varv?', code: 'n = 1\nwhile n < 20:\n    n = n * 2  #>', vary: [{ find: '20', options: ['20', '40', '100'] }], vars: ['n'], rows: [['2'], ['4'], ['8'], ['16'], ['32']],
      explain: 'Villkoret kontrolleras före varje varv. När n är 16 är det fortfarande mindre än 20, så ett varv till körs och n blir 32.', hint: 'Kontrollera villkoret n < 20 före varje varv, inte efter.' },
    { type: 'findline', prompt: 'Programmet ska räkna ner `3`, `2`, `1` och sedan skriva `Kör!`. Det skriver också ut en nolla. Vilken rad har felet?', code: 'i = 3\nwhile i >= 0:\n    print(i)\n    i = i - 1\nprint("Kör!")', line: 2, fix: 'while i > 0:', output: '3\n2\n1\nKör!',
      explain: 'Med >= körs loopen en gång till när i är 0. Med > stannar den efter 1.', hint: 'Vad händer när i har blivit 0?' },
    { type: 'choice', out: true, prompt: 'Vad skriver programmet ut?', code: 'n = 10\nwhile n > 0:\n    n = n - 3\nprint(n)', options: ['-2', '1', '0'], answer: 0,
      vary: [{ find: '10', options: ['10', '11', '14'] }], mutants: [['n > 0', 'n > 3'], ['n = n - 3', 'n = n - 1'], ['print\\(n\\)', 'print(n + 3)']],
      why: { 1: 'När n är 1 är villkoret 1 > 0 fortfarande sant, så ett varv till körs.', 2: 'n minskar med 3 varje varv och hoppar över 0.' },
      explain: 'n blir 7, 4, 1 och sedan -2. Först då är villkoret falskt. print står efter loopen och körs en gång.' },
  ],
  'py-for': [
    { type: 'trace', prompt: 'Spåra loopen. Vilka värden har `i` och `summa` efter varje varv?', code: 'summa = 0\nfor i in range(1, 5):\n    summa = summa + i  #>', vary: [{ find: '5', options: ['5', '4', '6'] }], vars: ['i', 'summa'], rows: [['1', '1'], ['2', '3'], ['3', '6'], ['4', '10']],
      explain: 'range(1, 5) ger 1, 2, 3 och 4, aldrig 5. summa växer med i varje varv.', hint: 'range(1, 5) slutar före 5.' },
    { type: 'findline', prompt: 'Programmet ska skriva ut talen `1` till `5`, men skriver `0` till `4`. Vilken rad har felet?', code: 'for i in range(5):\n    print(i)', line: 1, fix: 'for i in range(1, 6):', output: '1\n2\n3\n4\n5',
      explain: 'range(5) börjar på 0 och slutar före 5. range(1, 6) ger 1 till 5.', hint: 'Var börjar range om man bara ger ett tal?' },
    { type: 'debug', prompt: 'Programmet ska skriva ut 3-gångertabellen (3, 6, 9 och så vidare upp till 30), men skriver bara ut `30`. Laga det.', starter: 'for i in range(1, 11):\n    svar = 3 * i\nprint(svar)', output: '3\n6\n9\n12\n15\n18\n21\n24\n27\n30',
      solution: 'for i in range(1, 11):\n    svar = 3 * i\n    print(svar)',
      explain: 'Utan indragning körs print först efter loopen, en enda gång. Indragen hör den till loopen och körs varje varv.', hint: 'Hör print till loopen eller inte? Titta på indragningen.' },
    { type: 'choice', out: true, prompt: 'Vad skriver programmet ut?', code: 'summa = 0\nfor i in range(1, 4):\n    summa = summa + i\nprint(summa)', options: ['6', '10', '3'], answer: 0,
      vary: [{ find: '4', options: ['4', '5', '6'] }], mutants: [['range\\(1, (\\d+)\\)', 'range(1, $1 + 1)'], ['summa = summa \\+ i', 'summa = i'], ['summa = summa \\+ i', 'summa = summa + 1']],
      why: { 1: 'range(1, 4) slutar före 4, så 4 kommer aldrig med.', 2: 'summa samlar ihop alla tal, inte bara det sista.' },
      explain: '1 + 2 + 3 = 6. range(1, 4) ger 1, 2 och 3.' },
  ],
  'py-list': [
    { type: 'findline', prompt: 'Programmet ska skriva ut den sista frukten, `päron`, men kraschar. Vilken rad har felet?', code: 'frukter = ["äpple", "banan", "päron"]\nprint(frukter[3])', line: 2, fix: 'print(frukter[2])', output: 'päron',
      explain: 'Index börjar på 0. Tre saker har index 0, 1 och 2.', hint: 'Vilket index har första frukten?' },
    { type: 'trace', prompt: 'Spåra loopen. Vad är `x` och hur ser `lista` ut efter varje varv?', code: 'lista = []\nfor x in [3, 1, 2]:\n    lista.append(x * 10)  #>', vary: [{ find: '3', options: ['3', '5', '7'] }], vars: ['x', 'lista'], rows: [['3', '[30]'], ['1', '[30, 10]'], ['2', '[30, 10, 20]']],
      explain: 'append lägger till sist i listan, så ordningen blir densamma som i loopen.', hint: 'append lägger till i slutet av listan.' },
  ],
  'py-listloop': [
    { type: 'trace', prompt: 'Spåra loopen. Vilka värden har `antal` och `summa` efter varje varv?', code: 'antal = 0\nsumma = 0\nfor p in [5, 3, 8]:\n    antal = antal + 1\n    summa = summa + p  #>', vary: [{ find: '8', options: ['8', '4', '10'] }], vars: ['antal', 'summa'], rows: [['1', '5'], ['2', '8'], ['3', '16']],
      explain: 'antal räknar varven och summa lägger ihop talen. Med båda kan man räkna ut ett medelvärde.' },
  ],
  'py-strmeth': [
    { type: 'findline', prompt: 'Programmet ska skriva ut `KIM`, men skriver `kim`. Vilken rad har felet?', code: 'namn = "kim"\nnamn.upper()\nprint(namn)', line: 2, fix: 'namn = namn.upper()', output: 'KIM',
      explain: 'upper() ändrar inte texten i variabeln. Den ger en ny text, som man måste spara.', hint: 'Vart tar den nya texten från upper() vägen?' },
  ],
  'py-convert': [
    { type: 'findline', prompt: 'Programmet ska räkna 5 + 3 och skriva ut `8`, men kraschar. Vilken rad har felet?', code: 'a = "5"\nb = 3\nprint(a + b)', line: 3, fix: 'print(int(a) + b)', output: '8',
      explain: 'a är text eftersom den står inom citattecken. int(a) gör om den till ett tal innan det räknas. (Rad 1 går också att laga genom att ta bort citattecknen.)', hint: 'Vilken sorts värde är a?' },
  ],
  'py-logic': [
    { type: 'findline', prompt: 'Man får bada om det är varmt och soligt. Här är det varmt men molnigt, så programmet ska skriva `Nej`. Vilken rad har felet?', code: 'varmt = True\nsoligt = False\nif varmt or soligt:\n    print("Bada!")\nelse:\n    print("Nej")', line: 3, fix: 'if varmt and soligt:', output: 'Nej',
      explain: 'or räcker med att en sak är sann. and kräver att båda är sanna.', hint: 'Ska det räcka att en av dem är sann?' },
  ],
  'py-accum': [
    { type: 'findline', prompt: 'Programmet ska räkna hur många tal som är större än 10. Svaret är `2`, men programmet skriver `1`. Vilken rad har felet?', code: 'tal = [12, 5, 30, 8]\nantal = 0\nfor t in tal:\n    if t > 10:\n        antal = 1\nprint(antal)', line: 5, fix: '        antal = antal + 1', output: '2',
      explain: 'antal = 1 sätter alltid värdet till 1. För att räkna behöver man lägga till ett till det som redan finns.', hint: 'Räknar raden uppåt, eller sätter den bara ett värde?' },
    { type: 'trace', prompt: 'Spåra loopen. Vad är `bokstav` och `text` efter varje varv?', code: 'text = ""\nfor bokstav in "kod":\n    text = bokstav + text  #>', vary: [{ find: 'kod', options: ['kod', 'sol', 'bit'] }], vars: ['bokstav', 'text'], rows: [['k', 'k'], ['o', 'ok'], ['d', 'dok']],
      explain: 'Den nya bokstaven läggs först, så texten blir baklänges. Så vänder man på en text.', hint: 'Läggs den nya bokstaven före eller efter det som redan finns?' },
  ],
  'py-index': [
    { type: 'findline', prompt: 'Programmet ska skriva ut varje bokstav i `hej` på en egen rad, men `h` saknas. Vilken rad har felet?', code: 'ord = "hej"\nfor i in range(1, len(ord)):\n    print(ord[i])', line: 2, fix: 'for i in range(len(ord)):', output: 'h\ne\nj',
      explain: 'Första bokstaven har index 0. range(len(ord)) börjar på 0.', hint: 'Vilket index har den första bokstaven?' },
  ],
  'py-filter': [
    { type: 'findline', prompt: 'Programmet ska spara de jämna talen och skriva ut `[2, 4]`. Vilken rad har felet?', code: 'jämna = []\nfor t in [1, 2, 3, 4]:\n    if t % 2 == 1:\n        jämna.append(t)\nprint(jämna)', line: 3, fix: '    if t % 2 == 0:', output: '[2, 4]',
      explain: 'Jämna tal har resten 0 vid delning med 2. Villkoret valde de udda.', hint: 'Vilken rest har jämna tal?' },
  ],
  'py-def': [
    { type: 'choice', review: true, prompt: '**Granska koden.** Milo skrev en funktion som ska räkna hur många gånger en bokstav finns i ett ord, oavsett stora eller små bokstäver. Den har ett fel. Vilket test avslöjar det?', code: 'def räkna(ord, bokstav):\n    antal = 0\n    for b in ord:\n        if b == bokstav:\n            antal = antal + 1\n    return antal',
      options: ['räkna("banan", "n") ska ge 2', 'räkna("", "a") ska ge 0', 'räkna("Anna", "a") ska ge 2'], answer: 2,
      checks: [{ call: 'räkna("banan", "n")', expect: '2' }, { call: 'räkna("", "a")', expect: '0' }, { call: 'räkna("Anna", "a")', expect: '2' }],
      why: { 0: 'Det testet går igenom: banan har två n. Leta efter ett fall där stora och små bokstäver blandas.', 1: 'Ett tomt ord ger 0, och det gör funktionen redan rätt.' },
      explain: 'A och a är olika tecken för Python. Funktionen räknar bara små a, så "Anna" ger 1. Med b.lower() == bokstav.lower() blir det rätt. Bra tester letar efter just sådana gränsfall.' },
    { type: 'findline', prompt: 'Programmet ska skriva ut `Hej Ali!`, men kraschar. Vilken rad har felet?', code: 'def hälsa(namn):\n    print("Hej " + namn + "!")\n\nhälsa()', line: 4, fix: 'hälsa("Ali")', output: 'Hej Ali!',
      explain: 'Funktionen har en parameter, namn, och behöver få ett värde när den anropas.', hint: 'Hur många värden vill funktionen ha?' },
  ],
  'py-params': [
    { type: 'choice', review: true, prompt: '**Granska koden.** Funktionen ska ge alla jämna tal i en lista. Den har ett fel. Vilket test avslöjar det?', code: 'def jämna(tal):\n    svar = []\n    for t in tal:\n        if t % 2 == 0:\n            svar.append(t)\n        return svar',
      options: ['jämna([2]) ska ge [2]', 'jämna([1]) ska ge []', 'jämna([2, 4]) ska ge [2, 4]'], answer: 2,
      checks: [{ call: 'jämna([2])', expect: '[2]' }, { call: 'jämna([1])', expect: '[]' }, { call: 'jämna([2, 4])', expect: '[2, 4]' }],
      why: { 0: 'Med ett enda tal hinner felet inte synas. Prova med fler tal.', 1: 'Med ett enda tal hinner felet inte synas. Prova med fler tal.' },
      explain: 'return ligger inuti loopen, så funktionen slutar efter första talet. Tester med bara ett tal missar det. Därför testar man också med flera.' },
    { type: 'debug', prompt: '`area(3, 4)` ska ge arean av en rektangel, `12`, men programmet skriver `7`. Laga det.', starter: 'def area(bredd, höjd):\n    return bredd + höjd\n\nprint(area(3, 4))', output: '12',
      solution: 'def area(bredd, höjd):\n    return bredd * höjd\n\nprint(area(3, 4))',
      explain: 'Arean är bredd gånger höjd. Funktionen lade ihop dem.', hint: 'Hur räknar man ut arean av en rektangel?' },
  ],
  'py-return': [
    { type: 'choice', review: true, prompt: '**Granska koden.** Funktionen ska ge det största talet i en lista. Den har ett fel. Vilket test avslöjar det?', code: 'def störst(tal):\n    bäst = 0\n    for t in tal:\n        if t > bäst:\n            bäst = t\n    return bäst',
      options: ['störst([3, 8, 2]) ska ge 8', 'störst([5]) ska ge 5', 'störst([-4, -2]) ska ge -2'], answer: 2,
      checks: [{ call: 'störst([3, 8, 2])', expect: '8' }, { call: 'störst([5])', expect: '5' }, { call: 'störst([-4, -2])', expect: '-2' }],
      why: { 0: 'Det testet går igenom. Fundera på vad som händer om alla tal är mindre än startvärdet 0.', 1: 'Det testet går igenom. Fundera på vad som händer om alla tal är mindre än startvärdet 0.' },
      explain: 'bäst börjar på 0, så om alla tal är negativa blir svaret 0. Börja i stället med bäst = tal[0]. Negativa tal är ett klassiskt gränsfall.' },
    { type: 'findline', prompt: '`dubbel(4)` ska ge 8, och programmet ska bara skriva ut `8`. Nu skrivs `8` och `None`. Vilken rad har felet?', code: 'def dubbel(x):\n    print(x * 2)\n\nsvar = dubbel(4)\nprint(svar)', line: 2, fix: '    return x * 2', output: '8',
      explain: 'print visar ett värde men lämnar inget tillbaka. return ger värdet till den som anropade, så det hamnar i svar.', hint: 'Vad lämnar funktionen tillbaka till svar?' },
  ],
  'py-dict': [
    { type: 'findline', prompt: 'Programmet ska skriva ut Annas ålder, `14`, men kraschar. Vilken rad har felet?', code: 'åldrar = {"Anna": 14, "Bo": 15}\nprint(åldrar["anna"])', line: 2, fix: 'print(åldrar["Anna"])', output: '14',
      explain: 'Nycklar i en dictionary skiljer på stora och små bokstäver. "anna" och "Anna" är olika nycklar.', hint: 'Jämför nyckeln bokstav för bokstav.' },
  ],
  'py-count': [
    { type: 'trace', prompt: 'Spåra loopen. Vad är `f` och `antal[f]` efter varje varv?', code: 'antal = {}\nfor f in ["röd", "blå", "röd"]:\n    antal[f] = antal.get(f, 0) + 1  #>', vars: ['f', 'antal[f]'], rows: [['röd', '1'], ['blå', '1'], ['röd', '2']],
      explain: 'get(f, 0) ger 0 första gången en färg dyker upp. Sedan räknas den uppåt.', hint: 'Vad ger get när nyckeln inte finns än?' },
  ],
  'py-bsearch': [
    { type: 'trace', prompt: 'Binärsökning efter talet 5 bland 0 till 7. Vad är `mitt`, `låg` och `hög` efter varje varv?', code: 'låg = 0\nhög = 8\nmål = 5\nsteg = 0\nwhile låg < hög:\n    mitt = (låg + hög) // 2\n    if mitt < mål:\n        låg = mitt + 1\n    else:\n        hög = mitt\n    steg = steg + 1  #>', vary: [{ find: '5', options: ['5', '2', '7'] }], vars: ['mitt', 'låg', 'hög'], rows: [['4', '5', '8'], ['6', '5', '6'], ['5', '5', '5']],
      explain: 'Varje varv halverar området som kan innehålla svaret. Efter tre varv är låg och hög lika, och 5 är hittat.', hint: '// delar och avrundar nedåt. (5 + 8) // 2 blir 6.' },
  ],
  'py-recursion': [
    { type: 'findline', prompt: '`nedräkning(3)` ska skriva ut `3`, `2`, `1` och sedan stanna, men den stannar aldrig. Vilken rad har felet?', code: 'def nedräkning(n):\n    if n == 0:\n        return\n    print(n)\n    nedräkning(n + 1)\n\nnedräkning(3)', line: 5, fix: '    nedräkning(n - 1)', output: '3\n2\n1',
      explain: 'Varje anrop måste komma närmare basfallet n == 0. Med n + 1 går den åt fel håll.', hint: 'Kommer n någonsin att bli 0?' },
  ],
};
