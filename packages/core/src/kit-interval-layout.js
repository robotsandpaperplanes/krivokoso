// Pitch geometry is independent of teaching content and displayed note spelling.
export function validateIntervalStructure(value) {
  if(!value||typeof value!=='object'||Array.isArray(value))throw new TypeError('Expected an interval structure object.');
  const {root=60,intervals,labels}=value;
  if(!Number.isInteger(root)||root<0||root>127)throw new RangeError('Root must be an integer MIDI pitch from 0 to 127.');
  if(!Array.isArray(intervals)||!intervals.length||intervals.some(gap=>!Number.isInteger(gap)||gap<1))throw new RangeError('Intervals must be a nonempty array of positive integer semitone distances.');
  const notes=[root];
  for(const gap of intervals){const next=notes.at(-1)+gap;if(next>127)throw new RangeError('The interval structure exceeds MIDI pitch 127.');notes.push(next);}
  if(labels!==undefined&&(!Array.isArray(labels)||labels.length!==notes.length||labels.some(label=>typeof label!=='string'||!label.trim()||label.length>8)))throw new TypeError('Labels must contain one nonempty spelling per note (up to eight characters).');
  return {root,intervals:[...intervals],notes,labels:labels?[...labels]:undefined};
}
export function intervalPitchLayout(notes,{unit=120,start=100}={}) {
  if(!Array.isArray(notes)||notes.length<2||notes.some((note,i)=>!Number.isInteger(note)||note<0||note>127||(i>0&&note<=notes[i-1])))throw new RangeError('Expected at least two ascending integer MIDI pitches.');
  if(!Number.isFinite(unit)||unit<=0||!Number.isFinite(start))throw new RangeError('Geometry requires a positive unit and finite start.');
  const positions=notes.map(note=>start+(note-notes[0])*unit);
  const intervals=notes.slice(1).map((note,i)=>({semitones:note-notes[i],midpoint:(positions[i]+positions[i+1])/2,segments:Array.from({length:note-notes[i]},(_,j)=>({start:positions[i]+j*unit,end:positions[i]+(j+1)*unit}))}));
  return {positions,intervals,unit,span:positions.at(-1)-positions[0]};
}
