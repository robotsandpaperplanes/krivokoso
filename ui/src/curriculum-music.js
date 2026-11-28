import { KIT_NOTES } from './kit-model.js';

// The kit's enharmonic display names also provide the natural pitch classes.
const curriculumNoteLetters = 'CDEFGAB';
const curriculumNaturalPitches = Array.from(curriculumNoteLetters, letter => KIT_NOTES.indexOf(letter));

function curriculumChordQuality(name, ...intervals) {
  return Object.freeze({
    name,
    intervals: Object.freeze([[1, 0], ...intervals].map(([number, semitones]) => Object.freeze({ number, semitones })))
  });
}

export const chordQualityDefinitions = Object.freeze({
  major: curriculumChordQuality('major', [3, 4], [5, 7]),
  minor: curriculumChordQuality('minor', [3, 3], [5, 7]),
  diminished: curriculumChordQuality('diminished', [3, 3], [5, 6]),
  augmented: curriculumChordQuality('augmented', [3, 4], [5, 8]),
  sus2: curriculumChordQuality('sus2', [2, 2], [5, 7]),
  sus4: curriculumChordQuality('sus4', [4, 5], [5, 7]),
  major7: curriculumChordQuality('major seventh', [3, 4], [5, 7], [7, 11]),
  minor7: curriculumChordQuality('minor seventh', [3, 3], [5, 7], [7, 10]),
  dominant7: curriculumChordQuality('dominant seventh', [3, 4], [5, 7], [7, 10]),
  halfDiminished7: curriculumChordQuality('half-diminished seventh', [3, 3], [5, 6], [7, 10]),
  diminished7: curriculumChordQuality('fully diminished seventh', [3, 3], [5, 6], [7, 9])
});

/** Normalize typography for spelling checks without equating enharmonic names. */
export function normalizeCurriculumSpelling(value) {
  if (typeof value !== 'string') throw new TypeError('Expected a note letter with optional accidentals.');
  const note = value.trim().replaceAll('♯', '#').replaceAll('♭', 'b').replaceAll('𝄪', '##').replaceAll('𝄫', 'bb');
  const match = /^([A-Ga-g])([#x]{1,4}|b{1,4}|♮)?$/.exec(note);
  if (!match) throw new TypeError(`Invalid note spelling: ${value}.`);
  const accidental = match[2]?.replaceAll('x', '##').replace('♮', '') ?? '';
  if (accidental.length > 4) throw new TypeError(`Invalid note spelling: ${value}.`);
  return match[1].toUpperCase() + accidental;
}

function curriculumNaturalMidi(letterIndex, octave) {
  return 12 * (octave + 1) + curriculumNaturalPitches[letterIndex];
}

function assertCurriculumMidi(midi) {
  if (midi < 0 || midi > 127) throw new RangeError('Pitch must be in MIDI range 0–127.');
}

/** The scientific octave belongs to the written letter (B♯4 sounds as C5). */
export function pitchCurriculumNote(value, octave = 4) {
  if (!Number.isSafeInteger(octave)) throw new RangeError('Octave must be an integer.');
  const spelling = normalizeCurriculumSpelling(value);
  const letterIndex = curriculumNoteLetters.indexOf(spelling[0]);
  const accidental = (spelling[1] === 'b' ? -1 : 1) * (spelling.length - 1);
  const midi = curriculumNaturalMidi(letterIndex, octave) + accidental;
  assertCurriculumMidi(midi);
  return { midi, spelling };
}

/** The generic interval number selects a letter, and semitones select its accidental. */
export function spellCurriculumInterval(root, number, semitones, octave = 4) {
  if (!Number.isSafeInteger(number) || number < 1 || !Number.isSafeInteger(semitones) || semitones < 0) {
    throw new RangeError('Expected a positive interval number and a nonnegative semitone distance.');
  }
  const start = pitchCurriculumNote(root, octave);
  const midi = start.midi + semitones;
  assertCurriculumMidi(midi);

  const letterSteps = curriculumNoteLetters.indexOf(start.spelling[0]) + (number - 1);
  const targetLetter = letterSteps % curriculumNoteLetters.length;
  const targetOctave = octave + Math.floor(letterSteps / curriculumNoteLetters.length);
  const accidental = midi - curriculumNaturalMidi(targetLetter, targetOctave);
  if (Math.abs(accidental) > 4) throw new RangeError('The interval requires an unsupported accidental.');
  const spelling = curriculumNoteLetters[targetLetter] + (accidental < 0 ? 'b' : '#').repeat(Math.abs(accidental));
  return { midi, spelling };
}

/** Move chord tones below the requested bass up an octave to make a close voicing. */
export function spellCurriculumChord(root, quality, octave = 4, inversion = 0) {
  if (typeof quality !== 'string' || !Object.hasOwn(chordQualityDefinitions, quality)) {
    throw new RangeError('Unknown chord quality.');
  }
  const { intervals } = chordQualityDefinitions[quality];
  if (!Number.isInteger(inversion) || inversion < 0 || inversion >= intervals.length) {
    throw new RangeError('Inversion must be an integer from zero to the number of chord tones minus one.');
  }
  const notes = intervals.map(({ number, semitones }) => spellCurriculumInterval(root, number, semitones, octave));
  return notes.slice(inversion).concat(notes.slice(0, inversion).map(({ midi, spelling }) => {
    const raised = midi + 12;
    assertCurriculumMidi(raised);
    return { midi: raised, spelling };
  }));
}
