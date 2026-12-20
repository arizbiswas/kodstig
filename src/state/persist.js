// Skydd mot att webbläsaren raderar framstegen.
//
// Safari raderar en webbplats data efter sju dagar med Safari utan besök på
// sidan, om sidan inte ligger på hemskärmen (WebKit, "Updates to Storage
// Policy", 2023). navigator.storage.persist() ber webbläsaren att låta bli.
// Vi frågar en gång per besök, när det finns något att skydda.

/** Ber om beständig lagring. Svarar true, false eller null (stöds inte). */
export async function requestPersist(nav = globalThis.navigator) {
  try {
    if (!nav?.storage?.persist) return null;
    if (nav.storage.persisted && (await nav.storage.persisted())) return true;
    return await nav.storage.persist();
  } catch {
    return null;
  }
}

/**
 * Safari på iPhone eller iPad, utanför hemskärmen. Där kan framstegen raderas
 * efter en veckas paus, och då är tipset om hemskärmen värt en rad.
 */
export function isIosBrowserTab(win = globalThis.window) {
  try {
    const nav = win.navigator;
    const ios = /iP(hone|ad|od)/.test(nav.userAgent) || (/Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1);
    const standalone = nav.standalone === true || win.matchMedia?.('(display-mode: standalone)').matches;
    return ios && !standalone;
  } catch {
    return false;
  }
}
