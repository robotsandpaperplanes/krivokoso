import { pilotRussian } from '../curriculum/content/pilot.js';
import { checkPlayground } from './test-playground.mjs';
import { checkPilot } from './test-pilot.mjs';
import assert from 'node:assert/strict';
import { buildTestCatalog } from './build-test-catalog.mjs';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { extname, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, firefox, webkit } from 'playwright';
import { testEvidence } from './test-evidence.mjs';
import { testPersistence } from './test-persistence.mjs';
import { testAudio } from './test-audio.mjs';
import { testInput } from './test-input.mjs';
import { testRhythm } from './test-rhythm-engine.mjs';

const { values } = parseArgs({ options: {
  url: { type: 'string' },
  engine: { type: 'string', default: 'chromium' },
  'previous-dist': { type: 'string' },
  'previous-app': { type: 'string' },
  'screenshots-dir': { type: 'string' },
} });
const root = resolve(import.meta.dirname, '..');
const axeSource = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const coursePath = '/courses/major-minor-triads-pilot';
const lessonPath = coursePath + '/lessons/pilot-04-major-triad';
const courseTitle = 'Hear and build major and minor triads';
const lessonTitle = 'Build C major';
const legacyRecords = {
  'nota-progress-v1': '{"completed":["baseline-fixture"]}',
  'nota-kit-preferences-v1': '{"language":"es","notation":"solfege","volume":31}',
  'nota-pilot-course-v1': '{"version":1,"fixture":"original-research-progress"}',
  'nota-account-data-v1:fixture-account': '{"version":1,"fixture":"account-progress"}',
};
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
};

async function serveBuild(fixtureBuild) {
  const { outputDirectory, rewrites, redirects } = JSON.parse(await readFile(resolve(root, 'vercel.json'), 'utf8'));
  const directory = fixtureBuild ?? resolve(root, outputDirectory);
  assert(existsSync(resolve(directory, 'index.html')), 'Run npm run build first or pass --url.');
  const compile = ({ source, destination }) => ({
    match: new RegExp('^' + source.replaceAll('.', '\\.').replace(/:\w+\*/g, '(.+)').replace(/:\w+/g, '([^/]+)') + '/?$'),
    destination,
  });
  const rules = rewrites.map(compile);
  const links = redirects.map(compile);
  const server = createServer(async (req, res) => {
    try {
      const { pathname, search } = new URL(req.url, 'http://127.0.0.1');
      const redirect = links.find(rule => rule.match.test(pathname));
      if (redirect) {
        const [, tail] = pathname.match(redirect.match);
        const destination = redirect.destination.replace(':path*', () => tail);
        res.writeHead(307, { location: destination + search }).end();
        return;
      }
      const buildPath = name => resolve(directory, '.' + name);
      const path = buildPath(decodeURIComponent(pathname));
      assert(path === directory || path.startsWith(directory + sep));
      const staticPath = pathname.endsWith('/') ? resolve(path, 'index.html') : path;
      const rewrite = rules.find(rule => rule.match.test(pathname));
      const directFile = await stat(staticPath).then(info => info.isFile(), () => false);
      const file = directFile || !rewrite ? staticPath : buildPath(rewrite.destination);
      const data = await readFile(file);
      res.setHeader('content-type', types[extname(file)] ?? 'application/octet-stream');
      res.end(data);
    } catch {
      res.writeHead(404).end();
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return server;
}

const engine = { chromium, firefox, webkit }[values.engine];
assert([chromium, firefox, webkit].includes(engine), 'Expected chromium, firefox or webkit');
assert(!values.url || engine === chromium, 'Focused engine checks require a local build');
const server = values.url ? undefined : await serveBuild();
const origin = new URL(values.url ?? `http://127.0.0.1:${server.address().port}`).origin;
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ??
  (existsSync(chromium.executablePath()) ? undefined : '/usr/bin/chromium');
const browser = await engine.launch(engine === chromium ? { executablePath } : {}).catch(error => {
  server?.close();
  throw error;
});

async function shot(page, name) {
  if (!values['screenshots-dir']) return;
  await mkdir(values['screenshots-dir'], { recursive: true });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: resolve(values['screenshots-dir'], name + '.jpg'),
    fullPage: true,
    type: 'jpeg',
    quality: 86,
  });
}

async function observeAudioAndNotes(context) {
  await context.addInitScript(() => {
    const original = window.AudioContext;
    const qa = { contexts: [], oscillators: 0, gains: [], notes: [], instrument: [] };
    window.notaQa = qa;
    if (original) window.AudioContext = class extends original {
      constructor(...args) {
        super(...args);
        qa.contexts.push(this);
      }
      createOscillator() {
        qa.oscillators++;
        return super.createOscillator();
      }
    };
    const setTargetAtTime = AudioParam.prototype.setTargetAtTime;
    AudioParam.prototype.setTargetAtTime = function(value, ...args) {
      qa.gains.push(value);
      return setTargetAtTime.call(this, value, ...args);
    };
    window.addEventListener('nota-audio-notes', ({ detail }) => qa.notes.push([...detail.notes]));
    for (const type of ['noteon', 'noteoff']) {
      window.addEventListener(type, ({ detail }) => qa.instrument.push({
        type, midi: detail.midi, voiceId: detail.voiceId, source: detail.source,
      }));
    }
  });
}

async function open(page, path) {
  const response = await page.goto(new URL(path, origin).href, { waitUntil: 'domcontentloaded' });
  assert.equal(response?.status(), 200, path);
}

async function step(page, title) {
  return page.getByRole('heading', { name: title, exact: true }).waitFor();
}

function control(page, name) {
  return page.getByRole('button', { name, exact: true });
}

function key(page, midi) {
  return page.locator(`nota-piano [data-midi="${midi}"]`);
}

async function next(page, title, label = 'Next') {
  await control(page, label).click();
  await step(page, title);
}

async function selectNotes(page, notes) {
  for (const midi of notes) await key(page, midi).click();
}

async function waitSaved(page, label = 'Progress saved') {
  await page.getByText(label, { exact: true }).waitFor();
}

async function readLearner(page) {
  return page.evaluate(async () => {
    const connection = await new Promise((resolve, reject) => {
      const request = indexedDB.open('nota-v2');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise((resolve, reject) => {
        const request = connection.transaction('learners').objectStore('learners').get(['guest', 'local-guest']);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    } finally {
      connection.close();
    }
  });
}

async function auditAccessibility(page) {
  await page.addScriptTag({ path: axeSource });
  const defects = await page.evaluate(async () => {
    const { violations } = await window.axe.run({
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
    });
    return violations.map(({ id, nodes }) => ({ id, selectors: nodes.map(node => node.target.join(' ')) }));
  });
  assert.deepEqual(defects, [], 'Accessibility checks');
}

async function checkInputs(page) {
  const piano = key(page, 60);
  await piano.focus();
  await page.keyboard.down('Space');
  await page.locator('nota-piano [data-midi="60"].is-playing').waitFor();
  await page.waitForFunction(() => window.notaQa.contexts.some(context => context.state === 'running') &&
    window.notaQa.notes.at(-1)?.includes(60));
  await page.keyboard.up('Space');
  await page.waitForFunction(() => window.notaQa.notes.at(-1)?.length === 0);
  const relevant = await page.evaluate(() => window.notaQa.instrument.slice(-2));
  assert.deepEqual(relevant.map(({ type, midi }) => [type, midi]), [['noteon', 60], ['noteoff', 60]]);
  assert.equal(relevant[0].voiceId, relevant[1].voiceId);

  const bounds = await piano.boundingBox();
  assert(bounds);
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height - 5);
  await page.mouse.down();
  await page.locator('nota-piano [data-midi="60"].is-playing').waitFor();
  await page.dispatchEvent('nota-piano', 'pointercancel', { pointerId: 1, pointerType: 'mouse' });
  await page.locator('nota-piano [data-midi="60"].is-playing').waitFor({ state: 'hidden' });
  await page.mouse.up();
  await page.waitForFunction(() => window.notaQa.notes.at(-1)?.length === 0);
  assert.equal(await page.evaluate(() => window.notaQa.contexts.length), 1, 'Instrument and interface cues share one context');
}

async function checkExamples(page) {
  await next(page, 'Hear each note');
  await control(page, 'Listen').click();
  await page.waitForFunction(() => window.notaQa.notes.at(-1)?.includes(60));
  const until = await page.evaluate(() => window.notaQa.notes.length);
  await page.waitForFunction(start => window.notaQa.notes.slice(start).some(notes => notes.includes(64)), until);
  await page.waitForFunction(start => window.notaQa.notes.slice(start).some(notes => notes.includes(67)), until);
  await shot(page, '04-sequence');

  await control(page, 'Listen').click();
  await page.waitForFunction(() => window.notaQa.notes.at(-1)?.includes(60));
  await next(page, 'Hear the chord');
  const cancelledAt = await page.evaluate(() => window.notaQa.notes.length);
  await page.waitForFunction(() => window.notaQa.notes.at(-1)?.length === 0);
  // Wait beyond the next scheduled note to detect stale arpeggio timers.
  await page.waitForTimeout(950);
  assert.deepEqual(await page.evaluate(start => window.notaQa.notes.slice(start).filter(notes => notes.length), cancelledAt), []);

  await control(page, 'Listen').click();
  await page.waitForFunction(() => JSON.stringify(window.notaQa.notes.at(-1)) === '[60,64,67]');
  await next(page, 'Build with labels');
  await page.waitForFunction(() => window.notaQa.notes.at(-1)?.length === 0);
}

async function assertLegacyRecords(page) {
  assert.deepEqual(await page.evaluate(() => Object.fromEntries(Object.entries(localStorage))), legacyRecords,
    'F08 legacy storage must remain intact');
}

async function checkWorkspace(page) {
  const link = name => page.getByRole('link', { name, exact: true });
  const active = page.locator('header nav [aria-current]');
  await open(page, '/');
  await step(page, 'Courses');
  assert.equal(await active.getAttribute('aria-current'), 'page');
  assert.equal(await page.locator('main a[href^="/courses/"]').count(), 1);
  await auditAccessibility(page);
  await link('Playground').press('Enter');
  await page.locator('h1:focus').filter({ hasText: 'Playground' }).waitFor();
  await auditAccessibility(page);
  await shot(page, 'workspace-tablet-playground');
  await page.reload();
  await step(page, 'Playground');
  assert.equal(await active.innerText(), 'Playground');
  await page.goBack();
  await step(page, 'Courses');
  await page.getByRole('link', { name: new RegExp(courseTitle) }).press('Enter');
  await step(page, courseTitle);
  assert.equal(await active.getAttribute('aria-current'), 'location');
  await link('Start course').press('Enter');
  await page.locator('h1:focus').waitFor();
  await control(page, 'Next').click();
  await waitSaved(page);
  const saved = await readLearner(page);
  await link('Back to course').click();
  await link('Resume lesson').waitFor();
  await page.reload();
  await link('Resume lesson').click();
  await page.getByText('Step 2 of 8', { exact: true }).waitFor();
  assert.deepEqual(await readLearner(page), saved);
  await link('Back to course').click();
  await link('Back to courses').click();
  await step(page, 'Courses');
  assert.equal(await page.getByRole('progressbar').getAttribute('value'), '0');
}

async function checkCourseJourney(page) {
  await open(page, '/');
  await step(page, 'Courses');
  await assertLegacyRecords(page);
  await shot(page, '01-courses');
  await page.getByRole('link', { name: new RegExp(courseTitle) }).click();
  await step(page, courseTitle);
  await page.getByRole('progressbar', { name: 'Course progress' }).and(page.locator('[value="0"]')).waitFor();
  await shot(page, '02-course');
  await auditAccessibility(page);
  await page.getByRole('link', { name: new RegExp(lessonTitle) }).click();
  await step(page, 'Three notes together');
  await assertLegacyRecords(page);
  await shot(page, '03-lesson-intro');
  await next(page, 'The C-major pattern');
  await next(page, 'Predict the missing note');
  assert.equal(await page.evaluate(() => window.notaQa.contexts.length), 1, 'Tactile navigation can activate audio');
  await checkInputs(page);
  await checkExamples(page);

  assert(await control(page, 'Next').isDisabled());
  await selectNotes(page, [60, 63, 67]);
  await control(page, 'Check answer').click();
  await page.getByText(/From C, the third is four semitones above/).waitFor();
  await shot(page, '05-incorrect-triad');
  await auditAccessibility(page);
  await control(page, 'Hint').click();
  await page.getByText(/Choose one C, one E and one G/).waitFor();
  await waitSaved(page);
  await shot(page, '06-configured-hint');

  await assertLegacyRecords(page);
  await page.reload();
  await step(page, 'Build with labels');
  await assertLegacyRecords(page);
  await page.getByText(/From C, the third is four semitones above/).waitFor();
  await page.getByText(/Choose one C, one E and one G/).waitFor();
  await page.locator('.block-answer').filter({ hasText: /3\/3/ }).waitFor();

  await control(page, 'Clear answer').click();
  await selectNotes(page, [79, 72, 76]);
  await control(page, 'Check answer').click();
  await page.getByText(/C, E and G form C major in any octave/).waitFor();
  assert(await control(page, 'Check answer').isDisabled());
  await shot(page, '07-correct-triad');
  await next(page, 'Build from intervals');
  await selectNotes(page, [60, 64, 67]);
  await control(page, 'Check answer').click();
  await next(page, 'Name the note’s role');
  const rootChoice = page.getByRole('radio', { name: 'Root', exact: true });
  const thirdChoice = page.getByRole('radio', { name: 'Third', exact: true });
  await rootChoice.focus();
  await page.keyboard.press('ArrowRight');
  await thirdChoice.and(page.locator('[aria-checked="true"]')).waitFor();
  await control(page, 'Check answer').click();
  await page.getByText(/E is the third above the root C/).waitFor();
  await shot(page, '08-knowledge-check');
  await next(page, 'Root, third, fifth');
  await next(page, 'C major built');
  await next(page, 'Lesson complete', 'Finish lesson');
  await shot(page, '09-completion');
  await page.getByRole('link', { name: /Return to course/ }).click();
  await step(page, courseTitle);
  await page.getByRole('progressbar', { name: 'Course progress' }).and(page.locator('[value="1"]')).waitFor();
  await assertLegacyRecords(page);
  await page.reload();
  await page.getByRole('progressbar', { name: 'Course progress' }).and(page.locator('[value="1"]')).waitFor();
  await assertLegacyRecords(page);
  await shot(page, '10-restored-course-progress');
  await page.getByRole('link', { name: new RegExp(lessonTitle) }).click();
  await step(page, 'Lesson complete');

  const record = await readLearner(page);
  const session = Object.values(record.sessions)[0];
  assert.equal(session.lessonId, 'pilot-04-major-triad');
  assert.equal(session.stateVersion, 1);
  assert.equal(session.index, 9);
  assert.equal(session.currentBlockId, 'finish');
  assert.equal(session.schemaVersion, 1);
  assert.equal(Object.hasOwn(session, 'attempts'), false, 'Attempt records belong to a separate collection');
  assert(session.runId, 'A saved session has a run identity');
  const attempts = Object.values(record.attempts);
  assert.deepEqual(session.attemptIds, attempts.map(entry => entry.attemptId));
  assert.equal(new Set(attempts.map(entry => entry.attemptId)).size, attempts.length);
  assert(attempts.every(entry => entry.runId === session.runId && entry.contentVersion === session.contentVersion));
  const guided = attempts.filter(entry => entry.blockId === 'guided-chord');
  assert.deepEqual(guided.map(({ attempt, correct, answer, hintsUsed }) => ({ attempt, correct, answer, hintsUsed })), [
    { attempt: 1, correct: false, answer: [60, 63, 67], hintsUsed: 0 },
    { attempt: 2, correct: true, answer: [79, 72, 76], hintsUsed: 1 },
  ]);
  const completion = Object.values(record.completions)[0];
  assert.equal(completion.lessonId, 'pilot-04-major-triad');
  assert.equal(completion.runId, session.runId);
  await assertLegacyRecords(page);
}

async function checkMatchViewport(page) {
  const instrument = page.locator('.nk-instrument-viewport');
  const before = await instrument.boundingBox();
  await selectNotes(page, [64]);
  await key(page, 64).and(page.locator('[data-nk-highlighted]')).waitFor();
  await key(page, 76).and(page.locator('[data-nk-highlighted]')).waitFor();
  await switchInstrument(page, 'Guitar');
  await page.locator('nota-fretboard [data-string="0"][data-fret="0"]').waitFor();
  const after = await instrument.boundingBox();
  assert(before && after && Math.abs(before.width - after.width) < 1 && Math.abs(before.height - after.height) < 1,
    `Instrument viewport dimensions changed from ${JSON.stringify(before)} to ${JSON.stringify(after)}`);
  const openString = page.locator('nota-fretboard [data-string="0"][data-fret="0"]');
  assert.equal(await openString.getAttribute('data-midi'), '64');
  await openString.and(page.locator('[data-nk-highlighted]')).waitFor();
  await openString.focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-midi')), '65');
  await page.keyboard.press('Space');
  const events = await page.evaluate(() => window.notaQa.instrument.slice(-2));
  assert.deepEqual(events.map(({ type, midi }) => [type, midi]), [['noteon', 65], ['noteoff', 65]]);
}

async function selectPreference(page, title, option) {
  await page.getByRole('combobox', { name: title, exact: true }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}

async function switchInstrument(page, label) {
  await control(page, 'Preferences').click();
  await selectPreference(page, 'Instrument', label);
  await control(page, 'Close').click();
  // F09 Wait for native dialog dismissal and focus return before testing note navigation.
  await control(page, 'Preferences').and(page.locator(':focus')).waitFor();
}

async function goToGuidedPractice(page) {
  await next(page, 'The C-major pattern');
  await next(page, 'Predict the missing note');
  await key(page, 60).click();
  await next(page, 'Hear each note');
  await control(page, 'Listen').click();
  await next(page, 'Hear the chord');
  await control(page, 'Listen').click();
  await next(page, 'Build with labels');
}

async function checkPreferences(page) {
  await open(page, lessonPath);
  await step(page, 'Three notes together');
  await goToGuidedPractice(page);
  await selectNotes(page, [60]);
  await waitSaved(page);
  const initial = await readLearner(page);
  const runId = Object.values(initial.sessions)[0].runId;

  await control(page, 'Preferences').click();
  await selectPreference(page, 'Theme', 'Light');
  const volume = page.getByRole('slider', { name: 'Output level' });
  await volume.focus();
  await page.keyboard.press('End');
  await volume.and(page.locator('[aria-valuenow="100"]')).waitFor();
  await page.waitForFunction(() => window.notaQa.gains.some(gain => Math.abs(gain - 0.55) < 0.0001));
  const sound = page.getByRole('switch', { name: 'Sound', exact: true });
  await sound.click();
  await sound.and(page.locator('[aria-checked="false"]')).waitFor();
  await control(page, 'Close').click();

  const oscillators = await page.evaluate(() => window.notaQa.oscillators);
  await selectNotes(page, [64]);
  assert.equal(await page.evaluate(() => window.notaQa.oscillators), oscillators);
  await control(page, 'Preferences').click();
  await page.getByRole('switch', { name: 'Sound', exact: true }).click();
  await selectPreference(page, 'Note names', 'Solfege');
  await selectPreference(page, 'Language', 'Русский');
  await control(page, 'Закрыть').click();
  assert.equal(await page.locator('html').getAttribute('lang'), 'ru');
  await page.locator('[data-nota-theme="light"]').waitFor();
  await step(page, 'Build with labels');
  await page.getByText('Select C as root, E as major third and G as perfect fifth.').waitFor();
  await page.getByText(/Выбрано.*До/).waitFor();
  await control(page, 'Проверить ответ').waitFor();
  await shot(page, '13-russian-localization');
  await waitSaved(page, 'Прогресс сохранён');
  await page.reload();
  await step(page, 'Build with labels');
  await control(page, 'Проверить ответ').waitFor();
  assert.equal(await page.locator('html').getAttribute('lang'), 'ru');
  const after = await readLearner(page);
  assert.equal(Object.values(after.sessions)[0].runId, runId);
  assert.equal(after.preferences.theme, 'light');
  assert.equal(after.preferences.language, 'ru');
  assert.equal(after.preferences.notation, 'solfege');
  assert.equal(after.preferences.volume, 100);
  assert.equal(after.preferences.sound, true);

  const active = key(page, 67);
  await active.focus();
  await page.keyboard.down('Space');
  await page.waitForFunction(() => window.notaQa.contexts.some(context => context.state === 'running') &&
    window.notaQa.notes.at(-1)?.includes(67));
  await page.getByRole('link', { name: /К курсу/ }).click();
  await page.keyboard.up('Space');
  await step(page, pilotRussian.title);
  await page.waitForFunction(() => window.notaQa.notes.at(-1)?.length === 0);
}

async function checkSecondLesson(page, fixtureOrigin) {
  await open(page, fixtureOrigin + coursePath + '/lessons/pilot-02-pitch-distance');
  await step(page, 'Notes and distances');
  await next(page, 'Find D');
  await selectNotes(page, [62]);
  await control(page, 'Check answer').click();
  await next(page, 'Find E');
  await selectNotes(page, [64]);
  await control(page, 'Check answer').click();
  await next(page, 'Find G');
  await selectNotes(page, [67]);
  await control(page, 'Check answer').click();
  await next(page, 'Two notes, one distance');
  await next(page, 'Predict the landing key');
  await selectNotes(page, [60]);
  await next(page, 'Hear a major second');
  await control(page, 'Listen').click();
  await next(page, 'Play a major second');
  await switchInstrument(page, 'Guitar');
  await key(page, 60).waitFor();
  await selectNotes(page, [72, 74]);
  assert.equal(await key(page, 60).getAttribute('data-nk-highlighted'), null);
  await key(page, 72).and(page.locator('[data-nk-highlighted]')).waitFor();
  await control(page, 'Check answer').click();
  await page.getByText(/The exact octave and order matter/).waitFor();
  await control(page, 'Clear answer').click();
  await selectNotes(page, [62, 60]);
  await control(page, 'Check answer').click();
  await page.getByText(/The exact octave and order matter/).waitFor();
  await control(page, 'Clear answer').click();
  await selectNotes(page, [60, 62]);
  await control(page, 'Check answer').click();
  await page.getByText(/C4→D4 is a major second of two semitones/).waitFor();
  await next(page, 'Hear a perfect fifth');
  await control(page, 'Listen').click();
  await next(page, 'Play a perfect fifth');
  await selectNotes(page, [60, 67]);
  await control(page, 'Check answer').click();
  await next(page, 'A measured distance');
  await next(page, 'Distance learned');
  await next(page, 'Lesson complete', 'Finish lesson');
  await page.getByRole('link', { name: /Return to course/ }).click();
  await page.getByRole('progressbar', { name: 'Course progress' }).and(page.locator('[max="2"][value="1"]')).waitFor();
}

async function checkCutover(page) {
  for (const [source, target, heading] of [
    ['/v2/', '/', 'Courses'], ['/v2/courses', '/courses', 'Courses'],
    ['/v2' + coursePath, coursePath, courseTitle],
    ['/pilot', coursePath, courseTitle], ['/nota-pilot.html', coursePath, courseTitle],
    ['/lesson', lessonPath, 'Three notes together'], ['/about', '/about', 'About Nota'],
    ['/student', '/courses', 'Courses'], ['/courses/intervals', '/courses', 'Courses'],
  ]) {
    await open(page, source);
    await step(page, heading);
    assert.equal(new URL(page.url()).pathname, target);
  }

  // Optional cross-build check on one origin. Only this browser context initially
  // receives the old entry and hashed assets. The archived learner was
  // mounted under /v2, while the consolidated app serves assets from /.
  const baseline = values['previous-app'] ?? values['previous-dist'];
  if (baseline) {
    const dir = resolve(baseline);
    const prefix = values['previous-app'] ? '' : '/v2';
    const match = origin + prefix + '/**';
    await page.route(match, async route => {
      const name = new URL(route.request().url()).pathname.slice(prefix.length + 1);
      const path = resolve(dir, name.startsWith('assets/') ? name : 'index.html');
      assert(path.startsWith(dir + sep));
      await route.fulfill({ path, contentType: types[extname(path)] });
    });
    await open(page, prefix + lessonPath);
    await step(page, 'Three notes together');
    await page.unroute(match);
  } else {
    await open(page, lessonPath);
  }
  await next(page, 'The C-major pattern');
  await waitSaved(page);
  const guest = await readLearner(page);
  await open(page, '/v2' + lessonPath + '?source=bookmark#main');
  await step(page, 'The C-major pattern');
  assert.equal(page.url(), origin + lessonPath + '?source=bookmark#main');
  await open(page, '/pilot?lesson=pilot-04-major-triad&source=study');
  await step(page, 'The C-major pattern');
  assert.equal(page.url(), origin + lessonPath + '?source=study');
  assert.deepEqual(await readLearner(page), guest);
}

async function checkResearch(page) {
  await open(page, lessonPath);
  await next(page, 'The C-major pattern');
  await waitSaved(page);
  const guest = await readLearner(page);
  const raw = JSON.stringify({
    version: 1, catalogVersion: 1, learningSessions: [{ endedAt: null }],
    lessons: { sample: { firstAttempts: { pitch: { attempt: 1, answer: [60] } }, lastSessionAttempts: [], lastSessionHintUsage: {} } },
    feedback: { sample: { confusing: 'Test feedback' } }, questionnaire: { explain: 'Test response' },
  });
  await page.evaluate(raw => localStorage.setItem('nota-pilot-course-v1', raw), raw);
  await open(page, '/research.html');
  const file = page.waitForEvent('download');
  await page.locator('#research-download').press('Enter');
  const data = JSON.parse(await readFile(await (await file).path(), 'utf8'));
  assert.equal(data.exportVersion, 1);
  assert.equal(data.questionnaire.explain, 'Test response');
  assert.equal(data.feedback.sample.confusing, 'Test feedback');
  assert.equal(data.learningSessions[0].interrupted, true);
  assert.deepEqual(data.lessons.sample, { firstAttempts: { pitch: { attempt: 1, answer: [60] } } });
  assert.equal(await page.evaluate(() => localStorage.getItem('nota-pilot-course-v1')), raw);
  assert.deepEqual(await readLearner(page), guest);
}

async function run(name, callback, options) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', ...options });
  try {
    await observeAudioAndNotes(context);
    const page = await context.newPage();
    page.setDefaultTimeout(10_000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await callback(page, context);
    assert.deepEqual(errors, [], 'Browser page errors');
    console.log(`PASS ${name}`);
  } catch (error) {
    console.error(`FAIL ${name}`);
    throw error;
  } finally {
    await context.close();
  }
}

async function checkApplication() {
  // F08. Populate each disposable context once, before the application can read it.
  const legacyContext = {
    storageState: {
      cookies: [],
      origins: [{ origin, localStorage: Object.entries(legacyRecords).map(([name, value]) => ({ name, value })) }],
    },
  };

  await run('F08 isolation detects a missing study record across reload', async page => {
    await open(page, '/');
    await step(page, 'Courses');
    await assertLegacyRecords(page);
    await page.evaluate(() => localStorage.removeItem('nota-pilot-course-v1'));
    await page.reload();
    await step(page, 'Courses');
    await assert.rejects(() => assertLegacyRecords(page), /F08 legacy storage must remain intact/);
    assert.equal(await page.evaluate(() => localStorage.getItem('nota-pilot-course-v1')), null);
  }, legacyContext);

  await run('Workspace destinations, keyboard navigation and resume after refresh', checkWorkspace,
    { viewport: { width: 820, height: 1100 }, hasTouch: true, reducedMotion: 'reduce' });

  await run('Pilot C-major journey persists first answer, retry and completion without touching legacy data', checkCourseJourney, legacyContext);

  await run('Direct learner entry and mobile touch geometry', async page => {
    await open(page, lessonPath);
    await step(page, 'Three notes together');
    await next(page, 'The C-major pattern');
    await next(page, 'Predict the missing note');
    const piano = key(page, 60);
    await piano.tap();
    assert.deepEqual(await page.evaluate(() => window.notaQa.instrument.slice(-2).map(({ type, midi, source }) => ({ type, midi, source }))), [
      { type: 'noteon', midi: 60, source: 'pointer' },
      { type: 'noteoff', midi: 60, source: undefined },
    ]);
    const dimension = await piano.evaluate(element => {
      const scroller = element.closest('.nk-instrument-scroll');
      return { overflow: scroller.scrollWidth - scroller.clientWidth, pageWidth: document.documentElement.scrollWidth, viewport: window.innerWidth };
    });
    assert(dimension.overflow > 0, 'Piano should scroll locally on a phone');
    assert(dimension.pageWidth <= dimension.viewport + 1, 'The page must fit without horizontal overflow');
    await shot(page, '11-mobile-instrument');
  }, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  await run('Instrument switching preserves viewport and keyboard semantics', async page => {
    await open(page, lessonPath);
    await step(page, 'Three notes together');
    await goToGuidedPractice(page);
    await checkMatchViewport(page);
    await shot(page, '12-guitar-viewport');
    await waitSaved(page);
    await page.reload();
    await step(page, 'Build with labels');
    await page.locator('nota-fretboard').waitFor();
  });

  await run('Language, notation, theme, volume and mute persist without resetting the lesson', checkPreferences);

  await run('Same-origin redirects, Pilot bookmarks and saved progress', checkCutover);
  await run('Playground uses shared controls and audio', page => checkPlayground(page, open));
  await run('Mobile Playground controls fit and restore preferences', page => checkPlayground(page, open),
    { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await testRhythm(browser, origin);
  if (!values.url) {
    await run('Research download leaves both stores untouched', checkResearch);
    const fixtureDirectory = await mkdtemp(resolve(tmpdir(), 'nota-catalog-'));
    let fixtureServer;
    try {
      fixtureServer = await serveBuild(await buildTestCatalog(fixtureDirectory));
      const fixtureOrigin = `http://127.0.0.1:${fixtureServer.address().port}`;
      await run('A second authored lesson renders and evaluates exact MIDI order and octave', page => checkSecondLesson(page, fixtureOrigin));
    } finally {
      fixtureServer?.close();
      await rm(fixtureDirectory, { recursive: true, force: true });
    }
  }
  await checkPilot({ run, open, readLearner, shot });
}

try {
  if (engine === chromium) await checkApplication();
  // Inject damaged data and storage failures only in disposable local contexts.
  if (!values.url) {
    await testEvidence(browser, origin);
    await testPersistence(browser, origin);
    await testAudio(browser, origin);
    await testInput(browser, origin);
    console.log('PASS F03 F06 click-only, pointer and shortcut input');
  }
} finally {
  await browser.close();
  server?.close();
}
