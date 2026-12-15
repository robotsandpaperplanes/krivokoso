import { chordQualityDefinitions } from './curriculum-music.js';
import { isMidi } from './music.js';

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
