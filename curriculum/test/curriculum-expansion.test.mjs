import assert from 'node:assert/strict';
import test from 'node:test';
import {
  chordQualityDefinitions,
  normalizeCurriculumSpelling,
  pitchCurriculumNote,
  spellCurriculumChord,
  spellCurriculumInterval,
} from '../../packages/core/src/curriculum-music.js';
import { materializeCurriculumLesson } from '../../packages/core/src/curriculum-exercises.js';
import { expansionCourses } from '../unpublished/expansion-content.js';
import { ExpansionProgress } from '../../packages/platform/src/integrations/expansion-progress.js';
import {
  collectNote,
  createExerciseState,
  submitAnswer,
  validateAnswer,
} from '../../packages/core/src/exercise-engine.js';
import { validateLesson } from '../../packages/core/src/lesson-schema.js';
import { LessonSession } from '../../packages/core/src/lesson-session.js';

function curriculumNotes(notes) {
  return notes.map(({ midi, spelling }) => [midi, spelling]);
}

test('all chord qualities use the expected intervals and diatonic spellings', () => {
  const expected = {
    major: [[60, 'C'], [64, 'E'], [67, 'G']],
    minor: [[60, 'C'], [63, 'Eb'], [67, 'G']],
    diminished: [[60, 'C'], [63, 'Eb'], [66, 'Gb']],
    augmented: [[60, 'C'], [64, 'E'], [68, 'G#']],
    sus2: [[60, 'C'], [62, 'D'], [67, 'G']],
    sus4: [[60, 'C'], [65, 'F'], [67, 'G']],
    major7: [[60, 'C'], [64, 'E'], [67, 'G'], [71, 'B']],
    minor7: [[60, 'C'], [63, 'Eb'], [67, 'G'], [70, 'Bb']],
    dominant7: [[60, 'C'], [64, 'E'], [67, 'G'], [70, 'Bb']],
    halfDiminished7: [[60, 'C'], [63, 'Eb'], [66, 'Gb'], [70, 'Bb']],
    diminished7: [[60, 'C'], [63, 'Eb'], [66, 'Gb'], [69, 'Bbb']],
  };
  assert.deepEqual(Object.keys(chordQualityDefinitions).sort(), Object.keys(expected).sort());
  for (const [quality, notes] of Object.entries(expected)) {
    assert.deepEqual(curriculumNotes(spellCurriculumChord('C', quality)), notes, quality);
  }
});

test('accidentals, enharmonic identities, octave crossings and inversions preserve spelling', () => {
  assert.deepEqual(curriculumNotes(spellCurriculumChord('G♭', 'major')), [[66, 'Gb'], [70, 'Bb'], [73, 'Db']]);
  assert.deepEqual(curriculumNotes(spellCurriculumChord('C#', 'augmented')), [[61, 'C#'], [65, 'E#'], [69, 'G##']]);
  assert.deepEqual(curriculumNotes(spellCurriculumChord('B#', 'augmented')), [[72, 'B#'], [76, 'D##'], [80, 'F###']]);
  assert.deepEqual(curriculumNotes(spellCurriculumChord('C#', 'diminished7')), [[61, 'C#'], [64, 'E'], [67, 'G'], [70, 'Bb']]);
  assert.deepEqual(curriculumNotes(spellCurriculumChord('Cb', 'major', 4)), [[59, 'Cb'], [63, 'Eb'], [66, 'Gb']]);
  const expectedInversions = [
    [[70, 'Bb'], [74, 'D'], [77, 'F'], [81, 'A']],
    [[74, 'D'], [77, 'F'], [81, 'A'], [82, 'Bb']],
    [[77, 'F'], [81, 'A'], [82, 'Bb'], [86, 'D']],
    [[81, 'A'], [82, 'Bb'], [86, 'D'], [89, 'F']],
  ];
  for (const [inversion, notes] of expectedInversions.entries()) {
    assert.deepEqual(curriculumNotes(spellCurriculumChord('Bb', 'major7', 4, inversion)), notes);
  }
  assert.deepEqual(curriculumNotes([spellCurriculumInterval('C', 4, 6)]), [[66, 'F#']]);
  assert.deepEqual(curriculumNotes([spellCurriculumInterval('C', 5, 6)]), [[66, 'Gb']]);
  assert.deepEqual(curriculumNotes([spellCurriculumInterval('B#', 2, 2, 4)]), [[74, 'C##']]);
  assert.equal(normalizeCurriculumSpelling('f♯'), 'F#');
  assert.notEqual(normalizeCurriculumSpelling('F#'), normalizeCurriculumSpelling('Gb'));
  assert.throws(() => spellCurriculumChord('H', 'major'));
  assert.throws(() => spellCurriculumChord('C', 'toString'));
  assert.throws(() => spellCurriculumChord('C', 'major', 4, 3));
  assert.throws(() => spellCurriculumChord('C', 'major', 10));
});

const practiceSettings = {
  task: 'build-chord', roots: ['C', 'D', 'F', 'G'], qualities: ['major', 'minor'],
  octaves: [4], inversions: [0], questionCount: 4, support: 'guided', hints: true,
};

function exerciseFixture(config = {}, extras = {}) {
  return {
    schemaVersion: 1,
    contentVersion: '1.0.0',
    id: 'exp-test',
    title: 'Chord construction',
    description: 'Practice building chords.',
    track: null,
    chapter: null,
    objectives: ['Build a requested chord.'],
    estimatedDurationMinutes: 4,
    prerequisites: [],
    provenance: { status: 'prototype', sources: ['test fixture'] },
    blocks: [{
      id: 'chords', type: 'generated-practice', title: 'Build chords', completion: 'correct',
      config: { ...practiceSettings, ...config },
    }],
    exercises: {},
    completion: { requiredBlockIds: ['chords'] },
    ...extras,
  };
}

function practiceQuestions(lesson) {
  return lesson.blocks.filter(block => block.completion === 'correct')
    .map(block => ({ block, exercise: lesson.exercises[block.config.exerciseId] }));
}

function submitExercise(exercise, state, answer) {
  if (exercise.type === 'choice') {
    state.answer = answer;
  } else {
    state.answer = [];
    for (const midi of answer) collectNote(exercise, state, midi);
  }
  return submitAnswer(exercise, state);
}

test('seeded practice respects the allowed pool, remaps references, and leaves source data intact', () => {
  const source = exerciseFixture({ seed: 'construction' }, {
    assessment: { blockIds: ['chords'], passPercent: 75 },
  });
  const original = structuredClone(source);
  const first = materializeCurriculumLesson(source, 'student-run');
  assert.deepEqual(first, materializeCurriculumLesson(source, 'student-run'));
  assert.deepEqual(source, original);
  assert.deepEqual(validateLesson(first), []);

  const questions = practiceQuestions(first);
  assert.equal(questions.length, 4);
  assert.deepEqual(first.assessment.blockIds, questions.map(({ block }) => block.id));
  assert.ok(questions.every(({ block }) => first.completion.requiredBlockIds.includes(block.id)));
  const allowed = new Set(['60,64,67', '60,63,67', '62,66,69', '62,65,69', '65,69,72', '65,68,72', '67,71,74', '67,70,74']);
  const answers = questions.map(({ exercise }) => exercise.answer.join(','));
  assert.equal(new Set(answers).size, questions.length);
  assert.ok(answers.every(answer => allowed.has(answer)));
  assert.ok(questions.every(({ exercise }) => exercise.hints.length > 0));
  assert.ok(['repeat-1', 'repeat-2', 'repeat-3'].some(seed => {
    const next = practiceQuestions(materializeCurriculumLesson(source, seed));
    return next.map(({ exercise }) => exercise.answer.join(',')).join('|') !== answers.join('|');
  }));
  assert.throws(() => materializeCurriculumLesson(exerciseFixture({ questionCount: 9 }), 'student-run'));
});

test('fixed exercises keep their questions and fixed generated targets keep their order', () => {
  const source = exerciseFixture({ questionCount: 2, fixed: [
    { root: 'D', quality: 'minor', octave: 4, inversion: 0 },
    { root: 'C', quality: 'major', octave: 4, inversion: 0 },
  ] });
  const fixedExercise = {
    id: 'fixed', type: 'choice', objective: 'Recall piano key distance.', instructions: 'How many semitones is a whole tone?',
    interaction: { options: [{ value: 'one', label: 'One' }, { value: 'two', label: 'Two' }] },
    initial: { choice: null }, answer: 'two', hints: [],
    feedback: { correct: 'A whole tone has two semitones.', incorrect: 'Count from C to D via C sharp.' },
    retry: { maxAttempts: null }, completion: { correctAnswers: 1 },
  };
  const fixedBlock = { id: 'fixed', type: 'knowledge-check', title: 'Recall', completion: 'correct', config: { exerciseId: 'fixed' } };
  source.blocks.unshift(fixedBlock);
  source.exercises.fixed = fixedExercise;
  source.completion.requiredBlockIds.unshift('fixed');

  for (const seed of [100, 200]) {
    const result = materializeCurriculumLesson(source, seed);
    assert.deepEqual(validateLesson(result), []);
    assert.deepEqual(result.exercises.fixed, fixedExercise);
    assert.deepEqual(result.blocks[0], fixedBlock);
    assert.deepEqual(practiceQuestions(result).slice(1).map(({ exercise }) => exercise.answer), [[62, 65, 69], [60, 64, 67]]);
  }
});

test('pitch class, exact voicing and spelling use distinct answer rules', () => {
  const fixedC = [{ root: 'C', quality: 'major', octave: 4, inversion: 0 }];
  const pitchClassLesson = materializeCurriculumLesson(exerciseFixture({ questionCount: 1, fixed: fixedC }), 11);
  const [{ exercise: pitchClass }] = practiceQuestions(pitchClassLesson);
  assert.equal(validateAnswer(pitchClass, [79, 76, 72]), true);
  assert.equal(validateAnswer(pitchClass, [72, 75, 79]), false);
  assert.equal(validateAnswer(pitchClass, [60, 72, 67]), false);

  const voicingLesson = materializeCurriculumLesson(exerciseFixture({
    questionCount: 1, inversions: [1], validation: 'exact-midi', hints: false,
    fixed: [{ root: 'C', quality: 'major', octave: 4, inversion: 1 }],
  }), 11);
  const [{ exercise: voicing }] = practiceQuestions(voicingLesson);
  assert.deepEqual(validateLesson(voicingLesson), []);
  assert.deepEqual(voicing.answer, [64, 67, 72]);
  assert.deepEqual(voicing.hints, []);
  assert.equal(validateAnswer(voicing, [64, 67, 72]), true);
  assert.equal(validateAnswer(voicing, [67, 64, 72]), false);
  assert.equal(validateAnswer(voicing, [60, 64, 67]), false);

  const spellingLesson = materializeCurriculumLesson(exerciseFixture({
    task: 'spell-chord', roots: ['F#'], qualities: ['major'], questionCount: 1,
    validation: 'exact-spelling', fixed: [{ root: 'F#', quality: 'major', octave: 4, inversion: 0 }],
  }), 11);
  const [{ exercise: spelling }] = practiceQuestions(spellingLesson);
  assert.deepEqual(validateLesson(spellingLesson), []);
  assert.equal(spelling.type, 'choice');
  assert.equal(spelling.answer, 'F# A# C#');
  assert.equal(validateAnswer(spelling, spelling.answer), true);
  assert.ok(spelling.interaction.options.some(option => option.value !== spelling.answer));
  for (const option of spelling.interaction.options) {
    assert.equal(validateAnswer(spelling, option.value), option.value === spelling.answer);
    assert.deepEqual(option.value.split(' ').map(note => pitchCurriculumNote(note).midi % 12), [6, 10, 1]);
  }
});

test('pitch-class practice remains playable when a correctly spelled tone crosses the MIDI boundary octave', () => {
  const authored = exerciseFixture({ roots: ['F'], qualities: ['diminished'], octaves: [-1], questionCount: 1 });
  const lesson = materializeCurriculumLesson(authored, 0);
  assert.deepEqual(validateLesson(lesson), []);
  const [{ exercise }] = practiceQuestions(lesson);
  assert.deepEqual(exercise.answer, [5, 8, 11]);
  assert.match(exercise.feedback.correct, /F, A♭, C♭/);
  assert.equal(validateAnswer(exercise, [65, 68, 71]), true);
});

test('octave pools produce distinct exact voicings and deduplicate equivalent pitch-class questions', () => {
  const pool = { roots: ['Db', 'C#'], qualities: ['major'], octaves: [4, 5], questionCount: 2 };
  const exactLesson = materializeCurriculumLesson(exerciseFixture({ ...pool, validation: 'exact-midi' }), 0);
  assert.deepEqual(validateLesson(exactLesson), []);
  assert.deepEqual(practiceQuestions(exactLesson).map(({ exercise }) => exercise.answer.join(',')).sort(), [
    '61,65,68', '73,77,80',
  ]);
  assert.throws(() => materializeCurriculumLesson(exerciseFixture(pool), 0), /exceeds the 1 distinct valid targets/);
});

test('listening questions preserve the audio stimulus across wrong answers and correct retries', () => {
  const source = exerciseFixture({
    task: 'identify-quality', roots: ['D'], qualities: ['major', 'minor'], questionCount: 1,
    fixed: [{ root: 'D', quality: 'minor', octave: 4, inversion: 0 }], support: 'check', hints: false,
  });
  const lesson = materializeCurriculumLesson(source, 12);
  assert.deepEqual(validateLesson(lesson), []);
  const [{ block, exercise }] = practiceQuestions(lesson);
  assert.equal(block.type, 'knowledge-check');
  assert.deepEqual(exercise.hints, []);
  assert.deepEqual(exercise.audio.notes, [62, 65, 69]);
  assert.deepEqual(exercise.referenceAudio.notes, [62]);
  assert.equal(exercise.audio.pattern, 'together');
  const session = new LessonSession(lesson);
  const state = createExerciseState(exercise);
  session.states.set(block.id, { exercise: state });
  const wrong = exercise.interaction.options.find(option => option.value !== exercise.answer);
  assert.equal(session.recordAttempt(block.id, submitExercise(exercise, state, wrong.value)).complete, false);
  assert.equal(session.recordAttempt(block.id, submitExercise(exercise, state, exercise.answer)).complete, true);
  assert.deepEqual(exercise.audio.notes, [62, 65, 69]);
  assert.deepEqual(session.snapshot().attempts.map(attempt => attempt.correct), [false, true]);

  lesson.exercises[exercise.id].audio.notes.push(128);
  assert.match(validateLesson(lesson).join('\n'), /audio\.notes/);
  lesson.exercises[exercise.id].referenceAudio.notes = [];
  assert.match(validateLesson(lesson).join('\n'), /referenceAudio\.notes/);
});

test('inversion listening has a named root reference even for symmetric chords', () => {
  const source = exerciseFixture({
    task: 'identify-inversion', roots: ['C'], qualities: ['augmented'], inversions: [0, 1, 2], questionCount: 1,
    fixed: [{ root: 'C', quality: 'augmented', octave: 4, inversion: 2 }], support: 'independent', pattern: 'sequence',
  });
  const lesson = materializeCurriculumLesson(source, 1);
  assert.deepEqual(validateLesson(lesson), []);
  const [{ block, exercise }] = practiceQuestions(lesson);
  assert.equal(block.type, 'independent-practice');
  assert.deepEqual(exercise.hints, []);
  assert.deepEqual(exercise.audio.notes, [68, 72, 76]);
  assert.equal(exercise.audio.pattern, 'sequence');
  assert.deepEqual(exercise.referenceAudio.notes, [60]);
  assert.equal(exercise.answer, '2');
});

test('every experimental lesson materializes, can be completed and restores completed state', () => {
  const courseIds = new Set();
  const lessonIds = expansionCourses.flatMap(course => course.lessons.map(lesson => lesson.id));
  assert.ok(lessonIds.length > 0);
  assert.equal(new Set(lessonIds).size, lessonIds.length);
  for (const course of expansionCourses) {
    assert.ok(!courseIds.has(course.id), course.id);
    assert.ok(course.title && course.description && course.objectives.length > 0, course.id);
    assert.ok(course.coverage.theory && course.coverage.practice, course.id);
    assert.ok(course.prerequisites.every(id => courseIds.has(id)), course.id);
    assert.ok(course.lessons.length > 1, course.id);
    assert.equal(course.estimatedDurationMinutes,
      course.lessons.reduce((sum, lesson) => sum + lesson.estimatedDurationMinutes, 0), course.id);
    courseIds.add(course.id);

    for (const authored of course.lessons) {
      assert.equal(authored.provenance.status, 'prototype', authored.id);
      const lesson = materializeCurriculumLesson(authored, 'catalog-completion-test');
      const options = { knownLessonIds: lessonIds };
      assert.deepEqual(validateLesson(lesson, options), [], lesson.id);
      assert.deepEqual(validateLesson(materializeCurriculumLesson(authored, 0), options), [], lesson.id);
      assert.ok(lesson.blocks.some(block => block.completion !== 'correct'), lesson.id);
      assert.ok(practiceQuestions(lesson).length > 0, lesson.id);
      const session = new LessonSession(lesson, undefined, options);
      for (const [index, block] of lesson.blocks.entries()) {
        session.index = index;
        if (block.completion !== 'correct') {
          session.completeBlock(block.id);
          continue;
        }
        const exercise = lesson.exercises[block.config.exerciseId];
        const state = createExerciseState(exercise);
        session.states.set(block.id, { exercise: state });
        const attempt = submitExercise(exercise, state, exercise.answer);
        assert.equal(attempt.correct, true, `${lesson.id}/${block.id}`);
        session.recordAttempt(block.id, attempt);
      }
      const snapshot = session.snapshot();
      assert.equal(snapshot.complete, true, lesson.id);
      if (snapshot.assessment) assert.equal(snapshot.assessment.passed, true, lesson.id);
      const restored = LessonSession.restore(lesson, session.exportState(), undefined, options);
      assert.deepEqual(restored.snapshot(), snapshot, lesson.id);
    }
  }
});

test('the independent listening assessment keeps all six prompts and choices fixed', () => {
  const recognition = expansionCourses.find(course => course.id === 'chord-recognition');
  const authored = recognition.lessons.find(lesson => lesson.assessment);
  const first = materializeCurriculumLesson(authored, 0);
  const other = materializeCurriculumLesson(authored, 'another-visit');
  assert.deepEqual(first, other);
  assert.equal(first.assessment.blockIds.length, 6);
  const questions = practiceQuestions(first);
  assert.deepEqual(questions.map(({ exercise }) => exercise.answer), [
    'minor', 'augmented', 'sus2', 'major7', 'dominant7', 'halfDiminished7',
  ]);
  assert.ok(questions.every(({ exercise }) => exercise.audio && exercise.hints.length === 0));
});

function expansionTestStorage() {
  const values = new Map();
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
}

function targets(lesson) {
  return practiceQuestions(lesson).map(({ exercise }) => JSON.stringify(exercise.answer)).sort();
}

test('expansion progress persists the question and partial state across visits and retries', () => {
  const storage = expansionTestStorage();
  const source = exerciseFixture();
  const original = new ExpansionProgress(storage);
  const first = original.open(source);
  const [{ block, exercise }] = practiceQuestions(first.lesson);
  first.index = first.lesson.blocks.indexOf(block);
  const state = createExerciseState(exercise);
  state.hintsUsed = 1;
  first.states.set(block.id, { exercise: state });
  const wrong = submitExercise(exercise, state, [61]);
  assert.equal(wrong.correct, false);
  first.recordAttempt(block.id, wrong);

  const reopened = new ExpansionProgress(storage);
  const restored = reopened.open(source);
  assert.deepEqual(restored.lesson, first.lesson);
  assert.deepEqual(restored.exportState(), first.exportState());
  const restoredState = restored.states.get(block.id).exercise;
  const retry = submitExercise(exercise, restoredState, exercise.answer);
  assert.equal(retry.correct, true);
  restored.recordAttempt(block.id, retry);
  assert.equal(restored.snapshot().attempts.length, 2);
  assert.equal(restoredState.hintsUsed, 1);

  for (const next of practiceQuestions(restored.lesson).slice(1)) {
    restored.recordAttempt(next.block.id, submitExercise(next.exercise, createExerciseState(next.exercise), next.exercise.answer));
  }
  assert.equal(reopened.completed(source.id), true);
  assert.deepEqual(reopened.restart(source).lesson, first.lesson);
  assert.equal(reopened.completed(source.id), true);
  const nextSet = reopened.newSet(source);
  assert.notDeepEqual(targets(nextSet.lesson), targets(first.lesson));
  assert.equal(nextSet.snapshot().attempts.length, 0);
  assert.equal(reopened.completed(source.id), true);
  // A report from a replaced renderer cannot overwrite the active session on disk.
  restored.report();
  assert.deepEqual(new ExpansionProgress(storage).open(source).lesson, nextSet.lesson);
  assert.deepEqual(new ExpansionProgress(storage).open(source).exportState(), nextSet.exportState());
});

test('a second preview tab cannot overwrite a newer set with an older generation', () => {
  const storage = expansionTestStorage();
  const source = exerciseFixture();
  const older = new ExpansionProgress(storage);
  const oldSession = older.open(source);
  const newer = new ExpansionProgress(storage);
  const newSession = newer.newSet(source);
  assert.notDeepEqual(targets(oldSession.lesson), targets(newSession.lesson));

  for (const { block, exercise } of practiceQuestions(oldSession.lesson)) {
    oldSession.recordAttempt(block.id, submitExercise(exercise, createExerciseState(exercise), exercise.answer));
  }
  assert.equal(oldSession.snapshot().complete, true);
  const reopened = new ExpansionProgress(storage);
  assert.equal(reopened.completed(source.id), true);
  const resumed = reopened.open(source);
  assert.deepEqual(resumed.lesson, newSession.lesson);
  assert.deepEqual(resumed.exportState(), newSession.exportState());
});

test('fixed and fully constrained lessons preserve their attempts when no new questions exist', () => {
  const settings = [
    { roots: ['C'], qualities: ['major'], questionCount: 1, fixed: [{ root: 'C', quality: 'major' }] },
    { roots: ['C', 'D'], qualities: ['major'], questionCount: 2 },
  ];
  for (const config of settings) {
    const source = exerciseFixture(config);
    const progress = new ExpansionProgress(expansionTestStorage());
    const session = progress.open(source);
    const [{ block, exercise }] = practiceQuestions(session.lesson);
    session.recordAttempt(block.id, submitExercise(exercise, createExerciseState(exercise), [61]));
    const repeated = progress.newSet(source);
    assert.equal(repeated, session);
    assert.equal(repeated.snapshot().attempts.length, 1);
  }
});
