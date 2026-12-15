import test from 'node:test';
import assert from 'node:assert/strict';
import { explanationTimeline } from '../src/elements/kit-explainer-data.js';

test('quarter notes, eighth notes and rests fill exactly the same four-beat bar',()=>{
  for(let step=0;step<3;step++){
    const timeline=explanationTimeline('rhythm',step);
    assert.equal(timeline.duration,3000);
    assert.equal(timeline.frames.reduce((sum,frame)=>sum+frame.duration,0),3000);
    for(let i=1;i<timeline.frames.length;i++)assert.equal(timeline.frames[i-1].at+timeline.frames[i-1].duration,timeline.frames[i].at);
    assert.equal(timeline.frames.at(-1).at+timeline.frames.at(-1).duration,timeline.duration);
  }
  const rest=explanationTimeline('rhythm',2).frames.find(frame=>frame.rest);
  assert.equal(rest.at,750);
  assert.equal(rest.duration,750);
  assert.deepEqual(rest.notes,[]);
  assert.ok(!rest.percussion);
});

test('doubling tempo halves beat spacing without changing the four-beat rhythm',()=>{
  const slow=explanationTimeline('tempo',0),fast=explanationTimeline('tempo',2);
  assert.equal(slow.frames.length,4);
  assert.equal(fast.frames.length,4);
  for(let i=0;i<4;i++)assert.equal(slow.frames[i].at,2*fast.frames[i].at);
  assert.equal(slow.duration,2*fast.duration);
  const medium=explanationTimeline('tempo',1);
  assert.ok(Math.abs(medium.frames[3].at-2000)<.00001);
});

test('major/minor comparison moves only the third down one semitone',()=>{
  const [major,minor]=explanationTimeline('quality',2).frames;
  assert.equal(major.notes[0],minor.notes[0]);
  assert.equal(major.notes[2],minor.notes[2]);
  assert.equal(major.notes[1]-minor.notes[1],1);
  assert.ok(minor.at>=major.at+major.duration);
});

test('scale playback follows the major pattern and returns exactly one octave higher',()=>{
  const notes=explanationTimeline('scale',2).frames.map(frame=>frame.notes[0]);
  assert.deepEqual(notes.slice(1).map((note,i)=>note-notes[i]),[2,2,1,2,2,2,1]);
  assert.equal(notes.at(-1)-notes[0],12);
});
