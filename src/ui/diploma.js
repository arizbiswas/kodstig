// Diplom och "Ditt år i kod" som bild. Ritas på en canvas i webbläsaren och
// laddas ner direkt. Namnet du skriver sparas inte och skickas ingenstans.

const FONT = '"Nunito Variable", Nunito, system-ui, sans-serif';
const INK = '#1f1a3d';
const ACCENT = '#6a4cff';
const SOFT = '#f4f1ff';

async function fontsReady() {
  try { await Promise.all([document.fonts.load(`800 40px ${FONT}`), document.fonts.load(`400 20px ${FONT}`)]); } catch { /* systemtypsnitt räcker */ }
}

function fitText(ctx, text, max, size, weight = 800) {
  let s = size;
  do { ctx.font = `${weight} ${s}px ${FONT}`; s -= 2; } while (ctx.measureText(text).width > max && s > 14);
}

function frame(ctx, w, h) {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = SOFT;
  ctx.fillRect(24, 24, w - 48, h - 48);
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 6;
  ctx.strokeRect(40, 40, w - 80, h - 80);
  ctx.lineWidth = 2;
  ctx.strokeRect(54, 54, w - 108, h - 108);
  // Pixelhörn, samma känsla som logotypen.
  ctx.fillStyle = ACCENT;
  // Varje hörn speglas så att vinkeln pekar ut mot kanten.
  for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const x = sx > 0 ? 40 : w - 40, y = sy > 0 ? 40 : h - 40;
    const box = (dx, dy, bw, bh) => ctx.fillRect(sx > 0 ? x + dx : x - dx - bw, sy > 0 ? y + dy : y - dy - bh, bw, bh);
    box(0, 0, 36, 12);
    box(0, 0, 12, 36);
    box(24, 24, 12, 12);
  }
}

const dateText = (iso) => new Date(iso || Date.now()).toLocaleDateString('sv-SE', { year: 'numeric', month: 'long', day: 'numeric' });

/** Ritar ett diplom. kind är 'grund' (grundkursen) eller 'hela' (hela spåret). */
export async function drawDiploma(canvas, { name, trackName, kind, lessons, chapters = [], at }) {
  await fontsReady();
  const w = 1600, h = 1130;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  frame(ctx, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = ACCENT;
  ctx.font = `800 34px ${FONT}`;
  ctx.fillText('▙ KODSTIG', w / 2, 170);
  ctx.fillStyle = INK;
  ctx.font = `800 96px ${FONT}`;
  ctx.fillText('Diplom', w / 2, 290);
  ctx.font = `400 34px ${FONT}`;
  ctx.fillText('Det här intygar att', w / 2, 380);
  fitText(ctx, name || 'Kodstig-eleven', w - 360, 80);
  ctx.fillText(name || 'Kodstig-eleven', w / 2, 480);
  ctx.fillStyle = ACCENT;
  ctx.fillRect(w / 2 - 300, 505, 600, 4);
  ctx.fillStyle = INK;
  ctx.font = `400 34px ${FONT}`;
  ctx.fillText(kind === 'hela' ? `har gått igenom hela spåret ${trackName} i Kodstig,` : `har gått igenom grundkursen i ${trackName} i Kodstig,`, w / 2, 580);
  ctx.fillText(`${lessons} lektioner med övningar och egna miniprojekt.`, w / 2, 630);
  if (chapters.length) {
    ctx.font = `400 24px ${FONT}`;
    ctx.fillStyle = '#4b4570';
    const line = chapters.join(' · ');
    const words = line.split(' ');
    let row = '', y = 710;
    for (const word of words) {
      const test = row ? `${row} ${word}` : word;
      if (ctx.measureText(test).width > w - 400 && row) { ctx.fillText(row, w / 2, y); row = word; y += 36; if (y > 820) break; } else row = test;
    }
    if (row && y <= 820) ctx.fillText(row, w / 2, y);
  }
  ctx.fillStyle = INK;
  ctx.font = `700 28px ${FONT}`;
  ctx.fillText(dateText(at), w / 2, 920);
  ctx.font = `400 20px ${FONT}`;
  ctx.fillStyle = '#4b4570';
  ctx.fillText('Kodstig är gratis och utan reklam. Diplomet skapades på din egen enhet.', w / 2, 980);
  return canvas;
}

/** Ritar "Ditt år i kod" som en kvadratisk bild att spara eller visa upp. */
export async function drawYear(canvas, stats, name = '') {
  await fontsReady();
  const w = 1080, h = 1080;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  frame(ctx, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = ACCENT;
  ctx.font = `800 30px ${FONT}`;
  ctx.fillText('▙ KODSTIG', w / 2, 150);
  ctx.fillStyle = INK;
  ctx.font = `800 72px ${FONT}`;
  ctx.fillText(`${name ? (/[sxz]$/i.test(name) ? name : `${name}s`) : 'Mitt'} år i kod`, w / 2, 245);
  ctx.font = `800 120px ${FONT}`;
  ctx.fillStyle = ACCENT;
  ctx.fillText(String(stats.year), w / 2, 370);
  const cells = [
    [stats.lessons, stats.lessons === 1 ? 'lektion' : 'lektioner'],
    [stats.days, stats.days === 1 ? 'dag med kod' : 'dagar med kod'],
    [stats.projects, stats.projects === 1 ? 'miniprojekt' : 'miniprojekt'],
    [stats.minutes, 'aktiva minuter'],
  ];
  cells.forEach(([n, label], i) => {
    const cx = i % 2 ? w * 0.7 : w * 0.3;
    const cy = 500 + Math.floor(i / 2) * 170;
    ctx.fillStyle = INK;
    ctx.font = `800 84px ${FONT}`;
    ctx.fillText(String(n), cx, cy);
    ctx.font = `400 30px ${FONT}`;
    ctx.fillStyle = '#4b4570';
    ctx.fillText(label, cx, cy + 44);
  });
  // Lektioner per månad som små staplar.
  const max = Math.max(1, ...stats.perMonth);
  const bw = 40, gap = 18, x0 = (w - (12 * bw + 11 * gap)) / 2, base = 945;
  stats.perMonth.forEach((n, i) => {
    const bh = Math.round((n / max) * 90);
    ctx.fillStyle = n ? ACCENT : '#d9d2ff';
    ctx.fillRect(x0 + i * (bw + gap), base - Math.max(6, bh), bw, Math.max(6, bh));
    ctx.fillStyle = '#4b4570';
    ctx.font = `700 18px ${FONT}`;
    ctx.fillText('JFMAMJJASOND'[i], x0 + i * (bw + gap) + bw / 2, base + 26);
  });
  ctx.fillStyle = '#4b4570';
  ctx.font = `400 24px ${FONT}`;
  ctx.fillText(stats.tracks.length ? `Språk: ${stats.tracks.join(', ')}` : 'Lektioner per månad', w / 2, 830);
  return canvas;
}

export function saveCanvas(canvas, filename) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      resolve();
    }, 'image/png');
  });
}

export const fileSafe = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'kodstig';
