import { isMidi, pitchClass } from './music.js';
import { blockRegistry, exerciseBlockTypes } from './learning-block-registry.js';
import { validateIntervalStructure } from './kit-interval-layout.js';
const record = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const textValue = v => typeof v === 'string' && v.trim().length > 0;
const strings = v => Array.isArray(v) && v.every(textValue);
const notes = v => Array.isArray(v) && v.length > 0 && v.length <= 32 && v.every(isMidi);
const unique = v => new Set(v).size === v.length;
/** Returns path-based diagnostics; never executes content. knownLessonIds checks external prerequisites. */
export function validateLesson(lesson, {knownLessonIds} = {}) {
  const errors = [];
  const check = (ok,path,message) => { if (!ok) errors.push(`${path}: ${message}`); };
  const audio=(c,path)=>{
    if(!record(c)){check(false,path,'expected audio configuration');return;}
    check(notes(c.notes),path+'.notes','1–32 MIDI pitches required');
    check(['sequence','together'].includes(c.pattern),path+'.pattern','sequence or together required');
    check(Number.isFinite(c.durationMs)&&c.durationMs>=100&&c.durationMs<=5000,path+'.durationMs','100–5000 ms required');
  };
  if (!record(lesson)) return ['lesson: expected an object'];
  check(lesson.schemaVersion===1,'schemaVersion','supported version is 1');
  for (const key of ['contentVersion','id','title','description']) check(textValue(lesson[key]),key,'required nonempty string');
  for (const key of ['track','chapter']) check(lesson[key]===null || textValue(lesson[key]),key,'use a string or null for unapproved placement');
  check(strings(lesson.objectives)&&lesson.objectives.length>0,'objectives','provide at least one objective');
  check(lesson.estimatedDurationMinutes===null || (Number.isFinite(lesson.estimatedDurationMinutes)&&lesson.estimatedDurationMinutes>0),'estimatedDurationMinutes','positive number or null');
  check(strings(lesson.prerequisites)&&unique(lesson.prerequisites),'prerequisites','unique lesson IDs required');
  if (strings(lesson.prerequisites)) for (const id of lesson.prerequisites) check(id!==lesson.id && (!knownLessonIds || knownLessonIds.includes(id)), 'prerequisites',`invalid reference ${id}`);
  check(record(lesson.provenance)&&['prototype','template','approved'].includes(lesson.provenance.status)&&strings(lesson.provenance.sources)&&lesson.provenance.sources.length>0,'provenance','status and source references required');
  const exercises=record(lesson.exercises)?lesson.exercises:{};
  check(record(lesson.exercises),'exercises','expected an object');
  for (const [id,e] of Object.entries(exercises)) {
    const path=`exercises.${id}`;
    if (!record(e)) { check(false,path,'expected object'); continue; }
    check(e.id===id,path+'.id','must match reference key');
    for (const key of ['objective','instructions']) check(textValue(e[key]),`${path}.${key}`,'required string');
    check(strings(e.hints),path+'.hints','expected string array');
    check(record(e.feedback)&&textValue(e.feedback.correct)&&textValue(e.feedback.incorrect),path+'.feedback','correct and incorrect explanations required');
    check(record(e.retry)&&(e.retry.maxAttempts===null || (Number.isInteger(e.retry.maxAttempts)&&e.retry.maxAttempts>0)),path+'.retry','maxAttempts must be positive integer or null');
    check(e.completion?.correctAnswers===1,path+'.completion','v1 supports one correct submission');
    if(e.type==='note-selection') {
      const i=e.interaction;
      check(record(i)&&['piano','fretboard'].includes(i.instrument)&&['pitch-class-set','midi-sequence'].includes(i.mode)&&Number.isInteger(i.count)&&i.count>0&&i.count<=12,path+'.interaction','valid instrument, mode and count (1–12) required');
      check(notes(e.answer)&&e.answer.length===i?.count,path+'.answer','MIDI answer must match count');
      check(record(e.initial)&&Array.isArray(e.initial.notes)&&e.initial.notes.every(isMidi)&&e.initial.notes.length<=i?.count,path+'.initial','valid notes within count required');
      if (notes(e.answer)&&record(i)) {
        const reachable=n=>i.instrument==='piano'?(n>=60&&n<=84):(n>=40&&n<=76);
        check(i.mode!=='midi-sequence'||e.answer.every(reachable),path+'.answer','answer outside instrument range');
        if(i.mode==='pitch-class-set') check(unique(e.answer.map(pitchClass)),path+'.answer','pitch classes must be distinct');
      }
    } else if(e.type==='choice') {
      const options=e.interaction?.options;
      check(Array.isArray(options)&&options.length>=2&&options.length<=4&&options.every(o=>record(o)&&textValue(o.value)&&textValue(o.label))&&unique(options.map(o=>o.value)),path+'.interaction.options','2–4 unique labeled choices required');
      check(textValue(e.answer)&&Array.isArray(options)&&options.some(o=>o?.value===e.answer),path+'.answer','must reference a choice');
      check(record(e.initial)&&(e.initial.choice===null || (Array.isArray(options)&&options.some(o=>o?.value===e.initial.choice))),path+'.initial','choice must be null or a valid option');
      if(e.audio!==undefined)audio(e.audio,path+'.audio');
      if(e.referenceAudio!==undefined)audio(e.referenceAudio,path+'.referenceAudio');
    } else check(false,path+'.type',`unsupported exercise type ${e.type}`);
  }
  const blocks=Array.isArray(lesson.blocks)?lesson.blocks:[];
  check(blocks.length>0,'blocks','at least one block required');
  const ids=[];
  for(const [index,b] of blocks.entries()) {
    const path=`blocks[${index}]`;
    if(!record(b)){check(false,path,'expected object');continue;}
    check(textValue(b.id)&&!ids.includes(b.id),path+'.id','unique block ID required');ids.push(b.id);
    check(textValue(b.title),path+'.title','required string');
    const meta=typeof b.type==='string'&&Object.hasOwn(blockRegistry,b.type)?blockRegistry[b.type]:null;
    check(Boolean(meta),path+'.type',`unsupported block type ${b.type}`);
    check(b.optional===undefined||typeof b.optional==='boolean',path+'.optional','expected boolean');
    check(b.completion===meta?.completion,path+'.completion',`expected ${meta?.completion || 'supported rule'}`);
    if(!record(b.config)){check(false,path+'.config','expected object');continue;}
    const c=b.config;
    if(exerciseBlockTypes.includes(b.type)) {check(textValue(c.exerciseId)&&Object.hasOwn(exercises,c.exerciseId),path+'.config.exerciseId','invalid exercise reference');continue;}
    check(textValue(c.text),path+'.config.text','required string');
    check(c.details===undefined||textValue(c.details),path+'.config.details','expected nonempty string');
    if(b.type==='definition')check(textValue(c.term),path+'.config.term','required string');
    if(b.type==='feedback')check(['success','retry'].includes(c.tone),path+'.config.tone','success or retry required');
    if(b.type==='interactive-demonstration'){
      check(['piano','fretboard','interval','explainer'].includes(c.component),path+'.config.component','unsupported control');
      check(c.value===undefined||(Number.isInteger(c.value)&&c.value>=0&&c.value<=12),path+'.config.value','interval 0–12 required');
      if(c.component==='interval')check(Number.isInteger(c.rootMidi)&&c.rootMidi>=0&&c.rootMidi<=115,path+'.config.rootMidi','MIDI root 0–115 required');
      if(c.component==='explainer'){
        try{validateIntervalStructure(c.intervalStructure);}
        catch(error){check(false,path+'.config.intervalStructure',error.message);}
      }
    }
    if(b.type==='audio-example')audio(c,path+'.config');
    if(b.type==='comparison') {
      check(Array.isArray(c.examples)&&c.examples.length===2,path+'.config.examples','two examples required');
      if(Array.isArray(c.examples)) c.examples.forEach((e,i)=>{if(!record(e)){check(false,path+'.config.examples','expected object');return;}check(textValue(e.label)&&textValue(e.text),`${path}.config.examples[${i}]`,'label and text required');audio(e,`${path}.config.examples[${i}]`);});
    }
  }
  const required=lesson.completion?.requiredBlockIds;
  check(strings(required)&&required.length>0&&unique(required)&&required.every(id=>ids.includes(id)),'completion.requiredBlockIds','unique existing block IDs required');
  if(strings(required))for(const b of blocks)if(record(b)&&!b.optional)check(required.includes(b.id),'completion.requiredBlockIds',`nonoptional block ${b.id} must be required`);
  if(lesson.assessment!==undefined) {
    const a=lesson.assessment;
    check(record(a)&&strings(a.blockIds)&&a.blockIds.length>0&&unique(a.blockIds)&&a.blockIds.every(id=>blocks.some(b=>b?.id===id&&exerciseBlockTypes.includes(b.type))),'assessment.blockIds','unique exercise block references required');
    check(record(a)&&Number.isFinite(a.passPercent)&&a.passPercent>=0&&a.passPercent<=100,'assessment.passPercent','explicit threshold 0–100 required');
  }
  return errors;
}
