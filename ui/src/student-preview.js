import './account-startup.js';
import './kit-elements.js';
import { studentCatalog } from './student-content.js';
import { StudentPreviewSession } from './student-session.js';
import { LessonRenderer } from './lesson-renderer.js';
import { node, kitButton } from './learning-blocks.js';

const studentRoot=document.querySelector('#student-preview');
if(studentRoot){
  const selection=studentRoot.querySelector('#student-lessons'),host=studentRoot.querySelector('#student-lesson'),status=studentRoot.querySelector('#student-status');
  let renderer,activeId;
  const cards=new Map();
  function refreshSelection(){
    for(const [id,card]of cards){
      const lesson=preview.lesson(id),availability=preview.availability(id),session=preview.sessions.get(id);
      const complete=preview.completed.has(id);
      const progress=session?.snapshot().completedBlockIds.length??0;
      card.copy.textContent=!availability.available?`First complete: ${availability.missing.map(prerequisite=>preview.lesson(prerequisite).title).join(', ')}.`:complete?'Completed · You can revisit or restart this lesson.':progress?`${progress} of ${lesson.blocks.length} steps complete.`:'Ready to begin.';
      card.button.disabled=!availability.available;
      card.button.setAttribute('label',`${activeId===id?'Current lesson':session?'Resume':'Start'}: ${lesson.title}`);
      const native=card.button.querySelector('button');
      if(native){native.setAttribute('aria-describedby',card.copy.id);if(activeId===id)native.setAttribute('aria-current','true');else native.removeAttribute('aria-current');}
    }
  }
  function openLesson(id){
    if(!preview.availability(id).available)return;
    const muted=renderer?.audio.muted??false;
    renderer?.destroy();activeId=id;status.textContent='';
    const session=preview.open(id);
    renderer=new LessonRenderer(host,preview.lesson(id),{
      session,knownLessonIds:preview.knownLessonIds,learner:true,muted,
      onRestart:lessonId=>{status.textContent='Lesson restarted. Completed lessons remain available during this visit.';return preview.restart(lessonId);},
      onFinish:()=>{status.textContent='Lesson complete. Choose another lesson, or restart to practise again.';selection.querySelector('h2').focus();},
    });
    refreshSelection();host.querySelector('h2')?.focus();
  }
  let preview;
  try {
    preview=new StudentPreviewSession(studentCatalog,{onProgress:refreshSelection});
    const heading=node('h2','Choose a lesson');heading.tabIndex=-1;selection.append(heading);
    for(const group of preview.catalog.groups){
      const section=node('section',undefined,'student-group');section.append(node('h3',group.title));
      for(const id of group.lessonIds){
        const lesson=preview.lesson(id),card=node('article',undefined,'student-lesson-card');
        const copy=node('p');copy.id=`student-status-${id}`;
        const button=kitButton(`Start: ${lesson.title}`,()=>openLesson(id),'dark');
        cards.set(id,{button,copy});card.append(node('h4',lesson.title),node('p',lesson.description),copy,button);section.append(card);
      }
      selection.append(section);
    }
    refreshSelection();host.append(node('h2','Ready when you are'),node('p','Choose an available lesson to begin. Your answers and progress stay here while you explore other lessons.'));
  }catch(error){status.textContent=`These lessons could not be opened. ${error.message}`;}
}
