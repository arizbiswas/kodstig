// Nyfikenhetskrokar: en mening om vad nästa lektion låter dig göra.
// Visas på slutskärmen ("Nästa gång") för de första lektionerna i varje spår,
// där det är viktigast att vilja komma tillbaka. Nyckeln är nästa lektions id.
export const HOOKS = {
  // Python
  'py-var': 'Nästa gång får programmet ett minne: du sparar saker i variabler.',
  'py-math': 'Nästa gång gör du Python till en miniräknare som aldrig räknar fel.',
  'py-text': 'Nästa gång skriver programmet personliga hälsningar med ditt namn i.',
  'py-bool': 'Nästa gång lär sig programmet skilja på sant och falskt.',
  'py-if': 'Nästa gång fattar ditt program sina första egna beslut.',
  'py-while': 'Nästa gång gör programmet samma sak om och om igen, utan att du skriver mer.',
  'py-for': 'Nästa gång räknar du till hundra med två rader kod.',
  'py-list': 'Nästa gång samlar du många saker i en enda lista.',
  'py-listloop': 'Nästa gång går programmet igenom hela listan åt dig.',
  // C#
  'cs-int': 'Nästa gång får programmet ett minne: du sparar tal i variabler.',
  'cs-math': 'Nästa gång räknar C# åt dig, och du får se varför 9 / 2 blir 4.',
  'cs-string': 'Nästa gång sätter du ihop text till egna meddelanden.',
  'cs-bool': 'Nästa gång lär sig programmet skilja på sant och falskt.',
  'cs-if': 'Nästa gång fattar ditt program sina första egna beslut.',
  'cs-else': 'Nästa gång väljer programmet mellan flera vägar.',
  'cs-while': 'Nästa gång gör programmet samma sak om och om igen.',
  'cs-for': 'Nästa gång räknar du med for, som i nästan alla spel.',
  'cs-double': 'Nästa gång räknar du med decimaler, som priser och tider.',
  // Webb
  'web-links': 'Nästa gång kopplar du ihop sidor med länkar.',
  'web-lists': 'Nästa gång gör du listor, som en meny eller ett recept.',
  'web-images': 'Nästa gång lägger du in bilder och lär dig skriva bra alt-text.',
  'web-css': 'Nästa gång får din sida färg och stil med CSS.',
  'web-colors': 'Nästa gång väljer du egna färger, med hex-koder som proffsen.',
  'web-classes': 'Nästa gång styr du exakt vilka delar som får vilken stil.',
  'web-spacing': 'Nästa gång ger du sidan luft så att den ser proffsig ut.',
  'web-fonts': 'Nästa gång väljer du typsnitt och storlek på texten.',
  'web-borders': 'Nästa gång gör du kort med kanter och rundade hörn.',
  // Git och terminal
  'git-cd': 'Nästa gång hittar du runt bland mappar utan att röra musen.',
  'git-mkdir': 'Nästa gång skapar du mappar och filer med ett enda kommando.',
  'git-run': 'Nästa gång kör du ett program och lär dig läsa felmeddelanden.',
  'git-why': 'Nästa gång får du veta hur proffs aldrig tappar bort kod.',
  'git-commit': 'Nästa gång sparar du din första version med Git.',
};

export const hookFor = (nextLessonId) => HOOKS[nextLessonId] || null;
