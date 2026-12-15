import test from 'node:test';
import assert from 'node:assert/strict';
import studentCatalog from '../unpublished/student.json' with { type: 'json' };
import { StudentPreviewSession, validateStudentCatalog } from '../unpublished/student-session.js';
import { createExerciseState, collectNote, submitAnswer, validateAnswer } from '../../packages/core/src/exercise-engine.js';

function finishLesson(session) {
  for (const block of session.lesson.blocks) {
    if (block.completion === 'correct') {
      const exercise = session.lesson.exercises[block.config.exerciseId];
      const state = createExerciseState(exercise);
      for (const midi of exercise.answer) collectNote(exercise, state, midi);
      const attempt = submitAnswer(exercise, state);
      assert.equal(attempt.correct, true, `${session.lesson.id}/${block.id}`);
      session.recordAttempt(block.id, attempt);
    } else session.completeBlock(block.id);
  }
}

test('preview catalog preserves source groups and unapproved curriculum provenance', () => {
  assert.deepEqual(validateStudentCatalog(studentCatalog), []);
  assert.equal(studentCatalog.lessons.length, 3);
  assert.ok(studentCatalog.groups.length >= 2);
  for (const lesson of studentCatalog.lessons) {
    assert.equal(lesson.provenance.status, 'prototype');
    assert.equal(lesson.track, null);
    assert.equal(lesson.chapter, null);
    assert.ok(lesson.provenance.sources.includes('ui/src/lesson-content.js'));
  }
});

test('preview journey gates prerequisites until complete, preserves repeat access and resets on a new visit', () => {
  const preview = new StudentPreviewSession(studentCatalog);
  const [notes, intervals, chord] = studentCatalog.lessons;
  assert.deepEqual(preview.availability(intervals.id), {available:false, missing:[notes.id]});
  assert.throws(() => preview.open(intervals.id), /Prerequisites incomplete/);
  assert.throws(() => preview.restart(chord.id), /Prerequisites incomplete/);
  const notesSession = preview.open(notes.id);
  notesSession.completeBlock(notes.blocks[0].id);
  assert.equal(preview.availability(intervals.id).available, false);
  finishLesson(notesSession);
  assert.equal(preview.availability(intervals.id).available, true);
  assert.equal(preview.availability(chord.id).available, false);
  const replacement = preview.restart(notes.id);
  assert.notEqual(replacement, notesSession);
  assert.equal(replacement.snapshot().complete, false);
  assert.equal(preview.availability(intervals.id).available, true);
  finishLesson(preview.open(intervals.id));
  finishLesson(preview.open(chord.id));
  assert.equal(preview.completed.size, 3);
  assert.equal(preview.open(notes.id), replacement);
  const freshVisit = new StudentPreviewSession(studentCatalog);
  assert.equal(freshVisit.completed.size, 0);
  assert.equal(freshVisit.availability(intervals.id).available, false);
  assert.equal(freshVisit.open(notes.id).snapshot().complete, false);
});

test('switching lessons retains answers, hints, attempts and current step without sharing state', () => {
  const reports = [];
  const preview = new StudentPreviewSession(studentCatalog, {onProgress: snapshot => reports.push(snapshot)});
  const notes = preview.open('preview-notes');
  finishLesson(notes);
  const intervals = preview.open('preview-intervals');
  const block = intervals.lesson.blocks.find(item => item.completion === 'correct');
  const exercise = intervals.lesson.exercises[block.config.exerciseId];
  const state = createExerciseState(exercise);
  state.hintsUsed = 1;
  collectNote(exercise, state, 64);
  const wrong = submitAnswer(exercise, state);
  assert.equal(wrong.correct, false);
  intervals.states.set(block.id, {exercise:state});
  intervals.index = intervals.lesson.blocks.indexOf(block);
  intervals.recordAttempt(block.id, wrong);
  preview.open('preview-notes');
  const restored = preview.open('preview-intervals');
  assert.equal(restored, intervals);
  assert.equal(restored.index, intervals.lesson.blocks.indexOf(block));
  assert.deepEqual(restored.states.get(block.id).exercise.answer, [64]);
  assert.equal(restored.states.get(block.id).exercise.hintsUsed, 1);
  assert.equal(restored.snapshot().attempts.length, 1);
  reports.at(-1).attempts.length = 0;
  assert.equal(restored.snapshot().attempts.length, 1);
  assert.equal(studentCatalog.lessons[1].exercises[exercise.id].initial.notes.length, 0);
});

test('music answers distinguish pitch-class identity from exact ordered intervals and permit retry', () => {
  const [notes, intervals, chord] = studentCatalog.lessons;
  assert.equal(validateAnswer(notes.exercises['note-0'], [72]), true);
  assert.equal(validateAnswer(chord.exercises.triad, [79,72,76]), true);
  assert.equal(validateAnswer(chord.exercises.triad, [60,63,67]), false);
  for (const [index, semitones] of [2,4,7].entries()) {
    const exercise = intervals.exercises[`interval-${index}`];
    assert.deepEqual(exercise.answer, [60,60+semitones]);
    assert.equal(validateAnswer(exercise, [...exercise.answer].reverse()), false);
    assert.equal(validateAnswer(exercise, exercise.answer.map(midi => midi+12)), false);
    const state = createExerciseState(exercise);
    collectNote(exercise, state, 61);
    assert.equal(submitAnswer(exercise, state).correct, false);
    state.answer = [];
    for (const midi of exercise.answer) collectNote(exercise, state, midi);
    assert.equal(submitAnswer(exercise, state).correct, true);
    assert.equal(state.attempts, 2);
  }
});

test('catalog rejects missing references, duplicate membership, duplicate IDs and dependency cycles', () => {
  const mutate = fn => {const catalog=structuredClone(studentCatalog);fn(catalog);return validateStudentCatalog(catalog).join('\n');};
  assert.match(mutate(c => c.lessons[1].prerequisites=['unknown']), /invalid reference unknown/);
  assert.match(mutate(c => c.lessons[0].prerequisites=['preview-chord']), /cycle/);
  assert.match(mutate(c => c.lessons.push(structuredClone(c.lessons[0]))), /unique lesson IDs/);
  assert.match(mutate(c => c.groups[1].lessonIds.push('preview-notes')), /duplicate lesson reference/);
  assert.match(mutate(c => c.groups.pop()), /every lesson must belong/);
  for (const value of [null, {}, {catalogVersion:1, lessons:[null]}]) assert.ok(validateStudentCatalog(value).length);
  assert.throws(() => new StudentPreviewSession({...studentCatalog, catalogVersion:2}), /catalogVersion/);
});

test('an additional configured lesson participates without changing host application code', () => {
  const catalog = structuredClone(studentCatalog);
  const extra = structuredClone(catalog.lessons[0]);
  extra.id = 'content-only-review';
  extra.title = 'Configured review';
  extra.prerequisites = ['preview-notes'];
  extra.blocks.reverse();
  catalog.lessons.push(extra);
  catalog.groups[0].lessonIds.push(extra.id);
  const preview = new StudentPreviewSession(catalog);
  assert.equal(preview.availability(extra.id).available, false);
  finishLesson(preview.open('preview-notes'));
  const session = preview.open(extra.id);
  assert.equal(session.lesson.blocks[0].type, 'lesson-completion');
  finishLesson(session);
  assert.equal(session.snapshot().complete, true);
  assert.equal(preview.completed.has(extra.id), true);
});
