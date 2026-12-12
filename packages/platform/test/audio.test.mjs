import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBrowserAudio } from '../src/audio.ts';
import pilot from '../../../curriculum/content/pilot.json' with { type: 'json' };

function param(value = 0) {
  return {
    value,
    setTargetAtTime(next) { this.value = next; },
    setValueAtTime() {},
    ramps: [],
    exponentialRampToValueAtTime(next, time) { this.ramps.push([next, time]); },
    cancelAndHoldAtTime() {},
  };
}

function audioNode(attributes = {}) {
  return {
    ...attributes,
    connect(target) { this.connection = target; return target; },
    disconnect() { this.connection = null; },
    start() { this.started = true; },
    stop(time) { this.stopTime = time ?? 0; },
  };
}

function fakeBrowser(t) {
  const contexts = [];
  const activation = { isActive: false };
  class FakeAudioContext {
    currentTime = 0;
    state = 'suspended';
    sampleRate = 48000;
    destination = {};
    gains = [];
    oscillators = [];
    cues = [];

    constructor() { contexts.push(this); }
    async resume() { this.state = 'running'; }
    async close() { this.state = 'closed'; }
    createGain() {
      const node = audioNode({ gain: param() });
      this.gains.push(node);
      return node;
    }
    createBiquadFilter() { return audioNode({ frequency: param(), Q: param() }); }
    createDynamicsCompressor() { return audioNode({ ratio: param(), threshold: param() }); }
    createBuffer() { return { getChannelData: () => new Float32Array(2) }; }
    createBufferSource() {
      const node = audioNode();
      this.cues.push(node);
      return node;
    }
    createOscillator() {
      const node = audioNode({ frequency: param() });
      this.oscillators.push(node);
      return node;
    }
  }
  const window = Object.assign(new EventTarget(), { AudioContext: FakeAudioContext });
  const document = Object.assign(new EventTarget(), { hidden: false });
  for (const [key, value] of Object.entries({ window, document, navigator: { userActivation: activation } })) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => descriptor ? Object.defineProperty(globalThis, key, descriptor) : Reflect.deleteProperty(globalThis, key));
  }
  t.mock.timers.enable({ apis: ['setTimeout'] });
  return { window, document, activation, contexts };
}

const defaults = { muted: false, volume: 65, feedback: true };

test('audio shares one gesture-activated context and cancels scheduled notes and voices', async t => {
  const { window, activation, contexts } = fakeBrowser(t);
  const audio = createBrowserAudio(defaults);
  const notes = [];
  window.addEventListener('nota-audio-notes', ({ detail }) => notes.push(detail.notes));

  audio.cue('switch');
  assert.equal(audio.prepare(), false);
  assert.deepEqual(contexts, []);
  activation.isActive = true;
  audio.cue('switch');
  activation.isActive = false;
  const [context] = contexts;
  assert.equal(context.state, 'running');
  assert.equal(context.cues[0].connection.frequency.value, 750);

  audio.play({ notes: [60, 64, 67], pattern: 'sequence', durationMs: 125 });
  assert.equal(context.oscillators.length, 4);
  t.mock.timers.tick(125);
  assert.equal(context.oscillators.length, 8);
  window.dispatchEvent(new Event('blur'));
  t.mock.timers.tick(125);
  await Promise.resolve();
  assert.equal(context.oscillators.length, 8);
  assert(context.oscillators.every(node => !node.connection));
  assert.deepEqual(notes.at(-1), []);

  audio.configure({ ...defaults, volume: 100 });
  assert.equal(context.gains[0].gain.value, 0.55);
  audio.noteOn({ midi: 60, timbre: 'guitar', voiceId: 'string:1' });
  await Promise.resolve();
  assert.deepEqual(notes.at(-1), [60]);
  assert.equal(context.oscillators.length, 13);
  audio.noteOff('string:1');
  audio.configure({ ...defaults, muted: true });
  assert.equal(context.gains[0].gain.value, 0);
  assert(context.oscillators.every(node => !node.connection));
  audio.play({ notes: [60], pattern: 'together', durationMs: 125 });
  assert.equal(context.oscillators.length, 13);

  audio.dispose();
  audio.dispose();
  assert.equal(context.state, 'closed');
  assert(context.gains.every(node => !node.connection));
  activation.isActive = true;
  assert.equal(audio.prepare(), false);
  assert.equal(contexts.length, 1);
});

test('every Pilot example and comparison clip plays its authored MIDI, order and durations', async t => {
  const { window, activation, contexts } = fakeBrowser(t);
  const audio = createBrowserAudio(defaults);
  activation.isActive = true;
  const patterns = new Set();
  let sounding;
  window.addEventListener('nota-audio-notes', ({ detail }) => { sounding = detail.notes; });
  for (const lesson of pilot.lessons) {
    for (const { id, type, config } of lesson.blocks) {
      if (type !== 'audio-example' && type !== 'comparison') continue;
      for (const clip of type === 'comparison' ? config.examples : [config]) {
        const label = [lesson.id, id, clip.label].join(' ');
        patterns.add(clip.pattern);
        audio.play(clip);
        const frames = clip.pattern === 'together' ? [clip.notes] : clip.notes.map(midi => [midi]);
        for (const notes of frames) {
          await Promise.resolve();
          assert.deepEqual(sounding, notes, label);
          t.mock.timers.tick(clip.durationMs - 1);
          await Promise.resolve();
          assert.deepEqual(sounding, notes, label);
          t.mock.timers.tick(1);
        }
        await Promise.resolve();
        assert.deepEqual(sounding, [], label);
        t.mock.timers.tick(200);
        assert(contexts[0].oscillators.every(node => !node.connection), label);
      }
    }
  }
  assert.deepEqual(patterns, new Set(['together', 'sequence']));
  assert.equal(contexts.length, 1);
  audio.dispose();
});

test('changing comparison clips cancels pending notes while leaving held instrument voices alone', async t => {
  const { window, activation, contexts } = fakeBrowser(t);
  activation.isActive = true;
  const audio = createBrowserAudio(defaults);
  const [first, second] = pilot.lessons.flatMap(lesson => lesson.blocks)
    .find(block => block.type === 'comparison' && block.config.examples[0].pattern === 'sequence').config.examples;
  let sounding;
  window.addEventListener('nota-audio-notes', ({ detail }) => { sounding = detail.notes; });
  audio.noteOn({ midi: 69, timbre: 'guitar', voiceId: 'string:1' });
  audio.play(first);
  t.mock.timers.tick(100);
  audio.play(second);
  t.mock.timers.tick(first.durationMs - 100);
  await Promise.resolve();
  assert.deepEqual(sounding, [69, second.notes[0]]);
  t.mock.timers.tick(100);
  await Promise.resolve();
  assert.deepEqual(sounding, [69, second.notes[1]]);
  audio.stop();
  await Promise.resolve();
  assert.deepEqual(sounding, []);
  assert(contexts[0].oscillators.every(node => !node.connection));
  audio.dispose();
});

test('hidden pages, navigation, silence and disposal cannot revive a scheduled sequence', t => {
  const { window, document, activation, contexts } = fakeBrowser(t);
  activation.isActive = true;
  const audio = createBrowserAudio(defaults);
  for (const cancel of [
    () => { document.hidden = true; document.dispatchEvent(new Event('visibilitychange')); document.hidden = false; },
    () => window.dispatchEvent(new Event('pagehide')),
    () => audio.configure({ ...defaults, muted: true }),
    () => audio.configure({ ...defaults, volume: 0 }),
    audio.stop,
    audio.dispose,
  ]) {
    audio.play({ notes: [60, 64], pattern: 'sequence', durationMs: 500 });
    const { oscillators } = contexts[0];
    assert(oscillators.at(-1).connection);
    const count = oscillators.length;
    cancel();
    audio.configure(defaults);
    assert(oscillators.every(node => !node.connection));
    t.mock.timers.tick(1000);
    assert.equal(oscillators.length, count);
  }
});

test('Workshop cue filters, debounce, instrument partials and release survive independent feedback settings', t => {
  const { activation, contexts } = fakeBrowser(t);
  activation.isActive = true;
  const audio = createBrowserAudio(defaults);
  audio.cue('press');
  const [context] = contexts;
  context.currentTime = 0.034;
  audio.cue('switch');
  assert.equal(context.cues.length, 1);
  context.currentTime = 0.035;
  audio.cue('switch');
  context.currentTime = 0.1;
  audio.cue('detent');
  audio.configure({ ...defaults, feedback: false });
  context.currentTime = 1;
  audio.cue('press');
  assert.deepEqual(context.cues.map(node => node.connection.frequency.value), [1300, 750, 2300]);

  for (const [timbre, weights, decay] of [
    ['piano', [1, 0.3, 0.09, 0.025], 0.45],
    ['guitar', [1, 0.45, 0.24, 0.12, 0.05], 0.24],
  ]) {
    const start = context.oscillators.length;
    audio.noteOn({ midi: 69, timbre, voiceId: 'A4' });
    const partials = context.oscillators.slice(start);
    assert.deepEqual(partials.map(node => node.frequency.value), weights.map((_, i) => 440 * (i + 1)));
    assert.deepEqual(partials.map(node => node.connection.gain.value), weights);
    const envelope = partials[0].connection.connection.gain;
    const now = context.currentTime;
    assert.deepEqual(envelope.ramps.slice(0, 2), [[0.21, now + 0.008], [0.065, now + decay]]);
    context.currentTime += 0.1;
    audio.noteOff('A4');
    assert.deepEqual(envelope.ramps.at(-1), [0.0001, context.currentTime + 0.16]);
    t.mock.timers.tick(200);
    assert(partials.every(node => !node.connection));
  }
  audio.dispose();
  assert(context.cues.every(node => !node.connection));
});
