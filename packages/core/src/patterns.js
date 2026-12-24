import { chordQualityDefinitions, pitchCurriculumNote, spellCurriculumInterval } from './curriculum-music.js';
import { isMidi, KIT_NOTES } from './music.js';

const scales = {
  major: [0, 2, 4, 5, 7, 9, 11, 12],
  naturalMinor: [0, 2, 3, 5, 7, 8, 10, 12],
};

/**
 * Return absolute MIDI pitches. An interval of zero plays two equal pitches.
 * @param {number} root
 * @param {{mode:string, scale:string, chord:string, interval:number}} selection
 * @returns {number[]}
 */
export function patternNotes(root, { mode, scale, chord, interval }) {
  if (mode === 'free') return [];
  let offsets;
  if (mode === 'scale' && Object.hasOwn(scales, scale)) {
    offsets = scales[scale];
  } else if (mode === 'chord' && Object.hasOwn(chordQualityDefinitions, chord)) {
    offsets = chordQualityDefinitions[chord].intervals.map(tone => tone.semitones);
  } else if (mode === 'interval' && Number.isInteger(interval) && interval >= 0 && interval <= 12) {
    offsets = [0, interval];
  } else {
    throw new RangeError('Unsupported musical structure.');
  }
  const notes = offsets.map(offset => root + offset);
  if (!notes.every(isMidi)) throw new RangeError('Pattern outside MIDI range.');
  return notes;
}

const simpleIntervalDegrees = [1, 2, 2, 3, 3, 4, 4, 5, 6, 6, 7, 7, 8];

/** Written pitches for the theory summary. The keyboard's generic labels stay independent. */
export function patternSpellings(root, selection) {
  const notes = patternNotes(root, selection);
  if (!notes.length) return [];
  const { mode, chord, interval } = selection;
  const degrees = mode === 'scale' ? notes.map((_, index) => index + 1)
    : mode === 'chord' ? chordQualityDefinitions[chord].intervals.map(tone => tone.number)
    : [1, simpleIntervalDegrees[interval]];
  const rootName = KIT_NOTES[root % 12];
  const octave = Math.floor(root / 12) - 1;
  return notes.map((midi, index) => {
    const { spelling } = spellCurriculumInterval(rootName, degrees[index], midi - root, octave);
    const writtenOctave = (midi - pitchCurriculumNote(spelling, 0).midi) / 12;
    return spelling.replaceAll('#', '♯').replaceAll('b', '♭') + writtenOctave;
  });
}
