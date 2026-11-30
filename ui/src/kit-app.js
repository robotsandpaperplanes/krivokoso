import './account-startup.js';
import { kitText, kitNote, kitChord, bindKitText, getKitPreferences, setKitPreferences, KIT_PREFERENCE_KEY } from './kit-i18n.js';
import { getLearnerPreferences, setLearnerPreferences } from './learner-storage.js';
import './kit.js';
import { KitAudio } from './kit-audio.js';
import { hitSize } from './kit-model.js';

const audio = new KitAudio();
const controls = Object.fromEntries([...document.querySelectorAll('[id]')].map(el=>[el.id,el]));
let mode='auto', scale=1, voice='piano', tempo=90, chord='c', beat=0, metroTimer=null;
let toneFeedback=-1;
const demoTimers=new Set();
const coarse=matchMedia('(pointer: coarse)');
const chords={c:[60,64,67],dm:[62,65,69],f:[60,65,69],g:[59,62,67]};
let statusCopy=()=>kitText('Everything here is yours to try.');
let switchCopy=()=>kitText('Soft clicks. Clear state. No guesswork.');
const lastNotes={};
let preferencesSaved=true;
const translatePage=bindKitText(document);
const status = copy => {statusCopy=typeof copy==='function'?copy:()=>kitText(copy);controls['kit-feedback'].textContent=statusCopy();};
function localizePage(){
  const preferences=getKitPreferences();
  document.documentElement.lang=preferences.language;
  document.body.dataset.notation=preferences.notation;
  translatePage();
  document.title=kitText('Nota — The interface workshop');
  document.querySelectorAll('button[data-notation]').forEach(button=>{const selected=button.dataset.notation===preferences.notation;button.setAttribute('aria-checked',String(selected));button.tabIndex=selected?0:-1;});
  controls['preference-save-label'].textContent=kitText(preferencesSaved?'Saved on this device':'For this session');
  syncWorkshopSound();
  controls['piano-range-label'].textContent=kitText('25 NOTES · {from}—{to}',{from:kitNote(60),to:kitNote(84)});
  controls['guitar-tuning-label'].textContent=kitText('STANDARD TUNING · {notes}',{notes:[40,45,50,55,59,64].map(midi=>kitNote(midi,{octave:false})).join(' ')});
  controls['interval-description'].textContent=kitText('Keep {root} still. Move the second note. Listen to the space between.',{root:kitNote(60,{octave:false})});
  for(const timbre of ['piano','guitar'])controls[`${timbre}-note`].value=lastNotes[timbre]===undefined?kitText('READY'):kitNote(lastNotes[timbre]);
  controls['kit-feedback'].textContent=statusCopy();
  controls['switch-detail'].textContent=switchCopy();
  applySize();
}
const notationButtons=[...document.querySelectorAll('button[data-notation]')];
const selectNotation=button=>setKitPreferences({notation:button.dataset.notation});
notationButtons.forEach((button,index)=>{
  button.addEventListener('click',()=>selectNotation(button));
  button.addEventListener('keydown',event=>{
    let next=index;
    if(['ArrowRight','ArrowDown'].includes(event.key))next=(index+1)%notationButtons.length;
    else if(['ArrowLeft','ArrowUp'].includes(event.key))next=(index+notationButtons.length-1)%notationButtons.length;
    else if(event.key==='Home')next=0;else if(event.key==='End')next=notationButtons.length-1;else return;
    event.preventDefault();selectNotation(notationButtons[next]);notationButtons[next].focus();
  });
});
function syncWorkshopSound(){
  controls['master-sound'].setAttribute('aria-pressed',String(!audio.muted));
  controls['master-sound-label'].textContent=kitText(audio.muted?'Sound off':'Sound on');
}
function syncWorkshopLabels(value){
  controls['labels-toggle'].checked=value;
  controls['kit-piano'].labels=value;
  controls['kit-guitar'].labels=value;
}
function syncWorkshopPreferences(){
  const {instrument,muted,labels,volume,tone,feedback}=getLearnerPreferences();
  voice=instrument;
  controls['voice-segments'].value=instrument;
  if(audio.muted!==muted)audio.setMuted(muted);
  audio.feedback=feedback;
  controls['feedback-toggle'].checked=feedback;
  controls['level-fader'].value=volume;
  controls['tone-knob'].value=tone;
  audio.setLevel(volume);
  audio.setTone(tone);
  syncWorkshopSound();
  syncWorkshopLabels(labels);
}
function saveWorkshopPreferences(patch){
  preferencesSaved=setLearnerPreferences(patch);
  controls['preference-save-label'].textContent=kitText(preferencesSaved?'Saved on this device':'For this session');
}
window.addEventListener('nota-learner-storage',event=>{if(event.detail.keys.includes(KIT_PREFERENCE_KEY))syncWorkshopPreferences();});
window.addEventListener('nota-preferences',event=>{preferencesSaved=event.detail.saved;localizePage();});
function later(fn,delay){const id=setTimeout(()=>{demoTimers.delete(id);fn();},delay);demoTimers.add(id);}
function clearDemo(){demoTimers.forEach(clearTimeout);demoTimers.clear();}
function applySize(){
  const target=mode==='auto'?(coarse.matches?'touch':'pc'):mode;
  document.body.dataset.target=target;
  document.body.style.setProperty('--nk-scale',scale);
  document.body.style.setProperty('--nk-hit',`${hitSize(target,scale)}px`);
  controls['scale-output'].value=`${Math.round(scale*100)}%`;
  controls['target-measure'].textContent=kitText('{size} px minimum · {target}',{size:hitSize(target,scale),target:kitText(target==='touch'?'touch':'pointer')});
}
function setMode(next){mode=next;document.querySelectorAll('[data-mode]').forEach(b=>{b.setAttribute('aria-checked',String(b.dataset.mode===mode));b.tabIndex=b.dataset.mode===mode?0:-1;});applySize();audio.effect('switch');}
function playChord(){controls['explanation-screen'].stop();clearDemo();audio.stopPreviews();chords[chord].forEach(midi=>audio.note(midi,voice,850));status(()=>kitText('{chord} chord · {voice} voice',{chord:kitChord(chords[chord]),voice:kitText(voice==='piano'?'Piano':'Guitar')}));}
function stopMetronome(){clearInterval(metroTimer);metroTimer=null;controls['metro-lamp'].classList.remove('on');}
function startMetronome(){
  controls['explanation-screen'].stop();
  stopMetronome();beat=0;
  const tick=()=>{audio.beat(beat%4===0);controls['metro-lamp'].classList.add('on');later(()=>controls['metro-lamp'].classList.remove('on'),100);beat++;};
  tick();metroTimer=setInterval(tick,60000/tempo);
}
function stopEverything(){controls['explanation-screen'].stop();clearDemo();stopMetronome();controls['metro-toggle'].checked=false;controls['rhythm-pad'].stop(false);controls['kit-piano'].allNotesOff();controls['kit-guitar'].allNotesOff();audio.stopAll();}

for(const button of document.querySelectorAll('[data-mode]')){
  button.addEventListener('click',()=>setMode(button.dataset.mode));
  button.addEventListener('keydown',e=>{
    const all=[...document.querySelectorAll('[data-mode]')];let index=all.indexOf(button);
    if(['ArrowRight','ArrowDown'].includes(e.key))index=(index+1)%3;else if(['ArrowLeft','ArrowUp'].includes(e.key))index=(index+2)%3;else if(e.key==='Home')index=0;else if(e.key==='End')index=2;else return;
    e.preventDefault();setMode(all[index].dataset.mode);all[index].focus();
  });
}
controls['kit-scale'].addEventListener('input',e=>{scale=Number(e.target.value);applySize();});
coarse.addEventListener('change',applySize);
controls['show-hitboxes'].addEventListener('click',()=>{const enabled=controls['show-hitboxes'].getAttribute('aria-pressed')!=='true';controls['show-hitboxes'].setAttribute('aria-pressed',String(enabled));document.body.classList.toggle('show-hitboxes',enabled);audio.effect('press');});
controls['master-sound'].addEventListener('click',()=>{
  const muted=!audio.muted;audio.setMuted(muted);syncWorkshopSound();saveWorkshopPreferences({muted});
  if(!muted)audio.effect('switch');status(muted?'Sound is off. Visual feedback stays on.':'Sound is on. Try any control.');
});

document.addEventListener('activate',e=>{
  if(e.target.localName!=='nota-button')return;audio.effect('press');
  if(e.target.id==='play-chord')playChord();
  if(e.target.id==='stop-audio'){stopEverything();status('All notes and the metronome stopped.');}
  if(e.target.id==='replay-notes'){clearDemo();audio.stopPreviews();[60,64,67,72].forEach((midi,i)=>later(()=>audio.note(midi,voice,450),i*260));status(()=>kitText('{notes} · a little arpeggio.',{notes:[60,64,67,72].map(midi=>kitNote(midi,{octave:false})).join(', ')}));}
});
document.addEventListener('input',e=>{
  const id=e.target.id,value=e.detail?.value;if(value===undefined)return;
  if(id==='tone-knob'){
    audio.setTone(value);const step=Math.floor(value/4);
    if(step!==toneFeedback){audio.effect('detent');toneFeedback=step;}
    status(()=>kitText('Tone {value}% · play a note to hear its color.',{value:Number(value.toFixed(1))}));
  }
  if(id==='pitch-knob'){audio.effect('detent');audio.stopPreviews();audio.note(48+value,voice,240);status(()=>kitText('Pitch position {position} of 25 · {note}',{position:value+1,note:kitNote(48+value)}));}
  if(id==='level-fader'){audio.setLevel(value);audio.effect('detent');status(()=>kitText('Output level {value}%',{value}));}
  if(id==='interval-meter')controls['lesson-display'].setAttribute('interval',value);
});
document.addEventListener('change',e=>{
  const id=e.target.id,value=e.detail?.value;if(value===undefined)return;
  if(id==='tone-knob')saveWorkshopPreferences({tone:value});
  if(id==='level-fader')saveWorkshopPreferences({volume:value});
  if(id==='feedback-toggle'){audio.feedback=value;saveWorkshopPreferences({feedback:value});if(value)audio.effect('switch');status(value?'Interface clicks are on.':'Interface clicks are off. Instruments still play.');}
  if(id==='labels-toggle'){audio.effect('switch');syncWorkshopLabels(value);saveWorkshopPreferences({labels:value});status(value?'Note names are visible.':'Note names are hidden.');}
  if(id==='metro-toggle'){audio.effect('switch');if(value)startMetronome();else stopMetronome();switchCopy=()=>kitText(value?'Metronome running at {tempo} BPM.':'Metronome stopped.',{tempo});controls['switch-detail'].textContent=switchCopy();}
  if(id==='voice-segments'){voice=value;saveWorkshopPreferences({instrument:value});audio.effect('switch');audio.note(60,voice,450);status(()=>kitText('{voice} voice selected for previews.',{voice:kitText(voice==='piano'?'Piano':'Guitar')}));}
  if(id==='tempo-segments'){tempo=Number(value);audio.effect('switch');if(controls['metro-toggle'].checked)startMetronome();controls['rhythm-pad'].stop(false);controls['rhythm-pad'].setAttribute('tempo',tempo);switchCopy=()=>kitText('Metronome set to {tempo} BPM.',{tempo});controls['switch-detail'].textContent=switchCopy();status(()=>kitText('Tempo {tempo} BPM',{tempo}));}
  if(id==='chord-segments'){chord=value;audio.effect('switch');playChord();}
});
document.addEventListener('noteon',e=>{
  controls['explanation-screen'].stop();
  const {midi,voiceId,timbre}=e.detail;audio.startNote(midi,timbre,voiceId);
  lastNotes[timbre]=midi;controls[timbre==='piano'?'piano-note':'guitar-note'].value=kitNote(midi);
});
document.addEventListener('noteoff',e=>audio.endNote(e.detail.voiceId));
document.addEventListener('audio-unlock',()=>{controls['explanation-screen'].stop();audio.ensure();stopMetronome();controls['metro-toggle'].checked=false;});
document.addEventListener('rhythmbeat',e=>audio.beat(e.detail.accent,e.detail.delay));
document.addEventListener('padstrike',()=>audio.drum());
document.addEventListener('audition',e=>{
  controls['explanation-screen'].stop();
  clearDemo();audio.stopPreviews();audio.ensure();const {notes,pattern,duration=650}=e.detail;
  notes.forEach((note,i)=>{if(pattern==='sequence')later(()=>audio.note(note,voice,500),i*550);else audio.note(note,voice,duration);});
});
document.addEventListener('explainstart',()=>{
  clearDemo();audio.stopPreviews();stopMetronome();controls['metro-toggle'].checked=false;
  controls['rhythm-pad'].stop(false);audio.ensure();
});
document.addEventListener('explainframe',({detail})=>{
  if(detail.percussion)audio.beat(detail.accent);
  for(const midi of detail.notes||[])audio.note(midi,voice,detail.duration);
});
document.addEventListener('explainstop',()=>audio.stopPreviews());
document.addEventListener('answer',e=>status(e.detail.correct?'✓ Correct. Keep exploring.':'↺ Try again. The hint is beside the exercise.'));
window.addEventListener('nota-audio-notes',e=>controls['lesson-display'].setNotes(e.detail.notes));
window.addEventListener('nota-audio-error',()=>status('Audio is unavailable in this browser. The visual controls still work.'));
window.addEventListener('blur',stopEverything);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopEverything();});
window.addEventListener('pagehide',stopEverything);
syncWorkshopPreferences();
localizePage();
