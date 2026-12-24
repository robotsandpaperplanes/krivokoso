import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBrowserAudio } from '../src/audio.ts';
import { createMemoryLearnerRepository } from '../src/learner.ts';
import { fakeBrowser } from './parity-browser.mjs';

test('Playground note labels persist independently of lesson and notation settings', async () => {
  const repository = createMemoryLearnerRepository();
  await repository.savePreferences({ labels: false });
  await repository.savePreferences({ notation: 'solfege', language: 'es' });
  assert.equal((await repository.read()).preferences.labels, false);
  await repository.savePreferences({ labels: true });
  const { preferences } = await repository.read();
  assert.equal(preferences.labels, true);
  assert.equal(preferences.notation, 'solfege');
  assert.equal(preferences.language, 'es');
});

test('Playground guitar previews use 330 ms notes, a 50 ms gap, and independent held voices', async t => {
  const { window, activation, contexts } = fakeBrowser(t);
  const audio = createBrowserAudio({ volume: 65, muted: false, feedback: true });
  let notes;
  window.addEventListener('nota-audio-notes', ({ detail }) => { notes = detail.notes; });
  activation.isActive = true;
  audio.noteOn({ midi: 40, timbre: 'guitar', voiceId: 'preview-1' });
  audio.play({ notes: [48, 50, 52], pattern: 'sequence', durationMs: 330, spacingMs: 380, timbre: 'guitar' });
  const [context] = contexts;
  const check = async (ms, expected) => {
    t.mock.timers.tick(ms);
    await Promise.resolve();
    assert.deepEqual(notes, expected);
  };
  await check(329, [40, 48]);
  assert.equal(context.oscillators.length, 20);
  assert.deepEqual([5, 10, 15].map(index => context.oscillators[index].startTime), [0, 0.38, 0.76]);
  await check(1, [40]);
  await check(49, [40]);
  await check(1, [40, 50]);
  audio.stopPreview();
  await check(400, [40]);
  assert.equal(context.oscillators.length, 20);
  assert(context.oscillators.slice(0, 5).every(node => node.connection), 'Preview stop preserves arbitrary held IDs');
  assert(context.oscillators.slice(5).every(node => !node.connection), 'All future previews were disconnected');
  audio.play({ notes: [48, 52, 55], pattern: 'together', durationMs: 850, timbre: 'guitar' });
  await check(849, [40, 48, 52, 55]);
  await check(1, [40]);
  audio.dispose();
});
