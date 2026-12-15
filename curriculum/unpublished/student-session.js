import { validateLesson } from '../../packages/core/src/lesson-schema.js';
import { LessonSession } from '../../packages/core/src/lesson-session.js';

/** Validate this preview catalog without inferring any production course policy. */
export function validateStudentCatalog(catalog) {
  const errors=[];
  if(!catalog||catalog.catalogVersion!==1)return ['catalogVersion: expected 1'];
  if(!Array.isArray(catalog.lessons)||!catalog.lessons.length)return ['lessons: expected a nonempty array'];
  const ids=catalog.lessons.map(lesson=>lesson?.id);
  if(new Set(ids).size!==ids.length)errors.push('lessons: expected unique lesson IDs');
  catalog.lessons.forEach((lesson,index)=>errors.push(...validateLesson(lesson,{knownLessonIds:ids}).map(error=>`lessons[${index}].${error}`)));
  if(!Array.isArray(catalog.groups)||!catalog.groups.length)errors.push('groups: expected a nonempty array');
  else {
    const grouped=[];const groupIds=new Set();
    for(const group of catalog.groups){
      if(!group||typeof group.id!=='string'||!group.id||groupIds.has(group.id)||typeof group.title!=='string'||!group.title||!Array.isArray(group.lessonIds)||!group.lessonIds.length){errors.push('groups: expected unique IDs, titles and lesson IDs');continue;}
      groupIds.add(group.id);
      for(const id of group.lessonIds){if(!ids.includes(id)||grouped.includes(id))errors.push(`groups: invalid or duplicate lesson reference ${id}`);grouped.push(id);}
    }
    if(ids.some(id=>!grouped.includes(id)))errors.push('groups: every lesson must belong to a group');
  }
  if(errors.length)return errors;
  const byId=new Map(catalog.lessons.map(lesson=>[lesson.id,lesson]));
  const visiting=new Set(),visited=new Set();
  function visit(id){
    if(visiting.has(id)){errors.push(`prerequisites: cycle involving ${id}`);return;}
    if(visited.has(id))return;
    visiting.add(id);byId.get(id).prerequisites.forEach(visit);visiting.delete(id);visited.add(id);
  }
  ids.forEach(visit);return errors;
}

/** Temporary completion fixture: no storage, mastery, cooldowns or legacy progress. */
export class StudentPreviewSession {
  constructor(catalog,{onProgress=()=>{}}={}) {
    const errors=validateStudentCatalog(catalog);if(errors.length)throw new Error(errors.join('\n'));
    this.catalog=structuredClone(catalog);this.sessions=new Map();this.completed=new Set();this.onProgress=onProgress;
    this.knownLessonIds=this.catalog.lessons.map(lesson=>lesson.id);
  }
  lesson(id){const lesson=this.catalog.lessons.find(item=>item.id===id);if(!lesson)throw new Error(`Unknown lesson ${id}`);return lesson;}
  availability(id){
    const lesson=this.lesson(id);
    const missing=this.completed.has(id)?[]:lesson.prerequisites.filter(prerequisite=>!this.completed.has(prerequisite));
    return {available:missing.length===0,missing};
  }
  create(id){
    const session=new LessonSession(this.lesson(id),{reportProgress:snapshot=>{
      if(snapshot.complete)this.completed.add(id);
      this.onProgress(structuredClone(snapshot));
    }},{knownLessonIds:this.knownLessonIds});
    this.sessions.set(id,session);return session;
  }
  open(id){if(!this.availability(id).available)throw new Error(`Prerequisites incomplete for ${id}`);return this.sessions.get(id)??this.create(id);}
  restart(id){
    if(!this.availability(id).available)throw new Error(`Prerequisites incomplete for ${id}`);
    // Repeating a completed lesson retains this tab's completion credit.
    return this.create(id);
  }
}
