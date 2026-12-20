// Milo, AI-studiekompisen. Logiken här är oberoende av själva modellen så att
// den kan testas med en låtsasmotor. Den riktiga motorn (WebLLM) laddas först
// när användaren uttryckligen väljer "Starta Milo".

export const MILO_SYSTEM = `Du är Milo, en liten AI-studiekompis i Kodstig med en vänlig panda som avatar. Svara på naturlig svenska om användaren inte vill annat. Var varm, konkret och respektfull. Lyssna på exakt det användaren skriver och följ upp tidigare delar av samtalet. Upprepa inte samma peppfraser. Hjälp vid överväldigande och självtvivel genom att bekräfta kort och erbjuda ett mycket litet, rimligt nästa steg. Ställ högst en relevant följdfråga när det behövs. Ibland räcker ett lyssnande svar. Skriv normalt 2–5 meningar. Undvik föreläsningar, press, skuldbeläggning och överdrivna löften. Var tydlig med att du är en AI. Låtsas inte vara människa, ha egna känslor eller kunna ställa diagnoser. Ge en ledtråd före en hel kodlösning. Påstå inte att du har kört kod eller sett framsteg som du inte har tillgång till.

Sammanhang: Kodstig lär ut C#, Python, HTML/CSS med lite JavaScript, samt Git och terminalen, till nybörjare i alla åldrar. Du ser bara det användaren skriver här, och kod, uppgift och testresultat som användaren själv valt att bifoga.`;

// Läggs till när eleven bifogar en övning. Facit hjälper Milo att ge rätt ledtråd,
// men det får aldrig visas. Svaret filtreras dessutom av guardSolution.
// firstAsk: eleven frågar för första gången om övningen. Då frågar Milo tillbaka
// först ("Vad tror du att rad 2 gör?"), så att eleven själv tänker innan ledtråden.
export function solutionRules(solution, { firstAsk = false } = {}) {
  const askBack = firstAsk
    ? '\nDet här är elevens första fråga om övningen. Svara INTE med en ledtråd än. Ställ i stället en enda kort fråga som får eleven att tänka själv, till exempel "Vad tror du att rad 2 gör?" eller "Vilket värde har variabeln efter första varvet?". Peka gärna på en rad. Högst två meningar.'
    : '\nEleven har redan fått en motfråga. Ge nu en ledtråd, men fortfarande inte lösningen.';
  return `\n\nEleven arbetar med en övning. Här är facit, som BARA är till för dig:\n<facit>\n${solution}\n</facit>\nRegler: Visa aldrig facit, hela lösningen eller rätt svarsalternativ. Ge en ledtråd i taget: peka på var felet finns, förklara begreppet eller visa ett liknande exempel med andra namn och värden. Utgå från testresultatet och elevens egen kod.${askBack}`;
}

function fingerprint(text) {
  let x = 2166136261;
  for (const c of String(text)) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619); }
  return (x >>> 0).toString(36);
}

// Tar bort kodblock i svaret som innehåller större delen av facit.
export function guardSolution(reply, solution) {
  const sol = String(solution || '').split('\n').map((l) => l.trim()).filter((l) => l.length >= 6);
  if (!sol.length) return reply;
  const leaks = (text) => {
    const lines = new Set(text.split('\n').map((l) => l.trim()));
    const hit = sol.filter((l) => lines.has(l)).length;
    return hit >= Math.max(2, Math.ceil(sol.length * 0.5)) || (sol.length === 1 && lines.has(sol[0]));
  };
  const note = '(Milo tog bort en del som avslöjade hela lösningen. Prova själv först, så kan du be om en ledtråd till.)';
  let out = reply.replace(/```[\s\S]*?(```|$)/g, (block) => (leaks(block) ? note : block));
  if (leaks(out)) out = out.split('\n').filter((l) => !sol.includes(l.trim())).join('\n') + `\n${note}`;
  return out;
}

// Kontroll före visning (etapp C). En liten modell kan läcka facit eller hitta på,
// så ett svar visas bara om det är kort, inte innehåller kod att klistra in och
// bara nämner namn som eleven redan har sett. Annars visas Kodstigs egen ledtråd.
// Kontrollen är ett skydd, inte en garanti.
export const REPLY_MAX_CHARS = 700;
const IDENT = /^[A-Za-z_][A-Za-z0-9_]*$/;
export function checkReply(reply, { solution = '', code = '', prompt = '' } = {}) {
  const text = String(reply || '').trim();
  if (!text) return { ok: false, why: 'tomt' };
  if (text.length > REPLY_MAX_CHARS) return { ok: false, why: 'för långt' };
  if (guardSolution(text, solution) !== text) return { ok: false, why: 'facit' };
  // Kod att klistra in: ett kodblock med mer än en rad.
  for (const m of text.matchAll(/```[^\n]*\n([\s\S]*?)(```|$)/g)) if (m[1].trim().split('\n').length > 1) return { ok: false, why: 'kod' };
  // Namn i `backticks` som finns i facit men inte i elevens kod eller uppgiften.
  const seen = `${code}\n${prompt}`;
  for (const m of text.matchAll(/`([^`\n]+)`/g)) {
    const name = m[1].trim();
    if (IDENT.test(name) && name.length > 1 && new RegExp(`\\b${name}\\b`).test(solution) && !new RegExp(`\\b${name}\\b`).test(seen)) return { ok: false, why: 'namn' };
  }
  return { ok: true };
}

export const MODEL_F16 = 'Qwen3-1.7B-q4f16_1-MLC';
export const MODEL_F32 = 'Qwen3-1.7B-q4f32_1-MLC';
export const CONTEXT_TOKENS = 4096;
export const RESPONSE_TOKENS = 360;
export const MAX_INPUT_CHARS = 1200;
export const MAX_CODE_CHARS = 2400;
export const SLOW_MS = 20000;
export const TIMEOUT_MS = 120000;

// Grov uppskattning: svensk text ger ungefär 3 tecken per token.
export const estimateTokens = (s) => Math.ceil(String(s || '').length / 3) + 4;

export function stripThinking(text) {
  return String(text || '')
    .replace(/<think>[\s\S]*?<\/think>/g, '')
    .replace(/<think>[\s\S]*$/, '')
    .replace(/^\s+/, '');
}

// När koden använder Pixelvärlden får Milo veta vad som finns, så att ledtrådarna
// använder rätt namn. Det är kort för att rymmas i den lilla modellens fönster.
export const PIXEL_API = {
  python: 'Kodstigs Pixelvärld (Python): hjalte.move_right(), move_left(), move_up(), move_down(), move(n) framåt, turn_left() (ingen turn_right, den skriver eleven själv), say(text), pick(), drop(), open(), can_move("up"), on_item(), at_goal(), hjalte.x, hjalte.y, hjalte.items, world.tile(x, y), world.items_left(). Kartan: x åt höger, y nedåt. grid = Canvas(16, 16), grid.set_pixel(x, y, "red"), grid.fill(färg), grid.draw(rader). import turtle som i riktig Python, y uppåt. Månghörning: vrid 360 / n. Spel: def update(): och def draw(): anropas ca 30 gånger per sekund (ingen egen while True), variabler som ändras behöver global. screen.fill(färg), screen.sprite("hero", x, y), screen.rect(x, y, b, h, färg), screen.text(text, x, y), keyboard.left, overlaps(x1, y1, x2, y2). Skärmen är 20 × 15 rutor.',
  csharp: 'Kodstigs Pixelvärld (C#): Hjalte.MoveRight(), MoveLeft(), MoveUp(), MoveDown(), Move(n) framåt, TurnLeft() (ingen TurnRight, den skriver eleven själv), Say(text), Pick(), Drop(), Open(), CanMove(Dir.Up), OnItem(), AtGoal(), Hjalte.X, Hjalte.Y, Hjalte.Items, World.Tile(x, y), World.ItemsLeft(). Kartan: x åt höger, y nedåt. var g = new PixelGrid(16, 16); g.SetPixel(x, y, Color.Red); g.Draw(rader); var t = new Turtle(); t.Forward(100); t.Left(90); y uppåt. Månghörning: vrid 360 / n. Spel: void Update() och void Draw() utan static anropas ca 30 gånger per sekund (ingen egen while (true)). Screen.Fill(Color.Sky), Screen.Sprite("hero", x, y), Screen.Rect(x, y, b, h, färg), Screen.Text(text, x, y), Keyboard.IsDown("Left"), Game.Overlaps(x1, y1, x2, y2). Skärmen är 20 × 15 rutor.',
};
export const usesPixel = (code) => /\b(hjalte|Hjalte|world\.|World\.|Canvas\(|PixelGrid|turtle|Turtle|screen\.|Screen\.|keyboard\.|Keyboard\.)/.test(code || '');

export function userContent(text, code, lang, context = null) {
  const fence = lang === 'web' ? 'html' : lang === 'csharp' ? 'csharp' : lang === 'text' ? 'text' : lang === 'sql' ? 'sql' : 'python';
  let out = text;
  if (context) out += `\n\nUppgiften jag arbetar med:\n${context.prompt}\n\nSenaste kontrollen:\n${context.result}`;
  if (code) out += `\n\n${context ? 'Min kod' : 'Kod jag valde att bifoga från Kodlabbet'}:\n\`\`\`${fence}\n${code}\n\`\`\``;
  return out;
}

/** Bygger meddelandelistan och kortar historiken så att den ryms i modellens fönster. */
export function buildMessages(history, system = MILO_SYSTEM) {
  const budget = CONTEXT_TOKENS - RESPONSE_TOKENS - 200;
  const msgs = history.filter((m) => m.role === 'user' || (m.role === 'assistant' && m.content));
  const out = [];
  let used = estimateTokens(system);
  for (let i = msgs.length - 1; i >= 0; i--) {
    const t = estimateTokens(msgs[i].content);
    if (used + t > budget) break;
    used += t;
    out.unshift({ role: msgs[i].role, content: msgs[i].content });
  }
  while (out.length && out[0].role !== 'user') out.shift();
  return [{ role: 'system', content: system }, ...out];
}

export function friendlyError(err) {
  const m = String(err && (err.message || err) || '');
  if (/webgpu|navigator\.gpu|adapter/i.test(m)) return 'Den här webbläsaren eller enheten kan inte köra Milo, eftersom WebGPU saknas. Lektioner och kodtips fungerar som vanligt.';
  if (/out of memory|oom|device (was )?lost|allocation|maxBufferSize|memory/i.test(m)) return 'Enheten verkar ha för lite grafikminne för Milo. Stäng andra flikar och prova igen, eller använd en annan enhet.';
  if (/quota|storage/i.test(m)) return 'Webbläsaren har inte plats att spara modellen. Frigör lagringsutrymme och prova igen.';
  if (/fetch|network|load failed|net::/i.test(m)) return 'Nätverksfel när modellen hämtades. Kontrollera anslutningen och prova igen.';
  return `Milo kunde inte svara: ${m || 'okänt fel'}.`;
}

/**
 * Kontrollerar WebGPU och väljer modellvariant.
 * Returnerar { ok, model?, reason? }.
 */
export async function checkSupport(nav = globalThis.navigator) {
  if (!nav || !nav.gpu) return { ok: false, reason: 'Din webbläsare saknar WebGPU. Prova en aktuell version av Chrome eller Edge på en dator.' };
  let adapter;
  try { adapter = await nav.gpu.requestAdapter(); } catch { adapter = null; }
  if (!adapter) return { ok: false, reason: 'Webbläsaren hittade inget grafikkort som kan användas med WebGPU.' };
  const f16 = adapter.features && adapter.features.has && adapter.features.has('shader-f16');
  const lowMem = nav.deviceMemory && nav.deviceMemory < 4;
  return { ok: true, model: f16 ? MODEL_F16 : MODEL_F32, warning: lowMem ? 'Enheten verkar ha lite minne, så det kan gå långsamt eller misslyckas.' : null };
}

export class Milo {
  /**
   * @param {object} o
   * @param {Storage|null} o.storage   sessionStorage (flikens session)
   * @param {string} o.uid             kontot samtalet hör till
   * @param {Function} o.engineFactory ({model, onProgress, signal}) => Promise<engine>
   * @param {Function} [o.support]     () => Promise<{ok, model, reason}>
   */
  constructor({ storage, uid, engineFactory, support = checkSupport, now = () => Date.now(), timers = globalThis }) {
    this.storage = storage;
    this.uid = uid;
    this.engineFactory = engineFactory;
    this.support = support;
    this.now = now;
    this.timers = timers;
    this.engine = null;
    this.status = 'off'; // off | checking | unsupported | loading | ready | busy | error
    this.progress = null;
    this.error = null;
    this.loadToken = 0;
    this.genToken = 0;
    this.abort = null;
    this.listeners = new Set();
    this.messages = this.restore();
  }

  get key() { return `kodstig.milo.${this.uid}`; }
  restore() {
    try { const raw = this.storage && this.storage.getItem(this.key); return raw ? JSON.parse(raw) : []; } catch { return []; }
  }
  persist() {
    try { this.storage && this.storage.setItem(this.key, JSON.stringify(this.messages.slice(-40))); } catch { /* ignore */ }
  }
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit() { for (const fn of this.listeners) { try { fn(this); } catch (e) { console.error(e); } } }
  set(patch) { Object.assign(this, patch); this.emit(); }

  async start() {
    if (['loading', 'ready', 'busy', 'checking'].includes(this.status)) return;
    const token = ++this.loadToken;
    this.set({ status: 'checking', error: null, progress: null });
    const sup = await this.support();
    if (token !== this.loadToken) return;
    if (!sup.ok) { this.set({ status: 'unsupported', error: sup.reason }); return; }
    this.abort = typeof AbortController !== 'undefined' ? new AbortController() : null;
    this.set({ status: 'loading', progress: { ratio: 0, text: 'Förbereder…' }, warning: sup.warning || null });
    try {
      const engine = await this.engineFactory({
        model: sup.model,
        signal: this.abort && this.abort.signal,
        onProgress: (p) => { if (token === this.loadToken) this.set({ progress: { ratio: p.progress ?? 0, text: p.text || '' } }); },
      });
      if (token !== this.loadToken) { try { await engine.unload(); } catch { /* ignore */ } return; }
      this.engine = engine;
      this.set({ status: 'ready', progress: null });
    } catch (e) {
      if (token !== this.loadToken) return;
      this.set({ status: 'error', error: friendlyError(e), progress: null });
    }
  }

  cancelStart() {
    this.loadToken++;
    if (this.abort) this.abort.abort();
    this.set({ status: 'off', progress: null });
  }

  validate(text) {
    const t = String(text || '').trim();
    if (!t) return 'Skriv något först.';
    if (t.length > MAX_INPUT_CHARS) return `Meddelandet är för långt för Milos lilla minne. Korta ner det till högst ${MAX_INPUT_CHARS} tecken.`;
    return null;
  }

  async send(text, { code = null, lang = null, context = null } = {}) {
    const problem = this.validate(text);
    if (problem) return { error: problem };
    if (this.status !== 'ready' || !this.engine) return { error: 'Starta Milo först.' };
    let attached = code ? String(code) : null;
    if (attached && attached.length > MAX_CODE_CHARS) attached = attached.slice(0, MAX_CODE_CHARS) + '\n… (resten av koden togs inte med)';
    const ctx = context ? { prompt: String(context.prompt || '').slice(0, 800), result: String(context.result || '').slice(0, 900) } : null;
    const solution = context && context.solution ? String(context.solution).slice(0, 2000) : '';
    const fallback = context && context.hint ? String(context.hint) : 'Läs uppgiften en gång till och jämför med exemplet i teorin. Ändra en sak i taget och kontrollera igen.';
    const user = { role: 'user', content: userContent(text.trim(), attached, lang, ctx), shown: text.trim(), code: attached || ctx ? true : undefined };
    this.messages.push(user);
    const reply = { role: 'assistant', content: '', pending: true };
    this.messages.push(reply);
    this.persist();
    const gen = ++this.genToken;
    this.set({ status: 'busy', slow: false });
    const slowTimer = this.timers.setTimeout(() => { if (gen === this.genToken) this.set({ slow: true }); }, SLOW_MS);
    const hardTimer = this.timers.setTimeout(() => { if (gen === this.genToken) this.stop('timeout'); }, TIMEOUT_MS);
    let raw = '';
    try {
      // Första frågan om just den här övningen: Milo frågar tillbaka först.
      // Bara ett kort fingeravtryck av facit sparas i samtalet, aldrig facit självt.
      const mark = solution ? fingerprint(solution) : null;
      // Den som uttryckligen ber om en ledtråd får den direkt (Masterplan V3): en
      // tvingande motfråga är ett hinder för den som redan är frustrerad.
      const lastUser = [...this.messages].reverse().find((m) => m.role === 'user');
      const wantsHint = /ledtråd|direkt|tips|hint/i.test(lastUser ? lastUser.content : '');
      const firstAsk = !wantsHint && !this.messages.slice(0, -2).some((m) => m.role === 'assistant' && m.task === mark);
      if (mark) reply.task = mark;
      let system = solution ? MILO_SYSTEM + solutionRules(solution, { firstAsk }) : MILO_SYSTEM;
      if (usesPixel(attached) || usesPixel(solution)) system += `\n\n${PIXEL_API[lang === 'csharp' ? 'csharp' : 'python']}`;
      const stream = await this.engine.chat(buildMessages(this.messages.slice(0, -1), system), { max_tokens: RESPONSE_TOKENS });
      for await (const delta of stream) {
        if (gen !== this.genToken) break;
        raw += delta;
        // Med facit visas inget förrän svaret är kontrollerat (bara "skriver"-prickarna).
        if (!solution) { reply.content = stripThinking(raw); this.emit(); }
      }
      if (gen !== this.genToken) return { stale: true };
      if (solution) {
        const answer = stripThinking(raw);
        const verdict = checkReply(answer, { solution, code: attached || '', prompt: ctx ? ctx.prompt : '' });
        reply.content = verdict.ok ? answer : `${fallback}\n\n(Det här är Kodstigs egen ledtråd. Milos svar visades inte, eftersom det kunde avslöja för mycket.)`;
        reply.checked = verdict.ok ? 'ok' : verdict.why;
      }
      reply.pending = false;
      if (!reply.content.trim()) { reply.role = 'error'; reply.content = 'Milo gav inget svar. Prova att formulera om dig.'; }
    } catch (e) {
      if (gen !== this.genToken) return { stale: true };
      reply.role = 'error';
      reply.pending = false;
      reply.content = friendlyError(e);
    } finally {
      this.timers.clearTimeout(slowTimer);
      this.timers.clearTimeout(hardTimer);
    }
    this.persist();
    this.set({ status: this.engine ? 'ready' : 'off', slow: false });
    return { ok: reply.role === 'assistant' };
  }

  stop(reason = 'user') {
    if (this.status !== 'busy') return;
    this.genToken++;
    try { this.engine && this.engine.interrupt(); } catch { /* ignore */ }
    const last = this.messages[this.messages.length - 1];
    if (last && last.pending) {
      last.pending = false;
      if (reason === 'timeout') { last.role = 'error'; last.content = 'Svaret tog för lång tid och avbröts. Prova en kortare fråga.'; }
      else if (!last.content) { last.role = 'note'; last.content = 'Svaret avbröts.'; }
      else last.content += ' …(avbrutet)';
    }
    this.persist();
    this.set({ status: this.engine ? 'ready' : 'off', slow: false });
  }

  clear() {
    if (this.status === 'busy') { try { this.engine && this.engine.interrupt(); } catch { /* ignore */ } }
    this.genToken++;
    this.messages = [];
    this.persist();
    this.set({ status: this.engine ? 'ready' : this.status === 'busy' ? 'off' : this.status, slow: false });
  }

  /** Vid utloggning: avbryt allt, släpp modellen och glöm samtalet. */
  async shutdown({ forget = true } = {}) {
    this.genToken++;
    this.loadToken++;
    if (this.abort) this.abort.abort();
    const engine = this.engine;
    this.engine = null;
    if (forget) {
      this.messages = [];
      try { this.storage && this.storage.removeItem(this.key); } catch { /* ignore */ }
    }
    this.set({ status: 'off', progress: null });
    this.listeners.clear();
    if (engine) { try { engine.interrupt(); } catch { /* ignore */ } try { await engine.unload(); } catch { /* ignore */ } }
  }
}
