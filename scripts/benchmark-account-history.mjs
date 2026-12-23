import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { stripTypeScriptTypes } from 'node:module';
import { cpus, release } from 'node:os';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { chromium } from 'playwright';

const root = resolve(import.meta.dirname, '..');
const git = promisify(execFile);
const revision = process.argv[2] ?? '1bed25d6297cfdcaeddb9467918bb556a50d58fa';
const { stdout: commit } = await git('git', ['rev-parse', '--verify', `${revision}^{commit}`], { cwd: root });
const imports = {
  '@nota/core/content': '/packages/core/src/content.ts',
  '@nota/core/lesson': '/packages/core/src/session.ts',
  '@nota/core/learning': '/packages/core/src/learning.ts',
  '@nota/platform/learner': '/packages/platform/src/learner.ts',
};
const files = new Map();
const server = createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, 'http://127.0.0.1');
    if (pathname === '/') {
      res.setHeader('content-type', 'text/html');
      res.end(`<!doctype html><meta charset="utf-8"><script type="importmap">${JSON.stringify({ imports })}</script>`);
      return;
    }
    const sourcePath = pathname === '/src/lesson-writer.ts' ? '/apps/web' + pathname : pathname;
    assert.match(sourcePath, /^\/(?:packages\/(?:core|platform)\/src|curriculum\/content|apps\/web\/src)\/[a-zA-Z0-9-]+\.(?:json|[jt]s)$/);
    if (!files.has(pathname)) {
      const { stdout } = await git('git', ['show', `${commit.trim()}:${sourcePath.slice(1)}`], { cwd: root });
      files.set(pathname, pathname.endsWith('.ts') ? stripTypeScriptTypes(stdout) : stdout);
    }
    res.setHeader('content-type', pathname.endsWith('.json') ? 'application/json' : 'text/javascript');
    res.end(files.get(pathname));
  } catch {
    res.writeHead(404).end();
  }
});

async function benchmark(releases) {
  const { LessonEngine } = await import('@nota/core/lesson');
  const { loadRelease, lessonVersionKey } = await import('@nota/core/content');
  const { defaultPreferences, localGuest, openBrowserLearnerRepository } = await import('@nota/platform/learner');
  const { createLessonWriter } = await import('/src/lesson-writer.ts');
  const [manifest, pilot, locales] = await Promise.all(['release', 'pilot', 'locales'].map(async name => {
    const response = await fetch(`/curriculum/content/${name}.json`);
    return response.json();
  }));
  const { course: { lessons } } = loadRelease(manifest, pilot, locales, ['curriculum/content/assets/course-triads.webp']);
  const stamp = '2026-01-01T00:00:00.000Z';
  const guest = await localGuest.current();
  const repository = await openBrowserLearnerRepository(guest, lessons);

  function play(lesson, retry, record = () => {}) {
    const run = new LessonEngine(lesson, { runId: crypto.randomUUID() });
    function act(action) { run.act(action); record(run); }
    for (const [index, block] of lesson.blocks.entries()) {
      if (block.completion === 'acknowledge') act({ type: 'acknowledge' });
      const exercise = lesson.exercises[block.config.exerciseId];
      if (exercise) {
        if (retry && index % 3 === 1 && (exercise.retry.maxAttempts === null || exercise.retry.maxAttempts > 1)) {
          act({ type: 'clear' });
          act({ type: 'submit' });
          if (block.type !== 'independent-practice') act({ type: 'hint' });
        }
        act({ type: 'clear' });
        if (exercise.type === 'choice') act({ type: 'choice', value: exercise.answer });
        else for (const midi of exercise.answer) act({ type: 'note', midi });
        act({ type: 'submit' });
      } else if (block.completion === 'interaction') {
        act({ type: 'interact', example: 0 });
        if (block.type === 'comparison') act({ type: 'interact', example: 1 });
      }
      if (index < lesson.blocks.length - 1) act({ type: 'next' });
    }
    if (!run.progress.complete) throw new Error(`Incomplete fixture: ${lesson.id}`);
    return run.serialize();
  }

  // Seed the durable representation directly so prior years of unmeasured writes take one transaction.
  // The actual repository restores all ten current cursors and their first credit before sampling.
  const document = { stateVersion: 1, preferences: defaultPreferences, sessions: {}, completions: {}, attempts: {}, revisions: {} };
  for (let repeat = 0; repeat < releases; repeat++) {
    for (const lesson of lessons) {
      const key = lessonVersionKey(lesson);
      const { attempts, ...cursor } = play(lesson, repeat % 2 === 0);
      for (const attempt of attempts) document.attempts[attempt.attemptId] = { ...attempt, lessonId: lesson.id, contentVersion: lesson.contentVersion };
      document.sessions[key] = { ...cursor, attemptIds: attempts.map(attempt => attempt.attemptId) };
      document.completions[key] ??= { lessonId: lesson.id, contentVersion: lesson.contentVersion, runId: cursor.runId, completedAt: stamp };
      document.revisions[key] = repeat + 1;
    }
  }
  const connection = await new Promise((ok, fail) => {
    const request = indexedDB.open('nota-v2');
    request.onsuccess = () => ok(request.result);
    request.onerror = () => fail(request.error);
  });
  try {
    await new Promise((ok, fail) => {
      const tx = connection.transaction('learners', 'readwrite');
      tx.objectStore('learners').put(document, [guest.kind, guest.scope]);
      tx.oncomplete = ok;
      tx.onabort = () => fail(tx.error);
    });
  } finally { connection.close(); }
  const loaded = await repository.read();
  if (loaded.invalidLessonKeys.length || Object.keys(loaded.completions).length !== lessons.length) throw new Error('Invalid seeded Pilot history');
  const lesson = lessons.find(entry => entry.id === 'pilot-04-major-triad');
  const key = lessonVersionKey(lesson);
  let writeRevision = loaded.revisions[key];
  const trace = [];
  play(lesson, true, run => trace.push(run.serialize()));
  const burst = [];
  play(lesson, true, run => burst.push(run.serialize()));
  const boundary = releases > 1 ? 2 : 1;
  for (let i = 0; i < boundary; i++) await repository.savePreferences({ volume: 65 + i });
  const preferences = [];
  for (let i = 0; i < 10; i++) {
    const start = performance.now();
    await repository.savePreferences({ volume: 65 + i });
    preferences.push(performance.now() - start);
  }
  const serial = [];
  for (const state of trace) {
    const start = performance.now();
    writeRevision = await repository.saveLesson(state, writeRevision);
    serial.push(performance.now() - start);
  }
  const writer = createLessonWriter(repository);
  const start = performance.now();
  const queued = await Promise.all(burst.map(state => writer.save(state, writeRevision).then(() => performance.now() - start)));
  const after = await repository.read();
  if (after.invalidLessonKeys.length || after.completions[key].runId !== loaded.completions[key].runId ||
      after.revisions[key] !== writeRevision + burst.length ||
      Object.keys(after.attempts).length !== Object.keys(loaded.attempts).length + trace.at(-1).attempts.length + burst.at(-1).attempts.length) {
    throw new Error('Benchmark activity changed established credit or lost evidence');
  }
  repository.dispose();
  return { releases, attempts: Object.keys(loaded.attempts).length, bytes: new TextEncoder().encode(JSON.stringify(document)).length,
    preferenceMs: preferences, serialMs: serial, queuedMs: queued, logicalBrowserCpuCount: navigator.hardwareConcurrency };
}

function stats(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return { count: values.length, median: sorted[Math.floor(values.length / 2)], p95: sorted[Math.ceil(values.length * 0.95) - 1], max: sorted.at(-1) };
}

server.listen(0, '127.0.0.1');
await once(server, 'listening');
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ??
  (existsSync(chromium.executablePath()) ? undefined : '/usr/bin/chromium');
const browser = await chromium.launch({ executablePath }).catch(error => { server.close(); throw error; });
try {
  console.log(JSON.stringify({ commit: commit.trim(), chromium: browser.version(), kernel: release(), cpu: cpus()[0]?.model }));
  for (const releases of [1, 30, 200]) {
    for (let trial = 1; trial <= 2; trial++) {
      const context = await browser.newContext();
      try {
        const page = await context.newPage();
        await page.goto(`http://127.0.0.1:${server.address().port}/`);
        const { preferenceMs, serialMs, queuedMs, ...size } = await page.evaluate(benchmark, releases);
        console.log(JSON.stringify({ ...size, trial, preferences: stats(preferenceMs), serial: stats(serialMs), queued: stats(queuedMs) }));
      } finally { await context.close(); }
    }
  }
} finally {
  await browser.close();
  server.close();
}
