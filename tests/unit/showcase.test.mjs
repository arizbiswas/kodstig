import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyProfile, completeLesson, claimBonus, addActivity } from '../../src/state/model.js';
import { TRACKS, LESSONS, LESSON_BY_ID, loadAllTracks } from '../../src/content/index.js';
import { projectCode, myProjects, baseLessons, diplomaStatus, earnedBadges, yearInCode, BADGES, BADGE_GROUPS, unseenBadges, recordBadges, badgeToastText } from '../../src/state/showcase.js';
import { normalize, merge, setLab } from '../../src/state/model.js';
import { buildStaticPages, firstLesson, slug, counts, SITE } from '../../scripts/static-pages.mjs';
import { GLOSSARY } from '../../src/content/glossary.js';

await loadAllTracks();

test('Mina projekt: koden från lösta delar, Python får alla delar och C# den sista', () => {
  const py = LESSON_BY_ID.get('py-budget');
  const cs = LESSON_BY_ID.get('cs-budget');
  const p = emptyProfile();
  completeLesson(p, 'py-budget', '2026-03-01T10:00:00Z');
  completeLesson(p, 'cs-budget', '2026-04-01T10:00:00Z');
  const codeIdx = (l) => l.exercises.map((e, i) => (e.type === 'code' ? i : -1)).filter((i) => i >= 0);
  const [a, b] = codeIdx(py);
  p.lessons['py-budget'] = { step: 0, answers: { [a]: 'def a():\n    return 1\n', [b]: 'def b():\n    return 2' }, solved: { [a]: true, [b]: true }, missed: [], ts: 1 };
  const csIdx = codeIdx(cs);
  p.lessons['cs-budget'] = { step: 0, answers: { [csIdx[0]]: 'första', [csIdx[1]]: 'andra', [csIdx[2]]: 'ej löst' }, solved: { [csIdx[0]]: true, [csIdx[1]]: true }, missed: [], ts: 1 };
  assert.match(projectCode(py, p.lessons['py-budget']), /# Del 1\ndef a\(\):[\s\S]*# Del 2\ndef b/);
  assert.equal(projectCode(cs, p.lessons['cs-budget']), 'andra');
  const list = myProjects(p);
  assert.deepEqual(list.map((x) => x.id), ['cs-budget', 'py-budget'], 'nyast först');
  assert.equal(list[0].lang, 'csharp');
  assert.equal(list[1].title, 'En robust budget');
  // Ett påbörjat men inte avklarat projekt syns inte, och Git har ingen kod att visa.
  completeLesson(p, 'git-mini');
  assert.equal(myProjects(p).length, 2);
});

test('Diplom: grundkursen räcker för ett diplom, uttestade kapitel räknas', () => {
  const p = emptyProfile();
  assert.equal(diplomaStatus(p, 'python').kind, null);
  const base = baseLessons('python');
  assert.ok(base.length > 20 && base.every((l) => l.chapterIndex < 6 && !l.pixel));
  for (const l of base.slice(1)) completeLesson(p, l.id, '2026-05-01T00:00:00Z');
  assert.equal(diplomaStatus(p, 'python').kind, null, 'en lektion saknas');
  p.skipped[base[0].chapterId] = { at: '2026-05-02T00:00:00Z' };
  const d = diplomaStatus(p, 'python');
  assert.equal(d.kind, 'grund');
  assert.equal(d.baseDone, d.baseTotal);
  for (const l of LESSONS.filter((x) => x.trackId === 'python' && !x.pixel)) completeLesson(p, l.id);
  assert.equal(diplomaStatus(p, 'python').kind, 'hela');
});

test('Märken räknas fram ur profilen och har unika id:n', () => {
  assert.equal(new Set(BADGES.map((b) => b.id)).size, BADGES.length);
  const p = emptyProfile();
  assert.ok(earnedBadges(p).every((b) => !b.ok));
  completeLesson(p, 'py-print');
  completeLesson(p, 'cs-hello');
  completeLesson(p, LESSONS.find((l) => l.trackId === 'web').id);
  completeLesson(p, 'py-budget');
  for (let i = 1; i <= 7; i++) claimBonus(p, `review:2026-06-0${i}`);
  claimBonus(p, 'master:py1');
  const ok = Object.fromEntries(earnedBadges(p).map((b) => [b.id, b.ok]));
  assert.equal(ok.first, true);
  assert.equal(ok.polyglot, true);
  assert.equal(ok.project, true);
  assert.equal(ok.review7, true);
  assert.equal(ok.master, true);
  assert.equal(ok.ten, false);
  assert.equal(ok.diploma, false);
});

test('Fler märken: grupper, räknare, hemliga märken och spår', () => {
  assert.ok(BADGES.length >= 40);
  const groups = new Set(BADGE_GROUPS.map((g) => g.id));
  assert.ok(BADGES.every((b) => groups.has(b.group) && b.icon && b.label && b.desc), 'varje märke har grupp, ikon och text');
  assert.ok(BADGES.filter((b) => b.group === 'secret').every((b) => b.hint), 'hemliga märken har en ledtråd');
  const p = emptyProfile();
  // Lördag 6 juni 2026 kl 07.30 lokal tid: morgon och helg.
  completeLesson(p, 'py-print', new Date(2026, 5, 6, 7, 30).toISOString());
  completeLesson(p, LESSONS.find((l) => l.trackId === 'sql').id, new Date(2026, 5, 16, 15).toISOString());
  completeLesson(p, LESSONS.find((l) => l.pixel && l.trackId === 'python').id, new Date(2026, 5, 16, 16).toISOString());
  for (let i = 1; i <= 3; i++) claimBonus(p, `daily:2026-06-1${i}`);
  setLab(p, 'python', 'print("hej")');
  p.skipped.py1 = { at: '2026-06-16T10:00:00Z' };
  const by = Object.fromEntries(earnedBadges(p).map((b) => [b.id, b]));
  for (const id of ['py1', 'sql1', 'pixel', 'morning', 'weekend', 'comeback', 'daily1', 'lab', 'skip']) assert.equal(by[id].ok, true, id);
  for (const id of ['cs1', 'ai1', 'daily10', 'ten', 'alltracks']) assert.equal(by[id].ok, false, id);
  assert.equal(by.daily10.have, 3);
  assert.equal(by.daily10.need, 10);
  assert.equal(by.alltracks.have, 2);
  assert.equal(by.ten.have, 3);
});

test('Nya märken sparas en gång, och gamla profiler får sina märken tyst', () => {
  const p = emptyProfile();
  assert.equal(p.badgesReady, true);
  assert.deepEqual(unseenBadges(p), []);
  completeLesson(p, 'py-print');
  const fresh = unseenBadges(p).map((b) => b.id);
  assert.ok(fresh.includes('first') && fresh.includes('py1'));
  recordBadges(p, fresh, '2026-06-01T10:00:00Z');
  assert.deepEqual(unseenBadges(p), []);
  assert.equal(earnedBadges(p).find((b) => b.id === 'first').at, '2026-06-01T10:00:00Z');
  assert.match(badgeToastText([BADGES[0]]), /Nytt märke: Första steget/);
  assert.match(badgeToastText(BADGES.slice(0, 2)), /Nya märken: Första steget, Tio lektioner/);
  assert.match(badgeToastText(BADGES.slice(0, 5)), /5 nya märken/);
  // En profil från före märkeslistan (har framsteg men inget badgesReady).
  const old = normalize({ completed: { 'py-print': { at: '2026-01-01T00:00:00Z' } } });
  assert.equal(old.badgesReady, false);
  assert.equal(normalize({}).badgesReady, true);
  // Sammanslagning: tidigaste datumet vinner, och båda sidor måste vara klara.
  const a = normalize(JSON.parse(JSON.stringify(p)));
  const b = normalize(JSON.parse(JSON.stringify(p)));
  b.badges.first = { at: '2026-05-01T10:00:00Z' };
  b.badges.ten = { at: '2026-07-01T10:00:00Z' };
  const m = merge(a, b);
  assert.equal(m.badges.first.at, '2026-05-01T10:00:00Z');
  assert.ok(m.badges.ten);
  assert.equal(m.badgesReady, true);
  assert.equal(merge(a, old).badgesReady, false);
});

test('Året i kod räknar bara det valda året', () => {
  const p = emptyProfile();
  completeLesson(p, 'py-print', '2025-12-31T12:00:00Z');
  completeLesson(p, 'py-var', '2026-02-03T12:00:00Z');
  completeLesson(p, 'py-budget', '2026-02-10T12:00:00Z');
  completeLesson(p, 'cs-hello', '2026-07-01T12:00:00Z');
  addActivity(p, 'dev', '2026-02-03', 600);
  addActivity(p, 'dev', '2026-03-09', 300);
  addActivity(p, 'dev', '2025-11-01', 900);
  const y = yearInCode(p, 2026);
  assert.equal(y.lessons, 3);
  assert.equal(y.projects, 1);
  assert.equal(y.minutes, 15);
  assert.equal(y.days, 4, '3 lektionsdagar + 1 dag med bara aktivitet');
  assert.equal(y.bestMonth, 'februari');
  assert.deepEqual(y.tracks.sort(), ['C#', 'Python']);
  assert.equal(yearInCode(p, 2025).lessons, 1);
  assert.equal(yearInCode(p, 2024).bestMonth, null);
});

test('Statiska sidor: en sida per begrepp, interna länkar fungerar och inget hämtas utifrån', () => {
  const files = buildStaticPages();
  assert.equal(Object.keys(files).filter((f) => f.startsWith('begrepp/')).length, GLOSSARY.length + 1);
  assert.equal(new Set(GLOSSARY.map((g) => slug(g.term))).size, GLOSSARY.length, 'unika adresser');
  for (const f of ['innehall.html', 'om.html', 'skola.html', 'llms.txt', 'robots.txt', 'sitemap.xml', 'begrepp/index.html']) assert.ok(files[f], f);
  const known = new Set([...Object.keys(files), 'index.html', 'companions/milo.svg']);
  for (const [path, html] of Object.entries(files)) {
    if (!path.endsWith('.html')) continue;
    assert.match(html, /<html lang="sv">/);
    assert.match(html, /<title>[^<]+<\/title>/);
    assert.match(html, /<meta name="description" content="[^"]{20,}">/);
    assert.equal((html.match(/<h1>/g) || []).length, 1, `${path} har en h1`);
    assert.doesNotMatch(html, /<script|<img|https:\/\/fonts\./, `${path} laddar inget utifrån`);
    const dir = path.includes('/') ? path.slice(0, path.lastIndexOf('/') + 1) : '';
    for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
      if (/^https?:/.test(href)) { assert.ok(href.startsWith(SITE) || href === 'https://github.com/arizbiswas/kodstig', `${path}: ${href}`); continue; }
      const clean = href.split('#')[0];
      const target = new URL(clean || './', `https://x/${dir}`).pathname.slice(1);
      const resolved = target === '' || target.endsWith('/') ? `${target}index.html` : target;
      assert.ok(known.has(resolved), `${path}: ${href} -> ${resolved}`);
    }
  }
  const c = counts();
  assert.equal(c.lessons, LESSONS.length);
  assert.match(files['innehall.html'], new RegExp(`${c.lessons} lektioner`));
  assert.match(files['sitemap.xml'], /begrepp\/variabel\.html/);
  assert.match(files['robots.txt'], /Sitemap: https:\/\/.+sitemap\.xml/);
  assert.ok(files['llms.txt'].startsWith('# Kodstig\n\n> '));
});

test('Varje begrepp i ordlistan pekar på en lektion i sitt eget spår om en sådan finns', () => {
  const missing = GLOSSARY.filter((g) => !firstLesson(g)).map((g) => g.term);
  assert.ok(missing.length <= 2, `utan lektion: ${missing.join(', ')}`);
  assert.equal(firstLesson(GLOSSARY.find((g) => g.term === 'Flexbox')).track.id, 'web');
  assert.equal(firstLesson(GLOSSARY.find((g) => g.term === 'Variabel')).id, 'py-var');
});

test('fakta för skolor och kartan mot Lgr22', () => {
  const files = buildStaticPages();
  const skola = files['skola.html'];
  for (const w of ['Inget konto behövs', 'Inga elevdata lämnar enheten', 'cookie-ruta', 'dataskyddsombudet', 'picsum.photos', 'Starta Milo']) assert.ok(skola.includes(w), w);
  assert.ok(!/<script/i.test(skola), 'inga skript');
  const inn = files['innehall.html'];
  assert.ok(inn.includes('id="laroplan"'));
  // Citaten ur Lgr22, ordagrant (kontrollerade mot Skolverket 20 dec 2026).
  for (const q of ['Hur algoritmer skapas, testas och förbättras vid programmering.', 'Programmering i visuella programmeringsmiljöer.', 'Styrning av egna konstruktioner eller andra föremål med programmering.']) assert.ok(inn.includes(q), q);
  assert.ok(files['sitemap.xml'].includes('skola.html'));
});
