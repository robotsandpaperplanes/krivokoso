// Pitch and harmony rules shared by learner sessions and instruments.
export const pitchClass = midi => ((midi % 12) + 12) % 12;
export const isMidi = midi => Number.isInteger(midi) && midi >= 0 && midi <= 127;
export const pitchClassSet = notes => [...new Set(notes.map(pitchClass))].sort((a, b) => a - b);
export const KIT_NOTES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
export const kitNoteName = midi => `${KIT_NOTES[midi % 12]}${Math.floor(midi / 12) - 1}`;
export const kitFrequency = midi => 440 * 2 ** ((midi - 69) / 12);
export const isBlack = midi => [1, 3, 6, 8, 10].includes(midi % 12);
export const INTERVAL_NAMES = ['Unison','Minor second','Major second','Minor third','Major third','Perfect fourth','Tritone','Perfect fifth','Minor sixth','Major sixth','Minor seventh','Major seventh','Octave'];
export const INTERVAL_NOTES = ['C4','D♭4','D4','E♭4','E4','F4','F♯4','G4','A♭4','A4','B♭4','B4','C5'];
export const CHORD_NOTE_LABELS = ['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
export function matchesChord(notes, quality='major') {
  const expected=quality==='minor'?[60,63,67]:[60,64,67];
  const sorted=[...new Set(notes)].sort((a,b)=>a-b);
  return sorted.length===expected.length&&sorted.every((n,i)=>n===expected[i]);
}
export function identifyChord(notes) {
  const pcs=[...new Set(notes.map(n=>(n%12+12)%12))];
  if(pcs.length!==3)return null;
  for(const root of pcs)for(const [name,shape] of [['major',[0,4,7]],['minor',[0,3,7]],['diminished',[0,3,6]],['augmented',[0,4,8]]]) {
    if(shape.every(interval=>pcs.includes((root+interval)%12)))return `${CHORD_NOTE_LABELS[root]} ${name}`;
  }
  return null;
}

export const TUNING = [64, 59, 55, 50, 45, 40];
export function fretMidi(string, fret) {
  return TUNING[string] + fret;
}

export function rhythmHit(elapsed, period, count=8) {
  const index=Math.round(elapsed/period),delta=elapsed-index*period;
  if(index<0||index>=count||Math.abs(delta)>period*.45)return null;
  const tolerance=Math.min(65,period*.12);
  return {index,delta,judgment:Math.abs(delta)<=tolerance?'on-time':delta<0?'early':'late'};
}
