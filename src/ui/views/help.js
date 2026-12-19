// Fastnat? En kort guide till hur man tar sig vidare själv. Bygger på futurecoders
// sidor om att läsa fel, felsöka och hitta information, men på svenska och för Kodstig.
import { h } from '../dom.js';

export function render() {
  const el = h(`<section class="page narrow help" aria-labelledby="help-h">
    <header class="page-head">
      <h1 id="help-h">Fastnat? Så tar du dig vidare</h1>
      <p class="muted">Alla som kodar fastnar, hela tiden. Det betyder inte att du gör fel, det är så man lär sig. Gå igenom stegen i ordning.</p>
    </header>
    <ol class="help-steps card">
      <li>
        <h2>Läs felmeddelandet lugnt</h2>
        <p>Titta först på två saker: <strong>vilken sorts fel</strong> det är och <strong>vilken rad</strong> det gäller. Kodstig förklarar felet på svenska. Felet sitter ofta på raden som nämns, eller raden precis ovanför.</p>
      </li>
      <li>
        <h2>Jämför det du fick med det som förväntas</h2>
        <p>Titta på utskriften rad för rad. Var börjar den skilja sig? Ofta är det en liten sak: ett mellanslag, stor eller liten bokstav, eller en rad som skrivs ut en gång för mycket.</p>
      </li>
      <li>
        <h2>Gissa först, kör sedan</h2>
        <p>Innan du kör: säg tyst för dig själv vad du tror ska hända. Blir det något annat har du hittat platsen där din bild av koden och datorns bild skiljer sig. Det är där svaret finns.</p>
      </li>
      <li>
        <h2>Se vad som händer inuti</h2>
        <p>Tryck på <strong>Kör steg för steg</strong>. Då ser du vilken rad som körs och vilka värden variablerna har efter varje steg. Du kan också skriva ut värden mitt i koden, till exempel <code>print(summa)</code> eller <code>Console.WriteLine(summa);</code>.</p>
      </li>
      <li>
        <h2>Gör problemet mindre</h2>
        <p>Ta bort eller kommentera bort delar tills det fungerar, och lägg sedan tillbaka en sak i taget. Eller prova en liten bit för sig i <a href="#/labb">Kodlabbet</a>.</p>
      </li>
      <li>
        <h2>Läs teorin igen</h2>
        <p>Under övningarna finns <strong>Teorin och exemplet</strong> överst. Jämför exemplet med din kod. Ord du inte känner igen finns i <a href="#/ordlista">ordlistan</a>.</p>
      </li>
      <li>
        <h2>Använd ledtrådarna</h2>
        <p>Efter ett fel svar kan du öppna en ledtråd i taget. Lösningsförslaget visas en rad i taget, och du kan också lösa det som ett pussel. Försök skriva klart själv så fort du ser hur det ska gå.</p>
      </li>
      <li>
        <h2>Fråga Milo på ett bra sätt</h2>
        <p>En bra fråga har tre delar: <strong>vad du vill</strong> att koden ska göra, <strong>vad du har provat</strong> och <strong>vad som hände</strong> i stället. Milo ger ledtrådar, inte hela lösningen.</p>
      </li>
      <li>
        <h2>Sök själv</h2>
        <p>Riktiga utvecklare söker hela tiden. Sök på engelska och börja med språket, till exempel <em>python add item to list</em> eller <em>c# string to int</em>. Bra källor är docs.python.org, learn.microsoft.com (C#) och developer.mozilla.org (HTML, CSS och JavaScript). Klistra aldrig in lösenord eller personuppgifter när du söker eller frågar.</p>
      </li>
      <li>
        <h2>Ta en paus</h2>
        <p>Gå ifrån en stund. Det är förvånansvärt ofta som lösningen dyker upp när man inte tittar på skärmen.</p>
      </li>
    </ol>
    <p><button class="btn secondary" type="button" data-back>Tillbaka</button></p>
  </section>`);
  el.querySelector('[data-back]').addEventListener('click', () => { if (history.length > 1) history.back(); else location.hash = '#/lar'; });
  return { el };
}
