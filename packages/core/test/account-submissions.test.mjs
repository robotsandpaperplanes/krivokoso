import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { loadLesson } from '../src/content.ts';
import { LessonEngine, validLessonAttemptId } from '../src/session.ts';
import { pilotLessons } from '../../../curriculum/content/pilot.js';

const lesson = loadLesson(pilotLessons.find(item => item.id === 'pilot-04-major-triad'));
const leftSubmission = '00000000-0000-4000-8000-000000000001';
const rightSubmission = '00000000-0000-4000-8000-000000000002';

function practiceCursor(run) {
  const engine = new LessonEngine(lesson, run);
  while (engine.block.id !== 'guided-chord') {
    if (engine.block.completion === 'acknowledge') engine.act({ type: 'acknowledge' });
    if (engine.block.completion === 'interaction') engine.act({ type: 'interact' });
    engine.act({ type: 'next' });
  }
  return engine;
}

function submit(engine, notes) {
  engine.act({ type: 'clear' });
  for (const midi of notes) engine.act({ type: 'note', midi });
  engine.act({ type: 'submit' });
}

test('devices restoring one cursor retain the guest prefix and submit different stable identities for the same ordinal', () => {
  const guest = practiceCursor({ runId: 'original-guest' });
  submit(guest, [60, 63, 67]);
  const saved = guest.serialize();
  const first = saved.attempts[0];
  assert.equal(first.attemptId, '["original-guest","guided-chord",1]');
  assert.equal(first.correct, false);

  const left = new LessonEngine(lesson, { saved, newSubmissionId: () => leftSubmission });
  const right = new LessonEngine(lesson, { saved, newSubmissionId: () => rightSubmission });
  submit(left, [60, 64, 67]);
  submit(right, [60, 64, 68]);

  for (const [engine, uuid, correct] of [[left, leftSubmission, true], [right, rightSubmission, false]]) {
    const snapshot = engine.serialize();
    assert.deepEqual(snapshot.attempts[0], first);
    const retry = snapshot.attempts[1];
    assert.deepEqual(JSON.parse(retry.attemptId), ['original-guest', 'guided-chord', 2, uuid]);
    assert.equal(retry.correct, correct);
    assert.ok(validLessonAttemptId(retry));
    assert.deepEqual(engine.progress.attempts, snapshot.attempts);
    assert.deepEqual(new LessonEngine(lesson, { saved: JSON.parse(JSON.stringify(snapshot)) }).serialize(), snapshot);
  }
});

test('identities are allocated at accepted submissions and original validation still rejects forged history', () => {
  let issued = 0;
  const engine = practiceCursor({
    runId: 'account-run',
    newSubmissionId: () => { issued++; return leftSubmission; },
  });
  engine.act({ type: 'hint' });
  engine.serialize();
  assert.equal(issued, 0);
  submit(engine, [60, 64, 67]);
  engine.act({ type: 'submit' });
  assert.equal(issued, 1);
  const saved = engine.serialize();
  const [attempt] = saved.attempts;
  assert.equal(attempt.hintsUsed, 1);
  const invalidRecords = [
    { ...attempt, attemptId: JSON.stringify(['account-run', 'guided-chord', 1, 'invalid']) },
    { ...attempt, attemptId: JSON.stringify(['account-run', 'guided-chord', 2, leftSubmission]) },
    { ...attempt, attemptId: JSON.stringify(['other-run', 'guided-chord', 1, leftSubmission]) },
    { ...attempt, correct: false },
  ];
  for (const invalid of invalidRecords) {
    assert.throws(() => new LessonEngine(lesson, { saved: { ...saved, attempts: [invalid] } }), /history/);
  }
});
