import test from 'node:test';
import assert from 'node:assert/strict';
import { snapValue, dragValue, knobAngle, faderValue, pianoLayout, hitSize } from '../src/elements/kit-model.js';
import { matchesChord, identifyChord, rhythmHit, INTERVAL_NAMES, INTERVAL_NOTES, fretMidi, kitFrequency } from '@nota/core/music';

test('a 25-position control reaches exactly 25 detents including both endpoints',()=>{
  const positions=new Set(Array.from({length:1001},(_,i)=>snapValue(i/1000*24,0,24,1)));
  assert.equal(positions.size,25);
  assert.deepEqual([...positions],Array.from({length:25},(_,i)=>i));
  assert.equal(snapValue(-100,0,24,1),0);
  assert.equal(snapValue(100,0,24,1),24);
});
test('continuous drag preserves fine values and clamps at the range limits',()=>{
  assert.equal(dragValue(50,0,-24,0,100),60);
  assert.equal(dragValue(50,0,-24,0,100,true),51);
  assert.equal(dragValue(95,0,-240,0,100),100);
  assert.equal(dragValue(5,0,240,0,100),0);
  assert.equal(snapValue(52.34,0,100,.1),52.3);
  assert.equal(knobAngle(0,0,100),-135);
  assert.equal(knobAngle(100,0,100),135);
});
test('fader maps position to value in the correct direction and clamps overshoot',()=>{
  assert.equal(faderValue(20,20,200,0,100),100);
  assert.equal(faderValue(120,20,200,0,100),50);
  assert.equal(faderValue(220,20,200,0,100),0);
  assert.equal(faderValue(-100,20,200,0,100),100);
});
test('two octaves plus the final C have 25 keys and correct black-key groups',()=>{
  const layout=pianoLayout();
  assert.equal(layout.whites.length,15);
  assert.equal(layout.blacks.length,10);
  assert.deepEqual(layout.blacks.map(k=>k.boundary),[1,2,4,5,6,8,9,11,12,13]);
  assert.equal(layout.whites.at(-1).midi,84);
});
test('fret 12 is exactly an octave above every open string',()=>{
  for(let string=0;string<6;string++){
    assert.equal(fretMidi(string,12)-fretMidi(string,0),12);
    assert.ok(Math.abs(kitFrequency(fretMidi(string,12))/kitFrequency(fretMidi(string,0))-2)<1e-12);
  }
  assert.equal(fretMidi(4,3),48);
});
test('hit targets never shrink below the chosen PC or touch minimum',()=>{
  assert.equal(hitSize('pc',.85),44);
  assert.equal(hitSize('touch',.85),56);
  assert.equal(hitSize('touch',1.4),78);
  assert.ok(hitSize('touch',1)>hitSize('pc',1));
});
test('chord exercises distinguish major and minor and reject missing or extra notes',()=>{
  assert.equal(matchesChord([67,60,64]),true);
  assert.equal(matchesChord([60,63,67]),false);
  assert.equal(matchesChord([60,63,67],'minor'),true);
  assert.equal(matchesChord([60,64]),false);
  assert.equal(matchesChord([60,64,67,71]),false);
  assert.equal(identifyChord([64,67,72]),'C major');
  assert.equal(identifyChord([60,63,67,72]),'C minor');
  assert.equal(identifyChord([60,62,67]),null);
  assert.equal(identifyChord([60]),null);
});
test('rhythm scoring handles both timing directions, count-in, and round endpoints',()=>{
  assert.equal(rhythmHit(0,600).judgment,'on-time');
  assert.equal(rhythmHit(600+65,600).judgment,'on-time');
  assert.equal(rhythmHit(600-90,600).judgment,'early');
  assert.equal(rhythmHit(600+90,600).judgment,'late');
  assert.equal(rhythmHit(-600,600),null);
  assert.equal(rhythmHit(300,600),null);
  assert.equal(rhythmHit(7*600+100,600).index,7);
  assert.equal(rhythmHit(8*600,600),null);
  assert.equal(rhythmHit(8*600,600,9).index,8);
});
test('interval display covers unison through octave with correct fifth and third spellings',()=>{
  assert.equal(INTERVAL_NAMES.length,13);
  assert.equal(INTERVAL_NAMES[0],'Unison');
  assert.equal(INTERVAL_NAMES[7],'Perfect fifth');
  assert.equal(INTERVAL_NAMES[12],'Octave');
  assert.equal(INTERVAL_NOTES[3],'E♭4');
  assert.equal(INTERVAL_NOTES[7],'G4');
  assert.equal(INTERVAL_NOTES[12],'C5');
});
