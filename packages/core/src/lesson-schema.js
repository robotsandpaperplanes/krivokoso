import { isMidi, pitchClass } from './music.js';
import { blockRegistry, exerciseBlockTypes } from './learning-block-registry.js';
import { validateIntervalStructure } from './kit-interval-layout.js';
import { RHYTHM_METERS, RHYTHM_MODES, TEMPO_MIN, TEMPO_MAX } from './rhythm-meters.js';

const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const textValue = value => typeof value === 'string' && value.trim().length > 0;
// Choice values pass through HTML attributes. Control characters (including
// carriage returns) can change during parsing and break exact ID matching.
const stableId = value => textValue(value) && value === value.trim() && !/[\x00-\x1f\x7f]/.test(value);

/** Returns path-based diagnostics; never executes content. knownLessonIds checks external prerequisites. */
export function validateLesson(lesson, { knownLessonIds } = {}) {
  if (!record(lesson)) return ['lesson: expected an object'];
  const errors = [];
  function check(ok, path, message) {
    if (!ok) errors.push(`${path}: ${message}`);
  }
  function strings(values, path, minimum = 0) {
    check(Array.isArray(values) && values.length >= minimum, path, minimum ? 'nonempty string array required' : 'expected string array');
    if (!Array.isArray(values)) return;
    for (const [index, value] of values.entries()) check(textValue(value), `${path}[${index}]`, 'nonempty string required');
  }
  function references(values, path, valid, message, minimum = 1) {
    check(Array.isArray(values) && values.length >= minimum, path, message);
    if (!Array.isArray(values)) return;
    const seen = new Set();
    for (const [index, id] of values.entries()) {
      const item = `${path}[${index}]`;
      if (!stableId(id)) check(false, item, 'expected a nonempty ID without surrounding whitespace or control characters');
      else if (seen.has(id)) check(false, item, `duplicate reference ${id}`);
      else if (!valid(id)) check(false, item, `invalid reference ${id}, ${message}`);
      seen.add(id);
    }
  }
  function pitches(values, path, interaction) {
    if (!Array.isArray(values)) return;
    const classes = new Set();
    for (const [index, midi] of values.entries()) {
      const item = `${path}[${index}]`;
      if (!isMidi(midi)) {
        check(false, item, 'integer MIDI pitch 0–127 required');
      } else if (interaction?.mode === 'midi-sequence' && ['piano', 'fretboard'].includes(interaction.instrument)) {
        const [low, high] = interaction.instrument === 'piano' ? [60, 84] : [40, 76];
        check(midi >= low && midi <= high, item, `outside instrument range ${low}–${high}`);
      } else if (interaction?.mode === 'pitch-class-set') {
        // Either instrument can voice every pitch class, regardless of authored octave.
        check(!classes.has(pitchClass(midi)), item, 'pitch classes must be distinct');
        classes.add(pitchClass(midi));
      }
    }
  }
  function audio(config, path) {
    if (!record(config)) {
      check(false, path, 'expected audio configuration');
      return;
    }
    check(Array.isArray(config.notes) && config.notes.length > 0 && config.notes.length <= 32, path + '.notes', '1–32 MIDI pitches required');
    pitches(config.notes, path + '.notes');
    check(['sequence', 'together'].includes(config.pattern), path + '.pattern', 'sequence or together required');
    check(Number.isFinite(config.durationMs) && config.durationMs >= 100 && config.durationMs <= 5000, path + '.durationMs', '100–5000 ms required');
  }
  function copy(config, path) {
    check(textValue(config.text), path + '.text', 'required string');
    check(config.details === undefined || textValue(config.details), path + '.details', 'expected nonempty string');
  }

  check(lesson.schemaVersion === 1, 'schemaVersion', 'supported version is 1');
  check(stableId(lesson.id), 'id', 'stable nonempty lesson ID required');
  for (const key of ['contentVersion', 'title', 'description']) check(textValue(lesson[key]), key, 'required nonempty string');
  for (const key of ['track', 'chapter']) check(lesson[key] === null || textValue(lesson[key]), key, 'use a string or null for unapproved placement');
  strings(lesson.objectives, 'objectives', 1);
  check(lesson.estimatedDurationMinutes === null || (Number.isFinite(lesson.estimatedDurationMinutes) && lesson.estimatedDurationMinutes > 0), 'estimatedDurationMinutes', 'positive number or null');
  references(lesson.prerequisites, 'prerequisites', id => id !== lesson.id && (!knownLessonIds || knownLessonIds.includes(id)), 'unique lesson IDs required', 0);
  check(['prototype', 'template', 'approved'].includes(lesson.provenance?.status), 'provenance.status', 'prototype, template or approved required');
  strings(lesson.provenance?.sources, 'provenance.sources', 1);

  const exercises = record(lesson.exercises) ? lesson.exercises : {};
  check(record(lesson.exercises), 'exercises', 'expected an object');
  for (const [id, e] of Object.entries(exercises)) {
    const path = /^[\w-]+$/.test(id) ? `exercises.${id}` : `exercises[${JSON.stringify(id)}]`;
    if (!record(e)) { check(false, path, 'expected object'); continue; }
    check(stableId(id) && e.id === id, path + '.id', 'stable ID must match reference key');
    for (const key of ['objective', 'instructions']) check(textValue(e[key]), `${path}.${key}`, 'required string');
    strings(e.hints, path + '.hints');
    for (const key of ['correct', 'incorrect']) check(textValue(e.feedback?.[key]), `${path}.feedback.${key}`, 'explanation required');
    const limit = e.retry?.maxAttempts;
    check(limit === null || (Number.isSafeInteger(limit) && limit > 0), path + '.retry.maxAttempts', 'positive integer or null required');
    check(e.completion?.correctAnswers === 1, path + '.completion.correctAnswers', 'v1 supports one correct submission');

    if (e.type === 'note-selection') {
      const interaction = e.interaction;
      check(['piano', 'fretboard'].includes(interaction?.instrument), path + '.interaction.instrument', 'piano or fretboard required');
      check(['pitch-class-set', 'midi-sequence'].includes(interaction?.mode), path + '.interaction.mode', 'pitch-class-set or midi-sequence required');
      const count = interaction?.count;
      check(Number.isInteger(count) && count > 0 && count <= 12, path + '.interaction.count', 'integer 1–12 required');
      check(Array.isArray(e.answer) && e.answer.length === count, path + '.answer', 'MIDI answer must match count');
      const initial = e.initial?.notes;
      check(Array.isArray(initial) && Number.isInteger(count) && initial.length <= count, path + '.initial.notes', 'valid notes within count required');
      pitches(e.answer, path + '.answer', interaction);
      pitches(initial, path + '.initial.notes', interaction);
    } else if (e.type === 'choice') {
      const options = e.interaction?.options;
      const values = new Set();
      check(Array.isArray(options) && options.length >= 2 && options.length <= 4, path + '.interaction.options', '2–4 unique labeled choices required');
      if (Array.isArray(options)) for (const [index, option] of options.entries()) {
        const item = `${path}.interaction.options[${index}]`;
        check(stableId(option?.value) && !values.has(option.value), item + '.value', 'unique stable choice ID required');
        check(textValue(option?.label), item + '.label', 'choice label required');
        if (stableId(option?.value)) values.add(option.value);
      }
      check(values.has(e.answer), path + '.answer', 'must reference a choice');
      check(e.initial?.choice === null || values.has(e.initial?.choice), path + '.initial.choice', 'choice must be null or a valid option');
      if (e.audio !== undefined) audio(e.audio, path + '.audio');
      if (e.referenceAudio !== undefined) audio(e.referenceAudio, path + '.referenceAudio');
    } else check(false, path + '.type', 'unsupported exercise type, expected note-selection or choice');
  }

  const blocks = Array.isArray(lesson.blocks) ? lesson.blocks : [];
  check(blocks.length > 0, 'blocks', 'at least one block required');
  const ids = new Set();
  const exerciseBlockIds = new Set();
  for (const [index, block] of blocks.entries()) {
    const path = `blocks[${index}]`;
    if (!record(block)) { check(false, path, 'expected object'); continue; }
    check(stableId(block.id) && !ids.has(block.id), path + '.id', 'unique block ID required');
    ids.add(block.id);
    check(textValue(block.title), path + '.title', 'required string');
    const meta = typeof block.type === 'string' && Object.hasOwn(blockRegistry, block.type) ? blockRegistry[block.type] : null;
    check(Boolean(meta), path + '.type', typeof block.type === 'string' ? `unsupported block type ${block.type}` : 'unsupported block type');
    check(block.optional === undefined || typeof block.optional === 'boolean', path + '.optional', 'expected boolean');
    check(block.completion === meta?.completion, path + '.completion', `expected ${meta?.completion || 'supported rule'}`);
    const config = block.config;
    const field = path + '.config';
    if (!record(config)) { check(false, field, 'expected object'); continue; }
    if (exerciseBlockTypes.includes(block.type)) {
      exerciseBlockIds.add(block.id);
      check(stableId(config.exerciseId) && Object.hasOwn(exercises, config.exerciseId), field + '.exerciseId', 'invalid exercise reference');
      continue;
    }
    // Both the session and renderer use the presence of exerciseId to dispatch.
    check(!Object.hasOwn(config, 'exerciseId'), field + '.exerciseId', 'only exercise blocks may reference an exercise');
    copy(config, field);
    if (block.type === 'definition') check(textValue(config.term), field + '.term', 'required string');
    if (block.type === 'feedback') check(['success', 'retry'].includes(config.tone), field + '.tone', 'success or retry required');
    if (block.type === 'interactive-demonstration') {
      check(['piano', 'fretboard', 'interval', 'explainer', 'rhythm'].includes(config.component), field + '.component', 'unsupported control');
      check(config.value === undefined || (Number.isInteger(config.value) && config.value >= 0 && config.value <= 12), field + '.value', 'interval 0–12 required');
      if (config.component === 'interval') check(Number.isInteger(config.rootMidi) && config.rootMidi >= 0 && config.rootMidi <= 115, field + '.rootMidi', 'MIDI root 0–115 required');
      if (config.component === 'explainer') {
        try { validateIntervalStructure(config.intervalStructure); }
        catch (error) { check(false, field + '.intervalStructure', error.message); }
      }
      if (config.component === 'rhythm') {
        const meter = Object.hasOwn(RHYTHM_METERS, config.meter) ? RHYTHM_METERS[config.meter] : undefined;
        check(Boolean(meter), field + '.meter', 'supported meter required');
        check(Number.isInteger(config.bpm) && config.bpm >= TEMPO_MIN && config.bpm <= TEMPO_MAX,
          field + '.bpm', `integer ${TEMPO_MIN}–${TEMPO_MAX} required`);
        check(RHYTHM_MODES.includes(config.mode), field + '.mode', 'metronome, sequencer or practice required');
        check(config.guide === undefined || typeof config.guide === 'boolean', field + '.guide', 'expected boolean');
        if (config.accents !== undefined) check(Array.isArray(config.accents) &&
          config.accents.length === meter?.numerator && [...config.accents].every(value => [0, 1, 2, 3].includes(value)),
        field + '.accents', 'one accent from 0 to 3 per grid step required');
        if (config.bridges !== undefined) check(Array.isArray(config.bridges) &&
          config.bridges.length === (meter?.numerator ?? 0) - 1 && [...config.bridges].every(value => typeof value === 'boolean'),
        field + '.bridges', 'one boolean per adjacent pair of steps required');
      }
    }
    if (block.type === 'audio-example') audio(config, field);
    if (block.type === 'comparison') {
      check(Array.isArray(config.examples) && config.examples.length === 2, field + '.examples', 'two examples required');
      if (Array.isArray(config.examples)) for (const [i, example] of config.examples.entries()) {
        const item = `${field}.examples[${i}]`;
        if (!record(example)) { check(false, item, 'expected object'); continue; }
        check(textValue(example.label), item + '.label', 'label required');
        copy(example, item);
        audio(example, item);
      }
    }
  }
  const required = lesson.completion?.requiredBlockIds;
  references(required, 'completion.requiredBlockIds', id => ids.has(id), 'unique existing block IDs required');
  if (Array.isArray(required)) for (const block of blocks) {
    if (record(block) && !block.optional && stableId(block.id)) {
      check(required.includes(block.id), 'completion.requiredBlockIds', `nonoptional block ${block.id} must be required`);
    }
  }
  if (lesson.assessment !== undefined) {
    const assessment = lesson.assessment;
    references(assessment?.blockIds, 'assessment.blockIds', id => exerciseBlockIds.has(id), 'unique exercise block references required');
    const threshold = assessment?.passPercent;
    check(Number.isFinite(threshold) && threshold >= 0 && threshold <= 100, 'assessment.passPercent', 'explicit threshold 0–100 required');
  }
  return errors;
}
