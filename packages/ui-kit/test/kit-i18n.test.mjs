import test from 'node:test';
import assert from 'node:assert/strict';
import { KIT_MESSAGES, createKitLocale, kitText, kitSemitones } from '../src/elements/kit-i18n.js';
import { matchesChord, kitFrequency } from '@nota/core/music';

test('every translation preserves its interpolation fields and has a unique source',()=>{
  const keys=new Set();
  const fields=text=>[...text.matchAll(/\{(\w+)\}/g)].map(match=>match[1]).sort();
  for(const [en,ru,es] of KIT_MESSAGES){
    assert.ok(!keys.has(en),`Duplicate: ${en}`);keys.add(en);
    for(const copy of [ru,es]){assert.ok(copy);assert.deepEqual(fields(copy),fields(en),en);}
  }
});
test('missing or malformed preference inputs default independently', () => {
  assert.equal(createKitLocale({ language: 'es', notation: 'unknown' }).notation, 'letters');
  assert.equal(createKitLocale({ language: 'unknown', notation: 'solfege' }).language, 'en');
  assert.equal(createKitLocale(null).note(60), 'C4');
  assert.equal(createKitLocale().text('Next →'), 'Next →');
});

test('locale instances coexist without consulting learner storage or global preferences', () => {
  const ru = createKitLocale({ language: 'ru', notation: 'solfege' });
  const es = createKitLocale({ language: 'es', notation: 'solfege' });
  const letters = createKitLocale({ language: 'es', notation: 'letters' });
  assert.equal(ru.note(60), 'До4');
  assert.equal(ru.note(63, { flat: true }), 'Ми♭4');
  assert.equal(ru.note(66), 'Фа♯4');
  assert.equal(ru.chord([67, 60, 64]), 'До мажор');
  assert.equal(ru.text('Next →'), 'Далее →');
  assert.equal(es.note(60), 'Do4');
  assert.equal(es.chord([60, 63, 67]), 'Do menor');
  assert.equal(letters.spelling('B♭4'), 'B♭4');
  assert.equal(letters.chord([60, 64, 67]), 'C mayor');
  assert.equal(letters.text('Untranslated {copy}', { copy: 'text' }), 'Untranslated text');
  assert.ok(matchesChord([60, 64, 67]));
  assert.equal(kitFrequency(69), 440);
});
test('semitone counts and placeholders read naturally in each language',()=>{
  assert.equal(kitSemitones(1,'ru'),'1 полутон');assert.equal(kitSemitones(4,'ru'),'4 полутона');assert.equal(kitSemitones(12,'ru'),'12 полутонов');
  assert.equal(kitSemitones(1,'es'),'1 semitono');assert.equal(kitSemitones(7,'en'),'7 semitones');
  assert.equal(kitText('Step {step} of {total}',{step:3,total:5},'es'),'Paso 3 de 5');
});
