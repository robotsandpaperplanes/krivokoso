import { pitchCurriculumNote, spellCurriculumChord, spellCurriculumInterval } from '../../packages/core/src/curriculum-music.js';

const expansionSource = 'curriculum/EXPANSION.md';
const expansionBlock = (id, type, title, completion, config) => ({ id, type, title, completion, config });
const expansionCopy = (id, type, title, text) => expansionBlock(id, type, title, 'acknowledge', { text });
const expansionAudio = (id, title, text, notes, pattern = 'together') =>
  expansionBlock(id, 'audio-example', title, 'interaction', { text, notes, pattern, durationMs: 800 });
const expansionCompare = (id, title, text, first, second, pattern = 'together') =>
  expansionBlock(id, 'comparison', title, 'interaction', {
    text,
    examples: [first, second].map(([label, notes]) => ({
      label, notes, pattern, text: 'Replay to compare.', durationMs: 800,
    })),
  });

const expansionChord = (root, quality, octave, inversion) =>
  spellCurriculumChord(root, quality, octave, inversion).map(note => note.midi);
const expansionPitchName = spelling => spelling.replaceAll('#', '♯').replaceAll('b', '♭');
const expansionDiagram = (id, title, text, chord) =>
  expansionBlock(id, 'interactive-demonstration', title, 'interaction', {
    text, component: 'explainer',
    intervalStructure: {
      root: chord[0].midi,
      intervals: chord.slice(1).map((note, index) => note.midi - chord[index].midi),
      labels: chord.map(note => expansionPitchName(note.spelling)),
    },
  });
const expansionChordDiagram = (id, title, text, root, quality, octave, inversion) =>
  expansionDiagram(id, title, text, spellCurriculumChord(root, quality, octave, inversion));
const expansionPair = (root, number, semitones, octave = 4) => [
  pitchCurriculumNote(root, octave).midi,
  spellCurriculumInterval(root, number, semitones, octave).midi,
];

const expansionFixed = (id, title, config, correct, incorrect, hints = [], practice = 'knowledge-check') => ({
  block: expansionBlock(id, practice, title, 'correct', { exerciseId: id }),
  exercise: {
    id, objective: title, ...config, hints, feedback: { correct, incorrect },
    retry: { maxAttempts: null }, completion: { correctAnswers: 1 },
  },
});

const expansionChoice = (id, title, instructions, options, answer, correct, incorrect, hints) =>
  expansionFixed(id, title, {
    type: 'choice', instructions, initial: { choice: null },
    interaction: { options: options.map(label => ({ value: label, label })) },
    answer,
  }, correct, incorrect, hints);

const expansionIntervalTask = (id, root, number, semitones, name, octave = 4, guided = true) => {
  const [start, end] = expansionPair(root, number, semitones, octave);
  const degree = spellCurriculumInterval(root, number, semitones, octave);
  const startName = expansionPitchName(root) + octave;
  const description = `From ${startName}, move ${semitones} adjacent key ${semitones === 1 ? 'step' : 'steps'} upward.`;
  return expansionFixed(id, `Build a ${name}`, {
    type: 'note-selection', initial: { notes: [] },
    instructions: `Play ${startName}, then the note a ${name} above it. Select the lower note first.`,
    interaction: { instrument: 'piano', mode: 'midi-sequence', count: 2 }, answer: [start, end],
  }, `${description} The target is spelled ${expansionPitchName(degree.spelling)}.`,
  'Check the starting octave, the distance and the order of your notes.',
  guided ? [description] : [], guided ? 'guided-practice' : 'independent-practice');
};

const expansionGenerated = (id, title, task, roots, qualities, settings = {}) =>
  expansionBlock(id, 'generated-practice', title, 'correct', {
    task, roots, qualities, questionCount: 2, ...settings,
  });

const expansionLesson = (id, title, description, objective, minutes, opening, activities, takeaway, assessed = []) => {
  const blocks = [
    expansionCopy('open', 'explanation', 'How it works', opening),
    ...activities.map(activity => activity.block ?? activity),
    expansionCopy('takeaway', 'summary', 'What to remember', takeaway),
  ];
  const exercises = Object.fromEntries(activities.filter(activity => activity.exercise)
    .map(({ exercise }) => [exercise.id, exercise]));
  return {
    schemaVersion: 1, contentVersion: '1.0.0', id, title, description, objectives: [objective],
    estimatedDurationMinutes: minutes, track: null, chapter: null, prerequisites: [],
    provenance: { status: 'prototype', sources: [expansionSource] },
    blocks, exercises, completion: { requiredBlockIds: blocks.map(block => block.id) },
    ...(assessed.length ? { assessment: { blockIds: assessed, passPercent: 100 } } : {}),
  };
};

const expansionCourse = (id, title, description, objectives, prerequisites, theory, practice, lessons) => ({
  id, title, description, objectives, prerequisites, coverage: { theory, practice },
  estimatedDurationMinutes: lessons.reduce((total, lesson) => total + lesson.estimatedDurationMinutes, 0),
  lessons: lessons.map((lesson, index) => ({
    ...lesson, id: `exp-${id}-${lesson.id}`,
    prerequisites: index ? [`exp-${id}-${lessons[index - 1].id}`] : [],
  })),
});

const expansionIntervals = expansionCourse(
  'intervals', 'Intervals', 'Measure pitch distance, name intervals and apply both skills on unfamiliar starting notes.',
  ['Count semitones and tell them apart from letter steps.', 'Build and recognize major, minor, perfect, augmented and diminished intervals.'],
  [], 'Semitones, whole tones, number, quality and enharmonic intervals.',
  'Guided exploration, listening comparisons, note selection and transfer checks.',
  [
    expansionLesson('semitone-steps', 'Semitones across the keyboard', 'Compare half and whole steps where the piano keys look different.',
      'Recognize a semitone across E–F and B–C and construct a whole tone from E.', 5,
      'Move from any key to its nearest neighbor in either direction and you travel one semitone. A whole tone is two semitones. E–F and B–C cross between white keys in one step because there is no black key between them.',
      [
        expansionCompare('contrast', 'Hear one step and two', 'Both examples start on E4. The second ends one more key step higher.',
          ['E to F', expansionPair('E', 2, 1)], ['E to F♯', expansionPair('E', 2, 2)], 'sequence'),
        expansionBlock('explore', 'interactive-demonstration', 'Test a distance above B', 'interaction', {
          text: 'Set one semitone above B4 and listen. Then try two semitones and listen again. Compare how the end note changed.',
          component: 'interval', rootMidi: pitchCurriculumNote('B', 4).midi, value: 1,
        }),
        expansionChoice('predict', 'Predict an octave crossing', 'How many semitones separate B4 and C5?',
          ['One', 'Two', 'Three'], 'One', 'B4 and C5 are adjacent keys.', 'Check whether a key lies between B and the next C.'),
        expansionIntervalTask('build', 'E', 2, 2, 'whole tone'),
      ],
      'Count adjacent key movements, including white-to-white movements. The distance stays the same at an octave boundary.'),
    expansionLesson('number-and-quality', 'Count letters and key steps', 'Use letter names and semitones together to identify an interval.',
      'Name a third by its letter count and use semitones to distinguish major from minor.', 6,
      'An interval number counts letter names inclusively. D–F counts D, E, F and is a third. Semitone distance gives the quality within that number: a third of three semitones is minor and one of four is major.',
      [
        expansionCompare('contrast', 'Hear two thirds above D', 'The target is a third away in both examples. Listen to F rise to F♯.',
          ['D to F', expansionPair('D', 3, 3)], ['D to F♯', expansionPair('D', 3, 4)], 'sequence'),
        expansionChoice('name', 'Classify a spelled pair', 'A to C counts as a third and spans three semitones. What is its full name?',
          ['Major second', 'Minor third', 'Major third'], 'Minor third',
          'A–B–C gives the number three. Three semitones make this third minor.', 'Count the letters before using the semitones to decide quality.'),
        expansionIntervalTask('build', 'A', 3, 4, 'major third'),
      ],
      'Count the printed letters and the key movements separately. The two counts answer different questions.'),
    expansionLesson('perfect-family', 'Perfect fourths, fifths and octaves', 'Compare three perfect intervals and construct them on the piano.',
      'Construct a perfect fourth and fifth from multiple roots and recognize the octave.', 7,
      'A perfect fourth spans five semitones and a perfect fifth spans seven. Together those spans fill a twelve-semitone octave. From D, the perfect fourth is G and the perfect fifth is A.',
      [
        expansionDiagram('distance', 'See five equal semitone steps', 'The distance from D to G takes five equal steps.',
          [pitchCurriculumNote('D', 4), spellCurriculumInterval('D', 4, 5)]),
        expansionCompare('hear', 'Listen from the same starting note', 'Hear how the seven-semitone fifth reaches past the five-semitone fourth.',
          ['D to G', expansionPair('D', 4, 5)], ['D to A', expansionPair('D', 5, 7)], 'sequence'),
        expansionIntervalTask('fourth', 'G', 4, 5, 'perfect fourth'),
        expansionIntervalTask('fifth', 'F', 5, 7, 'perfect fifth', 4, false),
        expansionChoice('octave', 'Name an octave', 'What interval is E4 to E5?', ['Perfect fifth', 'Perfect octave', 'Major seventh'],
          'Perfect octave', 'E to the next E repeats the letter and travels twelve semitones.', 'Count all the way back to the same letter.'),
      ],
      'A perfect fourth spans five semitones, a perfect fifth seven and a perfect octave twelve.'),
    expansionLesson('enharmonic-intervals', 'One key, two interval names', 'Compare augmented fourths and diminished fifths on a keyboard.',
      'Explain how a six-semitone span can be spelled as an augmented fourth or a diminished fifth.', 7,
      'Raise the top note of a perfect fourth by a semitone and the interval becomes augmented. Lower the top note of a perfect fifth by a semitone and it becomes diminished. On this piano, C–F♯ and C–G♭ reach the same keys. Count the letters to distinguish their names.',
      [
        expansionCompare('match', 'Hear the shared distance', 'The two clips use the same sounding keys. Their letter names tell two different interval stories.',
          ['C to F♯', expansionPair('C', 4, 6)], ['C to G♭', expansionPair('C', 5, 6)], 'sequence'),
        expansionChoice('augmented', 'Name D–G♯', 'D to G♯ spans six semitones. Which interval is written?',
          ['Augmented fourth', 'Diminished fifth', 'Perfect fifth'], 'Augmented fourth',
          'D–E–F–G uses four letters. G♯ sits one semitone above the perfect fourth, G.', 'Use the letter G to fix the number.'),
        expansionChoice('diminished', 'Name D–A♭', 'D to A♭ also spans six semitones. Which interval is written?',
          ['Perfect fourth', 'Diminished fifth', 'Augmented fourth'], 'Diminished fifth',
          'D–E–F–G–A uses five letters. A♭ sits one semitone below the perfect fifth, A.', 'Use the letter A to fix the number.'),
      ],
      'Spelling preserves letter distance even when two notes share a key.'),
    expansionLesson('interval-transfer', 'Predict, play and identify', 'Apply interval numbers and distances across different roots.',
      'Transfer the interval naming and construction rules to unfamiliar examples.', 7,
      'For a written interval, count its letters first. For a sound or a piano construction, use semitones to measure how far you travel. Use the two together when you need an exact name.',
      [
        expansionIntervalTask('new-fifth', 'B', 5, 7, 'perfect fifth', 4, false),
        expansionIntervalTask('new-third', 'F#', 3, 3, 'minor third', 4, false),
        expansionChoice('spelling', 'Choose a spelling for a fourth', 'A fourth above F uses which target letter?',
          ['A', 'B', 'C'], 'B', 'F–G–A–B spans four letter names.', 'Include F in your count.'),
        expansionCompare('heard-spans', 'Hear a fourth and fifth', 'Play both clips above E4. Decide which reaches farther before answering.',
          ['Clip A', expansionPair('E', 5, 7)], ['Clip B', expansionPair('E', 4, 5)], 'sequence'),
        expansionChoice('identify', 'Identify the perfect fifth', 'Which clip is a perfect fifth?', ['Clip A', 'Clip B'], 'Clip A',
          'Clip A reaches B4, seven semitones above E4.', 'The fifth reaches two semitones farther than the fourth.'),
      ],
      'The root can change while the interval name and its semitone span stay the same.'),
  ],
);

const expansionBasicQualities = ['major', 'minor'];
const expansionMajorMinor = expansionCourse(
  'major-minor-triads', 'Major and minor triads', 'Build and diagnose triads on new roots, including chords with accidentals.',
  ['Explain triads by the interval from the root and by consecutive thirds.', 'Build, spell, recognize and repair major and minor triads on unfamiliar roots.'],
  ['intervals'], 'Root, third, fifth, stacked thirds, accidentals and chord spelling.',
  'Guided construction, repair, ear training and independent transposition.',
  [
    expansionLesson('stacked-thirds', 'Two ways to read a triad', 'Read D–F♯–A as root distances and as consecutive thirds.',
      'Translate between intervals above a root and intervals between neighboring notes.', 6,
      'D–F♯–A is a major triad. From D, F♯ lies four semitones up and A lies seven up. From F♯ to A the distance is three. The same triad can therefore be described as a major third followed by a minor third.',
      [
        expansionChordDiagram('arpeggio', 'See and hear the stack', 'Follow D, F♯ and A in order. Notice the larger step first.', 'D', 'major'),
        expansionChoice('adjacent', 'Read the second step', 'Which interval connects F♯ to A in D major?',
          ['Major third', 'Minor third', 'Perfect fifth'], 'Minor third',
          'D to A spans seven semitones. F♯ to A spans three.', 'Measure from F♯ for this question.'),
        expansionGenerated('construct', 'Build a major stack', 'build-chord', ['D', 'A', 'E'], ['major'], { difficulty: 'introductory' }),
      ],
      'Root distances describe each chord member from a common starting note. Consecutive thirds describe the steps through the stack.'),
    expansionLesson('minor-on-new-roots', 'Keep the fifth and lower the third', 'Compare triads whose middle note can fall in the next octave.',
      'Build a minor triad on an unfamiliar root and explain which note stays fixed.', 6,
      'A major and minor triad with the same root share a perfect fifth. The minor chord lowers the third by one semitone. In A major the middle note is C♯; in A minor it is C.',
      [
        expansionCompare('hear', 'Compare the A triads', 'Listen for the difference in the middle while A and E stay fixed.',
          ['A major', expansionChord('A', 'major')], ['A minor', expansionChord('A', 'minor')]),
        expansionGenerated('build', 'Build minor triads', 'build-chord', ['A', 'B', 'E'], ['minor'], { difficulty: 'introductory' }),
      ],
      'The minor triad uses root distances of zero, three and seven semitones, or consecutive steps of three then four.'),
    expansionLesson('spell-the-members', 'Spell the root, third and fifth', 'Use letter roles when a pitch has more than one possible name.',
      'Choose the correct letter and accidental for each note of a triad.', 7,
      'Begin with alternate letters from the root, then choose accidentals to reach the right keys. E major uses E, G♯ and B. A♭ major uses A♭, C and E♭. A piano label such as G♯ can name the key for A♭, but the alternate-letter pattern governs how a chord is written.',
      [
        expansionChoice('letter', 'Predict the third’s letter', 'In an E-root triad, which letter spells the third?',
          ['F', 'G', 'A'], 'G', 'E–F–G supplies the third’s letter. Its accidental depends on chord quality.', 'Count E as the first letter.'),
        expansionGenerated('spelling', 'Choose an exact chord spelling', 'spell-chord', ['E', 'Ab', 'Bb'], expansionBasicQualities, { difficulty: 'mixed' }),
      ],
      'Choose the letters first and use accidentals to make their semitone distances match the chord quality.'),
    expansionLesson('diagnose-mismatch', 'Repair a third or a fifth', 'Identify what changed in a chord and choose its smallest repair.',
      'Diagnose an incorrect triad by checking the third and fifth separately.', 7,
      'The trial chord D–F–A♭ aims for D minor. F is already three semitones above D, so the third is in place. A♭ lies six up. The minor triad needs the perfect fifth, seven up. Predict the one-note repair before listening.',
      [
        expansionChoice('repair', 'Repair the trial chord', 'Which replacement turns D–F–A♭ into D minor?',
          ['F with F♯', 'A♭ with A', 'D with D♭'], 'A♭ with A',
          'Raise the fifth by one semitone and keep the minor third.', 'Check the distance from D to each of the other two notes.'),
        expansionCompare('hear', 'Compare trial and repair', 'Track the top note while D and F stay fixed.',
          ['Trial chord', expansionChord('D', 'diminished')], ['D minor', expansionChord('D', 'minor')]),
        expansionGenerated('build', 'Build the target triad', 'build-chord', ['D', 'E', 'Bb'], expansionBasicQualities, { support: 'independent' }),
      ],
      'Check each note against the root. A correct third can coexist with a wrong fifth.'),
    expansionLesson('transpose-and-listen', 'Carry the triad pattern to new keys', 'Build and identify major and minor triads without a model answer.',
      'Transfer triad construction and recognition to roots with accidentals.', 8,
      'Choose a root and keep the same distances. For major, use four and seven semitones above it. For minor, use three and seven. When listening, replay the notes and focus on the third above the root.',
      [
        expansionGenerated('transposition', 'Build on a new root', 'build-chord', ['C#', 'Eb', 'F#', 'Bb'], expansionBasicQualities,
          { questionCount: 3, support: 'independent', difficulty: 'challenge' }),
        expansionGenerated('listening', 'Hear major or minor', 'identify-quality', ['Db', 'Eb', 'F#', 'Bb'], expansionBasicQualities,
          { questionCount: 3, support: 'independent', difficulty: 'challenge' }),
      ],
      'The starting pitch can change. The third still distinguishes these two triad qualities and the fifth remains perfect.'),
  ],
);

const expansionAlteredQualities = ['diminished', 'augmented'];
const expansionAllTriads = [...expansionBasicQualities, ...expansionAlteredQualities];
const expansionAltered = expansionCourse(
  'altered-triads', 'Diminished and augmented triads', 'Change the fifth, read the stack and recognize four triad qualities.',
  ['Construct diminished and augmented triads on several roots.', 'Explain how the third and fifth distinguish the four triad qualities.'],
  ['major-minor-triads'], 'Diminished and augmented fifths, equal thirds and spelling.',
  'Guided builds, proportional diagrams, one-note repairs and four-quality recognition.',
  [
    expansionLesson('diminished-fifth', 'Shrink the fifth of a minor triad', 'Derive the diminished triad by changing a single chord tone.',
      'Construct a diminished triad using intervals of three and six semitones above its root.', 6,
      'Begin with B minor: B, D and F♯. Lower the fifth to F and preserve B and D. B–D spans three semitones and D–F spans three. B–F is a diminished fifth of six semitones.',
      [
        expansionChordDiagram('shape', 'See the two minor thirds', 'Both gaps in B diminished span three semitones.', 'B', 'diminished'),
        expansionGenerated('guided', 'Build a diminished triad', 'build-chord', ['B', 'D', 'G'], ['diminished'], { difficulty: 'introductory' }),
      ],
      'Diminished triads have a minor third and a diminished fifth above the root.'),
    expansionLesson('augmented-fifth', 'Stretch the fifth of a major triad', 'Derive the augmented triad while preserving the major third.',
      'Construct an augmented triad and explain why its fifth uses the fifth letter.', 6,
      'Begin with F major: F, A and C. Raise C to C♯ and keep F and A. F–A and A–C♯ each span four semitones. C♯ uses the fifth letter above F, so F–C♯ is an augmented fifth.',
      [
        expansionChordDiagram('shape', 'See the two major thirds', 'Both gaps in F augmented span four semitones.', 'F', 'augmented'),
        expansionGenerated('guided', 'Build an augmented triad', 'build-chord', ['F', 'C', 'G'], ['augmented'], { difficulty: 'introductory' }),
      ],
      'Augmented triads have a major third and an augmented fifth above the root.'),
    expansionLesson('repair-altered', 'Repair an altered fifth', 'Apply a one-semitone change while keeping the root and third.',
      'Turn a given conventional triad into the requested altered triad.', 6,
      'Identify the third before replacing the fifth. A target with a minor third and a shorter fifth is diminished. A target with a major third and a longer fifth is augmented.',
      [
        expansionChoice('repair', 'Repair an augmented target', 'A–C♯–E is A major. Which replacement forms A augmented?',
          ['C♯ with C', 'E with E♯', 'E with E♭'], 'E with E♯',
          'E♯ raises the fifth by one semitone and keeps the letter E.', 'Keep C♯ as the major third and raise the fifth.'),
        expansionCompare('listen', 'Listen for the raised fifth', 'A and C♯ remain in place across the two clips.',
          ['A major', expansionChord('A', 'major')], ['A augmented', expansionChord('A', 'augmented')]),
        expansionGenerated('build', 'Apply both repairs', 'build-chord', ['A', 'D', 'G'], expansionAlteredQualities, { support: 'independent' }),
      ],
      'Changing the fifth changes the triad quality while the root and third can stay in place.'),
    expansionLesson('altered-by-ear', 'Hear compact and expanded stacks', 'Compare same-root diminished and augmented examples before listening on new roots.',
      'Recognize diminished and augmented triads by the relative sizes of their two thirds.', 7,
      'Diminished stacks two minor thirds and spans six semitones from root to fifth. Augmented stacks two major thirds and spans eight. Compare the size of the whole span and the two smaller steps.',
      [
        expansionCompare('hear', 'Compare the stacks from G', 'Listen to each chord in order and compare how far the top note reaches.',
          ['G diminished', expansionChord('G', 'diminished')], ['G augmented', expansionChord('G', 'augmented')], 'sequence'),
        expansionGenerated('recognize', 'Identify the altered triad', 'identify-quality', ['D', 'F', 'G', 'A'], expansionAlteredQualities,
          { questionCount: 3, difficulty: 'introductory', pattern: 'sequence' }),
      ],
      'Two equal three-semitone steps give diminished. Two equal four-semitone steps give augmented.'),
    expansionLesson('four-way-transfer', 'Choose among four triads', 'Use the third and fifth together in new-root construction and recognition.',
      'Identify and build major, minor, diminished and augmented triads across several roots.', 8,
      'Sort a root-position triad by its third first. With a minor third, a six-semitone fifth gives diminished and a seven-semitone fifth gives minor. With a major third, a seven-semitone fifth gives major and an eight-semitone fifth gives augmented.',
      [
        expansionGenerated('hear-all', 'Identify a triad quality', 'identify-quality', ['C', 'D', 'F', 'G'], expansionAllTriads,
          { questionCount: 4, support: 'independent', difficulty: 'challenge' }),
        expansionGenerated('build-all', 'Construct a triad', 'build-chord', ['D', 'Eb', 'G'], expansionAllTriads,
          { questionCount: 3, support: 'independent', difficulty: 'challenge' }),
      ],
      'The fifth may be diminished, perfect or augmented. Use the third as well to identify the full quality.'),
  ],
);

const expansionSusQualities = ['sus2', 'sus4'];
const expansionSuspended = expansionCourse(
  'suspended-chords', 'Suspended chords', 'Replace the third, hear the resulting structures and try different voice movements.',
  ['Build sus2 and sus4 chords and distinguish them from major and minor triads.', 'Explain how a suspended voicing can resolve or remain in place.'],
  ['major-minor-triads'], 'Major second, perfect fourth, perfect fifth and context-dependent resolution.',
  'Guided builds, comparisons, prediction and same-root application.',
  [
    expansionLesson('sus2', 'Replace the third with a second', 'Build a sus2 chord and compare it with a conventional triad.',
      'Build sus2 using the root, major second and perfect fifth.', 6,
      'D major has D, F♯ and A. Replace the third F♯ with E and you get Dsus2. The chord keeps the root and perfect fifth and uses a major second of two semitones above the root.',
      [
        expansionChordDiagram('shape', 'See the second near the root', 'D to E spans two semitones. E to A spans five.', 'D', 'sus2'),
        expansionGenerated('build', 'Build sus2 from the root', 'build-chord', ['D', 'F', 'G'], ['sus2'], { difficulty: 'introductory' }),
      ],
      'Sus2 has a second in place of the third. Keeping the fifth gives it a reference point shared with major and minor triads.'),
    expansionLesson('sus4', 'Replace the third with a fourth', 'Build a sus4 chord and locate its close upper pair.',
      'Build sus4 using the root, perfect fourth and perfect fifth.', 6,
      'D major has D, F♯ and A. Replace F♯ with G and you get Dsus4. G is five semitones above D. G and A sit only two semitones apart.',
      [
        expansionChordDiagram('shape', 'See the fourth near the fifth', 'D to G spans five semitones. G to A spans two.', 'D', 'sus4'),
        expansionGenerated('build', 'Build sus4 from the root', 'build-chord', ['A', 'D', 'F'], ['sus4'], { difficulty: 'introductory' }),
      ],
      'Sus4 uses the fourth in place of the third. The close pair in root position is at the top.'),
    expansionLesson('hear-both', 'Hear where the close pair sits', 'Use root-position spacing to distinguish sus2 from sus4.',
      'Recognize root-position sus2 and sus4 by the location of the smaller gap.', 7,
      'Sus2 has consecutive gaps of two then five semitones. Sus4 reverses them. Compare from the same bass and listen to which two neighboring notes sit close together.',
      [
        expansionCompare('contrast', 'Compare the two shapes', 'Hear both G chords from bottom to top. Listen for the pair of notes a whole tone apart.',
          ['Gsus2', expansionChord('G', 'sus2')], ['Gsus4', expansionChord('G', 'sus4')], 'sequence'),
        expansionGenerated('identify', 'Identify the suspended shape', 'identify-quality', ['C', 'D', 'F', 'G'], expansionSusQualities,
          { questionCount: 3, difficulty: 'introductory', pattern: 'sequence' }),
      ],
      'In these root-position examples, the close pair sits at the bottom of sus2 and the top of sus4.'),
    expansionLesson('voice-movement', 'Move one voice and keep two', 'Compare a familiar suspended resolution with a held sus chord.',
      'Predict where the fourth or second can move when a suspended chord leads to a triad.', 6,
      'One familiar motion is for the fourth in sus4 to fall by a semitone to the major third. In Dsus4, G can move to F♯ while D and A remain. Another possibility is for the second in sus2 to rise to a third. Composers can also hold a suspended chord or lead it somewhere else. The surrounding music shapes the effect.',
      [
        expansionChoice('predict', 'Predict the moving note', 'Which change moves Dsus4 to D major?',
          ['G falls to F♯', 'A falls to G', 'D rises to E'], 'G falls to F♯',
          'D and A are shared. The fourth moves to the major third.', 'Think about the chord tones common to both shapes.'),
        expansionCompare('arpeggios', 'Hear hold and release', 'Both clips begin with D–G–A. Each arpeggio states its lower note, middle note and upper note.',
          ['Hold Dsus4', [...expansionChord('D', 'sus4'), ...expansionChord('D', 'sus4')]],
          ['Move to D major', [...expansionChord('D', 'sus4'), ...expansionChord('D', 'major')]], 'sequence'),
        expansionChoice('rising-second', 'Move the second up', 'Which change moves Dsus2 to D minor?',
          ['E rises to F', 'A rises to B', 'D falls to C'], 'E rises to F',
          'D and A stay in place. The second rises a semitone to the minor third.', 'Find the note that plays the role of second in Dsus2.'),
      ],
      'A suspended chord describes its current notes. A resolution describes how those notes move in context.'),
    expansionLesson('choice-of-shapes', 'Choose a same-root sonority', 'Compare and construct major, minor and suspended G-family chords.',
      'Select the right middle note for each same-root sonority on new roots.', 8,
      'In root position, these four chord types share their root and fifth. Above G, A gives Gsus2, B♭ gives G minor, B gives G major and C gives Gsus4.',
      [
        expansionGenerated('construct', 'Choose the middle note through construction', 'build-chord', ['G', 'D', 'F'], [...expansionBasicQualities, ...expansionSusQualities],
          { questionCount: 3, support: 'independent', difficulty: 'challenge' }),
        expansionGenerated('recognize', 'Hear a conventional or suspended triad', 'identify-quality', ['G', 'D', 'F'], [...expansionBasicQualities, ...expansionSusQualities],
          { questionCount: 4, support: 'independent', difficulty: 'challenge' }),
      ],
      'Changing a single note can switch between all four sonorities. Listen for that note against the fixed root and fifth.'),
  ],
);

const expansionSeventhQualities = ['major7', 'minor7', 'dominant7', 'halfDiminished7', 'diminished7'];
const expansionSevenths = expansionCourse(
  'seventh-chords', 'Seventh chords', 'Add a fourth note and hear how the triad and seventh combine.',
  ['Construct and identify five seventh-chord qualities.', 'Distinguish chord spelling and structure from harmonic function.'],
  ['altered-triads'], 'Major, minor, dominant, half-diminished and fully diminished sevenths.',
  'Compare the added seventh, build across roots, spell chords and recognize them by ear.',
  [
    expansionLesson('major-and-minor', 'Extend a triad with a seventh', 'Build major seventh and minor seventh chords by adding a fourth note.',
      'Construct a major seventh and minor seventh chord from the appropriate triad and seventh.', 7,
      'A seventh chord places a seventh above the root of a triad. D major seventh adds C♯, eleven semitones above D, to D–F♯–A. D minor seventh adds C, ten above D, to D–F–A.',
      [
        expansionCompare('contrast', 'Hear the added top note', 'Listen from D up to the seventh. Both the third and seventh change between clips.',
          ['D major seventh', expansionChord('D', 'major7')], ['D minor seventh', expansionChord('D', 'minor7')], 'sequence'),
        expansionGenerated('major', 'Build a major seventh', 'build-chord', ['D', 'F', 'Bb'], ['major7'], { questionCount: 1, difficulty: 'introductory' }),
        expansionGenerated('minor', 'Build a minor seventh', 'build-chord', ['D', 'F', 'Bb'], ['minor7'], { questionCount: 1, difficulty: 'introductory' }),
      ],
      'A major seventh chord uses a major triad plus eleven semitones from root to seventh. A minor seventh chord uses a minor triad plus ten.'),
    expansionLesson('dominant-seventh', 'A major triad with a minor seventh', 'Separate the dominant-seventh structure from one common use.',
      'Construct a dominant seventh and identify the triad it shares with a major seventh on the same root.', 7,
      'G7 uses the G major triad G–B–D and adds F, ten semitones above G. Gmaj7 uses the same triad and adds F♯. In C major, G7 often leads to C: B can rise to C and F can fall to E. The chord name describes a structure that can appear in other contexts.',
      [
        expansionCompare('contrast', 'Lower the seventh', 'The first three tones are identical in both clips. Follow the top note as it moves down.',
          ['G major seventh', expansionChord('G', 'major7')], ['G dominant seventh', expansionChord('G', 'dominant7')], 'sequence'),
        expansionChoice('change', 'Find the changed tone', 'Which note changes when Gmaj7 becomes G7?', ['B falls to B♭', 'D falls to D♭', 'F♯ falls to F'], 'F♯ falls to F',
          'The G–B–D triad is shared. G7 uses F as its minor seventh.', 'Compare the two top notes.'),
        expansionGenerated('build', 'Build a dominant seventh', 'build-chord', ['C', 'D', 'G'], ['dominant7'], { difficulty: 'introductory' }),
      ],
      'Dominant seventh combines a major third with a minor seventh. What it does in a progression depends on the music around it.'),
    expansionLesson('two-diminished-sevenths', 'Two ways to extend a diminished triad', 'Hear and build half-diminished and fully diminished sevenths.',
      'Distinguish a diminished triad with a minor seventh from one with a diminished seventh.', 8,
      'Both chords start with a diminished triad. Above B–D–F, A gives B half-diminished seventh at ten semitones from the root. A♭ gives B fully diminished seventh at nine. The fully diminished seventh stacks three minor thirds.',
      [
        expansionChordDiagram('stack', 'See three equal gaps', 'Each consecutive gap in B fully diminished seventh spans three semitones.', 'B', 'diminished7'),
        expansionCompare('contrast', 'Hear the seventh fall', 'The first three notes stay the same. Compare the last tone.',
          ['B half-diminished seventh', expansionChord('B', 'halfDiminished7')], ['B fully diminished seventh', expansionChord('B', 'diminished7')], 'sequence'),
        expansionGenerated('half', 'Build a half-diminished seventh', 'build-chord', ['B', 'D', 'G'], ['halfDiminished7'], { questionCount: 1, difficulty: 'introductory' }),
        expansionGenerated('full', 'Build a fully diminished seventh', 'build-chord', ['B', 'D', 'G'], ['diminished7'], { questionCount: 1, difficulty: 'introductory' }),
      ],
      'Keep the diminished triad. Check whether the seventh is minor at ten semitones or diminished at nine.'),
    expansionLesson('seventh-spelling', 'Keep the seventh letter', 'Use written letter roles even when an accidental looks unfamiliar.',
      'Distinguish exact seventh-chord spelling from equivalent piano-key names.', 7,
      'C fully diminished seventh uses C, E♭, G♭ and B𝄫. The final note sounds like A on the piano, but B is the seventh letter counted from C. Changing the letter to A would conceal the seventh in the spelling.',
      [
        expansionChoice('choose', 'Choose a seventh letter', 'Which spelling makes the seventh of C fully diminished seventh explicit?',
          ['A', 'B♭', 'B𝄫'], 'B𝄫', 'B𝄫 uses the seventh letter and lies nine semitones above C.',
          'A shares the same piano key. Only one choice starts with the letter B and spans nine semitones.'),
        expansionGenerated('spelling', 'Choose exact seventh-chord spelling', 'spell-chord', ['C', 'D', 'G'], ['diminished7', 'halfDiminished7', 'dominant7'],
          { questionCount: 3, difficulty: 'challenge' }),
      ],
      'Letter names show chord roles. Accidentals adjust their pitch while preserving the letter.'),
    expansionLesson('classify-and-build', 'Use the triad and seventh together', 'Mix recognition and construction across the five seventh-chord qualities.',
      'Identify seventh chords by combining the lower triad type with the root-to-seventh distance.', 8,
      'Try a two-question check for any seventh chord. What kind of triad is at the bottom? How far above the root is the seventh? A major triad can take eleven or ten semitones. A diminished triad can take ten or nine.',
      [
        expansionGenerated('listen', 'Identify a seventh chord', 'identify-quality', ['C', 'D', 'F', 'G'], expansionSeventhQualities,
          { questionCount: 5, support: 'independent', difficulty: 'challenge' }),
        expansionGenerated('build', 'Build a seventh chord', 'build-chord', ['D', 'F', 'Bb'], expansionSeventhQualities,
          { questionCount: 3, support: 'independent', difficulty: 'challenge' }),
      ],
      'The lower stack and its seventh both matter. Two qualities can share the same seventh without sharing the same triad.'),
  ],
);

const expansionInversions = expansionCourse(
  'inversions', 'Chord inversions', 'Change the bass while preserving the chord’s identity.',
  ['Distinguish the root and bass and recognize every inversion of a triad or seventh chord.', 'Build specified close voicings and identify major and minor across inversions.'],
  ['seventh-chords'], 'Root position, three kinds of inversion, bass roles and close voicing.',
  'Proportional diagrams, exact-octave piano builds, bass-focused listening and repair.',
  [
    expansionLesson('root-and-bass', 'Separate root and bass', 'Use the chord name and lowest sounding note for different jobs.',
      'Identify the root and bass of a root-position and inverted major triad.', 6,
      'The root names the chord. The bass is the lowest sounding note of the current voicing. D–F♯–A has D in the bass. Move D up an octave to get F♯–A–D. It is still D major and F♯ is now the bass.',
      [
        expansionCompare('contrast', 'Hear two bass notes in D major', 'Listen from bottom to top. Both clips use D, F♯ and A as pitch classes.',
          ['D in the bass', expansionChord('D', 'major')], ['F♯ in the bass', expansionChord('D', 'major', 4, 1)], 'sequence'),
        expansionChoice('bass', 'Identify the bass', 'In the low-to-high voicing F♯–A–D, which note is the bass?',
          ['A', 'D', 'F♯'], 'F♯', 'F♯ sounds lowest. D still names the chord.', 'Read the voicing from left to right, from low to high.'),
        expansionChoice('root', 'Identify the root', 'In the same voicing F♯–A–D, which note names the major chord?',
          ['F♯', 'D', 'A'], 'D', 'Rearrange the letters as D–F♯–A and the major-triad pattern becomes clear.', 'Reorder the notes into a root, a major third and a perfect fifth.'),
      ],
      'A chord can keep its root while changing the lowest sounding note.'),
    expansionLesson('first-and-second', 'Build first and second inversions', 'Move the lowest note upward in a close voicing.',
      'Construct first and second inversions with the third and fifth respectively in the bass.', 7,
      'In first inversion the third is the bass. In second inversion the fifth is the bass. A close voicing here keeps the three notes within an octave: D4–F♯4–A4 becomes F♯4–A4–D5, then A4–D5–F♯5.',
      [
        expansionChordDiagram('shape', 'See the fifth become the bass', 'The second inversion of D major starts on A4 and ends on F♯5.', 'D', 'major', 4, 2),
        expansionGenerated('first', 'Build first inversion', 'build-chord', ['C', 'D', 'E'], expansionBasicQualities,
          { inversions: [1], validation: 'exact-midi', questionCount: 2, difficulty: 'introductory' }),
        expansionGenerated('second', 'Build second inversion', 'build-chord', ['C', 'D', 'E'], expansionBasicQualities,
          { inversions: [2], validation: 'exact-midi', questionCount: 2, difficulty: 'introductory' }),
      ],
      'Inversion depends on the bass chord member. Moving a higher note up an octave may change the spacing without changing the inversion.'),
    expansionLesson('identify-triad-inversion', 'Identify the bass by ear', 'Listen with the root supplied and identify which chord member sounds lowest.',
      'Recognize root position and both triad inversions when the chord root and quality are given.', 7,
      'Listen for the first note of the low-to-high arpeggio. If it is the supplied root, the chord is in root position. If it is the third or fifth, the chord is in first or second inversion.',
      [
        expansionAudio('reference', 'Hear a second-inversion example', 'In this F-minor example, C sounds first. C is the fifth of F minor.', expansionChord('F', 'minor', 4, 2), 'sequence'),
        expansionGenerated('identify', 'Identify the inversion', 'identify-inversion', ['C', 'D', 'F'], expansionBasicQualities,
          { inversions: [0, 1, 2], questionCount: 4, difficulty: 'mixed', pattern: 'sequence' }),
      ],
      'Use the bass note to locate the inversion, while the chord root gives you the reference for naming the bass role.'),
    expansionLesson('seventh-inversions', 'Add a third inversion', 'Put the seventh in the bass without changing which notes belong to the chord.',
      'Construct and recognize a seventh chord in third inversion.', 8,
      'A seventh chord adds another bass option. Third inversion places the seventh below the other chord members. E7 is E–G♯–B–D. The close third-inversion voicing from that stack is D5–E5–G♯5–B5.',
      [
        expansionChordDiagram('shape', 'See the seventh become the bass', 'Follow D, E, G♯ and B from low to high.', 'E', 'dominant7', 4, 3),
        expansionGenerated('build', 'Build third inversion', 'build-chord', ['C', 'D', 'E'], ['dominant7', 'minor7'],
          { inversions: [3], validation: 'exact-midi', questionCount: 2 }),
        expansionGenerated('identify', 'Identify a seventh-chord inversion', 'identify-inversion', ['C', 'D', 'E'], ['dominant7', 'minor7'],
          { inversions: [0, 1, 2, 3], questionCount: 3, support: 'independent', difficulty: 'challenge' }),
      ],
      'A seventh chord can start from the root, third, fifth or seventh. The bass role names the inversion.'),
    expansionLesson('quality-across-inversions', 'Recognize quality as the bass changes', 'Separate chord quality from bass position in mixed practice.',
      'Recognize major and minor triads in different inversions and build a specified seventh-chord voicing.', 8,
      'If the notes sound shuffled, sort their pitch classes into root, third and fifth to identify chord quality. For an inversion question, return to the bass. The question tells you which skill to use.',
      [
        expansionGenerated('quality', 'Hear major or minor in changing inversions', 'identify-quality', ['C', 'D', 'F', 'G'], expansionBasicQualities,
          { inversions: [0, 1, 2], questionCount: 4, support: 'independent', difficulty: 'challenge' }),
        expansionGenerated('build', 'Build the specified seventh-chord voicing', 'build-chord', ['C', 'D', 'E'], ['major7', 'minor7', 'dominant7'],
          { inversions: [0, 1, 2, 3], validation: 'exact-midi', questionCount: 3, support: 'independent', difficulty: 'challenge' }),
      ],
      'Quality follows the chord members. Inversion follows the lowest member of the voiced chord.'),
  ],
);

const expansionMixedQualities = [...expansionAllTriads, ...expansionSusQualities, ...expansionSeventhQualities];
const expansionRecognition = expansionCourse(
  'chord-recognition', 'Chord recognition', 'Use repeated listening to distinguish chord families and qualities without a visible key diagram.',
  ['Choose a listening strategy for major, minor, altered, suspended and seventh chords.', 'Recognize examples on unfamiliar roots and complete an independent listening check.'],
  ['suspended-chords', 'inversions'], 'Chord members, characteristic gaps and aural comparison strategies.',
  'Guided listening, mixed ear practice and a fixed independent check with replay.',
  [
    expansionLesson('major-minor-listening', 'Trace the third through a voicing', 'Find the chord quality even when the third moves to the bottom.',
      'Recognize the major or minor third inside root-position and first-inversion triads.', 6,
      'A major triad has a four-semitone third above the root. A minor triad has three. In first inversion, the root can appear at the top. Try mentally moving it down an octave to recognize the familiar root-position shape.',
      [
        expansionCompare('reference', 'Compare first-inversion triads', 'Both clips end on D. In the first clip F♯ starts the arpeggio. In the second, F starts it.',
          ['D major in first inversion', expansionChord('D', 'major', 4, 1)], ['D minor in first inversion', expansionChord('D', 'minor', 4, 1)], 'sequence'),
        expansionGenerated('listen', 'Find major or minor', 'identify-quality', ['C', 'D', 'F', 'G'], expansionBasicQualities,
          { inversions: [0, 1], questionCount: 4, difficulty: 'introductory' }),
      ],
      'Track the third as a chord member. Its place in the low-to-high order can change.'),
    expansionLesson('altered-listening', 'Hear the gap beyond the third', 'Reinforce aural distinctions between altered and conventional triads.',
      'Distinguish the short, perfect and long fifths in a mixed pool of root-position examples.', 7,
      'Diminished and augmented triads each divide their outer span evenly. Major and minor triads divide it unevenly. Compare the span before deciding which quality fits.',
      [
        expansionCompare('reference', 'Set an outer-span reference', 'Hear the six-semitone span in the first clip and the eight-semitone span in the second.',
          ['F diminished', expansionChord('F', 'diminished')], ['F augmented', expansionChord('F', 'augmented')], 'sequence'),
        expansionGenerated('listen', 'Identify the root-position triad', 'identify-quality', ['D', 'Eb', 'F', 'A'], expansionAllTriads,
          { questionCount: 4, difficulty: 'challenge' }),
      ],
      'Equal gaps can be short or long. Combine the size of the whole span with the two gaps inside it.'),
    expansionLesson('suspended-listening', 'Hear the missing third', 'Locate the note that distinguishes suspended chord shapes from conventional triads.',
      'Recognize sus2 and sus4 alongside major and minor triads in root position.', 7,
      'In these root-position examples, the root and fifth stay fixed. Sing or imagine the middle note on a replay. It can sit a second, a minor third, a major third or a fourth above the root.',
      [
        expansionCompare('reference', 'Alternate between a third and a fourth', 'Compare the same-root shapes, then check which note of the arpeggio changed.',
          ['E minor', expansionChord('E', 'minor')], ['Esus4', expansionChord('E', 'sus4')], 'sequence'),
        expansionGenerated('listen', 'Identify the middle-note shape', 'identify-quality', ['C', 'D', 'E', 'G'], [...expansionBasicQualities, ...expansionSusQualities],
          { questionCount: 4, difficulty: 'challenge' }),
      ],
      'The middle note is decisive when these chords are in root position. A different bass can make suspended shapes sound alike, so the root-position reference matters.'),
    expansionLesson('mixed-families', 'Count tones before narrowing the quality', 'Alternate among conventional, altered, suspended and seventh chord examples.',
      'Use the number of sounding notes and gap pattern to narrow a mixed set of chord qualities.', 8,
      'Start with the arpeggio and count its notes. These close voicings contain three notes for triads and suspended chords and four notes for seventh chords. Then listen for the defining interval inside the family.',
      [
        expansionCompare('reference', 'Compare three tones with four', 'Both clips start with F–A–C. The second adds E♭.',
          ['F major', expansionChord('F', 'major')], ['F dominant seventh', expansionChord('F', 'dominant7')], 'sequence'),
        expansionGenerated('listen', 'Identify a chord from mixed families', 'identify-quality', ['C', 'D', 'F', 'G'], expansionMixedQualities,
          { questionCount: 6, difficulty: 'challenge', pattern: 'sequence' }),
      ],
      'Count the notes and classify the chord family, then narrow the quality by listening for the intervals.'),
    expansionLesson('independent-listening', 'Independent listening check', 'Apply your listening strategies to six fixed chords with no hints.',
      'Identify unfamiliar conventional, altered, suspended and seventh-chord examples independently.', 8,
      'Play each example as often as you need and choose its chord quality. These items use root position so the intervals can be compared from the bass.',
      [
        expansionGenerated('triads', 'Identify triads and suspended chords', 'identify-quality', ['E', 'F', 'G'], [...expansionAllTriads, ...expansionSusQualities],
          { questionCount: 3, support: 'independent', difficulty: 'challenge', seed: 'recognition-triads-v1', fixed: [
            { root: 'E', quality: 'minor', octave: 4, inversion: 0 },
            { root: 'F', quality: 'augmented', octave: 4, inversion: 0 },
            { root: 'G', quality: 'sus2', octave: 4, inversion: 0 },
          ] }),
        expansionGenerated('sevenths', 'Identify seventh chords', 'identify-quality', ['D', 'F', 'G'], expansionSeventhQualities,
          { questionCount: 3, support: 'independent', difficulty: 'challenge', seed: 'recognition-sevenths-v1', fixed: [
            { root: 'D', quality: 'major7', octave: 4, inversion: 0 },
            { root: 'F', quality: 'dominant7', octave: 4, inversion: 0 },
            { root: 'G', quality: 'halfDiminished7', octave: 4, inversion: 0 },
          ] }),
      ],
      'When two candidates sound close, replay the chord and isolate the interval that distinguishes them.', ['triads', 'sevenths']),
  ],
);

export const expansionCourses = [
  expansionIntervals, expansionMajorMinor, expansionAltered, expansionSuspended, expansionSevenths, expansionInversions, expansionRecognition,
];
