import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyDemo, rememberDemo, demoTrack, DEMO_TRACK_STEPS } from '../../src/state/demo.js';
import { buildIcs } from '../../src/state/reminder.js';
import { weekSummary } from '../../src/state/streak.js';
import { HOOKS } from '../../src/content/hooks.js';
import { suggestTrack, weekPlan } from '../../src/state/plan.js';
import { emptyProfile, setPref } from '../../src/state/model.js';
import { loadAllTracks, LESSON_BY_ID } from '../../src/content/index.js';

const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };

test('demon minns spåret, äldre sparningar räknas som Python', () => {
  const s = mem();
  assert.equal(demoTrack(s), null);
  rememberDemo(s, 'web');
  assert.equal(demoTrack(s), 'web');
  s.setItem('kodstig.demo', JSON.stringify({ at: 'x' }));
  assert.equal(demoTrack(s), 'python');
  rememberDemo(s, 'okänt');
  assert.equal(demoTrack(s), 'python');
});

test('varje demosteg hittar sin övning i lektionen', async () => {
  await loadAllTracks();
  for (const [track, steps] of Object.entries(DEMO_TRACK_STEPS)) {
    for (const st of steps) {
      const l = LESSON_BY_ID.get(st.lesson);
      assert.ok(l && l.exercises, `${track}: ${st.lesson} finns`);
      assert.ok(l.exercises.findIndex(st.match) >= 0, `${track}: övningen finns i ${st.lesson}`);
    }
    const p = emptyProfile();
    assert.equal(applyDemo(p, (id) => LESSON_BY_ID.get(id), 1, track), steps.length, track);
  }
});

test('kalenderfilen är en daglig händelse med påminnelse', () => {
  const now = new Date(2026, 11, 19, 20, 0, 0);
  const ics = buildIcs({ hour: 19, url: 'https://x.test/#/lar', minutes: 5, now });
  assert.match(ics, /BEGIN:VCALENDAR\r\n/);
  assert.match(ics, /RRULE:FREQ=DAILY/);
  assert.match(ics, /DTSTART:20261220T190000/, 'klockan har passerat, så första gången är i morgon');
  assert.match(ics, /DTEND:20261220T190500/);
  assert.match(ics, /BEGIN:VALARM/);
  assert.match(ics, /DESCRIPTION:5 minuter räcker\. Fortsätt här: https:\/\/x\.test\/#\/lar/);
  const early = buildIcs({ hour: 19, url: 'u', now: new Date(2026, 11, 19, 8, 0) });
  assert.match(early, /DTSTART:20261219T190000/);
});

test('Din vecka jämför med förra veckan', () => {
  const p = emptyProfile();
  const now = new Date('2026-12-17T12:00:00'); // torsdag
  p.completed = { a: { at: '2026-12-15T10:00:00Z' }, b: { at: '2026-12-16T10:00:00Z' }, c: { at: '2026-12-09T10:00:00Z' }, d: { at: '2026-11-01T10:00:00Z' } };
  p.activity = { dev: { '2026-12-15': 600, '2026-12-08': 300, '2026-12-17': 30 } };
  p.bonuses = { 'review:2026-12-17': { at: 1 } };
  const w = weekSummary(p, now);
  assert.deepEqual(w.cur, { lessons: 2, minutes: 11, days: 3 });
  assert.deepEqual(w.prev, { lessons: 1, minutes: 5, days: 2 });
  assert.equal(w.isMonday, false);
});

test('planen föreslår spår efter mål, men eget val går före', () => {
  const p = emptyProfile();
  assert.equal(suggestTrack(p, 'web'), 'web');
  assert.equal(suggestTrack(p, 'apps'), 'csharp');
  assert.equal(suggestTrack(p, null), 'python');
  assert.equal(suggestTrack(p, 'web', 'csharp'), 'csharp');
  setPref(p, 'track', 'python');
  assert.equal(suggestTrack(p, 'web'), 'python');
  assert.equal(weekPlan(5).length, 4);
});

test('krokarna pekar på lektioner som finns', async () => {
  await loadAllTracks();
  for (const id of Object.keys(HOOKS)) assert.ok(LESSON_BY_ID.get(id), id);
});
