import { kitText, kitNote, kitChord, bindKitText, getKitPreferences, setKitPreferences } from './kit-i18n.js';
import './kit-elements.js';
import './kit-display.js';
import './kit-explainer.js';
import './lesson-room.js';
import { KitAudio } from './kit-audio.js';
import { matchesChord, hitSize } from './kit-model.js';

const lessonAudio=new KitAudio();
const lessonElements=Object.fromEntries([...document.querySelectorAll('[id]')].map(element=>[element.id,element]));
const lessonTranslate=bindKitText(document);
const instrumentTranslate=bindKitText(lessonElements['lesson-instrument']);
const lessonNotes=new Set();
let lessonVoice='piano',lessonLastNote=null,lessonResult='',lessonSaved=true,lessonIsSounding=false;
const lessonPointer=matchMedia('(pointer: coarse)');
const lessonFeedbackCopy={
  initial:()=>kitText('Tap three notes below, one at a time. We will remember them.'),
  selected:()=>kitText('Keep going. Add another different note.'),
  collected:()=>kitText('Three notes collected. Listen, then check your chord.'),
  success:()=>kitText('✓ You built {chord}. Three notes, one new sound.',{chord:kitChord([60,64,67])}),
  retry:()=>kitText('↺ Try {notes}. Clear the notes or play a different one.',{notes:[60,64,67].map(midi=>kitNote(midi,{octave:false})).join(' · ')}),
  audioError:()=>kitText('Audio is unavailable in this browser. The visual controls still work.')
};
let lessonFeedback='initial';
function lessonStatus(state){lessonFeedback=state;lessonElements['task-feedback'].textContent=lessonFeedbackCopy[state]();}
function renderLessonTask(){
  const notes=[...lessonNotes].sort((a,b)=>a-b);
  lessonElements['task-title'].textContent=kitText('Build {chord}',{chord:kitChord([60,64,67])});
  lessonElements['task-count'].textContent=`${notes.length} / 3`;
  lessonElements['task-notes'].querySelectorAll('span').forEach((slot,index)=>{slot.textContent=notes[index]===undefined?'—':kitNote(notes[index],{octave:false,flat:true});slot.classList.toggle('filled',notes[index]!==undefined);});
  lessonElements['check-task'].disabled=notes.length!==3;
  lessonElements['hear-task'].disabled=notes.length===0;
  lessonElements['reset-task'].disabled=notes.length===0;
  document.querySelector('.lesson-task').dataset.result=lessonResult;
  const message=lessonFeedbackCopy[lessonFeedback]();
  lessonElements['task-feedback'].textContent=message;
  lessonElements['lesson-console'].setPractice({count:notes.length,message,status:lessonResult,reserveMessages:Object.values(lessonFeedbackCopy).map(copy=>copy())});
}
function renderLesson(){
  const prefs=getKitPreferences();document.documentElement.lang=prefs.language;document.body.dataset.notation=prefs.notation;
  lessonTranslate();document.title=kitText('Nota — Your first chord');
  for(const key of ['language','notation'])document.querySelectorAll(`button[data-${key}]`).forEach(button=>{const selected=button.dataset[key]===prefs[key];button.setAttribute('aria-checked',String(selected));button.tabIndex=selected?0:-1;});
  instrumentTranslate();
  lessonElements['lesson-piano-range'].textContent=kitText('25 NOTES · {from}—{to}',{from:kitNote(60),to:kitNote(84)});
  lessonElements['lesson-last-note'].value=lessonLastNote===null?kitText('READY'):kitNote(lessonLastNote);
  lessonElements['lesson-sound-status'].textContent=kitText(lessonAudio.muted?'Sound off':lessonIsSounding?'Playing':'Ready to play');
  lessonElements['lesson-save-label'].textContent=kitText(lessonSaved?'Language & note names saved':'For this session');
  renderLessonTask();
}
function silenceLesson(){lessonElements['lesson-explainer'].stop();lessonElements['lesson-piano'].allNotesOff();lessonElements['lesson-guitar'].allNotesOff();lessonAudio.stopAll();}
function auditionLesson(notes,duration=1000){lessonAudio.stopPreviews();notes.forEach(note=>lessonAudio.note(note,lessonVoice,duration));}
function setLessonInstrument(value){
  silenceLesson();lessonVoice=value;lessonLastNote=null;document.body.dataset.instrument=value;
  lessonNotes.clear();lessonResult='';lessonElements['lesson-room'].setCompleted(false);lessonStatus('initial');
  for(const instrument of ['piano','guitar']){const node=lessonElements[`lesson-${instrument}`];node.hidden=instrument!==value;node.disabled=instrument!==value||lessonElements['lesson-room'].phase!=='practice';}
  renderLesson();
}
function sizeLessonTargets(){const touch=lessonPointer.matches;document.body.dataset.target=touch?'touch':'pc';document.body.style.setProperty('--nk-hit',`${hitSize(touch?'touch':'pc',1)}px`);}
for(const key of ['language','notation']){
  const buttons=[...document.querySelectorAll(`button[data-${key}]`)];
  buttons.forEach((button,index)=>{
    const select=next=>{setKitPreferences({[key]:buttons[next].dataset[key]});};
    button.addEventListener('click',()=>select(index));
    button.addEventListener('keydown',event=>{let next=index;if(['ArrowRight','ArrowDown'].includes(event.key))next=(index+1)%buttons.length;else if(['ArrowLeft','ArrowUp'].includes(event.key))next=(index+buttons.length-1)%buttons.length;else if(event.key==='Home')next=0;else if(event.key==='End')next=buttons.length-1;else return;event.preventDefault();select(next);buttons[next].focus();});
  });
}
window.addEventListener('nota-preferences',event=>{lessonSaved=event.detail.saved;renderLesson();});
document.addEventListener('change',event=>{
  const {value}=event.detail||{};if(value===undefined)return;
  if(event.target.id==='lesson-voice'){setLessonInstrument(value);lessonAudio.effect('switch');}
  if(event.target.id==='lesson-labels'){for(const instrument of ['piano','guitar'])lessonElements[`lesson-${instrument}`].labels=value;lessonAudio.effect('switch');}
  if(event.target.id==='lesson-sound'){lessonAudio.setMuted(!value);if(value)lessonAudio.effect('switch');renderLesson();}
});
document.addEventListener('input',event=>{
  const {value}=event.detail||{};if(value===undefined)return;
  if(event.target.id==='lesson-tone')lessonAudio.setTone(value);
  if(event.target.id==='lesson-level')lessonAudio.setLevel(value);
});
document.addEventListener('noteon',event=>{
  if(lessonElements['lesson-room'].phase!=='practice')return;
  lessonAudio.stopPreviews();
  const {midi,timbre,voiceId}=event.detail;
  lessonAudio.startNote(midi,timbre,voiceId);lessonLastNote=midi;
  const note=60+((midi%12)+12)%12;
  if(!lessonNotes.has(note)){
    if(lessonNotes.size===3)lessonNotes.delete(lessonNotes.values().next().value);
    lessonNotes.add(note);lessonResult='';lessonElements['lesson-room'].setCompleted(false);
    lessonStatus(lessonNotes.size===3?'collected':'selected');
  }
  renderLesson();
});
document.addEventListener('noteoff',event=>lessonAudio.endNote(event.detail.voiceId));
document.addEventListener('audition',event=>auditionLesson(event.detail.notes,event.detail.duration||1000));
document.addEventListener('lessonstep',event=>lessonElements['lesson-console'].setAttribute('interval',event.detail.step>=3?7:4));
document.addEventListener('activate',event=>{
  if(event.target.id==='hear-task')auditionLesson([...lessonNotes],1600);
  if(event.target.id==='check-task'){
    const correct=matchesChord([...lessonNotes]);lessonResult=correct?'success':'retry';
    lessonStatus(lessonResult);
    lessonElements['lesson-room'].setCompleted(correct);
    if(correct)auditionLesson([...lessonNotes],1600);renderLessonTask();
  }
});
function resetLessonPractice(){silenceLesson();lessonNotes.clear();lessonResult='';lessonElements['lesson-room'].setCompleted(false);lessonStatus('initial');renderLessonTask();}
lessonElements['reset-task'].addEventListener('click',resetLessonPractice);
lessonElements['room-repeat'].addEventListener('click',()=>{resetLessonPractice();lessonElements['check-task'].closest('.lesson-task').scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});lessonElements[`lesson-${lessonVoice}`].querySelector('button:not(:disabled)').focus({preventScroll:true});});
lessonElements['lesson-room'].addEventListener('roomphase',event=>{
  silenceLesson();
  for(const instrument of ['piano','guitar'])lessonElements[`lesson-${instrument}`].disabled=event.detail.phase!=='practice'||instrument!==lessonVoice;
  renderLessonTask();
});
lessonElements['lesson-explainer'].addEventListener('explainstart',()=>{lessonAudio.stopAll();lessonAudio.ensure();});
lessonElements['lesson-explainer'].addEventListener('explainframe',event=>{
  const frame=event.detail;
  if(frame.percussion)lessonAudio.beat(Boolean(frame.accent));
  frame.notes?.forEach(midi=>lessonAudio.note(midi,lessonVoice,frame.duration));
});
lessonElements['lesson-explainer'].addEventListener('explainstop',()=>lessonAudio.stopPreviews());
window.addEventListener('nota-audio-notes',event=>{lessonIsSounding=event.detail.notes.length>0;lessonElements['lesson-console'].setNotes(event.detail.notes);lessonElements['lesson-sound-status'].textContent=kitText(lessonAudio.muted?'Sound off':lessonIsSounding?'Playing':'Ready to play');});
window.addEventListener('nota-audio-error',()=>lessonStatus('audioError'));
window.addEventListener('blur',silenceLesson);
window.addEventListener('pagehide',silenceLesson);
document.addEventListener('visibilitychange',()=>{if(document.hidden)silenceLesson();});
lessonPointer.addEventListener('change',sizeLessonTargets);
sizeLessonTargets();lessonSaved=setKitPreferences({});renderLesson();
