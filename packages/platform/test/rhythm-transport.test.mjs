import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRhythmRun, defaultPattern, RHYTHM_METERS } from '@nota/core/rhythm';
import { createBrowserAudio } from '@nota/platform/audio';
import { fakeBrowser } from './parity-browser.mjs';

const settings = { muted: false, volume: 65, feedback: false };
const config = (options = {}) => createRhythmRun({ id: 4, patternRevision: 1, meterId: '6/8', bpm: 200,
  mode: 'sequencer', guide: false, pattern: defaultPattern(RHYTHM_METERS['6/8']), ...options });
const near = (a, b) => assert(Math.abs(a - b) < 1e-8, `${a} vs ${b}`);

function setup(t) {
  t.after(() => audio.dispose());
  const browser = fakeBrowser(t);
  browser.activation.isActive = true;
  const audio = createBrowserAudio(settings);
  return { ...browser, audio };
}

test('lookahead preserves dense starts through a delayed wake, skips expired steps and restarts from a new epoch', t => {
  const { audio, contexts } = setup(t);
  const run = audio.startRhythm(config());
  const [context] = contexts;
  const initial = context.oscillators.length;
  assert.equal(initial, 10);
  assert.equal(run.getSnapshot().status, 'starting');
  context.currentTime = 0.62;
  t.mock.timers.tick(25);
  const phase = run.getSnapshot();
  assert.equal(phase.status, 'playing');
  assert.equal(phase.step, 5);
  context.oscillators.forEach((node, i) => near(node.startTime, 0.075 + i * 0.1));
  const previous = context.oscillators.length;
  context.currentTime = 2.44;
  t.mock.timers.tick(25);
  const recovered = context.oscillators.slice(previous);
  assert(recovered[0].startTime > context.currentTime);
  recovered.slice(1).forEach((node, index) => near(node.startTime - recovered[index].startTime, 0.1));
  assert.equal(run.getSnapshot().step, undefined, 'A skipped click does not light the playback step');
  const replacement = audio.startRhythm(config({ id: 5, bpm: 40 }));
  assert.equal(run.getSnapshot().status, 'stopped');
  const end = context.oscillators.at(-1);
  near(end.startTime, 2.44 + 0.075 + 0.5);
  run.stop();
  assert.equal(replacement.getSnapshot().status, 'starting');
  assert(end.connection);
  replacement.stop();
  assert(context.oscillators.every(node => !node.connection));
});

test('a practice frame cannot complete a round whose scheduling callback missed the end', t => {
  const { audio, contexts } = setup(t);
  const run = audio.startRhythm(config({ mode: 'practice', countInBars: 1 }));
  const [context] = contexts;
  context.currentTime = 3;
  assert.equal(run.getSnapshot().status, 'interrupted');
  assert(context.oscillators.every(node => !node.connection));
});

test('guide, joined percussion lifetime and host voices have separate ownership', t => {
  const { audio, contexts } = setup(t);
  audio.noteOn({ midi: 60, timbre: 'guitar', voiceId: 'preview-1' });
  const run = audio.startRhythm(config({ guide: true, pattern: {
    accents: [3, 2, 1, 0, 0, 0], bridges: [true, true, false, false, false],
  } }));
  const [context] = contexts;
  const [joined, guide] = context.oscillators.slice(5);
  near(joined.stopTime - joined.startTime, 0.3);
  near(guide.stopTime - guide.startTime, 0.05);
  audio.play({ notes: [60, 62], pattern: 'sequence', durationMs: 125 });
  audio.stopPreview();
  assert(joined.connection && guide.connection);
  run.stop();
  assert(context.oscillators.slice(0, 5).every(node => node.connection));
  assert(context.oscillators.slice(5).every(node => !node.connection));
  assert.equal(contexts.length, 1);
});

test('practice count-in, cursor and input use output correlation and natural completion', t => {
  const { audio, contexts } = setup(t);
  const run = audio.startRhythm(config({ mode: 'practice', countInBars: 1, practiceBars: 1 }));
  const [context] = contexts;
  context.currentTime = 0.3;
  const correlation = performance.now();
  context.getOutputTimestamp = () => ({ contextTime: 0.2, performanceTime: correlation });
  near(run.tapTime(correlation - 52), 73);
  assert.equal(run.getSnapshot().step, 1);
  assert.equal(run.getSnapshot().attack, false);
  assert.equal(context.oscillators[0].frequency.value, 1050);
  t.mock.timers.tick(25);
  context.currentTime = 1.4;
  context.getOutputTimestamp = () => ({ contextTime: 1.39, performanceTime: performance.now() });
  assert.equal(run.getSnapshot().status, 'playing');
  assert.equal(run.getSnapshot().step, undefined);
  context.currentTime = 1.5;
  context.getOutputTimestamp = () => ({ contextTime: 1.49, performanceTime: performance.now() });
  const result = run.getSnapshot();
  assert.equal(result.status, 'complete');
  near(result.elapsedMs, 1200);
  assert.equal(result.step, undefined);
  assert.equal(run.tapTime(performance.now()), undefined);
});

test('a missed practice wake invalidates its reference; hide, mute and suspension never revive it', t => {
  const { audio, contexts, document } = setup(t);
  const practice = audio.startRhythm(config({ mode: 'practice', countInBars: 1 }));
  const [context] = contexts;
  context.currentTime = 1.25;
  t.mock.timers.tick(25);
  assert.equal(practice.getSnapshot().status, 'interrupted');
  for (const cancel of [
    () => { document.hidden = true; document.dispatchEvent(new Event('visibilitychange')); document.hidden = false; },
    () => { audio.configure({ ...settings, muted: true }); audio.configure(settings); },
    () => { context.state = 'suspended'; context.onstatechange(); context.state = 'running'; context.onstatechange(); },
  ]) {
    const run = audio.startRhythm(config());
    const count = context.oscillators.length;
    cancel();
    t.mock.timers.tick(50);
    assert(['stopped', 'interrupted'].includes(run.getSnapshot().status));
    assert.equal(context.oscillators.length, count);
    assert(context.oscillators.every(node => !node.connection));
  }
});

test('cancelled gesture activation cannot schedule on late resume', async t => {
  const { audio, contexts, window } = setup(t);
  const resumed = Promise.withResolvers();
  window.AudioContext.prototype.resume = () => resumed.promise;
  const first = audio.startRhythm(config());
  assert.equal(first.getSnapshot().status, 'starting');
  const second = audio.startRhythm(config({ id: 5 }));
  assert.equal(first.getSnapshot().status, 'stopped');
  second.stop();
  const [context] = contexts;
  context.state = 'running';
  resumed.resolve();
  await resumed.promise;
  assert.equal(second.getSnapshot().status, 'stopped');
  assert.equal(context.oscillators.length, 0);
  audio.startRhythm(config({ id: 6 }));
  assert(context.oscillators.length > 0);
});
