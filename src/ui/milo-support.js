// Finns Milo på den här enheten? Milo kräver WebGPU. Utan det döljs alla Milo-knappar,
// och hjälpen i lektionerna fungerar ändå (expertgranskningen, etapp C).
// <html data-milo="on|off|checking"> styr vad som syns i CSS.
import { checkSupport } from '../ai/milo.js';

const root = () => document.documentElement;

export const miloAvailable = () => root().dataset.milo === 'on';

/** Körs en gång vid start. fake = låtsasmotorn i webbläsartesterna (bara i utvecklingsläge). */
export function detectMilo(fake = null) {
  const support = fake ? fake.support : checkSupport;
  root().dataset.milo = fake || navigator.gpu ? 'checking' : 'off';
  return Promise.resolve(support()).then((s) => { root().dataset.milo = s && s.ok ? 'on' : 'off'; }, () => { root().dataset.milo = 'off'; });
}
