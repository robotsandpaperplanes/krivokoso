import { isBlack } from '../../packages/core/src/music.js';
export { KIT_NOTES, kitNoteName, kitFrequency, isBlack, INTERVAL_NAMES, INTERVAL_NOTES, CHORD_NOTE_LABELS, matchesChord, identifyChord } from '../../packages/core/src/music.js';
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

export function rhythmHit(elapsed, period, count=8) {
  const index=Math.round(elapsed/period),delta=elapsed-index*period;
  if(index<0||index>=count||Math.abs(delta)>period*.45)return null;
  const tolerance=Math.min(65,period*.12);
  return {index,delta,judgment:Math.abs(delta)<=tolerance?'on-time':delta<0?'early':'late'};
}
