import './kit-elements.js';
import { KitAudio } from './kit-audio.js';
import { LessonSession } from './lesson-session.js';
import { renderLearningBlock, node, kitButton } from './learning-blocks.js';
import { KIT_PREFERENCE_KEY } from './kit-i18n.js';
import { getLearnerPreferences, setLearnerPreferences } from './learner-storage.js';
/** Generic presenter. Content is text/typed configuration, never HTML or code. */
export class LessonRenderer {
  /**
   * @param {HTMLElement} host
   * @param {import('./learning-contracts.js').LessonDefinition} lesson
   */
  constructor(host,lesson,{learningEngine={reportProgress(){}},knownLessonIds,session,learner=false,muted=false,persistAudioPreferences=false,onRestart,onFinish}={}) {
    if(session&&(session.lesson.id!==lesson.id||session.lesson.contentVersion!==lesson.contentVersion))throw new Error('Session does not match lesson content');
    this.host=host;this.learner=learner;this.onRestart=onRestart;this.onFinish=onFinish;this.knownLessonIds=knownLessonIds;
    this.persistAudioPreferences=persistAudioPreferences;
    this.session=session??new LessonSession(lesson,learningEngine,{knownLessonIds});this.audio=new KitAudio();this.audio.setMuted(muted);this.timers=new Set();this.lifecycle=new AbortController();
    const on=(target,event,fn)=>target.addEventListener(event,fn,{signal:this.lifecycle.signal});
    on(host,'noteon',event=>{event.stopPropagation();const {detail}=event;this.audio.startNote(detail.midi,detail.timbre,detail.voiceId);});
    on(host,'noteoff',event=>{event.stopPropagation();this.audio.endNote(event.detail.voiceId);});
    on(host,'explainstart',()=>{this.stopAudio();this.audio.ensure();});
    on(host,'explainframe',event=>{
      const {notes,duration}=event.detail;
      for(const note of notes??[])this.audio.note(note,'piano',duration);
    });
    on(host,'explainstop',()=>this.audio.stopPreviews());
    // Block controls mutate their local state during these events. Report after their
    // handlers finish so a course host can save hints, selections, and the cursor.
    for(const event of ['activate','change','input','noteon'])on(host,event,()=>queueMicrotask(()=>this.session.report()));
    on(window,'blur',()=>this.stop());on(window,'pagehide',()=>this.stop());on(document,'visibilitychange',()=>{if(document.hidden)this.stop();});
    if(persistAudioPreferences)on(window,'nota-learner-storage',event=>{if(event.detail.keys.includes(KIT_PREFERENCE_KEY))this.syncAudioPreferences();});
    this.render();this.session.report();
  }
  syncAudioPreferences(){
    const {muted,volume,tone,feedback}=getLearnerPreferences();
    if(this.audio.muted!==muted){if(muted)this.stop();this.audio.setMuted(muted);}
    this.audio.setLevel(volume);
    this.audio.setTone(tone);
    this.audio.feedback=feedback;
    this.muteToggle.checked=!muted;
  }
  stopAudio(){this.timers.forEach(clearTimeout);this.timers.clear();this.audio.stopAll();this.host.querySelectorAll('nota-piano,nota-fretboard').forEach(el=>el.allNotesOff());}
  stop(){this.host.querySelectorAll('nota-explainer').forEach(el=>el.stop());this.stopAudio();}
  play(c){
    this.stop();this.audio.ensure();
    c.notes.forEach((n,i)=>{const delay=c.pattern==='sequence'?i*c.durationMs:0;if(!delay)this.audio.note(n,'piano',c.durationMs);else{const timer=setTimeout(()=>{this.timers.delete(timer);this.audio.note(n,'piano',c.durationMs);},delay);this.timers.add(timer);}});
  }
  render(focus=false){
    this.stop();this.pageLifecycle?.abort();this.pageLifecycle=new AbortController();
    const s=this.session,lesson=s.lesson,b=lesson.blocks[s.index];
    const state=s.states.get(b.id)||{};s.states.set(b.id,state);
    this.host.replaceChildren();
    const heading=node('h2',lesson.title);heading.tabIndex=-1;
    const progress=node('p',undefined,'lesson-progress');progress.setAttribute('role','status');
    const current=node('p',`${this.learner?'Step':'Block'} ${s.index+1} of ${lesson.blocks.length}${b.optional?' · Optional':this.learner?'':' · Required'}`);
    const block=renderLearningBlock(b,{
      state,exercises:lesson.exercises,learner:this.learner,play:c=>this.play(c),
      complete:()=>{s.completeBlock(b.id);this.refresh();},
      attempt:attempt=>{s.recordAttempt(b.id,attempt);this.refresh();},
      onPreferences:fn=>window.addEventListener('nota-preferences',fn,{signal:this.pageLifecycle.signal}),
    });
    const actions=node('nav',undefined,'block-actions');actions.setAttribute('aria-label','Lesson navigation');
    const previous=kitButton('Previous',()=>{s.index--;this.render(true);},'dark');previous.disabled=s.index===0;
    const acknowledge=kitButton(this.learner?'Got it':'Mark as read',()=>{s.completeBlock(b.id);this.refresh();});
    acknowledge.hidden=b.completion!=='acknowledge';
    const next=kitButton(s.index===lesson.blocks.length-1?'Finish lesson':'Next',()=>{
      if(s.index<lesson.blocks.length-1){s.index++;this.render(true);}else{this.stop();s.report();this.refresh();this.onFinish?.(s.snapshot());}
    },'amber');
    actions.append(previous,acknowledge,next);
    const restart=kitButton(this.learner?'Restart lesson':'Restart preview',()=>{this.stop();this.session=this.onRestart?.(lesson.id)??new LessonSession(lesson,s.port,{knownLessonIds:this.knownLessonIds});this.render(true);this.session.report();},'dark');
    const mute=node('nota-toggle');mute.setAttribute('label','Sound');mute.checked=!this.audio.muted;
    mute.addEventListener('change',event=>{
      const muted=!event.detail.value;
      if(muted)this.stop();
      this.audio.setMuted(muted);
      if(this.persistAudioPreferences)setLearnerPreferences({muted});
    });
    this.host.append(heading,node('p',lesson.description),progress,current,block,actions,restart,mute);
    this.muteToggle=mute;
    if(this.persistAudioPreferences)this.syncAudioPreferences();
    this.refresh=()=>{
      const snapshot=s.snapshot(),done=s.completed.has(b.id),last=s.index===lesson.blocks.length-1;
      progress.textContent=`${snapshot.completedBlockIds.length} / ${lesson.blocks.length} ${this.learner?'steps':'blocks'} complete${snapshot.complete?' · Lesson complete':''}${snapshot.assessment?` · Assessment ${Math.round(snapshot.assessment.percent)}% (${snapshot.assessment.passed?'pass':'not passed'})`:''}`;
      acknowledge.disabled=done;
      next.disabled=last?!snapshot.complete:(!b.optional&&!done);
    };
    this.refresh();if(focus){heading.focus();s.report();}
  }
  destroy(){this.stop();this.lifecycle.abort();this.pageLifecycle?.abort();this.host.replaceChildren();this.audio.context?.close().catch(()=>{});}
}
