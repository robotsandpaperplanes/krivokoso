import assert from 'node:assert/strict';
import test from 'node:test';
import { checkPracticeNote, practiceRound, scoreTaps, tapFeedback } from '../src/practice.js';

test('recovered practice starts after 300 ms, counts in four beats and accepts eight targets', () => {
  const round = practiceRound(120, 1000);
  assert.deepEqual(round, {
    interval: 500, start: 1300, opens: 3100, ends: 7100,
    targets: [3300, 3800, 4300, 4800, 5300, 5800, 6300, 6800],
  });
  assert.equal(tapFeedback(3099, round), null);
  assert.equal(tapFeedback(3100, round), 'early');
  assert.equal(tapFeedback(3225, round), 'early');
  assert.equal(tapFeedback(3226, round), 'on-time');
  assert.equal(tapFeedback(3375, round), 'late');
  assert.equal(tapFeedback(3550, round), 'late');
  assert.equal(tapFeedback(3551, round), 'early');
  assert.equal(tapFeedback(7100, round), null);
  assert.equal(practiceRound(50, 0).interval, 1200);
});

test('practice score counts nearest beats once, penalizes extra taps and excludes the 45% boundary', () => {
  const targets = Object.freeze([1000, 2000]);
  assert.deepEqual(scoreTaps([1000, 2000], targets, 1000), { accuracy: 100, hits: 2, total: 2 });
  assert.deepEqual(scoreTaps([1000, 1000, 2000], targets, 1000), { accuracy: 67, hits: 2, total: 2 });
  assert.deepEqual(scoreTaps([775, 1000, 2225], targets, 1000), { accuracy: 33, hits: 2, total: 2 });
  assert.deepEqual(scoreTaps([550, 2450], targets, 1000), { accuracy: 0, hits: 0, total: 2 });
  assert.deepEqual(scoreTaps([2000], targets, 1000), { accuracy: 50, hits: 1, total: 2 });
  assert.deepEqual(scoreTaps([], [], 1000), { accuracy: 0, hits: 0, total: 0 });
});

test('recovered pitch-class practice requires an exact ascending interval with a reachable upper note', () => {
  const fifth = { notes: [0, 7], distance: 7 };
  assert.equal(checkPracticeNote({ notes: [0] }, [], 84, 'piano'), 'correct');
  assert.equal(checkPracticeNote(fifth, [], 84, 'piano'), 'lower');
  assert.equal(checkPracticeNote(fifth, [], 72, 'piano'), 'next');
  assert.equal(checkPracticeNote(fifth, [], 72, 'guitar'), 'lower');
  assert.equal(checkPracticeNote(fifth, [], 60, 'guitar'), 'next');
  assert.equal(checkPracticeNote(fifth, [60], 65, 'guitar'), 'wrong');
  assert.equal(checkPracticeNote(fifth, [60], 55, 'guitar'), 'distance');
  assert.equal(checkPracticeNote(fifth, [60], 79, 'piano'), 'distance');
  assert.equal(checkPracticeNote(fifth, [60], 67, 'piano'), 'correct');
});
