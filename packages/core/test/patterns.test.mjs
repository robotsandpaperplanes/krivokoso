import { test } from 'node:test';
import assert from 'node:assert/strict';
import { patternNotes } from '../src/patterns.js';

test('Playground transposes scales and chord shapes across both instrument ranges', () => {
  for (const base of [48, 60]) {
    for (let root = base; root < base + 12; root++) {
      const transpose = offsets => offsets.map(distance => root + distance);
      assert.deepEqual(patternNotes(root, { mode: 'free' }), []);
      assert.deepEqual(patternNotes(root, { mode: 'scale', scale: 'major' }), transpose([0, 2, 4, 5, 7, 9, 11, 12]));
      assert.deepEqual(patternNotes(root, { mode: 'scale', scale: 'naturalMinor' }), transpose([0, 2, 3, 5, 7, 8, 10, 12]));
      for (const [chord, shape] of Object.entries({
        major: [0, 4, 7], minor: [0, 3, 7], diminished: [0, 3, 6], augmented: [0, 4, 8],
      })) assert.deepEqual(patternNotes(root, { mode: 'chord', chord }), transpose(shape));
      for (let interval = 0; interval <= 12; interval++) {
        assert.deepEqual(patternNotes(root, { mode: 'interval', interval }), [root, root + interval]);
      }
    }
  }
});

test('Playground rejects unknown shapes and out-of-range pitches', () => {
  assert.throws(() => patternNotes(116, { mode: 'scale', scale: 'major' }), RangeError);
  assert.throws(() => patternNotes(60, { mode: 'chord', chord: 'constructor' }), RangeError);
  assert.throws(() => patternNotes(60, { mode: 'interval', interval: 13 }), RangeError);
});
