// Kodstigs egna ord (expertgranskningen, etapp B punkt 13). Orden här är appens
// egen jargong, inte programmeringsbegrepp. Varje ord har en förklaring som visas
// i ordlistan. Testet tests/unit/app-words.test.mjs räknar hur ofta orden står i
// appens texter och varnar om de blir fler: skriv hellre det enkla ordet.
//
// term: namnet som visas i ordlistan (null = visas inte där).
// exact: bara exakt stavning (så att koden 'grund' inte räknas).
// max: hur många gånger ordet får stå i texterna i src/ui och src/state (utan
// kommentarer). Sänk talet när du tar bort ett ord. Höj det bara om det verkligen
// behövs, och förklara då ordet där det står.
export const APP_WORDS = [
  { word: 'XP', term: 'XP', plain: 'poäng', text: 'Poäng du får första gången du klarar en lektion, en repetition eller ett uppdrag. De visar hur mycket du har gjort, inte hur bra du är.', max: 36 },
  { word: 'svit', term: 'Dagar i rad', plain: 'dagar i rad', text: 'Hur många dagar i rad du har kodat. Det är frivilligt att visa, och du slår på det under Inställningar. Dagar du har kodat räknas alltid.', max: 0 },
  { word: 'frysdag', term: null, plain: 'en missad dag som inte bryter räkningen', text: 'Missar du en dag eller två i veckan fortsätter räkningen av dagar i rad ändå.', max: 0 },
  { word: 'mästat', term: 'Mästarutmaning', plain: 'klarat mästarutmaningen', text: 'Ett kapitel får en krona 👑 när du har klarat mästarutmaningen: svårare uppgifter, alla rätt på första försöket.', max: 0 },
  { word: 'Kapitelkoll', term: 'Kolla kapitlet', plain: 'Kolla kapitlet', text: 'Några blandade frågor från kapitlet och tidigare kapitel. Inget betyg, bara en koll av vad som sitter.', max: 0 },
  { word: 'Småfel', term: 'Liten miss', plain: 'Liten miss', text: 'När svaret nästan är rätt, till exempel ett saknat citattecken, säger Kodstig det direkt och kort.', max: 0 },
  { word: 'Kunskapskrav', term: 'Det här behövs', plain: 'Det här behövs', text: 'Det du behöver ha gjort för att nå nästa nivå, utöver poängen.', max: 0 },
  { word: 'Grund', term: 'Grundlektion', exact: true, plain: 'Grundlektion', text: 'En lektion som går igenom något nytt från början. Fördjupning bygger vidare på den.', max: 0 },
  { word: 'milstolpe', term: 'Märken', plain: 'märke', text: 'Märken får du för saker du kan och har gjort, till exempel sju dagar med kod eller tio begrepp som sitter.', max: 0 },
];

/** Orden som ordlistan visar under Kodstig. */
export const APP_TERMS = APP_WORDS.filter((w) => w.term).map((w) => ({ term: w.term, text: w.text, lang: 'app' }));
