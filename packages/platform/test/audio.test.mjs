import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBrowserAudio } from '../src/audio.ts';
import pilot from '../../../curriculum/content/pilot.json' with { type: 'json' };
import reference from './parity.json' with { type: 'json' };
import { fakeBrowser } from './parity-browser.mjs';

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
  assert.equal(context.oscillators.length, 12);
  assert.deepEqual(context.oscillators.filter((_, index) => index % 4 === 0)
    .map(node => node.startTime), [0, 0.125, 0.25]);
  t.mock.timers.tick(125);
  window.dispatchEvent(new Event('blur'));
  t.mock.timers.tick(125);
  await Promise.resolve();
  assert.equal(context.oscillators.length, 12);
  assert(context.oscillators.every(node => !node.connection));
  assert.deepEqual(notes.at(-1), []);

  audio.configure({ ...defaults, volume: 100 });
  assert.equal(context.gains[0].gain.value, 0.55);
  audio.noteOn({ midi: 60, timbre: 'guitar', voiceId: 'string:1' });
  await Promise.resolve();
  assert.deepEqual(notes.at(-1), [60]);
  assert.equal(context.oscillators.length, 17);
  audio.noteOff('string:1');
  audio.configure({ ...defaults, muted: true });
  assert.equal(context.gains[0].gain.value, 0);
  assert(context.oscillators.every(node => !node.connection));
  audio.play({ notes: [60], pattern: 'together', durationMs: 125 });
  assert.equal(context.oscillators.length, 17);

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
  context.currentTime = reference.cueSpacing - 0.001;
  audio.cue('switch');
  assert.equal(context.cues.length, 1);
  context.currentTime = reference.cueSpacing;
  audio.cue('switch');
  context.currentTime = 0.1;
  audio.cue('detent');
  audio.configure({ ...defaults, feedback: false });
  context.currentTime = 1;
  audio.cue('press');
  const master = context.gains[0];
  const { envelope, feedback, master: mix } = reference;
  assert.equal(master.connection, context.destination);
  assert.equal(master.gain.value, defaults.volume / 100 * mix.multiplier);
  assert.equal(context.cues.length, 3);
  for (const [i, kind] of ['press', 'switch', 'detent'].entries()) {
    const { hz, q, peak, decay } = feedback[kind];
    const cue = context.cues[i];
    const filter = cue.connection;
    const gain = filter.connection;
    const now = [0, reference.cueSpacing, 0.1][i];
    assert.equal(cue.startTime, now);
    assert.equal(cue.stopTime, now + reference.cueStop);
    assert.equal(cue.buffer.channels, 1);
    assert.equal(cue.buffer.rate, context.sampleRate);
    assert.equal(cue.buffer.length, Math.ceil(context.sampleRate * reference.noiseDuration));
    assert.equal(filter.type, 'bandpass');
    assert.equal(filter.frequency.value, hz);
    assert.equal(filter.Q.value, q);
    assert.deepEqual(gain.gain.initial, [peak, now]);
    assert.deepEqual(gain.gain.ramps, [[envelope.floor, now + decay]]);
    assert.equal(gain.connection, master);
  }

  for (const [timbre, { weights, decay }] of Object.entries(reference.voices)) {
    const start = context.oscillators.length;
    audio.noteOn({ midi: 69, timbre, voiceId: 'A4' });
    const partials = context.oscillators.slice(start);
    assert.deepEqual(partials.map(node => node.frequency.value), weights.map((_, i) => 440 * (i + 1)));
    assert.deepEqual(partials.map(node => node.connection.gain.value), weights);
    const now = context.currentTime;
    const voice = partials[0].connection.connection;
    for (const node of partials) {
      assert.equal(node.type, 'sine');
      assert.equal(node.startTime, now);
      assert.equal(node.stopTime, now + envelope.stop);
      assert.equal(node.connection.connection, voice);
    }
    const filter = voice.connection;
    assert.equal(filter.type, mix.filter);
    assert.equal(filter.frequency.value, 700 + mix.tone ** 1.5 * 11000);
    assert.equal(filter.connection.threshold.value, mix.threshold);
    assert.equal(filter.connection.ratio.value, mix.ratio);
    assert.equal(filter.connection.connection, master);
    assert.deepEqual(voice.gain.initial, [envelope.floor, now]);
    assert.deepEqual(voice.gain.ramps, [
      [envelope.attack[0], now + envelope.attack[1]], [envelope.sustain, now + decay], [envelope.floor, now + envelope.tail],
    ]);
    context.currentTime += 0.1;
    audio.noteOff('A4');
    assert.deepEqual(voice.gain.ramps.at(-1), [envelope.floor, context.currentTime + envelope.release]);
    t.mock.timers.tick(envelope.disconnect * 1000 - 1);
    assert(partials.every(node => node.connection));
    t.mock.timers.tick(1);
    assert(partials.every(node => !node.connection));
  }
  audio.configure({ ...defaults, volume: 100 });
  assert.deepEqual(master.gain.target, [mix.multiplier, context.currentTime, mix.volumeTimeConstant]);
  audio.configure({ ...defaults, volume: 100, muted: true });
  assert.deepEqual(master.gain.target, [0, context.currentTime, mix.muteTimeConstant]);
  audio.dispose();
  assert(context.cues.every(node => !node.connection));
});

test('percussion retains delayed accents, pitch sweep and cancellation', t => {
  const { activation, contexts } = fakeBrowser(t);
  activation.isActive = true;
  const audio = createBrowserAudio(defaults);
  audio.prepare();
  const [context] = contexts;
  const { beat, drum, envelope } = reference;
  audio.beat(true, 0.25);
  audio.beat(false, 0.5);
  audio.drum();
  const [accent, click, strike] = context.oscillators;
  assert.equal(accent.frequency.value, beat.accentHz);
  assert.equal(click.frequency.value, beat.hz);
  assert.deepEqual(strike.frequency.initial, [drum.startHz, 0]);
  assert.deepEqual(strike.frequency.ramps, [drum.sweep]);
  for (const [node, start, profile] of [[accent, 0.25, beat], [click, 0.5, beat], [strike, 0, drum]]) {
    assert.equal(node.startTime, start);
    assert.equal(node.stopTime, start + profile.stop);
    assert.equal(node.connection.connection, context.gains[0]);
    assert.deepEqual(node.connection.gain.initial, [profile.peak, start]);
    assert.deepEqual(node.connection.gain.ramps, [[envelope.floor, start + profile.decay]]);
  }
  audio.stop();
  assert(context.oscillators.every(node => !node.connection));
  audio.dispose();
});

test('exceeding Workshop polyphony releases only the oldest held voice', async t => {
  const { activation, window, contexts } = fakeBrowser(t);
  activation.isActive = true;
  const audio = createBrowserAudio(defaults);
  const held = Array.from({ length: reference.polyphony }, (_, i) => 48 + i);
  let sounding;
  window.addEventListener('nota-audio-notes', ({ detail }) => { sounding = detail.notes; });
  const play = midi => audio.noteOn({ midi, voiceId: String(midi), timbre: 'piano' });
  held.forEach(play);
  await Promise.resolve();
  assert.deepEqual(sounding, held);
  play(90);
  await Promise.resolve();
  assert.deepEqual(sounding, [...held.slice(1), 90]);
  t.mock.timers.tick(reference.envelope.disconnect * 1000);
  assert.equal(contexts[0].oscillators.filter(node => !node.connection).length, reference.voices.piano.weights.length);
  audio.dispose();
});

const demo = { notes: [60, 64, 67], pattern: 'sequence', durationMs: 450 };
const held = { midi: 69, timbre: 'guitar', voiceId: 'string:1' };

function pendingBrowser(t) {
  t.after(() => audio.dispose());
  const { window, document, activation, contexts } = fakeBrowser(t);
  activation.isActive = true;
  const resume = Promise.withResolvers();
  let requests = 0;
  window.AudioContext.prototype.resume = function () {
    requests++;
    return resume.promise;
  };
  const audio = createBrowserAudio(defaults);
  return {
    audio, contexts, document, window, resume,
    async finish() {
      assert.equal(requests, 1);
      const [context] = contexts;
      if (context.state !== 'closed') context.state = 'running';
      resume.resolve();
      await resume.promise;
      return context;
    },
  };
}

test('F02 blocked touch prepares at eligible release without replay, even with feedback off', t => {
  const { activation, contexts } = fakeBrowser(t);
  const audio = createBrowserAudio({ ...defaults, feedback: false });
  audio.noteOn(held);
  assert.equal(contexts.length, 0);
  activation.isActive = true;
  audio.noteOff(held.voiceId);
  assert.equal(contexts.length, 1);
  activation.isActive = false;
  assert.equal(contexts[0].oscillators.length, 0);
  audio.noteOn(held);
  assert.equal(contexts[0].oscillators.length, 5);
  audio.dispose();
});

test('F05 pending preparation is not ready and sequence duration starts at resume', async t => {
  const { audio, contexts, finish } = pendingBrowser(t);
  assert.equal(audio.prepare(), false);
  audio.play(demo);
  for (let i = 0; i < 20; i++) t.mock.timers.tick(100);
  assert.equal(contexts[0].oscillators.length, 0);
  assert.equal(audio.getState(), 'requested');
  const { oscillators } = await finish();
  assert.equal(audio.getState(), 'running');
  assert.equal(oscillators.length, 12);
  assert.deepEqual(oscillators.filter((_, index) => index % 4 === 0)
    .map(node => node.startTime), [0, 0.45, 0.9]);
});

test('F02/F05 late resume plays only the replacement clip and still held notes', async t => {
  const { audio, finish } = pendingBrowser(t);
  audio.play(demo);
  audio.noteOn(held);
  audio.noteOn({ ...held, voiceId: 'released' });
  audio.noteOff('released');
  audio.play({ ...demo, notes: [69] });
  const { oscillators } = await finish();
  t.mock.timers.tick(450);
  t.mock.timers.tick(2000);
  assert.equal(oscillators.length, 9);
  assert.equal(oscillators.filter(node => node.connection).length, 5);
});

for (const [name, cancel] of Object.entries({
  stop: ({ audio }) => audio.stop(),
  mute: ({ audio }) => audio.configure({ ...defaults, muted: true }),
  silence: ({ audio }) => audio.configure({ ...defaults, volume: 0 }),
  hide: ({ document }) => { document.hidden = true; document.dispatchEvent(new Event('visibilitychange')); },
  pagehide: ({ window }) => window.dispatchEvent(new Event('pagehide')),
  dispose: ({ audio }) => audio.dispose(),
})) {
  test('F05 cancel pending preview and held notes on ' + name, async t => {
    const browser = pendingBrowser(t);
    browser.audio.play(demo);
    browser.audio.noteOn(held);
    cancel(browser);
    browser.audio.configure(defaults);
    const { oscillators } = await browser.finish();
    t.mock.timers.tick(2000);
    assert.deepEqual(oscillators, []);
  });
}

test('F05 rejection drops pending clip and retry clears the error, including after interruption', async t => {
  const { audio, contexts, resume } = pendingBrowser(t);
  const states = [];
  const unsubscribe = audio.subscribe(() => states.push(audio.getState()));
  audio.play(demo);
  resume.reject(new Error('Unavailable'));
  await resume.promise.catch(() => {});
  const [context] = contexts;
  assert.equal(audio.getState(), 'failed');
  context.resume = async () => { context.state = 'running'; };
  assert(audio.prepare());
  context.state = 'interrupted';
  context.onstatechange();
  assert(audio.prepare());
  unsubscribe();
  assert.deepEqual(states, ['requested', 'failed', 'running', 'interrupted', 'running']);
  assert.deepEqual(context.oscillators, []);
});

test('F05 stopping a pending preview preserves the held instrument voice', async t => {
  const { audio, finish } = pendingBrowser(t);
  audio.noteOn(held);
  audio.play(demo);
  audio.stopPreview();
  const { oscillators } = await finish();
  t.mock.timers.tick(2000);
  assert.equal(oscillators.length, 5);
  assert(oscillators.every(node => node.connection));
});

test('F02/F05 interrupted touch waits for an eligible gesture even with an existing context', t => {
  const { activation, contexts } = fakeBrowser(t);
  const audio = createBrowserAudio(defaults);
  activation.isActive = true;
  assert(audio.prepare());
  const [context] = contexts;
  context.state = 'interrupted';
  context.onstatechange();
  activation.isActive = false;
  audio.noteOn(held);
  assert.equal(audio.getState(), 'interrupted');
  activation.isActive = true;
  audio.noteOff(held.voiceId);
  assert.equal(audio.getState(), 'running');
  assert.equal(context.oscillators.length, 0);
  audio.dispose();
});
