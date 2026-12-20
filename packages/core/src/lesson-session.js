import { validateLesson } from './lesson-schema.js';
const sessionRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const sessionInteger = value => Number.isInteger(value) && value >= 0;
const sessionSameIds = (values, valid) => Array.isArray(values) && Array.from(values).every(id => typeof id === 'string' && valid.has(id)) && new Set(values).size === values.length;

/** Local session only: no storage, unlock, cooldown or mastery policy. */
export class LessonSession {
  constructor(lesson, port={reportProgress(){}}, options={}) {
    const errors=validateLesson(lesson,options);if(errors.length)throw new Error(errors.join('\n'));
    this.lesson=structuredClone(lesson);this.port=port;this.index=0;this.completed=new Set();this.states=new Map();this.attempts=[];
  }
  completeBlock(id){if(!this.lesson.blocks.some(b=>b.id===id))throw new Error(`Unknown block ${id}`);this.completed.add(id);return this.report();}
  recordAttempt(blockId,attempt){
    const block=this.lesson.blocks.find(b=>b.id===blockId);
    if(!block||block.config.exerciseId!==attempt.exerciseId)throw new Error(`Invalid attempt reference ${blockId}/${attempt.exerciseId}`);
    this.attempts.push({...structuredClone(attempt),blockId});if(attempt.correct)this.completed.add(blockId);return this.report();}
  snapshot(){
    const a=this.lesson.assessment;
    let assessment=null;
    if(a){const correct=a.blockIds.filter(id=>this.completed.has(id)).length;const percent=correct/a.blockIds.length*100;assessment={correct,total:a.blockIds.length,percent,passed:percent>=a.passPercent};}
    return {lessonId:this.lesson.id,contentVersion:this.lesson.contentVersion,currentBlockIndex:this.index,currentBlockId:this.lesson.blocks[this.index].id,completedBlockIds:[...this.completed],complete:this.lesson.completion.requiredBlockIds.every(id=>this.completed.has(id)),assessment,attempts:structuredClone(this.attempts)};
  }
  /** JSON-compatible local state. The host decides when and where to persist it. */
  exportState(){
    return {stateVersion:1,lessonId:this.lesson.id,contentVersion:this.lesson.contentVersion,index:this.index,completedBlockIds:[...this.completed],states:[...this.states].map(([id,state])=>[id,structuredClone(state)]),attempts:structuredClone(this.attempts)};
  }
  /** Reject stale or malformed state rather than applying it to a different authored lesson. */
  static restore(lesson,savedState,port={reportProgress(){}},options={}){
    const session=new LessonSession(lesson,port,options);
    const s=savedState, blocks=new Map(lesson.blocks.map(block=>[block.id,block]));
    if(!sessionRecord(s)||s.stateVersion!==1||s.lessonId!==lesson.id||s.contentVersion!==lesson.contentVersion)throw new Error('Saved lesson state does not match this lesson');
    if(!sessionInteger(s.index)||s.index>=lesson.blocks.length||!sessionSameIds(s.completedBlockIds,new Set(blocks.keys()))||!Array.isArray(s.states)||!Array.isArray(s.attempts))throw new Error('Saved lesson state is invalid');
    const restoredStates=new Map();
    for(const entry of s.states){
      if(!Array.isArray(entry)||entry.length!==2||!blocks.has(entry[0])||restoredStates.has(entry[0])||!sessionRecord(entry[1]))throw new Error('Saved block state is invalid');
      const [id,state]=entry,block=blocks.get(id),clean={};
      if(state.exercise!==undefined){
        const e=lesson.exercises[block.config.exerciseId],x=state.exercise;
        if(!e||!sessionRecord(x)||!sessionInteger(x.attempts)||typeof x.correct!=='boolean'||!sessionInteger(x.hintsUsed)||x.hintsUsed>e.hints.length||typeof x.checked!=='boolean'||(e.retry.maxAttempts!==null&&x.attempts>e.retry.maxAttempts))throw new Error('Saved exercise state is invalid');
        if(e.type==='choice'){
          if(x.answer!==null&&!e.interaction.options.some(option=>option.value===x.answer))throw new Error('Saved choice is invalid');
        }else if(!Array.isArray(x.answer)||x.answer.length>e.interaction.count||!Array.from(x.answer).every(n=>Number.isInteger(n)&&n>=0&&n<=127))throw new Error('Saved note answer is invalid');
        clean.exercise={answer:Array.isArray(x.answer)?[...x.answer]:x.answer,attempts:x.attempts,correct:x.correct,hintsUsed:x.hintsUsed,checked:x.checked};
      }
      if(state.seen!==undefined){if(block.type!=='comparison'||!Array.isArray(state.seen)||!Array.from(state.seen).every(n=>n===0||n===1)||new Set(state.seen).size!==state.seen.length)throw new Error('Saved comparison state is invalid');clean.seen=[...state.seen];}
      if(state.value!==undefined){if(block.type!=='interactive-demonstration'||block.config.component!=='interval'||!sessionInteger(state.value)||state.value>12)throw new Error('Saved demonstration state is invalid');clean.value=state.value;}
      restoredStates.set(id,clean);
    }
    const restoredAttempts=[];
    for(const attempt of s.attempts){
      const block=blocks.get(attempt?.blockId),e=block&&lesson.exercises[block.config.exerciseId];
      if(!e||attempt.exerciseId!==e.id||!sessionInteger(attempt.attempt)||attempt.attempt<1||typeof attempt.correct!=='boolean'||!sessionInteger(attempt.hintsUsed)||attempt.hintsUsed>e.hints.length)throw new Error('Saved attempt is invalid');
      if(e.type==='choice'){
        if(attempt.answer!==null&&!e.interaction.options.some(option=>option.value===attempt.answer))throw new Error('Saved attempt answer is invalid');
      }else if(!Array.isArray(attempt.answer)||attempt.answer.length>e.interaction.count||!Array.from(attempt.answer).every(n=>Number.isInteger(n)&&n>=0&&n<=127))throw new Error('Saved attempt answer is invalid');
      restoredAttempts.push({blockId:attempt.blockId,exerciseId:e.id,attempt:attempt.attempt,correct:attempt.correct,answer:Array.isArray(attempt.answer)?[...attempt.answer]:attempt.answer,hintsUsed:attempt.hintsUsed});
    }
    session.index=s.index;session.completed=new Set(s.completedBlockIds);session.states=restoredStates;session.attempts=restoredAttempts;
    return session;
  }
  report(){const result=this.snapshot();this.port.reportProgress(structuredClone(result));return result;}
}
