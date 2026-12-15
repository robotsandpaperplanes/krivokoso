import test from 'node:test';
import assert from 'node:assert/strict';
import { intervalPitchLayout, validateIntervalStructure } from '../src/kit-interval-layout.js';

test('pitch distances and discrete segments follow cumulative semitones for every requested structure',()=>{
  for(const intervals of [[4,3],[3,4],[3,3],[4,4],[1,7],[2,1,4,1],[12,7]]){
    const {notes}=validateIntervalStructure({root:48,intervals});
    const layout=intervalPitchLayout(notes,{unit:120,start:100});
    assert.deepEqual(layout.intervals.map(gap=>gap.segments.length),intervals);
    let cumulative=0;
    layout.positions.forEach((x,i)=>{if(i)cumulative+=intervals[i-1];assert.equal(x,100+cumulative*120);});
    layout.intervals.forEach((gap,i)=>{assert.equal(gap.midpoint,(layout.positions[i]+layout.positions[i+1])/2);gap.segments.forEach(segment=>assert.equal(segment.end-segment.start,120));});
  }
});
test('octave crossings use absolute MIDI offsets and enharmonic labels never determine geometry',()=>{
  const sharp=validateIntervalStructure({root:59,intervals:[1,12],labels:['B3','B♯3','C5']});
  const flat=validateIntervalStructure({root:59,intervals:[1,12],labels:['B3','C4','B♯4']});
  assert.deepEqual(sharp.notes,[59,60,72]);
  assert.deepEqual(intervalPitchLayout(sharp.notes),intervalPitchLayout(flat.notes));
});
test('invalid structures cannot produce clipped pitches or non-finite geometry',()=>{
  for(const value of [null,[],{}, {intervals:[]},{intervals:[0]},{intervals:[-1]},{intervals:[1.5]},{root:127,intervals:[1]},{root:-1,intervals:[1]},{intervals:[4,3],labels:['C']}])assert.throws(()=>validateIntervalStructure(value));
  for(const notes of [[60],[60,60],[72,60],[60,NaN],[0,128]])assert.throws(()=>intervalPitchLayout(notes));
});
