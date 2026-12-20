// Vårt löfte: vad Kodstig lovar om pengar, data och Milo. Nås utan konto.
import { h } from '../dom.js';
import { authConfigured } from '../../state/auth.js';

// Märkena på första sidan och i sidfoten. Samma ord överallt.
import { PROMISES, MILO_PROMISE } from '../../content/promises.js';

export { PROMISES, MILO_PROMISE };

export const promiseBadge = () => '<a class="promise-badge" href="#/lofte"><span aria-hidden="true">🛡️</span> Vårt löfte: gratis, ingen reklam, ingen spårning</a>';

export function render(ctx, { bare = false } = {}) {
  const el = h(`<section class="page narrow promise" aria-labelledby="pr-h">
    ${bare ? '<header class="welcome-top"><a class="brand" href="#/"><span class="brand-mark" aria-hidden="true">▙</span><span>Kodstig</span></a><a class="btn ghost" href="#/">Till första sidan</a></header>' : ''}
    <header class="page-head">
      <h1 id="pr-h">Vårt löfte</h1>
      <p class="lead-sm">Kodstig finns för att fler ska kunna lära sig koda. Inte för att sälja något, och inte för att samla data om dig.</p>
    </header>
    <ul class="trust-badges" aria-label="Kort sagt">${PROMISES.map((p) => `<li>${p}</li>`).join('')}</ul>

    <section class="card stack">
      <h2>Gratis, på riktigt</h2>
      <p>Alla lektioner, övningar, Kodlabbet och Milo är gratis. Det finns inga köp, ingen provperiod, ingen reklam och ingen gräns för hur mycket du får öva per dag. Inga hjärtan eller energi som tar slut.</p>
    </section>

    <section class="card stack">
      <h2>Ingen spårning</h2>
      <p>Kodstig har ingen statistik, inga analysverktyg och inga annonsnätverk. Vi vet inte vem du är eller vad du gör i appen.</p>
      <p>Utan konto sparas allt, framsteg, utkast och kod, bara i den här webbläsaren på den här enheten. Du kan ta bort det när du vill under Inställningar, "Nollställ framsteg".</p>
      <p class="muted">Tre saker hämtas från andra ställen än Kodstig: Milos språkmodell (bara om du själv trycker på Starta Milo), några exempelbilder i webblektionerna, och inloggningen om du väljer att skapa ett konto. Inget av det används för att följa dig.</p>
      <p class="small">Är du lärare, rektor eller dataskyddsombud? Läs <a href="skola.html">Fakta för skolor</a>, med en karta mot läroplanen.</p>
    </section>

    <section class="card stack">
      <h2>Milo hjälper, men gör inte jobbet åt dig</h2>
      <p><strong>${MILO_PROMISE}</strong></p>
      <p>Det du skriver till Milo stannar på din enhet och glöms när du stänger fliken eller loggar ut. Milo får bara se din uppgift och din kod om du själv kryssar i det.</p>
    </section>

    <section class="card stack">
      <h2>Om du skapar ett konto</h2>
      ${authConfigured
        ? '<p>Med ett konto sparas dina framsteg (lektioner, XP, utkast och inställningar) på servern, så att de följer med till andra enheter. Bara du kan läsa dem. Ingen annan ser ditt namn eller din e-post. Du kan nollställa allt när du vill.</p>'
        : '<p>Just nu behövs inget konto, och det finns inget att logga in på. Allt sparas på den här enheten. Om konton kommer senare blir de frivilliga och används bara för att spara dina framsteg.</p>'}
    </section>

    <section class="card stack">
      <h2>Delad dator eller ny dator</h2>
      <p>Utan konto sparas allt i den här webbläsaren. Den som använder samma webbläsare efter dig kan alltså se dina framsteg och din kod.</p>
      <p>På en delad dator, till exempel i skolan: gå till Inställningar, välj "Ladda ner en kopia" om du vill ha kvar det du gjort, och sedan "Lämna profilen" eller "Nollställ framsteg". På din nästa dator väljer du "Läs in en kopia".</p>
      <p>På iPhone och iPad kan Safari radera allt som en webbplats har sparat om du inte har öppnat den på sju dagar. Kodstig ber webbläsaren att låta bli, men det går inte att lova. Lägg Kodstig på hemskärmen (Dela, sedan Lägg till på hemskärmen), så gäller inte den regeln. Spara gärna en kopia ibland ändå.</p>
      <p>"Sparat på den här enheten" visas bara när det verkligen är sparat. Om webbläsaren inte tillåter att Kodstig sparar, till exempel i vissa privata lägen, säger Kodstig det och låter dig ladda ner en kopia.</p>
    </section>

    <section class="card stack">
      <h2>Under 13 år?</h2>
      <p>Kodstig fungerar helt utan konto, och då lämnar inget du gör din enhet. Det är det enklaste för dig som är under 13. Vill du ändå skapa ett konto, fråga en vuxen först.</p>
      <p>När du delar kod med en länk ligger koden bara i länken. Skriv aldrig ditt namn, din adress eller annat om dig själv i kod som du delar.</p>
    </section>

    <section class="card stack">
      <h2>Fungerar offline</h2>
      <p>När du har öppnat Kodstig en gång fungerar lektionerna även utan internet. Du kan också installera Kodstig som en app på mobilen eller datorn.</p>
    </section>
  </section>`);
  if (bare) el.classList.add('bare');
  return { el };
}
