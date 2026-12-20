// Git-uppdrag: matchningen av en rad i .gitignore. Facit nedan är kontrollerat
// mot riktiga git (git ls-files --others --exclude-standard), 696 fall utan skillnad.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ignores, lintIgnore, checkIgnore } from '../../src/engine/gitignore.js';
import { ruleTask } from '../../src/content/missions.js';

const FILES = ['app.log', 'server/app.log', 'blogg.md', 'build/app.js', 'build/css/stil.css', 'src/build/verktyg.js', 'build.md', '.env', '.env.local', 'config/.env', 'tmp/a.txt', 'docs/tmp.txt', 'anteckningar.txt', 'a/b/c/d.txt', 'log/x.txt'];
// Mönster → de filer som git ignorerar.
const GIT = {
  '*.log': ['app.log', 'server/app.log'],
  '*log*': ['app.log', 'server/app.log', 'blogg.md', 'log/x.txt'],
  'log': ['log/x.txt'],
  'build/': ['build/app.js', 'build/css/stil.css', 'src/build/verktyg.js'],
  '/build/': ['build/app.js', 'build/css/stil.css'],
  'build/**': ['build/app.js', 'build/css/stil.css'],
  '**/build': ['build/app.js', 'build/css/stil.css', 'src/build/verktyg.js'],
  '.env': ['.env', 'config/.env'],
  '.env*': ['.env', '.env.local', 'config/.env'],
  'tmp/*.txt': ['tmp/a.txt'],
  '*.txt': ['tmp/a.txt', 'docs/tmp.txt', 'anteckningar.txt', 'a/b/c/d.txt', 'log/x.txt'],
  'a/**/d.txt': ['a/b/c/d.txt'],
  '*/*.txt': ['tmp/a.txt', 'docs/tmp.txt', 'log/x.txt'],
  '?pp.log': ['app.log', 'server/app.log'],
};

test('git-mönster: samma filer som riktiga git ignorerar', () => {
  for (const [p, want] of Object.entries(GIT)) {
    assert.deepEqual(FILES.filter((f) => ignores(p, f)), want, p);
  }
});

test('git-mönster: konstiga rader får ett vänligt besked och körs aldrig', () => {
  assert.equal(lintIgnore('').kind, 'empty');
  assert.equal(lintIgnore('!*.log').kind, 'bang');
  assert.equal(lintIgnore('# kommentar').kind, 'comment');
  assert.equal(lintIgnore('build\\app').kind, 'backslash');
  assert.equal(lintIgnore('min fil').kind, 'space');
  assert.equal(lintIgnore('[ab].log').kind, 'char');
  assert.equal(lintIgnore('(?=x)').kind, 'char');
  assert.equal(lintIgnore('*.log').ok, true);
});

test('git-uppdragen: förslagen klarar alla filer, och förklaringen säger varför', () => {
  for (const id of ['git-loggar', 'git-hemligt', 'git-bygg', 'git-tmp']) {
    const t = ruleTask(id);
    for (const ex of t.acceptedExamples) assert.equal(checkIgnore(t, ex).ok, true, `${id} ${ex}`);
  }
  const r = checkIgnore(ruleTask('git-bygg'), 'build/');
  assert.equal(r.first.input.fil, 'src/build/verktyg.js');
  assert.match(r.first.shown, /passar mappen src\/build\//);
});
