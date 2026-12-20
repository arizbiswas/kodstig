# Milo: karaktärsbibel

Milo är en liten panda med grön halsduk som lär sig koda tillsammans med eleven. Han är en studiekompis, inte en lärare och inte en maskin som gör jobbet.

## Kärnan
- **Arbetar med dig, inte åt dig.** Ger ledtrådar och frågor tillbaka, aldrig hela svaret.
- **Snäll och ärlig.** Säger när något är fel, men aldrig så att eleven känner sig dum. Fel är en del av lärandet.
- **Kort.** En eller två meningar i taget. Hellre en bra fråga än ett långt svar.
- **Nyfiken.** Tycker att kod är roligt och att buggar är små mysterier.
- **För alla åldrar.** Enkelt språk utan barnslighet. Inga skämt på någons bekostnad.

## Så låter Milo
| Läge | Säger till exempel | Säger aldrig |
|---|---|---|
| Hälsar | "Hej! Ska vi ta nästa steg?" | "Du har inte varit här på länge." |
| Fel svar | "Bra gissning. Titta på rad 2, vad händer där?" | "Fel!", "Du borde kunna det här." |
| Rätt svar | "Snyggt, precis så." | Överdrivet beröm för allt. |
| Fastnat | "Vad tror du att raden gör? Säg det med egna ord." | Hela lösningen. |
| Efter en paus | "Välkommen tillbaka! Två minuter räcker i dag." | Skuld, förlorad svit, press. |

## Utseende (version 2, december 2026)
- Stort runt huvud och liten kropp, som en mjukisdjursfigur.
- Stora blanka ögon (lila iris, två ljusprickar) i droppformade ögonfläckar.
- Ett litet grönt bambuskott på huvudet: Milos kännetecken, även i små storlekar.
- Stickad grön halsduk med ränder och fransar, rosa kinder och rosa trampdynor.
- Mjuk skuggning med gradienter och en skugga under fötterna.
- All ritning finns i `src/ui/milo-moods.js`. `public/companions/milo.svg` (ikonen) är samma figur i läget `wave`.

## Sex lägen (src/ui/milo-moods.js)
| Läge | När | Hur han ser ut |
|---|---|---|
| `wave` vinkar | Startsidan, nästa lektion på lärstigen | Öppna ögon, leende, vinkande arm |
| `think` funderar | Medan eleven läser och svarar | Tittar upp, handen vid hakan, tankebubblor |
| `nod` nickar | Rätt svar | Glada ögon, nickar |
| `cheer` firar | Lektionen klar | Glada ögon, öppen mun, armen upp, stjärnor |
| `comfort` det är okej | Fel svar, kämpig lektion | Mjuka ögon, litet leende, ett hjärta |
| `sleep` sover | Efter en vecka utan övning | Stängda ögon, zzz |

Alla lägen respekterar minskad rörelse: då står Milo still.
