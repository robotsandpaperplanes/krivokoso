import assert from 'node:assert/strict';
import { test } from 'node:test';
import { patternNotes, patternSpellings } from '@nota/core/patterns';
import { pitchCurriculumNote } from '../src/curriculum-music.js';

const selection = { mode: 'scale', scale: 'major', chord: 'major', interval: 3 };
test('written degrees are preserved without changing any played pitch', () => {
  assert.deepEqual(patternSpellings(65, selection), ['F4', 'G4', 'A4', 'B♭4', 'C5', 'D5', 'E5', 'F5']);
  assert.deepEqual(patternSpellings(61, selection), ['C♯4', 'D♯4', 'E♯4', 'F♯4', 'G♯4', 'A♯4', 'B♯4', 'C♯5']);
  assert.deepEqual(patternSpellings(60, { ...selection, mode: 'interval' }), ['C4', 'E♭4']);
  assert.deepEqual(patternSpellings(60, { ...selection, mode: 'interval', interval: 6 }), ['C4', 'F♯4']);
  for (const root of Array.from({ length: 24 }, (_, i) => 48 + i)) {
    for (const shape of [selection, { ...selection, scale: 'naturalMinor' },
      ...['major', 'minor', 'diminished', 'augmented'].map(chord => ({ ...selection, mode: 'chord', chord })),
      ...Array.from({ length: 13 }, (_, interval) => ({ ...selection, mode: 'interval', interval }))]) {
      const realized = patternSpellings(root, shape).map(label => {
        const [, spelling, octave] = /^([A-G][♭♯]*)(-?\d+)$/.exec(label);
        return pitchCurriculumNote(spelling, Number(octave)).midi;
      });
      assert.deepEqual(realized, patternNotes(root, shape));
    }
  }
});
