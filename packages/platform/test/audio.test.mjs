import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBrowserAudio } from '../src/audio.ts';

function param(value = 0) {
  return {
    value,
    setTargetAtTime(next) { this.value = next; },
    setValueAtTime() {},
    exponentialRampToValueAtTime() {},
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

test('audio shares one gesture-activated context and cancels scheduled notes and voices', async t => {
  const { window, activation, contexts } = fakeBrowser(t);
  const defaults = { muted: false, volume: 65, feedback: true };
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
