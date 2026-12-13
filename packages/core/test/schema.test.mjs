import assert from 'node:assert/strict';
import test from 'node:test';
import pilot from '../../../curriculum/content/pilot.json' with { type: 'json' };
import { validateLesson } from '../src/lesson-schema.js';

const baseline = () => structuredClone(pilot.lessons.find(lesson => lesson.id === 'pilot-01-baseline'));

function expectPaths(lesson, ...paths) {
  const diagnostics = validateLesson(lesson, { knownLessonIds: pilot.lessons.map(record => record.id) });
  for (const path of paths) {
    assert.ok(diagnostics.some(message => message.startsWith(path + ': ')), `Missing ${path} in ${diagnostics.join('\n')}`);
  }
}

test('schema identifies individual broken references, duplicate IDs and invalid assessment criteria', () => {
  const lesson = baseline();
  lesson.prerequisites = ['missing'];
  lesson.provenance.sources[1] = ' ';
  lesson.blocks[1].id = lesson.blocks[0].id;
  lesson.blocks[2].config.exerciseId = 'constructor';
  lesson.completion.requiredBlockIds.push('intro');
  lesson.assessment = { blockIds: ['pitch', 'pitch', 'intro'], passPercent: 101 };
  expectPaths(lesson, 'prerequisites[0]', 'provenance.sources[1]', 'blocks[1].id', 'blocks[2].config.exerciseId',
    'completion.requiredBlockIds[1]', 'completion.requiredBlockIds[8]', 'assessment.blockIds[1]', 'assessment.blockIds[2]', 'assessment.passPercent');
});

test('schema rejects configurations that change block dispatch or cannot play as authored', () => {
  const lesson = baseline();
  lesson.blocks[0].config.exerciseId = 'pitch';
  lesson.blocks[1].config = { text: 'Interval', component: 'interval', rootMidi: 116, value: 13 };
  lesson.blocks[5].config.examples[0].notes[1] = 128;
  lesson.blocks[5].config.examples[1].details = {};
  lesson.exercises.ear.referenceAudio = { pattern: 'invalid', notes: [3.5], durationMs: -1 };
  expectPaths(lesson, 'blocks[0].config.exerciseId', 'blocks[1].config.rootMidi', 'blocks[1].config.value',
    'blocks[5].config.examples[0].notes[1]', 'blocks[5].config.examples[1].details',
    'exercises.ear.referenceAudio.notes[0]', 'exercises.ear.referenceAudio.pattern', 'exercises.ear.referenceAudio.durationMs');
});

test('ordered pitches must be playable and may repeat, pitch-class sets may cross octaves and must be distinct', () => {
  const lesson = baseline();
  const { interval, triad } = lesson.exercises;
  interval.answer = [84, 84];
  triad.answer = [0, 4, 7];
  assert.deepEqual(validateLesson(lesson), []);
  interval.interaction.instrument = 'fretboard';
  interval.initial.notes = [39];
  interval.answer = [40, 77];
  triad.answer = [60, 72, 67];
  triad.initial.notes = [67, 55];
  expectPaths(lesson, 'exercises.interval.initial.notes[0]', 'exercises.interval.answer[1]',
    'exercises.triad.answer[1]', 'exercises.triad.initial.notes[1]');
});

test('choice values must round-trip and uniquely identify an option independent of its label', () => {
  const lesson = baseline();
  const { ear } = lesson.exercises;
  ear.interaction.options[0].label = 'Changed display text';
  assert.deepEqual(validateLesson(lesson), []);
  ear.interaction.options[1].value = 'a';
  ear.interaction.options.push({ value: 'a\rb', label: 'Another choice' });
  ear.initial.choice = 'b';
  ear.retry.maxAttempts = 0;
  ear.completion.correctAnswers = 2;
  expectPaths(lesson, 'exercises.ear.interaction.options[1].value', 'exercises.ear.interaction.options[2].value',
    'exercises.ear.answer', 'exercises.ear.initial.choice', 'exercises.ear.retry.maxAttempts', 'exercises.ear.completion.correctAnswers');
});

test('malformed JSON types produce diagnostics without coercing objects to strings', () => {
  const lesson = baseline();
  const malformed = { toString: null };
  lesson.blocks[0].type = malformed;
  lesson.blocks[1].id = malformed;
  lesson.exercises.interval.type = malformed;
  lesson.exercises.triad.interaction.count = malformed;
  lesson.exercises.ear.interaction.options[0] = null;
  expectPaths(lesson, 'blocks[0].type', 'blocks[1].id', 'exercises.interval.type', 'exercises.triad.interaction.count',
    'exercises.ear.interaction.options[0].value');
});
