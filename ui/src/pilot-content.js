// Ten English lessons for the user-authorized external pilot. The source proposal
// remains a proposal for a broader product; these records are approved for this pilot.
// The schedule is advisory and no lesson definition imposes an availability gate.
const source = 'curriculum/PILOT_COURSE_PROPOSAL.md';
const decision = 'curriculum/DECISIONS.md#pilot-course-implementation--2026-11-28';
const b = (id, type, title, config, optional = false) => ({
  id, type, title, optional,
  completion: ['guided-practice', 'independent-practice', 'knowledge-check'].includes(type) ? 'correct'
    : ['interactive-demonstration', 'audio-example', 'comparison'].includes(type) ? 'interaction' : 'acknowledge',
  config,
});
const text = (id, type, title, copy, optional = false) => b(id, type, title, { text: copy }, optional);
const def = (id, title, term, copy) => b(id, 'definition', title, { term, text: copy });
const demo = (id, title, copy, component = 'piano', extra = {}) => b(id, 'interactive-demonstration', title, { text: copy, component, ...extra });
const audio = (id, title, copy, notes, pattern = 'sequence', optional = false) => b(id, 'audio-example', title, { text: copy, notes, pattern, durationMs: 850 }, optional);
const compare = (id, title, copy, a, c) => b(id, 'comparison', title, {
  text: copy,
  examples: [
    { label: 'Clip A', text: 'Play Clip A', notes: a, pattern: 'together', durationMs: 900 },
    { label: 'Clip B', text: 'Play Clip B', notes: c, pattern: 'together', durationMs: 900 },
  ],
});
const task = (id, type, title, exerciseId) => b(id, type, title, { exerciseId });
const note = (id, objective, instructions, answer, mode, hints, correct, incorrect) => ({
  id, type: 'note-selection', objective, instructions, initial: { notes: [] },
  interaction: { instrument: 'piano', mode, count: answer.length }, answer,
  hints, feedback: { correct, incorrect }, retry: { maxAttempts: null }, completion: { correctAnswers: 1 },
});
const choice = (id, objective, instructions, options, answer, hints, correct, incorrect) => ({
  id, type: 'choice', objective, instructions, initial: { choice: null },
  interaction: { options: options.map(([value, label]) => ({ value, label })) }, answer,
  hints, feedback: { correct, incorrect }, retry: { maxAttempts: null }, completion: { correctAnswers: 1 },
});
const lesson = (id, title, description, objectives, minutes, blocks, exercises, extraSources = []) => ({
  schemaVersion: 1, contentVersion: '1.0.0', id, title, description,
  track: null, chapter: null, objectives, estimatedDurationMinutes: minutes,
  prerequisites: [],
  provenance: { status: 'approved', sources: [source, decision, ...extraSources] },
  blocks, exercises,
  completion: { requiredBlockIds: blocks.filter(block => !block.optional).map(block => block.id) },
});

const basics = ['ui/src/music.js', 'ui/src/student-content.js', 'curriculum/content/README.md'];
const chordSources = ['ui/src/lesson-app.js', 'ui/src/kit-explainer-data.js', 'ui/src/student-content.js'];
const piano = 'pitch-class-set';
const pair = 'midi-sequence';
const AorB = [['a', 'Clip A'], ['b', 'Clip B']];

export const pilotLessons = [
  lesson('pilot-01-baseline', 'What do you hear and build?', 'Try four starting-point tasks before the course teaches their answers.',
    ['Use a labeled piano to locate a pitch.', 'Play an ordered interval and build a major triad.', 'Hear which of two chord clips lowers its middle note.'], 6,
    [
      text('intro', 'introduction', 'A starting point', 'Try these tasks with what you already know. This is a starting point, not a grade. You can retry after feedback. The piano labels keys, and Check submits your selection.'),
      demo('controls', 'Try the piano', 'Tap or click any key to see how the piano responds. Use Clear to change a later answer. This step does not test a note name.'),
      task('pitch', 'knowledge-check', 'Find a pitch', 'pitch'),
      task('interval', 'knowledge-check', 'Play two notes in order', 'interval'),
      task('triad', 'knowledge-check', 'Build a major triad', 'triad'),
      compare('clips', 'Listen to both clips', 'Play both neutral clips. Notice whether one middle pitch moves downward.', [60, 64, 67], [60, 63, 67]),
      task('ear', 'knowledge-check', 'Which clip lowers the middle note?', 'ear'),
      text('finish', 'lesson-completion', 'Starting point recorded', 'Your first submissions are saved separately from retries. Next, you will learn the note and interval patterns behind these tasks.'),
    ], {
      pitch: note('pitch', 'Locate a labeled pitch.', 'Select a C on the piano, then Check.', [60], piano, [], 'C is the white key immediately left of a pair of black keys.', 'Find a key labeled C, immediately left of a pair of black keys.'),
      interval: note('interval', 'Play an ordered interval.', 'Play C4, then E4 above it, in that order.', [60, 64], pair, [], 'C4 to E4 is a major third of four semitones.', 'Start at C4 and count four adjacent piano-key steps upward to E4. The order matters.'),
      triad: note('triad', 'Build a major triad.', 'Select the three notes of a major triad rooted on C.', [60, 64, 67], piano, [], 'C, E and G form a C-major triad: root, major third and perfect fifth.', 'A C-major triad uses C as root, E four semitones above it and G seven semitones above it.'),
      ear: choice('ear', 'Hear a changed middle pitch.', 'Which clip moves its middle note downward while keeping the outside notes?', AorB, 'b', [], 'Clip B lowers E to E♭ while C and G stay the same.', 'Replay both clips. Clip B lowers the middle pitch by one semitone; C and G stay the same.'),
    }),

  lesson('pilot-02-pitch-distance', 'Notes and distances', 'Find C, D, E and G and hear two different distances above C.',
    ['Find C, D, E and G on a labeled piano.', 'Explain an interval as a distance between notes.', 'Play C4–D4 and C4–G4 in order.'], 8,
    [
      text('intro', 'explanation', 'Four pitch anchors', 'Music uses seven repeating letter names, A through G. C is the white key left of a pair of black keys; D is between them, E follows them, and G is the next white key after F.'),
      task('find-d', 'guided-practice', 'Find D', 'find-d'),
      task('find-e', 'guided-practice', 'Find E', 'find-e'),
      task('find-g', 'guided-practice', 'Find G', 'find-g'),
      def('interval-definition', 'Two notes, one distance', 'Interval', 'An interval is the distance between two notes. A semitone is one adjacent piano-key step, whether black or white. C to D spans two semitones: a major second. C to G spans seven semitones: a perfect fifth.'),
      demo('predict', 'Predict the landing key', 'Play C, then try the key two semitones higher. Try again seven semitones above C. Listen to the different distances.'),
      audio('hear-second', 'Hear a major second', 'Listen to C4 followed by D4.', [60, 62]),
      task('second', 'guided-practice', 'Play a major second', 'second'),
      audio('hear-fifth', 'Hear a perfect fifth', 'Listen to C4 followed by G4.', [60, 67]),
      task('fifth', 'independent-practice', 'Play a perfect fifth', 'fifth'),
      text('summary', 'summary', 'A measured distance', 'A major second spans two semitones. A perfect fifth spans seven. Both begin on C here, but an interval describes the distance, not just these particular keys.'),
      text('finish', 'lesson-completion', 'Distance learned', 'You located pitch anchors and played two ordered intervals.'),
    ], {
      'find-d': note('find-d', 'Find C, D, E and G.', 'Select D on the piano.', [62], piano, ['D is the white key between the two black keys.'], 'D is the white key between the pair of black keys.', 'Look between the two black keys for D.'),
      'find-e': note('find-e', 'Find C, D, E and G.', 'Select E on the piano.', [64], piano, ['E is the white key immediately right of the pair of black keys.'], 'E follows D as the next white key.', 'Find the white key immediately right of the pair of black keys.'),
      'find-g': note('find-g', 'Find C, D, E and G.', 'Select G on the piano.', [67], piano, ['G is the white key after F; the letter sequence is C, D, E, F, G.'], 'G is the fifth letter from C when counting C as one.', 'Count C, D, E, F, G across the white keys.'),
      second: note('second', 'Play C4–D4 in order.', 'Play C4 and then D4, in that order.', [60, 62], pair, ['Start on C4; D4 is two adjacent key steps higher.'], 'C4→D4 is a major second of two semitones.', 'Start at C4 and finish at D4. The exact octave and order matter.'),
      fifth: note('fifth', 'Play C4–G4 in order.', 'Play C4 and then a perfect fifth above it.', [60, 67], pair, [], 'C4→G4 is a perfect fifth of seven semitones.', 'Begin on C4; count seven adjacent key steps upward to G4, then play it second.'),
    }, basics),

  lesson('pilot-03-two-thirds', 'Two kinds of third', 'Compare a four-semitone major third with a three-semitone minor third.',
    ['Hear the smaller of two third intervals.', 'Build C4–E4 and C4–E♭4 in order.', 'Identify major and minor thirds by semitone count.'], 8,
    [
      text('intro', 'introduction', 'Listen before the reveal', 'Both clips start on the same note. Listen for which second note lands closer to the first. Choose before the pitch names are revealed.'),
      b('clips', 'comparison', 'Compare two pairs', { text: 'Listen to both pairs. Their labels give no answer.', examples: [
        { label: 'Clip A', text: 'Play Clip A', notes: [60, 64], pattern: 'sequence', durationMs: 700 },
        { label: 'Clip B', text: 'Play Clip B', notes: [60, 63], pattern: 'sequence', durationMs: 700 },
      ] }),
      task('hear-smaller', 'knowledge-check', 'Which pair is smaller?', 'hear-smaller'),
      def('third-definition', 'Four or three semitones', 'Third', 'C4 to E4 is a major third of four semitones. Lower E by one adjacent piano key to E♭ and the distance becomes three semitones: a minor third. The piano labels E♭ as D♯; they sound at the same pitch on this keyboard.'),
      demo('explore', 'Move the upper note', 'Play C and E, then C and the black key immediately left of E. Hear how moving only the upper note changes the distance.', 'interval', { rootMidi: 60, value: 4 }),
      task('major-pair', 'guided-practice', 'Play the major third', 'major-pair'),
      task('minor-pair', 'independent-practice', 'Play the minor third', 'minor-pair'),
      text('summary', 'summary', 'One semitone changes the third', 'C–E spans four semitones; C–E♭ spans three. E♭ and the key labeled D♯ are the same sounding key here.'),
      text('finish', 'lesson-completion', 'Two thirds heard and built', 'You heard and played both kinds of third.'),
    ], {
      'hear-smaller': choice('hear-smaller', 'Hear the smaller third.', 'Which clip has the smaller distance between its two notes?', AorB, 'b', [], 'Clip B ends one semitone lower, so its distance is smaller.', 'Clip B ends one adjacent key step lower than Clip A. Replay both before trying again.'),
      'major-pair': note('major-pair', 'Build a major third.', 'Play C4, then E4.', [60, 64], pair, ['Count four adjacent key steps above C4 to E4.'], 'C4→E4 spans four semitones: a major third.', 'Start on C4 and land four semitones higher on E4. Order matters.'),
      'minor-pair': note('minor-pair', 'Build a minor third.', 'Play C4, then the note three semitones above it.', [60, 63], pair, [], 'C4→E♭4 spans three semitones: a minor third.', 'Start on C4 and count three adjacent key steps. E♭4 is the black key labeled D♯4 on this piano.'),
    }, basics),

  lesson('pilot-04-major-triad', 'Build C major', 'Combine a root, major third and perfect fifth into one triad.',
    ['Explain the roles of root, third and fifth.', 'Build the pitch classes C–E–G.', 'Hear the same notes in sequence and together.'], 8,
    [
      text('intro', 'introduction', 'Three notes together', 'A triad is a three-note chord built from a root, a third and a fifth. You know C→E and C→G separately; now put those notes together.'),
      text('explain', 'explanation', 'The C-major pattern', 'C is the root. E is four semitones above C, a major third. G is seven semitones above C, a perfect fifth. The three pitch classes make a C-major triad.'),
      demo('predict', 'Predict the missing note', 'Play C and G. Which note belongs between them if the third must be four semitones above C? Try the keys before continuing.'),
      audio('notes-in-order', 'Hear each note', 'Listen to C, E and G in sequence.', [60, 64, 67]),
      audio('notes-together', 'Hear the chord', 'Listen to the same notes together.', [60, 64, 67], 'together'),
      task('guided-chord', 'guided-practice', 'Build with labels', 'guided-chord'),
      task('independent-chord', 'independent-practice', 'Build from intervals', 'independent-chord'),
      task('third-role', 'knowledge-check', 'Name the note’s role', 'third-role'),
      text('summary', 'summary', 'Root, third, fifth', 'The C-major triad is C–E–G. Its quality comes from the major third above C; G supplies the perfect fifth.'),
      text('finish', 'lesson-completion', 'C major built', 'You built and heard the C-major triad.'),
    ], {
      'guided-chord': note('guided-chord', 'Build C major.', 'Select C as root, E as major third and G as perfect fifth.', [60, 64, 67], piano, ['Choose one C, one E and one G. Any octave and selection order work.'], 'C, E and G form C major in any octave or inversion.', 'From C, the third is four semitones above and the fifth is seven. Select their pitch classes.'),
      'independent-chord': note('independent-chord', 'Build a major triad from intervals.', 'Build a triad rooted on C with a major third and perfect fifth.', [60, 64, 67], piano, [], 'The root-plus-four-plus-seven pattern gives C–E–G.', 'Count four and seven semitones above C to find the other pitch classes.'),
      'third-role': choice('third-role', 'Identify triad roles.', 'What role does E play in C–E–G?', [['root', 'Root'], ['third', 'Third'], ['fifth', 'Fifth']], 'third', ['Count the letter names from C to E.'], 'E is the third above the root C.', 'Count C, D, E: E is the third, four semitones above C.'),
    }, chordSources),

  lesson('pilot-05-hear-quality', 'Hear the difference', 'Listen for the third that changes a triad’s quality.',
    ['Hear which C-root chord has a lower third.', 'Identify the third as the changed role.', 'Recognize a minor example after the reveal.'], 7,
    [
      text('intro', 'introduction', 'Listen first', 'The clips share their outside notes. Listen for the middle note; choose before the chord labels are revealed.'),
      compare('blind-clips', 'First comparison', 'Play both clips and listen for the lower middle pitch.', [60, 64, 67], [60, 63, 67]),
      task('blind-choice', 'knowledge-check', 'Which clip lowers the middle pitch?', 'blind-choice'),
      text('reveal', 'explanation', 'The changed third', 'Clip A was C–E–G (C major). Clip B was C–E♭–G (C minor). C and G stay fixed; lowering E to E♭ changes only the third. On the piano E♭ is labeled D♯.'),
      demo('try-change', 'Try the one-key change', 'Play E, then the black key immediately left of it. They are one semitone apart. Now play C and G around each third.'),
      task('changed-role', 'knowledge-check', 'Which role changed?', 'changed-role'),
      compare('reverse-clips', 'Listen in a new order', 'The two qualities now appear in the opposite order. Replay both before deciding.', [60, 63, 67], [60, 64, 67]),
      task('minor-choice', 'independent-practice', 'Find the minor example', 'minor-choice'),
      text('summary', 'summary', 'Listen for the third', 'Major and minor triads can keep the same root and fifth. Here only the third moves by one semitone.'),
      text('finish', 'lesson-completion', 'Difference heard', 'You identified the changed third by ear and by its role.'),
    ], {
      'blind-choice': choice('blind-choice', 'Hear a lowered third.', 'Which clip has the lower middle note?', AorB, 'b', [], 'Clip B lowers E to E♭ while C and G stay fixed.', 'Replay the clips. Clip B has the lower middle pitch; only the third changes.'),
      'changed-role': choice('changed-role', 'Identify the changed triad role.', 'Which role changed between C–E–G and C–E♭–G?', [['root', 'Root'], ['third', 'Third'], ['fifth', 'Fifth']], 'third', ['Compare the second note in each three-note spelling.'], 'The third changes: E becomes E♭.', 'C is still the root and G still the fifth. E/E♭ is the third.'),
      'minor-choice': choice('minor-choice', 'Hear C minor in reversed order.', 'Which clip is C minor?', AorB, 'a', [], 'Clip A is C–E♭–G, with a minor third.', 'C minor has E♭, the lower third. In this order, that is Clip A.'),
    }),

  lesson('pilot-06-minor-triad', 'Change one note', 'Build C minor by lowering the third of C major.',
    ['Build C–E♭–G in any inversion.', 'Explain why changing the third changes the triad quality.', 'Keep the root and fifth fixed.'], 8,
    [
      text('explain', 'explanation', 'A one-note transformation', 'C major is C–E–G. Lower E by one semitone to E♭, the key labeled D♯ on this piano. C and G stay. The resulting C–E♭–G is C minor.'),
      demo('predict', 'Try the change', 'Play C, E and G, then replace E with the black key immediately left of E. Hear what changes.'),
      compare('clips', 'Compare the chords', 'Play the C-major and C-minor examples.', [60, 64, 67], [60, 63, 67]),
      task('guided-minor', 'guided-practice', 'Build C minor', 'guided-minor'),
      task('which-note', 'knowledge-check', 'Choose the changed note', 'which-note'),
      task('independent-minor', 'independent-practice', 'Build from the sound', 'independent-minor'),
      text('summary', 'summary', 'Three semitones above C', 'E♭ is a minor third above C, three semitones away. G remains the perfect fifth, seven semitones from C.'),
      text('finish', 'lesson-completion', 'C minor built', 'You changed a major triad to minor by moving its third.'),
    ], {
      'guided-minor': note('guided-minor', 'Build C minor.', 'Select C as root, E♭ as minor third, and G as perfect fifth.', [60, 63, 67], piano, ['E♭ is the black key immediately left of E, labeled D♯ on the piano.'], 'C, E♭ and G form C minor in any octave or inversion.', 'Keep C and G; lower the C-major third E to E♭ (labeled D♯).'),
      'which-note': choice('which-note', 'Explain the C-major to C-minor change.', 'Which note moves down when C–E–G becomes C–E♭–G?', [['c', 'C'], ['e', 'E'], ['g', 'G']], 'e', ['Compare the middle letter in each spelling.'], 'E moves down to E♭; the root C and fifth G stay.', 'The root and fifth are unchanged. The third E moves to E♭.'),
      'independent-minor': note('independent-minor', 'Build C minor from its quality.', 'Build the minor triad rooted on C after listening again if useful.', [60, 63, 67], piano, [], 'The minor-third-plus-fifth pattern gives C–E♭–G.', 'Count three and seven semitones above C. E♭ is labeled D♯ on the piano.'),
    }),

  lesson('pilot-07-new-root', 'Move the pattern to G', 'Apply the same major and minor construction above G.',
    ['Build G–B–D and G–B♭–D.', 'Explain the third change above G.', 'Hear which G-root chord has the lower third.'], 8,
    [
      demo('predict', 'Predict G’s thirds', 'Start on G4. Predict the note four semitones above it, then the note three semitones above it. Test the two keys.'),
      text('spelling', 'explanation', 'New root, same distances', 'Above G, B is a major third (four semitones) and B♭ is a minor third (three). D is a perfect fifth (seven). The piano labels B♭ as A♯.'),
      audio('hear-major', 'Hear G major in sequence', 'Listen to G4–B4–D5.', [67, 71, 74]),
      audio('hear-minor', 'Hear G minor in sequence', 'Listen to G4–B♭4–D5.', [67, 70, 74]),
      task('g-major', 'guided-practice', 'Build G major', 'g-major'),
      task('g-minor', 'independent-practice', 'Build G minor', 'g-minor'),
      compare('clips', 'Hear G’s two qualities', 'Play both G-root clips and compare their middle notes.', [67, 71, 74], [67, 70, 74]),
      task('lower-third', 'knowledge-check', 'Hear the lower third', 'lower-third'),
      text('summary', 'summary', 'The pattern travels', 'For any root, a major triad uses a third four semitones up and a fifth seven up. A minor triad uses a third three semitones up and the same fifth.'),
      text('finish', 'lesson-completion', 'Pattern transferred', 'You used one construction rule on a new root.'),
    ], {
      'g-major': note('g-major', 'Build G major.', 'Select the pitch classes of a G-major triad.', [67, 71, 74], piano, ['Use G as root, B as the four-semitone third, D as the seven-semitone fifth.'], 'G–B–D is G major.', 'From G, count four semitones to B and seven to D.'),
      'g-minor': note('g-minor', 'Build G minor.', 'Select the pitch classes of a G-minor triad.', [67, 70, 74], piano, [], 'G–B♭–D is G minor. B♭ is labeled A♯ on this piano.', 'Keep G and D; lower the third B by one semitone to B♭ (labeled A♯).'),
      'lower-third': choice('lower-third', 'Hear G minor’s lower third.', 'Which G-root clip has the lower middle pitch?', AorB, 'b', [], 'Clip B has B♭ instead of B, three semitones above G.', 'Replay and listen to the middle note. Clip B has the lower third.'),
    }),

  lesson('pilot-08-retrieve', 'Remember the sound and shape', 'Recall earlier relationships before opening a recap.',
    ['Recall the minor third above G4.', 'Build C minor without an initial example.', 'Hear the lower third in a G-root comparison.'], 6,
    [
      text('intro', 'introduction', 'Recall first', 'Try these from memory. The suggested course schedule leaves a gap before this lesson, but you can continue whenever you choose. Feedback follows each first submission.'),
      task('g-pair', 'knowledge-check', 'Recall a G-root third', 'g-pair'),
      task('c-minor', 'knowledge-check', 'Recall C minor', 'c-minor'),
      compare('clips', 'Listen to G chords', 'Play both neutral clips and identify the lower third.', [67, 71, 74], [67, 70, 74]),
      task('ear', 'knowledge-check', 'Recall the sound', 'ear'),
      text('recap', 'hint', 'Optional recap', 'A minor third is three semitones above the root. C minor is C–E♭–G; G minor is G–B♭–D. The fifth stays seven semitones above the root.', true),
      text('summary', 'summary', 'What stayed with you?', 'The C and G patterns use the same distances: three semitones to the minor third and seven to the fifth. Review an earlier lesson if either relationship felt uncertain.'),
      text('finish', 'lesson-completion', 'Retrieval complete', 'Your first recall answers are saved even if you corrected them later.'),
    ], {
      'g-pair': note('g-pair', 'Recall a minor third above G4.', 'Play G4, then a minor third above it.', [67, 70], pair, [], 'G4→B♭4 spans three semitones.', 'Count three adjacent piano-key steps above G4. B♭4 is labeled A♯4.'),
      'c-minor': note('c-minor', 'Recall C minor.', 'Build a C-minor triad.', [60, 63, 67], piano, [], 'C–E♭–G is C minor.', 'Use C, its minor third three semitones up, and its perfect fifth seven up.'),
      ear: choice('ear', 'Hear G minor.', 'Which clip has the lower third above G?', AorB, 'b', [], 'Clip B lowers B to B♭ while G and D stay.', 'Replay the G-root clips; Clip B has the lower middle pitch.'),
    }),

  lesson('pilot-09-apply', 'Explain and repair a chord', 'Diagnose a changed fifth and apply the triad rule independently.',
    ['Repair the G–B–C example into G major.', 'Build G major and C minor independently.', 'Identify the lower-third C chord by ear.'], 9,
    [
      text('intro', 'introduction', 'Find the mismatch', 'A task example has G–B–C. Compare it with the G-major root–third–fifth pattern and decide which correction is needed.'),
      audio('wrong-example', 'Hear the task example', 'Listen to the fixed G–B–C example. It is deliberately altered.', [67, 71, 72], 'together'),
      task('repair', 'knowledge-check', 'Repair G major', 'repair'),
      text('reveal', 'explanation', 'Why the repair works', 'G to B is four semitones, the correct major third. G to C is five semitones; the perfect fifth must be seven semitones above G, at D. Replace C with D to form G–B–D.'),
      task('g-major', 'independent-practice', 'Build the repaired chord', 'g-major'),
      compare('clips', 'Compare C chords', 'Listen to both C-root chords and track the middle pitch.', [60, 64, 67], [60, 63, 67]),
      task('lower-clip', 'independent-practice', 'Choose the lower third', 'lower-clip'),
      task('c-minor', 'independent-practice', 'Build the contrasting chord', 'c-minor'),
      text('summary', 'summary', 'Diagnose the interval', 'A changed fifth and a changed third are different errors. Check each note’s distance from the root to explain the chord.'),
      text('finish', 'lesson-completion', 'Independent application complete', 'You repaired and built triads across two roots.'),
    ], {
      repair: choice('repair', 'Repair G major.', 'Which one-note correction makes G–B–C into a G-major triad?', [['fifth', 'Replace C with D'], ['third', 'Replace B with B♭'], ['root', 'Replace G with F']], 'fifth', [], 'Replace C with D: D is a perfect fifth above G.', 'B is already a major third above G. The fifth must be D, not C.'),
      'g-major': note('g-major', 'Build G major.', 'Build a G-major triad.', [67, 71, 74], piano, [], 'G–B–D gives the major third and perfect fifth above G.', 'Count four and seven semitones from G.'),
      'lower-clip': choice('lower-clip', 'Hear a lower third.', 'Which C-root clip has the lower third?', AorB, 'b', [], 'Clip B has E♭ instead of E.', 'Replay the middle pitch. Clip B lowers the third while C and G remain.'),
      'c-minor': note('c-minor', 'Build C minor independently.', 'Build the C-root chord with a minor third and perfect fifth.', [60, 63, 67], piano, [], 'C–E♭–G has a minor third and perfect fifth.', 'From C, use the pitches three and seven semitones higher.'),
    }),

  lesson('pilot-10-final', 'What can you hear and build now?', 'Try four comparable tasks on a new F root.',
    ['Use a labeled piano to locate F.', 'Play an ordered F-root major third and build F major.', 'Hear which F chord lowers its middle note.'], 8,
    [
      text('intro', 'introduction', 'A new root', 'Use what you learned on a new starting note. These four tasks mirror the starting-point tasks. Your first submissions remain saved separately from retries.'),
      task('pitch', 'knowledge-check', 'Find a pitch', 'pitch'),
      task('interval', 'knowledge-check', 'Play two notes in order', 'interval'),
      task('triad', 'knowledge-check', 'Build a major triad', 'triad'),
      compare('clips', 'Listen to both clips', 'Play both neutral F-root clips. Listen for the middle note that moves downward.', [65, 68, 72], [65, 69, 72]),
      task('ear', 'knowledge-check', 'Which clip lowers the middle note?', 'ear'),
      audio('review-audio', 'Optional replay', 'After answering, hear F–A–C together.', [65, 69, 72], 'together', true),
      text('summary', 'summary', 'The F-root pattern', 'F–A is a major third of four semitones; F–A♭ is a minor third of three. C is the perfect fifth above F. The piano labels A♭ as G♯. Your first answers, not later corrections, are the comparison with lesson 1.'),
      text('finish', 'lesson-completion', 'Course learning complete', 'You have reached the end of the ten lessons. Please share your final course feedback.'),
    ], {
      pitch: note('pitch', 'Locate F on a labeled piano.', 'Select F on the piano.', [65], piano, [], 'F is the white key immediately left of a group of three black keys.', 'Find the key labeled F, just left of the group of three black keys.'),
      interval: note('interval', 'Play a major third above F4.', 'Play F4, then a major third above it, in order.', [65, 69], pair, [], 'F4→A4 spans four semitones.', 'Start on F4 and count four adjacent key steps to A4. Play F4 first.'),
      triad: note('triad', 'Build a major triad on F.', 'Select the three notes of a major triad rooted on F.', [65, 69, 72], piano, [], 'F–A–C is F major: root, major third and perfect fifth.', 'Count four semitones from F to A and seven from F to C.'),
      ear: choice('ear', 'Hear the lowered middle pitch.', 'Which clip lowers its middle note while keeping the outside notes?', AorB, 'a', [], 'Clip A has A♭ instead of A while F and C stay.', 'Replay both. Clip A lowers the middle pitch by one semitone. On the piano A♭ is labeled G♯.'),
    }),
];

export const pilotCatalog = {
  catalogVersion: 1,
  id: 'major-minor-triads-pilot',
  title: 'Hear and build major and minor triads',
  description: 'Ten short lessons to hear, explain and build major and minor triads from intervals.',
  objectives: [
    'Locate roots on a labeled piano and measure intervals in semitones.',
    'Construct major and minor triads from a root, third and fifth.',
    'Hear a changed third and apply the construction rule to new roots.',
  ],
  advisorySchedule: [
    { day: 1, lessonIds: ['pilot-01-baseline', 'pilot-02-pitch-distance'] },
    { day: 2, lessonIds: ['pilot-03-two-thirds'] },
    { day: 3, lessonIds: ['pilot-04-major-triad'] },
    { day: 5, lessonIds: ['pilot-05-hear-quality', 'pilot-06-minor-triad'] },
    { day: 7, lessonIds: ['pilot-07-new-root'] },
    { day: 9, lessonIds: ['pilot-08-retrieve'] },
    { day: 10, lessonIds: ['pilot-09-apply'] },
    { day: 12, lessonIds: ['pilot-10-final'] },
  ],
  lessons: pilotLessons,
};
