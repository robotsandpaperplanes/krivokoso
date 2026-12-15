import test from 'node:test';
import assert from 'node:assert/strict';
import { pilotCatalog } from '../../../curriculum/content/pilot.js';
import { validateLesson } from '../../core/src/lesson-schema.js';
import { LessonSession } from '../../core/src/lesson-session.js';
import { PilotProgress } from './pilot-course-fixture.js';
import { PILOT_PROGRESS_KEY, recoverPilot } from '../src/integrations/research.js';
import { createExerciseState, collectNote, submitAnswer, validateAnswer } from '../../core/src/exercise-engine.js';

function storage() {
  const values=new Map();
  return {getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)};
}
function task(lesson,blockId){const block=lesson.blocks.find(item=>item.id===blockId);return {block,exercise:lesson.exercises[block.config.exerciseId]};}
function savePort(store,lesson){let session;return {
  set(value){session=value;},
  reportProgress(snapshot){store.saveLesson(lesson.id,session.exportState(),snapshot);},
};}

test('pilot catalog has ten valid independent lessons and matched diagnostic/final task families',()=>{
  assert.equal(pilotCatalog.lessons.length,10);
  assert.equal(new Set(pilotCatalog.lessons.map(item=>item.id)).size,10);
  assert.equal(pilotCatalog.advisorySchedule.at(-1).day,12);
  const ids=pilotCatalog.lessons.map(item=>item.id);
  for(const lesson of pilotCatalog.lessons){
    assert.deepEqual(validateLesson(lesson,{knownLessonIds:ids}),[],lesson.id);
    assert.deepEqual(lesson.prerequisites,[],lesson.id);
    assert.equal(lesson.provenance.status,'approved');
  }
  const first=pilotCatalog.lessons[0],last=pilotCatalog.lessons.at(-1);
  for(const id of ['pitch','interval','triad','ear']){
    const a=task(first,id),b=task(last,id);
    assert.equal(a.exercise.type,b.exercise.type,id);
    assert.equal(a.exercise.interaction.mode,b.exercise.interaction.mode,id);
    assert.deepEqual(a.exercise.hints,[],`${id} first`);
    assert.deepEqual(b.exercise.hints,[],`${id} final`);
    assert.equal(a.block.type,'knowledge-check');
    assert.equal(b.block.type,'knowledge-check');
  }
  assert.deepEqual(task(first,'interval').exercise.answer,[60,64]);
  assert.deepEqual(task(last,'interval').exercise.answer,[65,69]);
  assert.deepEqual(task(first,'triad').exercise.answer,[60,64,67]);
  assert.deepEqual(task(last,'triad').exercise.answer,[65,69,72]);
  assert.equal(task(first,'ear').exercise.answer,'b');
  assert.equal(task(last,'ear').exercise.answer,'a');
});

test('pilot exercises distinguish exact intervals, inversion-safe chords and audio choice order',()=>{
  const first=pilotCatalog.lessons[0],last=pilotCatalog.lessons.at(-1);
  assert.equal(validateAnswer(task(first,'interval').exercise,[64,60]),false);
  assert.equal(validateAnswer(task(first,'interval').exercise,[72,76]),false);
  assert.equal(validateAnswer(task(first,'triad').exercise,[79,72,76]),true);
  assert.equal(validateAnswer(task(first,'triad').exercise,[60,63,67]),false);
  assert.equal(validateAnswer(task(last,'triad').exercise,[77,81,84]),true);
  assert.equal(validateAnswer(task(last,'triad').exercise,[65,68,72]),false);
  const clips=first.blocks.find(block=>block.id==='clips').config.examples;
  assert.deepEqual(clips.map(clip=>clip.notes),[[60,64,67],[60,63,67]]);
  const finalClips=last.blocks.find(block=>block.id==='clips').config.examples;
  assert.deepEqual(finalClips.map(clip=>clip.notes),[[65,68,72],[65,69,72]]);
});

test('first submissions survive retries, restart, reload and export; hints and timestamps persist',()=>{
  const memory=storage(),lesson=pilotCatalog.lessons[1],store=new PilotProgress(pilotCatalog,memory);
  const {block,exercise}=task(lesson,'find-d');
  const port=savePort(store,lesson),session=new LessonSession(lesson,port,{knownLessonIds:pilotCatalog.lessons.map(item=>item.id)});port.set(session);
  store.startSession(lesson.id);
  session.index=lesson.blocks.indexOf(block);
  const state=createExerciseState(exercise);state.hintsUsed=1;session.states.set(block.id,{exercise:state});
  collectNote(exercise,state,61);const wrong=submitAnswer(exercise,state);assert.equal(wrong.correct,false);session.recordAttempt(block.id,wrong);
  state.answer=[];for(const midi of exercise.answer)collectNote(exercise,state,midi);
  const correct=submitAnswer(exercise,state);assert.equal(correct.correct,true);session.recordAttempt(block.id,correct);
  store.endSession();
  const first=store.state.lessons[lesson.id].firstAttempts[block.id];
  assert.deepEqual(first.answer,[61]);assert.equal(first.correct,false);
  assert.equal(store.state.lessons[lesson.id].retryCounts[block.id],1);
  assert.equal(store.state.lessons[lesson.id].hintUsage[block.id],1);
  assert.equal(store.state.lessons[lesson.id].attemptHistory.length,2);
  assert.match(store.state.learningSessions[0].startedAt,/^\d{4}-\d\d-\d\dT/);
  assert.match(store.state.learningSessions[0].endedAt,/^\d{4}-\d\d-\d\dT/);
  const reload=new PilotProgress(pilotCatalog,memory);
  assert.equal(reload.state.lastLessonId,lesson.id);
  const restored=LessonSession.restore(lesson,reload.getLessonState(lesson.id));
  assert.equal(restored.index,session.index);
  assert.deepEqual(restored.states.get(block.id).exercise.answer,exercise.answer);
  assert.equal(restored.states.get(block.id).exercise.hintsUsed,1);
  assert.equal(restored.snapshot().attempts.length,2);
  const restartPort=savePort(reload,lesson),restart=new LessonSession(lesson,restartPort);restartPort.set(restart);
  restart.report();
  assert.deepEqual(reload.state.lessons[lesson.id].firstAttempts[block.id],first);
  assert.equal(reload.state.lessons[lesson.id].attemptHistory.length,2);
  const exported=reload.exportData();
  assert.deepEqual(exported.lessons[lesson.id].firstAttempts[block.id],first);
  assert.equal(exported.lessons[lesson.id].lastSessionAttempts,undefined);
  assert.equal(exported.exportVersion,1);
  assert.equal(typeof memory.getItem(PILOT_PROGRESS_KEY),'string');
});

test('resuming a lesson retains saved attempts and records only new submissions', () => {
  const memory = storage();
  const lesson = pilotCatalog.lessons[1];
  const { block, exercise } = task(lesson, 'find-d');
  const store = new PilotProgress(pilotCatalog, memory);
  const port = savePort(store, lesson);
  const session = new LessonSession(lesson, port);
  port.set(session);
  session.index = lesson.blocks.indexOf(block);
  const state = createExerciseState(exercise);
  session.states.set(block.id, { exercise: state });
  store.startSession(lesson.id);
  collectNote(exercise, state, 61);
  session.recordAttempt(block.id, submitAnswer(exercise, state));
  store.endSession();
  const original = store.state.lessons[lesson.id].firstAttempts[block.id];

  const reload = new PilotProgress(pilotCatalog, memory);
  reload.startSession(lesson.id);
  const resumePort = savePort(reload, lesson);
  const resumed = LessonSession.restore(lesson, reload.getLessonState(lesson.id), resumePort);
  resumePort.set(resumed);
  resumed.report();
  const record = reload.state.lessons[lesson.id];
  assert.equal(record.retryCounts[block.id], undefined);
  assert.deepEqual(record.attemptHistory, [original]);

  const resumedState = resumed.states.get(block.id).exercise;
  resumed.recordAttempt(block.id, submitAnswer(exercise, resumedState));
  collectNote(exercise, resumedState, 62);
  resumed.recordAttempt(block.id, submitAnswer(exercise, resumedState));
  assert.equal(record.retryCounts[block.id], 2);
  assert.deepEqual(record.firstAttempts[block.id], original);
  assert.deepEqual(record.attemptHistory.map(attempt => [attempt.attempt, attempt.answer, attempt.correct]), [
    [1, [61], false], [2, [61], false], [3, [62], true],
  ]);
});

test('course completion, feedback, questionnaire and manual reset persist without gating',()=>{
  const memory=storage(),store=new PilotProgress(pilotCatalog,memory);
  for(const lesson of pilotCatalog.lessons){
    const session=new LessonSession(lesson);
    for(const block of lesson.blocks)if(!block.optional)session.completeBlock(block.id);
    store.saveLesson(lesson.id,session.exportState(),session.snapshot());
  }
  assert.equal(Object.values(store.state.lessons).filter(record=>record.completedAt).length,10);
  assert.match(store.state.courseCompletedAt,/^\d{4}-\d\d-\d\dT/);
  store.saveFeedback(pilotCatalog.lessons[0].id,{difficulty:'3',confusing:'nothing',continue:'yes'});
  store.saveQuestionnaire({explain:'thirds',confidence:'4'});
  const reload=new PilotProgress(pilotCatalog,memory);
  assert.equal(reload.state.feedback[pilotCatalog.lessons[0].id].difficulty,'3');
  assert.equal(reload.state.questionnaire.confidence,'4');
  reload.reset();
  assert.equal(memory.getItem(PILOT_PROGRESS_KEY),null);
  assert.equal(reload.state.lastLessonId,null);
  assert.equal(reload.state.courseCompletedAt,null);
  assert.deepEqual(reload.state.lessons,{});
});

test('corrupt or stale saved lesson state is rejected instead of applied to changed content',()=>{
  const lesson=pilotCatalog.lessons[0],session=new LessonSession(lesson);
  const exported=session.exportState();
  assert.throws(()=>LessonSession.restore({...lesson,contentVersion:'2.0.0'},exported),/does not match/);
  assert.throws(()=>LessonSession.restore(lesson,{...exported,index:999}),/invalid/);
  const memory=storage();memory.setItem(PILOT_PROGRESS_KEY,'{"version":1,"catalogVersion":999}');
  const store=new PilotProgress(pilotCatalog,memory);
  assert.match(store.loadWarning,/could not be read/);
  assert.deepEqual(store.state.lessons,{});
});

test('read-only recovery matches original export, including interrupted sessions and optional feedback', () => {
  const memory = storage();
  const original = new PilotProgress(pilotCatalog, memory);
  const lesson = pilotCatalog.lessons[0];
  const session = new LessonSession(lesson);
  original.startSession(lesson.id);
  original.saveLesson(lesson.id, session.exportState(), session.snapshot());
  original.saveFeedback(lesson.id, { difficulty: '3', continue: 'maybe' });
  original.saveQuestionnaire({ confidence: '4', gaps: 'no-gaps' });
  const expected = new PilotProgress(pilotCatalog, memory).exportData();
  const before = memory.getItem(PILOT_PROGRESS_KEY);
  const result = recoverPilot({ getItem(key) {
    assert.equal(key, 'nota-pilot-course-v1');
    return memory.getItem(key);
  } });
  assert.equal(result.kind, 'export');
  const actual = JSON.parse(result.text);
  assert.match(actual.exportedAt, /^\d{4}-\d\d-\d\dT/);
  assert.deepEqual(actual, { ...expected, exportedAt: actual.exportedAt });
  assert.equal(memory.getItem(PILOT_PROGRESS_KEY), before);
});

test('missing, corrupt or incompatible study data never becomes an empty export', () => {
  assert.equal(recoverPilot(storage()), null);
  assert.throws(() => recoverPilot({ getItem() { throw new Error('blocked'); } }), /blocked/);
  for (const raw of ['{unreadable', 'null', '{"version":2}', '{"version":1,"catalogVersion":1,"lessons":{"x":null},"feedback":{},"learningSessions":[]}']) {
    assert.deepEqual(recoverPilot({ getItem: () => raw }), { kind: 'raw', text: raw });
  }
});
