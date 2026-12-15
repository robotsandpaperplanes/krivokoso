import test from 'node:test';
import assert from 'node:assert/strict';
import { validateLesson } from '../../packages/core/src/lesson-schema.js';
import { createExerciseState, collectNote, submitAnswer, canSubmit, validateAnswer } from '../../packages/core/src/exercise-engine.js';
import { LessonSession } from '../../packages/core/src/lesson-session.js';
const exercise={id:'notes',type:'note-selection',objective:'Build C major',instructions:'Choose C, E and G.',initial:{notes:[]},interaction:{instrument:'piano',mode:'pitch-class-set',count:3},answer:[60,64,67],hints:['Root, third, fifth.'],feedback:{correct:'C major.',incorrect:'Check the third.'},retry:{maxAttempts:2},completion:{correctAnswers:1}};
const lesson=()=>({schemaVersion:1,contentVersion:'1',id:'test',title:'Test',description:'Test lesson',track:null,chapter:null,objectives:['Build a chord'],estimatedDurationMinutes:null,prerequisites:[],provenance:{status:'template',sources:['test']},exercises:{notes:structuredClone(exercise)},blocks:[{id:'practice',type:'guided-practice',title:'Build',completion:'correct',config:{exerciseId:'notes'}},{id:'copy',type:'summary',title:'Summary',completion:'acknowledge',config:{text:'Root, third, fifth.'}},{id:'optional',type:'hint',title:'Hint',optional:true,completion:'acknowledge',config:{text:'Try again.'}}],completion:{requiredBlockIds:['practice','copy']},assessment:{blockIds:['practice'],passPercent:100}});
test('schema accepts practice-first, repeated blocks, optional content and rejects broken references',()=>{
  assert.deepEqual(validateLesson(lesson()),[]);
  const l=lesson();l.blocks.push({...l.blocks[1],id:'repeated',optional:true});assert.deepEqual(validateLesson(l),[]);
  l.blocks[0].config.exerciseId='missing';l.blocks[1].type='unknown';l.prerequisites=['unknown'];
  assert.match(validateLesson(l,{knownLessonIds:[]}).join('\n'),/unsupported block type/);
  assert.match(validateLesson(l).join('\n'),/invalid exercise reference/);
  assert.match(validateLesson(l,{knownLessonIds:[]}).join('\n'),/invalid reference unknown/);
});
test('malformed JSON values return diagnostics rather than throwing',()=>{
  for(const bad of [null,[],{}, {blocks:[null],exercises:{bad:null}}, {...lesson(),assessment:null}, {...lesson(),blocks:[{id:'x',type:'comparison',config:{text:'x',examples:[null]}}]}])assert.ok(validateLesson(bad).length);
});
test('pitch-class answer accepts octaves, rejects wrong thirds and handles retries',()=>{
  assert.equal(validateAnswer(exercise,[72,76,79]),true);assert.equal(validateAnswer(exercise,[60,63,67]),false);
  const s=createExerciseState(exercise);[60,63,67].forEach(n=>collectNote(exercise,s,n));assert.equal(submitAnswer(exercise,s).correct,false);
  s.answer=[];[60,64,67].forEach(n=>collectNote(exercise,s,n));assert.equal(submitAnswer(exercise,s).correct,true);assert.equal(canSubmit(exercise,s),false);assert.equal(submitAnswer(exercise,s),null);
});
test('sequence validation preserves order and absolute pitch; attempts cannot exceed limit',()=>{
  const e={...exercise,answer:[60,64],interaction:{instrument:'piano',mode:'midi-sequence',count:2}};
  assert.equal(validateAnswer(e,[64,60]),false);assert.equal(validateAnswer(e,[72,76]),false);assert.equal(validateAnswer(e,[60,64]),true);
  const s=createExerciseState(e);submitAnswer(e,s);submitAnswer(e,s);assert.equal(submitAnswer(e,s),null);
});
test('session reports isolated attempts, assessment and completion without optional block',()=>{
  const reports=[];const s=new LessonSession(lesson(),{reportProgress:r=>reports.push(r)});
  s.completeBlock('copy');assert.equal(s.snapshot().complete,false);
  s.recordAttempt('practice',{exerciseId:'notes',attempt:1,correct:false,answer:[60,63,67],hintsUsed:1});assert.equal(s.snapshot().assessment.passed,false);
  s.recordAttempt('practice',{exerciseId:'notes',attempt:2,correct:true,answer:[60,64,67],hintsUsed:1});
  assert.equal(s.snapshot().complete,true);assert.equal(s.snapshot().assessment.percent,100);assert.equal(reports.length,3);
  reports[2].attempts.length=0;assert.equal(s.snapshot().attempts.length,2);assert.throws(()=>s.completeBlock('missing'));assert.throws(()=>s.recordAttempt('missing',{exerciseId:'notes',correct:true}),/Invalid attempt reference/);
});

import { validationLessons, lessonTemplates, catalogLesson } from '../unpublished/lesson-content.js';
import { blockRegistry } from '../../packages/core/src/learning-block-registry.js';
test('every recovered composition, template and catalog configuration validates',()=>{
  for(const l of [...validationLessons,...lessonTemplates,...Object.keys(blockRegistry).map(catalogLesson)])assert.deepEqual(validateLesson(l),[],l.id);
});
test('choice answers, initial state, references and unreachable notes validate',()=>{
  const l=structuredClone(lessonTemplates[2]),e=l.exercises.identify;
  assert.equal(validateAnswer(e,'third'),true);assert.equal(validateAnswer(e,'fifth'),false);
  const s=createExerciseState(e);assert.equal(s.answer,null);assert.equal(submitAnswer(e,s).correct,false);
  e.answer='missing';assert.match(validateLesson(l).join('\n'),/must reference a choice/);
  const seq=structuredClone(validationLessons[1]);seq.exercises['interval-0'].answer=[10,12];assert.match(validateLesson(seq).join('\n'),/outside instrument range/);
});

test('schema rejects inconsistent completion, duplicate IDs and malformed choice options',()=>{
  const l=lesson();l.blocks[1].id=l.blocks[0].id;l.completion.requiredBlockIds=['missing'];l.blocks[0].completion='acknowledge';
  const errors=validateLesson(l).join('\n');assert.match(errors,/unique block ID/);assert.match(errors,/expected correct/);assert.match(errors,/unique existing block IDs/);
  const choice=structuredClone(lessonTemplates[2]);choice.exercises.identify.interaction.options={};choice.exercises.identify.initial.choice='third';assert.ok(validateLesson(choice).length);
});
test('session configuration and progress cannot mutate the authored source or sibling block state',()=>{
  const l=lesson(),s=new LessonSession(l);s.lesson.title='Session copy';assert.equal(l.title,'Test');
  const repeated={...l.blocks[0],id:'again',optional:true};l.blocks.push(repeated);assert.deepEqual(validateLesson(l),[]);
  const r=new LessonSession(l);r.states.set('practice',createExerciseState(exercise));r.states.set('again',createExerciseState(exercise));r.states.get('practice').answer.push(60);assert.deepEqual(r.states.get('again').answer,[]);
});

import { readFile } from 'node:fs/promises';
test('editable JSON snapshots match the source adapters and templates',async()=>{
  for(const l of [...validationLessons,...lessonTemplates]){
    const json=JSON.parse(await readFile(new URL(`../../docs/lesson-examples/${l.id}.json`,import.meta.url),'utf8'));
    assert.deepEqual(json,l,l.id);
  }
});
