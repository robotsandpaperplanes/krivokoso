import { chordQualityDefinitions, normalizeCurriculumSpelling, pitchCurriculumNote, spellCurriculumChord } from './curriculum-music.js';

const curriculumInversionNames = ['Root position', 'First inversion', 'Second inversion', 'Third inversion'];
const curriculumSupportBlocks = {
  guided: 'guided-practice',
  independent: 'independent-practice',
  check: 'knowledge-check'
};
const curriculumDifficultyOptions = { introductory: 2, mixed: 3, challenge: 4 };
const curriculumExerciseTasks = ['build-chord', 'spell-chord', 'identify-quality', 'identify-inversion'];
const curriculumQuestionSettings = new Set([
  'task', 'roots', 'qualities', 'octaves', 'inversions', 'questionCount', 'difficulty', 'support',
  'hints', 'validation', 'pattern', 'seed', 'fixed'
]);

function isCurriculumSeed(value) {
  return typeof value === 'string' || Number.isSafeInteger(value);
}

function curriculumRandom(parts) {
  let state = 2166136261;
  const text = JSON.stringify(parts);
  for (let i = 0; i < text.length; i++) {
    state = Math.imul(state ^ text.charCodeAt(i), 16777619);
  }
  return () => {
    // Integer operations make this sequence reproducible across browser and Node hosts.
    state = (state + 0x6D2B79F5) >>> 0;
    let result = Math.imul(state ^ (state >>> 15), state | 1);
    result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleCurriculum(values, random) {
  const shuffled = [...values];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function requireCurriculumSetting(condition, message) {
  if (!condition) throw new TypeError(message);
}

function curriculumPool(values, convert, name) {
  requireCurriculumSetting(Array.isArray(values) && values.length > 0, `${name} must be a nonempty array`);
  const normalized = Array.from(values, convert);
  requireCurriculumSetting(new Set(normalized).size === normalized.length, `${name} must be unique`);
  return normalized;
}

function readCurriculumQuestionSettings(config) {
  requireCurriculumSetting(config && typeof config === 'object' && !Array.isArray(config), 'config must be an object');
  for (const key of Object.keys(config)) {
    requireCurriculumSetting(curriculumQuestionSettings.has(key), `unknown question setting ${key}`);
  }
  const {
    task, roots, qualities, octaves = [4], inversions = [0], support = 'guided',
    difficulty = 'mixed', hints = true, pattern, seed = '', fixed
  } = config;
  requireCurriculumSetting(curriculumExerciseTasks.includes(task), 'unknown question task');
  requireCurriculumSetting(Object.hasOwn(curriculumSupportBlocks, support), 'unknown instructional support');
  requireCurriculumSetting(Object.hasOwn(curriculumDifficultyOptions, difficulty), 'unknown difficulty');
  requireCurriculumSetting(typeof hints === 'boolean', 'hints must be true or false');
  const listens = task === 'identify-quality' || task === 'identify-inversion';
  requireCurriculumSetting(pattern === undefined || listens, 'pattern is only supported for listening questions');
  requireCurriculumSetting(pattern === undefined || ['sequence', 'together'].includes(pattern), 'pattern must be sequence or together');
  requireCurriculumSetting(isCurriculumSeed(seed), 'seed must be a string or safe integer');
  requireCurriculumSetting(
    fixed === undefined || Array.isArray(fixed) && fixed.length > 0,
    'fixed must be a nonempty array of question targets'
  );
  const settings = {
    task, support, difficulty, hints: hints && support !== 'independent', pattern: pattern ?? 'together', seed, fixed,
    roots: curriculumPool(roots, normalizeCurriculumSpelling, 'roots'),
    qualities: curriculumPool(qualities, quality => {
      requireCurriculumSetting(typeof quality === 'string' && Object.hasOwn(chordQualityDefinitions, quality), `unknown quality ${quality}`);
      return quality;
    }, 'qualities'),
    octaves: curriculumPool(octaves, octave => {
      requireCurriculumSetting(Number.isInteger(octave) && octave >= -1 && octave <= 9, 'octaves must be integers from -1 to 9');
      return octave;
    }, 'octaves'),
    inversions: curriculumPool(inversions, inversion => {
      requireCurriculumSetting(Number.isInteger(inversion) && inversion >= 0 && inversion <= 3, 'inversions must be integers from 0 to 3');
      return inversion;
    }, 'inversions'),
    questionCount: config.questionCount ?? fixed?.length ?? 1,
    validation: config.validation
  };
  requireCurriculumSetting(Number.isSafeInteger(settings.questionCount) && settings.questionCount > 0, 'questionCount must be a positive integer');
  requireCurriculumSetting(fixed === undefined || settings.questionCount === fixed.length, 'questionCount must match fixed targets');
  if (task === 'build-chord') {
    settings.validation ??= settings.inversions.some(inversion => inversion > 0) ? 'exact-midi' : 'pitch-class';
    requireCurriculumSetting(['pitch-class', 'exact-midi'].includes(settings.validation), 'build-chord requires pitch-class or exact-midi validation');
    requireCurriculumSetting(settings.validation !== 'pitch-class' || settings.inversions.every(inversion => inversion === 0), 'chord inversions require exact-midi validation');
  } else if (task === 'spell-chord') {
    settings.validation ??= 'exact-spelling';
    requireCurriculumSetting(settings.validation === 'exact-spelling', 'spell-chord requires exact-spelling validation');
  } else {
    requireCurriculumSetting(settings.validation === undefined, 'recognition uses choice validation');
  }
  return settings;
}

function curriculumCandidateKey(settings, { root, quality, notes }) {
  if (settings.task === 'spell-chord') return JSON.stringify([root, quality, notes.map(note => note.spelling)]);
  const rootClass = pitchCurriculumNote(root, 4).midi % 12;
  if (settings.validation === 'pitch-class') return JSON.stringify([rootClass, quality]);
  return JSON.stringify([rootClass, quality, notes.map(note => note.midi)]);
}

function availableCurriculumTargets(settings) {
  const candidates = [];
  for (const root of settings.roots) {
    for (const quality of settings.qualities) {
      const inversions = settings.inversions.filter(inversion => inversion < chordQualityDefinitions[quality].intervals.length);
      if (settings.task === 'identify-inversion' && inversions.length < 2) continue;
      for (const octave of settings.octaves) {
        for (const inversion of inversions) {
          if (settings.task === 'identify-quality' && settings.qualities.filter(other => inversion < chordQualityDefinitions[other].intervals.length).length < 2) continue;
          let notes;
          try {
            notes = spellCurriculumChord(root, quality, octave, inversion);
          } catch (error) {
            if (!(error instanceof RangeError)) throw error;
            continue;
          }
          if (settings.validation === 'exact-midi' && !notes.every(({ midi }) => midi >= 60 && midi <= 84)) continue;
          candidates.push({ root, quality, octave, inversion, notes });
        }
      }
    }
  }
  return candidates;
}

function selectCurriculumTargets(settings, random) {
  const available = availableCurriculumTargets(settings);
  if (settings.fixed) {
    return Array.from(settings.fixed, (target, index) => {
      requireCurriculumSetting(target && typeof target === 'object' && !Array.isArray(target), `fixed[${index}] must be a question target`);
      const { quality, octave = 4, inversion = 0 } = target;
      const root = normalizeCurriculumSpelling(target.root);
      const match = available.find(candidate =>
        candidate.root === root && candidate.quality === quality && candidate.octave === octave && candidate.inversion === inversion
      );
      requireCurriculumSetting(match, `fixed[${index}] must be a playable target within the configured pools`);
      return match;
    });
  }
  const targets = new Map();
  for (const candidate of available) {
    const key = curriculumCandidateKey(settings, candidate);
    if (!targets.has(key)) targets.set(key, candidate);
  }
  requireCurriculumSetting(settings.questionCount <= targets.size, `questionCount exceeds the ${targets.size} distinct valid targets`);
  return shuffleCurriculum(targets.values(), random).slice(0, settings.questionCount);
}

function showCurriculumSpelling(spelling) {
  return spelling.replaceAll('b', '♭').replaceAll('#', '♯');
}

function curriculumChoice(core, answer, alternatives, settings, random) {
  const limit = curriculumDifficultyOptions[settings.difficulty];
  const distractors = shuffleCurriculum(alternatives, random).slice(0, limit - 1);
  requireCurriculumSetting(distractors.length > 0, 'choice requires at least one alternative');
  return {
    ...core, type: 'choice', initial: { choice: null }, answer: answer.value,
    interaction: { options: shuffleCurriculum([answer, ...distractors], random) }
  };
}

function makeCurriculumBuild(settings, target, objective) {
  const { root, octave, quality, notes, inversion } = target;
  const chordRoot = showCurriculumSpelling(root);
  const chordName = `${chordRoot} ${chordQualityDefinitions[quality].name}`;
  const voicing = curriculumInversionNames[inversion];
  const exact = settings.validation === 'exact-midi';
  const label = exact ? `${chordName} in ${voicing.toLowerCase()}` : chordName;
  let guidance = 'Choose its chord tones in any octave.';
  if (exact) {
    guidance = `Start with the chord in root position on ${chordRoot}${octave}. Enter the requested voicing from low to high.`;
  }
  if (settings.difficulty === 'introductory') guidance += ` Select ${notes.length} notes.`;
  const intervals = chordQualityDefinitions[quality].intervals.map(({ semitones }) => semitones).join(', ');
  const hint = exact && inversion > 0
    ? `Start with the root-position notes. Move the lowest ${inversion === 1 ? 'note' : `${inversion} notes`} up one octave.`
    : `Count semitones from ${chordRoot}. The distances are ${intervals}.`;
  const expectedNotes = notes.map(note => {
    if (!exact) return showCurriculumSpelling(note.spelling);
    const writtenOctave = octave + (note.midi - pitchCurriculumNote(note.spelling, octave).midi) / 12;
    return `${showCurriculumSpelling(note.spelling)}${writtenOctave}`;
  }).join(', ');
  const incorrect = exact
    ? 'Check the bass, written octave, and order from low to high.'
    : 'Check the distance from the root to each chord tone.';
  return {
    type: 'note-selection', objective, instructions: `Build ${label}. ${guidance}`,
    initial: { notes: [] },
    interaction: { instrument: 'piano', mode: exact ? 'midi-sequence' : 'pitch-class-set', count: notes.length },
    answer: notes.map(note => note.midi),
    hints: settings.hints ? [hint] : [],
    feedback: { correct: `${label} uses ${expectedNotes}.`, incorrect }
  };
}

function curriculumSpellingOption(spellings) {
  return { value: spellings.join(' '), label: spellings.map(showCurriculumSpelling).join(' – ') };
}

function curriculumRespellings(target) {
  const { notes, root } = target;
  const spellings = notes.map(note => note.spelling);
  // Keep the root spelling. Each alternative replaces one other chord tone with a note at the same pitch class.
  return notes.flatMap((note, index) => {
    if (note.spelling === root) return [];
    const alternatives = [];
    for (const letter of 'CDEFGAB') {
      for (const accidental of ['bb', 'b', '', '#', '##']) {
        const replacement = letter + accidental;
        if (replacement === note.spelling || pitchCurriculumNote(replacement, 4).midi % 12 !== note.midi % 12) continue;
        const option = [...spellings];
        option[index] = replacement;
        alternatives.push(curriculumSpellingOption(option));
      }
    }
    return alternatives;
  });
}

function makeCurriculumSpelling(settings, target, objective, random) {
  const { root, quality, notes, inversion } = target;
  const chordName = `${showCurriculumSpelling(root)} ${chordQualityDefinitions[quality].name}`;
  const answer = curriculumSpellingOption(notes.map(note => note.spelling));
  const core = {
    objective, instructions: `Choose the correctly spelled notes of ${chordName} in ${curriculumInversionNames[inversion].toLowerCase()}, from bass up.`,
    hints: settings.hints ? ['Count the chord’s letter names from the root. Then choose the accidentals that give the right intervals.'] : [],
    feedback: {
      correct: `${chordName} is spelled ${answer.label} in this voicing.`,
      incorrect: 'These spellings sound alike. Count the letter names for each chord degree from the root.'
    }
  };
  return curriculumChoice(core, answer, curriculumRespellings(target), settings, random);
}

function makeCurriculumRecognition(settings, target, objective, random) {
  const { root, quality, octave, inversion, notes } = target;
  const intervalShape = chordQualityDefinitions[quality].intervals.map(({ semitones }) => semitones).join(', ');
  const chordRoot = showCurriculumSpelling(root);
  const qualityName = chordQualityDefinitions[quality].name;
  const audio = {
    notes: notes.map(note => note.midi),
    pattern: settings.pattern,
    durationMs: settings.pattern === 'sequence' ? 450 : 900
  };
  const referenceAudio = { notes: [pitchCurriculumNote(root, octave).midi], pattern: 'together', durationMs: 650 };
  const spellingList = notes.map(note => showCurriculumSpelling(note.spelling)).join(' – ');
  if (settings.task === 'identify-quality') {
    const options = settings.qualities
      .filter(other => inversion < chordQualityDefinitions[other].intervals.length)
      .map(value => ({ value, label: chordQualityDefinitions[value].name }));
    const core = {
      objective, instructions: `Listen to the chord. Its root is ${chordRoot}. Which quality do you hear?`, audio, referenceAudio,
      hints: settings.hints ? ['Listen for the distances from the supplied root to the other tones. The bass can be a different note.'] : [],
      feedback: {
        correct: `This is ${chordRoot} ${qualityName} (${spellingList}). The root-position offsets are ${intervalShape} semitones.`,
        incorrect: 'Listen again and compare the quality of the inner intervals.'
      }
    };
    return curriculumChoice(core, options.find(option => option.value === quality), options.filter(option => option.value !== quality), settings, random);
  }

  const options = settings.inversions
    .filter(other => other < notes.length)
    .map(value => ({ value: String(value), label: curriculumInversionNames[value] }));
  const core = {
    objective, instructions: `Listen to ${chordRoot} ${qualityName}. Which position or inversion do you hear?`, audio, referenceAudio,
    hints: settings.hints ? ['Identify the lowest note. Match it to the root, third, fifth, or seventh of the chord as applicable.'] : [],
    feedback: {
      correct: `${curriculumInversionNames[inversion]} has ${showCurriculumSpelling(notes[0].spelling)} in the bass (${spellingList}).`,
      incorrect: 'Replay the chord and focus on its lowest note.'
    }
  };
  return curriculumChoice(core, options.find(option => option.value === String(inversion)), options.filter(option => option.value !== String(inversion)), settings, random);
}

function makeCurriculumQuestion(id, title, settings, target, random) {
  const shared = { id, retry: { maxAttempts: null }, completion: { correctAnswers: 1 } };
  if (settings.task === 'build-chord') return { ...shared, ...makeCurriculumBuild(settings, target, title) };
  if (settings.task === 'spell-chord') return { ...shared, ...makeCurriculumSpelling(settings, target, title, random) };
  return { ...shared, ...makeCurriculumRecognition(settings, target, title, random) };
}

/** Expand curriculum authoring placeholders into ordinary validated lesson exercises. */
export function materializeCurriculumLesson(lesson, seed = '') {
  if (!Array.isArray(lesson?.blocks) || !lesson.blocks.some(block => block?.type === 'generated-practice')) return lesson;
  requireCurriculumSetting(isCurriculumSeed(seed), 'session seed must be a string or safe integer');

  const exercises = { ...lesson.exercises };
  const usedIds = new Set(lesson.blocks.map(block => block?.id));
  const replacements = new Map();
  const blocks = lesson.blocks.flatMap(block => {
    if (block?.type !== 'generated-practice') return [block];
    try {
      requireCurriculumSetting(typeof block.id === 'string' && block.id.trim() && !replacements.has(block.id), 'generated block needs a unique ID');
      requireCurriculumSetting(lesson.blocks.filter(other => other?.id === block.id).length === 1, 'generated block needs a unique ID');
      requireCurriculumSetting(typeof block.title === 'string' && block.title.trim(), 'generated block needs a title');
      requireCurriculumSetting(block.completion === 'correct', 'generated block requires correct completion');
      const settings = readCurriculumQuestionSettings(block.config);
      const identity = [lesson.id, lesson.contentVersion, block.id, settings.seed];
      const targets = selectCurriculumTargets(settings, curriculumRandom([...identity, seed]));
      const generated = targets.map((target, index) => {
        const id = `${block.id}--question-${index + 1}`;
        requireCurriculumSetting(!usedIds.has(id) && !Object.hasOwn(exercises, id), `generated question ID ${id} collides with existing content`);
        usedIds.add(id);
        const questionRandom = curriculumRandom([...identity, settings.fixed ? '' : seed, index]);
        exercises[id] = makeCurriculumQuestion(id, block.title, settings, target, questionRandom);
        return {
          ...block, id, type: curriculumSupportBlocks[settings.support],
          title: targets.length > 1 ? `${block.title} (${index + 1} of ${targets.length})` : block.title,
          config: { exerciseId: id }
        };
      });
      replacements.set(block.id, generated.map(question => question.id));
      return generated;
    } catch (error) {
      throw new TypeError(`${lesson.id}.${block.id}: ${error.message}`, { cause: error });
    }
  });
  const remap = ids => ids.flatMap(id => replacements.get(id) ?? [id]);
  const materialized = {
    ...lesson, blocks, exercises,
    completion: { ...lesson.completion, requiredBlockIds: remap(lesson.completion.requiredBlockIds) }
  };
  if (lesson.assessment) {
    materialized.assessment = { ...lesson.assessment, blockIds: remap(lesson.assessment.blockIds) };
  }
  return materialized;
}

/** A fresh set changes at least one question target, regardless of item or option order. */
export function curriculumPracticeSignature(authored, materialized) {
  const signatures = authored.blocks
    .filter(block => block.type === 'generated-practice' && !block.config.fixed)
    .map(block => {
      const signaturesByQuestion = [];
      for (let number = 1; ; number++) {
        const exercise = materialized.exercises[`${block.id}--question-${number}`];
        if (!exercise) break;
        signaturesByQuestion.push(JSON.stringify([exercise.instructions, exercise.answer, exercise.audio?.notes]));
      }
      return signaturesByQuestion.sort();
    });
  return JSON.stringify(signatures);
}
