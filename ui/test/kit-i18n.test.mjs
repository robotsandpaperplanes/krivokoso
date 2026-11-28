import test from 'node:test';
import assert from 'node:assert/strict';
import { KIT_MESSAGES, KIT_PREFERENCE_KEY, normalizeKitPreferences, readKitPreferences, getKitPreferences, setKitPreferences, kitText, kitNote, kitSpelling, kitChord, kitSemitones } from '../src/kit-i18n.js';
import { matchesChord, kitFrequency } from '../src/kit-model.js';

test('every translation preserves its interpolation fields and has a unique source',()=>{
  const keys=new Set();
  const fields=text=>[...text.matchAll(/\{(\w+)\}/g)].map(match=>match[1]).sort();
  for(const [en,ru,es] of KIT_MESSAGES){
    assert.ok(!keys.has(en),`Duplicate: ${en}`);keys.add(en);
    for(const copy of [ru,es]){assert.ok(copy);assert.deepEqual(fields(copy),fields(en),en);}
  }
});
test('corrupt or unavailable storage falls back to valid independent preferences',()=>{
  assert.deepEqual(normalizeKitPreferences({language:'es',notation:'unknown'}),{language:'es',notation:'letters'});
  assert.deepEqual(readKitPreferences({getItem:()=>'{bad'}),{language:'en',notation:'letters'});
  assert.deepEqual(readKitPreferences({getItem:()=>{throw Error('blocked');}}),{language:'en',notation:'letters'});
  assert.deepEqual(readKitPreferences({getItem:()=>JSON.stringify({language:'ru',notation:'solfege'})}),{language:'ru',notation:'solfege'});
});
test('language and notation switch independently, preserving pitches and chord recognition',()=>{
  const saved=new Map();const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{setItem:(key,value)=>saved.set(key,value),getItem:key=>saved.get(key)}});
  try{
    setKitPreferences({language:'ru',notation:'solfege'});
    assert.equal(kitNote(60),'До4');assert.equal(kitNote(63,{flat:true}),'Ми♭4');assert.equal(kitNote(66),'Фа♯4');
    assert.equal(kitChord([67,60,64]),'До мажор');assert.equal(kitText('Next →'),'Далее →');
    setKitPreferences({language:'es'});
    assert.equal(getKitPreferences().notation,'solfege');assert.equal(kitNote(60),'Do4');assert.equal(kitChord([60,63,67]),'Do menor');
    setKitPreferences({notation:'letters'});
    assert.equal(getKitPreferences().language,'es');assert.equal(kitSpelling('B♭4'),'B♭4');assert.equal(kitChord([60,64,67]),'C mayor');
    assert.deepEqual(JSON.parse(saved.get(KIT_PREFERENCE_KEY)),{language:'es',notation:'letters'});
    assert.ok(matchesChord([60,64,67]));assert.equal(kitFrequency(69),440);
  }finally{if(previous)Object.defineProperty(globalThis,'localStorage',previous);else delete globalThis.localStorage;setKitPreferences({language:'en',notation:'letters'});}
});
test('semitone counts and placeholders read naturally in each language',()=>{
  assert.equal(kitSemitones(1,'ru'),'1 полутон');assert.equal(kitSemitones(4,'ru'),'4 полутона');assert.equal(kitSemitones(12,'ru'),'12 полутонов');
  assert.equal(kitSemitones(1,'es'),'1 semitono');assert.equal(kitSemitones(7,'en'),'7 semitones');
  assert.equal(kitText('Step {step} of {total}',{step:3,total:5},'es'),'Paso 3 de 5');
});
