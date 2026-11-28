// Pure, shared interaction math. UI components and tests use the same rules.
export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export function snapValue(value, min = 0, max = 100, step = 0.1) {
  const finite = Number.isFinite(Number(value)) ? Number(value) : min;
  return Number(clamp(min + Math.round((finite - min) / step) * step, min, max).toFixed(6));
}
export function dragValue(start, dx, dy, min, max, fine = false) {
  return clamp(start + ((dx * 0.45 - dy) / (fine ? 2400 : 240)) * (max - min), min, max);
}
export const knobAngle = (value, min, max) => -135 + ((value - min) / (max - min)) * 270;
export const faderValue = (y, top, height, min, max) => min + clamp(1 - (y - top) / height, 0, 1) * (max - min);
export const KIT_NOTES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
export const kitNoteName = midi => `${KIT_NOTES[midi % 12]}${Math.floor(midi / 12) - 1}`;
export const kitFrequency = midi => 440 * 2 ** ((midi - 69) / 12);
export const isBlack = midi => [1, 3, 6, 8, 10].includes(midi % 12);
export const TUNING = [64, 59, 55, 50, 45, 40];
export const KIT_SHORTCUTS = { a:60,w:61,s:62,e:63,d:64,f:65,t:66,g:67,y:68,h:69,u:70,j:71,k:72,o:73,l:74,p:75,';':76,"'":77 };
export function pianoLayout(start = 60, end = 84) {
  let index = 0;
  const whites = [], blacks = [];
  for (let midi = start; midi <= end; midi++) {
    if (isBlack(midi)) blacks.push({ midi, boundary: index });
    else whites.push({ midi, index: index++ });
  }
  return { whites, blacks };
}
export function fretMidi(string, fret) {
  return TUNING[string] + fret;
}
export function hitSize(mode = 'pc', scale = 1) {
  const base = mode === 'touch' ? 56 : 44;
  return Math.max(base, Math.round(base * scale));
}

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
export function rhythmHit(elapsed, period, count=8) {
  const index=Math.round(elapsed/period),delta=elapsed-index*period;
  if(index<0||index>=count||Math.abs(delta)>period*.45)return null;
  const tolerance=Math.min(65,period*.12);
  return {index,delta,judgment:Math.abs(delta)<=tolerance?'on-time':delta<0?'early':'late'};
}
