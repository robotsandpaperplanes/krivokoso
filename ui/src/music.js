import { learnerStorage, LEARNER_LEGACY_KEY } from './learner-storage.js';

export const NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
export const noteName = (midi) => NOTE_NAMES[((midi % 12) + 12) % 12];
export const octave = (midi) => Math.floor(midi / 12) - 1;
export const frequency = (midi) => 440 * 2 ** ((midi - 69) / 12);
export const SHORTCUTS = { a: 60, w: 61, s: 62, e: 63, d: 64, f: 65, t: 66, g: 67, y: 68, h: 69, u: 70, j: 71, k: 72 };
export const STRINGS = [64, 59, 55, 50, 45, 40];
export const LEGACY_PROGRESS_KEY = LEARNER_LEGACY_KEY;

export function readLegacyProgress(storage) {
  try {
    return JSON.parse((storage ?? learnerStorage).getItem(LEGACY_PROGRESS_KEY)) || {};
  } catch {
    return {};
  }
}

export const lessons = [
  { id: 'notes', number: '01', title: 'Meet the notes', subtitle: 'A whole new kind of alphabet.', time: '3 min', icon: 'note', color: 'mint', category: 'THE BASICS', steps: [
    { title: 'Hello, C.', body: 'Music uses just seven letter names: A, B, C, D, E, F, and G. Let’s start with C. On a piano, C is the white key just to the left of two black keys.', guitar: 'Music uses seven letter names: A, B, C, D, E, F, and G. Let’s start with C. Find it on the A string, at fret 3.', task: 'Find and play a C.', notes: [0], demo: [60], hint: 'Look for a key labeled C. It is just before a group of two black keys.' },
    { title: 'One small step.', body: 'The white key right after C is D. Each neighboring white key moves to the next letter in our musical alphabet.', guitar: 'Each fret raises a string’s pitch by one semitone. D is two frets higher than C: try the A string at fret 5.', task: 'Now find and play a D.', notes: [2], demo: [62], hint: 'D is the white key between the two black keys.' },
    { title: 'You’re making music.', body: 'Now find E, the next white key after D. C, D, and E are the first three notes of the C major scale. Small steps, real music.', guitar: 'Try E on the D string at fret 2, or play either open E string. The same note name can appear in more than one place.', task: 'Finish by playing an E.', notes: [4], demo: [64], hint: 'E is the white key immediately after the group of two black keys.' }
  ]},
  { id: 'rhythm', number: '02', title: 'Find your rhythm', subtitle: 'Feel the beat. Make it yours.', time: '2 min', icon: 'rhythm', color: 'peach', category: 'TIME & FEEL', steps: [] },
  { id: 'intervals', number: '03', title: 'A little distance', subtitle: 'The space between two notes.', time: '4 min', icon: 'interval', color: 'lilac', category: 'INTERVALS', steps: [
    { title: 'Two notes, one interval.', body: 'An interval is the distance between two notes. Play C, then the D next to it. This is a major second: a small step of two semitones.', guitar: 'An interval is the distance between two notes. Play C at fret 3 of the A string, then D at fret 5. Two frets make a major second.', task: 'Play C, then D just above it.', notes: [0, 2], distance: 2, demo: [60, 62], hint: 'Start on C, then play the next white key, D.' },
    { title: 'A little more room.', body: 'Play C, then E above it. Count the letter names: C, D, E. This is a third. This particular third spans four semitones, so we call it a major third.', guitar: 'Play C at fret 3 of the A string, then E at fret 7. The distance is four semitones: a major third.', task: 'Play C, then E above it.', notes: [0, 4], distance: 4, demo: [60, 64], hint: 'Leave one white key (D) between C and E.' },
    { title: 'A beautiful leap.', body: 'Now play C, then G above it. C, D, E, F, G: five letter names. This seven-semitone interval is called a perfect fifth. Hear how open it sounds?', guitar: 'Play C on the A string at fret 3, then G on the D string at fret 5. This seven-semitone interval is a perfect fifth.', task: 'Play C, then G above it.', notes: [0, 7], distance: 7, demo: [60, 67], hint: 'From C, count five white keys including C. You will land on G.' }
  ]},
  { id: 'chords', number: '04', title: 'Better together', subtitle: 'Turn three notes into a chord.', time: '4 min', icon: 'chord', color: 'butter', category: 'YOUR FIRST CHORD', steps: [
    { title: 'Start with a home.', body: 'A chord is a group of notes played together. Let’s build C major. Its root, or home note, is C. Select a C to begin.', guitar: 'A chord is a group of notes played together. We’ll build a C major chord one note at a time, starting with C on the A string at fret 3.', task: 'Choose C, the root of your chord.', notes: [0], demo: [60], hint: 'Choose any C. It gives this chord its name.' },
    { title: 'Add a little color.', body: 'Add E, a major third above C. This note gives the chord its major quality. We’ll keep C selected for you.', guitar: 'Add E on the D string at fret 2. This major third gives C major its bright quality. We’ll keep C selected for you.', task: 'Add E to your chord.', notes: [4], demo: [60, 64], hint: 'E is two white keys to the right of C.' },
    { title: 'Bring it all together.', body: 'Add G, a perfect fifth above C. Root, third, fifth: C, E, G. You’ve built a C major triad. Listen to the three notes together.', guitar: 'Add G by playing the open G string. C, E, G: root, third, fifth. You’ve built a C major triad.', task: 'Add G to complete C major.', notes: [7], demo: [60, 64, 67], hint: 'Choose a G to finish your three-note chord.' }
  ]}
];

export function scoreTaps(taps, targets, interval) {
  // Match each tap to at most one beat. Extra taps cannot improve a score.
  const remaining = [...targets];
  const errors = [];
  for (const tap of taps) {
    let closest = -1;
    let distance = Infinity;
    remaining.forEach((target, index) => { if (Math.abs(target - tap) < distance) { closest = index; distance = Math.abs(target - tap); } });
    if (closest >= 0 && distance < interval * 0.45) { errors.push(distance); remaining.splice(closest, 1); }
  }
  const accuracy = errors.reduce((sum, error) => sum + Math.max(0, 1 - error / (interval * 0.45)), 0) / Math.max(targets.length, taps.length, 1);
  return { accuracy: Math.round(accuracy * 100), hits: errors.length, total: targets.length };
}
