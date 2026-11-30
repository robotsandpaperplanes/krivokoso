import './account-startup.js';
import './kit-elements.js';
import { pilotCatalog } from './pilot-content.js';
import { validateLesson } from './lesson-schema.js';
import { LessonSession } from './lesson-session.js';
import { LessonRenderer } from './lesson-renderer.js';
import { PilotProgress } from './pilot-progress.js';
import { node, kitButton } from './learning-blocks.js';

const root=document.querySelector('#pilot-main');
if(root){
  const byId=id=>root.querySelector(`#${id}`);
  const lessons=pilotCatalog.lessons;
  const lessonById=new Map(lessons.map(lesson=>[lesson.id,lesson]));
  const requestedLessonId=new URLSearchParams(location.search).get('lesson');
  const hasLessonLink=lessonById.has(requestedLessonId);
  const lessonHost=byId('pilot-lesson'),lessonList=byId('pilot-lessons'),feedbackHost=byId('pilot-feedback'),finalHost=byId('pilot-final');
  const status=byId('pilot-status');
  let progress,renderer,activeId,feedbackRenderedFor=null,finalRendered=false;

  function replacePilotLessonLink(id){
    if(!hasLessonLink)return;
    const url=new URL(location.href);
    if(id)url.searchParams.set('lesson',id);
    else url.searchParams.delete('lesson');
    if(url.href!==location.href)history.replaceState(history.state,'',url);
  }
  function input(labelText,name,{kind='text',options,placeholder}={}){
    const label=node('label',labelText),field=kind==='textarea'?node('textarea'):kind==='select'?node('select'):node('input');
    field.name=name;if(kind==='select'){
      field.append(node('option','Choose an answer'));
      field.firstChild.value='';
      for(const [value,title] of options){const option=node('option',title);option.value=value;field.append(option);}
    }else if(kind!=='textarea')field.type=kind;
    if(placeholder)field.placeholder=placeholder;
    label.append(field);return label;
  }
  function formValue(form,names){return Object.fromEntries(names.map(name=>[name,form.elements.namedItem(name)?.value?.trim()??'']));}
  function fillForm(form,data){if(!data)return;for(const [name,value] of Object.entries(data)){const field=form.elements.namedItem(name);if(field&&typeof value==='string')field.value=value;}}
  function completeCount(){return lessons.filter(lesson=>progress.state.lessons[lesson.id]?.completedAt).length;}
  function nextLessonId(){
    const last=progress.state.lastLessonId,unfinished=lessons.find(lesson=>!progress.state.lessons[lesson.id]?.completedAt)?.id;
    return last&&lessonById.has(last)&&!progress.state.lessons[last]?.completedAt?last:unfinished??last??lessons[0].id;
  }
  function refresh(){
    const count=completeCount();
    byId('pilot-progress').textContent=count===lessons.length?`Course complete · ${count} of ${lessons.length} lessons`:`${count} of ${lessons.length} lessons complete`;
    const main=byId('pilot-main-action');main.replaceChildren(kitButton(count===lessons.length?'Review course':progress.state.lastLessonId?'Continue learning':'Start course',()=>openLesson(nextLessonId()),'amber'));
    for(const lesson of lessons){
      const record=progress.state.lessons[lesson.id],card=lessonList.querySelector(`[data-lesson-id="${lesson.id}"]`);
      if(!card)continue;
      card.dataset.current=String(activeId===lesson.id);
      const steps=record?.snapshot?.completedBlockIds?.length??0;
      card.querySelector('.pilot-lesson-state').textContent=record?.completedAt?'Completed · Available to revisit':steps?`${steps} of ${lesson.blocks.length} steps complete`:'Ready to begin';
      const action=card.querySelector('nota-button');action.setAttribute('label',record?.completedAt?'Review lesson':record?'Continue lesson':'Start lesson');
      const native=action.querySelector('button');if(native){if(activeId===lesson.id)native.setAttribute('aria-current','step');else native.removeAttribute('aria-current');}
    }
    if(count===lessons.length){if(!finalRendered)renderFinal();}
    else{finalHost.hidden=true;finalRendered=false;}
  }
  function renderFeedback(id){
    if(feedbackRenderedFor===id)return;
    feedbackRenderedFor=id;
    feedbackHost.replaceChildren();const record=progress.state.lessons[id];
    feedbackHost.hidden=!record?.completedAt;if(feedbackHost.hidden)return;
    feedbackHost.append(node('h2','A quick check-in'),node('p','Optional. Your answers help us improve this pilot. Please leave out names and contact details.'));
    const form=node('form');form.append(
      input('How difficult was this lesson?','difficulty',{kind:'select',options:[['1','1 · Very easy'],['2','2'],['3','3'],['4','4'],['5','5 · Very hard']]}),
      input('What was confusing?','confusing',{kind:'textarea',placeholder:'A sentence, or “nothing”'}),
      input('Would you continue?','continue',{kind:'select',options:[['yes','Yes'],['maybe','Maybe'],['no','No']]})
    );
    fillForm(form,progress.state.feedback[id]);
    const actions=node('div',undefined,'pilot-form-actions'),save=node('button','Save feedback'),skip=node('button','Skip for now'),message=node('p',undefined,'pilot-form-status');
    save.type='submit';skip.type='button';
    skip.addEventListener('click',()=>{feedbackHost.hidden=true;status.textContent='Feedback skipped. You can revisit this lesson later.';});
    actions.append(save,skip);form.append(actions,message);
    form.addEventListener('submit',event=>{event.preventDefault();progress.saveFeedback(id,formValue(form,['difficulty','confusing','continue']));message.textContent='Feedback saved on this device.';});
    feedbackHost.append(form);
  }
  function renderFinal(){
    finalRendered=true;
    finalHost.hidden=false;finalHost.replaceChildren(node('h2','Course complete'),node('p','You finished all ten lessons. These final questions are optional and can be updated later.'));
    const form=node('form');form.append(
      input('Which idea can you now explain to someone else?','explain',{kind:'textarea'}),
      input('How useful was hearing examples compared with seeing keys?','hearingRating',{kind:'select',options:[['1','1 · Not useful'],['2','2'],['3','3'],['4','4'],['5','5 · Very useful']]}),
      input('Why did you choose that rating?','hearingWhy',{kind:'textarea'}),
      input('Which lesson or exercise was hardest, and why?','hardest',{kind:'textarea'}),
      input('Did the gaps between sessions help you remember, make return harder, or neither?','gaps',{kind:'select',options:[['helped','Helped me remember'],['harder','Made return harder'],['neither','Neither'],['no-gaps','I did not take gaps']]}),
      input('How confident are you building a major and a minor triad on a new root?','confidence',{kind:'select',options:[['1','1 · Not confident'],['2','2'],['3','3'],['4','4'],['5','5 · Very confident']]}),
      input('Would you continue with another short course?','another',{kind:'select',options:[['yes','Yes'],['maybe','Maybe'],['no','No']]}),
      input('Why?','anotherWhy',{kind:'textarea'})
    );
    fillForm(form,progress.state.questionnaire);
    const save=node('button','Save questionnaire'),message=node('p',undefined,'pilot-form-status');save.type='submit';form.append(save,message);
    form.addEventListener('submit',event=>{event.preventDefault();progress.saveQuestionnaire(formValue(form,['explain','hearingRating','hearingWhy','hardest','gaps','confidence','another','anotherWhy']));message.textContent='Questionnaire saved on this device. You can export your pilot data above.';});
    finalHost.append(form);
  }
  function openLesson(id){
    const lesson=lessonById.get(id);if(!lesson)return;
    replacePilotLessonLink(id);
    const muted=renderer?.audio.muted??false;
    renderer?.destroy();progress.endSession();activeId=id;feedbackRenderedFor=null;progress.startSession(id);status.textContent='';
    const port={reportProgress:snapshot=>{if(session)progress.saveLesson(id,session.exportState(),snapshot);refresh();if(snapshot.complete)renderFeedback(id);}};
    let session;
    const saved=progress.getLessonState(id);
    try{session=saved?LessonSession.restore(lesson,saved,port,{knownLessonIds:lessons.map(item=>item.id)}):new LessonSession(lesson,port,{knownLessonIds:lessons.map(item=>item.id)});}
    catch{session=new LessonSession(lesson,port,{knownLessonIds:lessons.map(item=>item.id)});status.textContent='A saved lesson step could not be restored, so this lesson starts again. Earlier pilot results remain saved.';}
    renderer=new LessonRenderer(lessonHost,lesson,{session,learner:true,muted,knownLessonIds:lessons.map(item=>item.id),
      onRestart:()=>{session=new LessonSession(lesson,port,{knownLessonIds:lessons.map(item=>item.id)});status.textContent='Lesson restarted. Your earlier first attempts remain in your pilot record.';return session;},
      onFinish:()=>{renderFeedback(id);refresh();feedbackHost.querySelector('h2')?.scrollIntoView({block:'start',behavior:'smooth'});}
    });
    feedbackHost.hidden=!session.snapshot().complete;if(!feedbackHost.hidden)renderFeedback(id);
    refresh();lessonHost.querySelector('h2')?.focus();
  }
  function exportData(){
    const json=JSON.stringify(progress.exportData(),null,2),url=URL.createObjectURL(new Blob([json],{type:'application/json'}));
    const link=node('a');link.href=url;link.download='nota-pilot-data.json';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
    status.textContent='Pilot data downloaded as JSON.';
  }
  try{
    if(lessons.length!==10||new Set(lessons.map(lesson=>lesson.id)).size!==10)throw new Error('Pilot catalog must contain ten unique lessons.');
    for(const lesson of lessons){const errors=validateLesson(lesson,{knownLessonIds:lessons.map(item=>item.id)});if(errors.length)throw new Error(`${lesson.id}: ${errors.join('; ')}`);}
    progress=new PilotProgress(pilotCatalog);
    byId('pilot-description').textContent=pilotCatalog.description;
    for(const objective of pilotCatalog.objectives)byId('pilot-objective-list').append(node('li',objective));
    lessonList.append(node('h2','Lessons'));
    lessons.forEach((lesson,index)=>{
      const card=node('article',undefined,'pilot-lesson-card');card.dataset.lessonId=lesson.id;
      const state=node('p',undefined,'pilot-lesson-state');
      const action=kitButton('Start lesson',()=>openLesson(lesson.id),'dark');
      const suggested=pilotCatalog.advisorySchedule.find(item=>item.lessonIds.includes(lesson.id));
      card.append(node('h3',`${String(index+1).padStart(2,'0')} · ${lesson.title}`),node('p',lesson.description),suggested?node('p',`Suggested day ${suggested.day} · optional pace`):node('span',''),state,action);lessonList.append(card);
    });
    byId('pilot-export').addEventListener('click',exportData);
    byId('pilot-reset').addEventListener('click',()=>{
      if(!window.confirm('Reset all pilot course progress, first attempts, feedback, and questionnaire answers on this device? This cannot be undone.'))return;
      renderer?.destroy();renderer=undefined;progress.endSession();progress.reset();activeId=undefined;feedbackRenderedFor=null;finalRendered=false;
      replacePilotLessonLink(null);
      lessonHost.replaceChildren(node('div','Choose a lesson to begin.','pilot-empty'));feedbackHost.hidden=true;finalHost.hidden=true;status.textContent=progress.storageAvailable?'Pilot progress reset.':progress.loadWarning??'Progress could not be removed from browser storage.';refresh();
    });
    window.addEventListener('pagehide',()=>{renderer?.stop();progress.endSession();});
    if(progress.loadWarning)status.textContent=progress.loadWarning;
    if(!progress.storageAvailable)status.textContent='Browser storage is unavailable. Progress will last only while this page remains open.';
    const initialLessonId=hasLessonLink?requestedLessonId:progress.state.lastLessonId;
    if(lessonById.has(initialLessonId))openLesson(initialLessonId);
    else{lessonHost.append(node('div','Choose a lesson to begin. Your progress will be saved on this device.','pilot-empty'));refresh();}
  }catch(error){status.textContent=`The pilot course could not open. ${error.message}`;}
}
