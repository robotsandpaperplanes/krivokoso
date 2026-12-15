// Archival example of the fixed C-major workshop display.
import { actionButton } from './kit-primitives.js';
import { NotaControl } from './kit-elements.js';
import { INTERVAL_NOTES } from '@nota/core/music';

const LESSON_SENTENCES=[
  'A chord is a group of notes played together.',
  'Start with {C}: this is the root of your chord.',
  'Add {E}, four semitones above {C}, to make a major third.',
  'Add {G}, seven semitones above {C}, to make a perfect fifth.',
  'Play {C}, {E}, and {G} together: you have built {chord}.'
];
const DIGIT_SEGMENTS=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
function displayDigits(value){return String(value).padStart(2,'0').split('').map(digit=>`<span class="nk-seven-digit">${'abcdefg'.split('').map(segment=>`<i class="seg-${segment} ${DIGIT_SEGMENTS[Number(digit)]?.includes(segment)?'lit':''}"></i>`).join('')}</span>`).join('');}

class NotaLessonDisplay extends NotaControl {
  static observedAttributes=[...NotaControl.observedAttributes,'disabled','interval','mode'];
  constructor(){super();this.step=0;this.notes=[];}
  render(){
    const readoutFocus=this.hasAttribute('stable-readouts')?' data-scroll-readout tabindex="-1"':'';
    this.innerHTML=`<div class="nk-digital-screen">
    <div class="nk-screen-topline"><span><i class="nk-screen-power" aria-hidden="true"></i> LESSON 01 / BUILD A CHORD</span><span>NOTA / LEARNING UNIT</span></div>
    <div class="nk-screen-lesson"><div class="nk-screen-counter"><div class="nk-seven-display" aria-hidden="true"></div><span class="nk-screen-step"></span></div><p class="nk-lesson-sentence"><span class="nk-lesson-message" aria-live="polite"></span></p></div>
    <div class="nk-lesson-progress" role="group" aria-label="Lesson progress">${LESSON_SENTENCES.map(()=>'<span></span>').join('')}</div>
    <div class="nk-screen-readouts"><section class="nk-screen-interval" aria-label="Current interval"><div class="nk-screen-label">INTERVAL <span class="nk-interval-source">EXPLORING</span></div><div class="nk-screen-interval-body"><div class="nk-screen-distance nk-seven-display" aria-hidden="true"></div><div class="nk-screen-interval-copy"><strong class="nk-screen-interval-name"${readoutFocus}></strong><span class="nk-screen-interval-notes"${readoutFocus}></span></div></div><small>SEMITONES</small></section>
    <section class="nk-screen-chord" aria-label="Currently sounding chord"><div class="nk-screen-label">NOW PLAYING <span class="nk-voice-lamp">● IDLE</span></div><strong class="nk-screen-chord-name"${readoutFocus}>—</strong><div class="nk-screen-playing-notes"${readoutFocus}>Waiting for your notes</div></section></div>
    </div><div class="nk-screen-controls"><span class="nk-widget-hint">One sentence at a time. The readouts follow what you play.</span><div>${actionButton({label:'▶ Hear example',action:'example',secondary:true})}${actionButton({label:'← Previous',action:'previous',secondary:true})}${actionButton({label:'Next →',action:'next'})}</div></div>`;}
  sync(){
    if(!this.controller)return;
    this.querySelector('.nk-screen-counter .nk-seven-display').innerHTML=displayDigits(this.step+1);
    this.querySelector('.nk-screen-step').textContent=this.notaLocale.text('STEP {step} OF {total}',{step:this.step+1,total:LESSON_SENTENCES.length});
    if(this.getAttribute('mode')==='practice')this.updatePractice();
    else {
      this.querySelector('.nk-lesson-message').textContent=this.notaLocale.text(LESSON_SENTENCES[this.step],{C:this.notaLocale.note(60,{octave:false}),E:this.notaLocale.note(64,{octave:false}),G:this.notaLocale.note(67,{octave:false}),chord:this.notaLocale.chord([60,64,67])});
      this.reservePracticeMessages([]);
    }
    this.querySelectorAll('.nk-lesson-progress span').forEach((el,i)=>{el.classList.toggle('done',i<=this.step);el.classList.toggle('current',i===this.step);});
    this.querySelector('.nk-lesson-progress').setAttribute('aria-label',this.notaLocale.text('Step {step} of {total}',{step:this.step+1,total:LESSON_SENTENCES.length}));
    this.querySelector('[data-action=previous]').disabled=this.disabled||this.step===0;
    this.querySelector('[data-action=next]').disabled=this.disabled;this.querySelector('[data-action=example]').disabled=this.disabled;
    this.querySelector('[data-action=next]').textContent=this.notaLocale.text(this.step===LESSON_SENTENCES.length-1?'Start again ↺':'Next →');
    this.updateReadouts();
  }
  setPractice({count=0,message='',status='',reserveMessages=[]}={}){this.practiceState={count,message,status,reserveMessages};if(this.controller)this.updatePractice();}
  reservePracticeMessages(messages){
    const sentence=this.querySelector('.nk-lesson-sentence');
    const samples=[...sentence.querySelectorAll('.nk-lesson-message-sample')];
    if(samples.length===messages.length&&samples.every((sample,index)=>sample.textContent===messages[index]))return;
    samples.forEach(sample=>sample.remove());
    for(const message of messages){
      const sample=document.createElement('span');
      sample.className='nk-lesson-message-sample';
      sample.setAttribute('aria-hidden','true');
      sample.textContent=message;
      sentence.append(sample);
    }
  }
  updatePractice(){
    const {count=0,message='',status='',reserveMessages=[]}=this.practiceState||{};
    this.querySelector('.nk-screen-counter .nk-seven-display').innerHTML=displayDigits(count);
    this.querySelector('.nk-screen-step').textContent=`${count} / 3`;
    this.querySelector('.nk-screen-topline>span:first-child').textContent=this.notaLocale.text('YOUR TURN');
    this.querySelector('.nk-lesson-message').textContent=message;
    this.reservePracticeMessages(reserveMessages);
    this.querySelector('.nk-digital-screen').dataset.result=status;
  }
  updateReadouts(){
    const liveInterval=this.notes.length===2;
    const distance=liveInterval?this.notes[1]-this.notes[0]:Math.max(0,Math.min(12,Number(this.getAttribute('interval'))||0));
    this.querySelector('.nk-screen-distance').innerHTML=displayDigits(distance);
    this.querySelector('.nk-screen-interval-name').textContent=this.notaLocale.interval(distance);
    this.querySelector('.nk-screen-interval-notes').textContent=liveInterval?`${this.notaLocale.note(this.notes[0])} → ${this.notaLocale.note(this.notes[1])}`:`${this.notaLocale.note(60)} → ${this.notaLocale.spelling(INTERVAL_NOTES[distance])}`;
    this.querySelector('.nk-screen-interval').setAttribute('aria-label',this.notaLocale.text('Current interval: {distance}, {name}',{distance:this.notaLocale.semitones(distance),name:this.notaLocale.interval(distance)}));
    this.querySelector('.nk-interval-source').textContent=this.notaLocale.text(liveInterval?'LIVE':'EXPLORING');
    const chord=this.notaLocale.chord(this.notes),name=chord||(this.notes.length===1?this.notaLocale.note(this.notes[0]):this.notes.length?this.notaLocale.text('Notes: {n}',{n:this.notes.length}):'—');
    this.querySelector('.nk-screen-chord-name').textContent=name;
    this.querySelector('.nk-screen-playing-notes').textContent=this.notes.length?this.notes.map(n=>this.notaLocale.note(n)).join(' · '):this.notaLocale.text('Waiting for your notes');
    this.querySelector('.nk-voice-lamp').textContent=this.notaLocale.text(this.notes.length?'● SOUNDING':'● IDLE');
    this.querySelector('.nk-screen-chord').classList.toggle('is-sounding',this.notes.length>0);
    this.syncReadoutFocus();
  }
  setNotes(notes){this.notes=[...new Set(notes)].sort((a,b)=>a-b);if(this.controller)this.updateReadouts();}
  syncReadoutFocus(){
    if(!this.scrollableReadouts)return;
    cancelAnimationFrame(this.readoutFrame);
    this.readoutFrame=requestAnimationFrame(()=>{
      for(const readout of this.scrollableReadouts){
        const overflow=readout.scrollWidth>readout.clientWidth||readout.scrollHeight>readout.clientHeight;
        readout.tabIndex=overflow?0:-1;
      }
    });
  }
  bind(){
    if(this.hasAttribute('stable-readouts')){
      this.scrollableReadouts=this.querySelectorAll('[data-scroll-readout]');
      this.readoutResizeObserver=new ResizeObserver(()=>this.syncReadoutFocus());
      for(const readout of this.scrollableReadouts)this.readoutResizeObserver.observe(readout);
    }
    this.on(this,'click',e=>{const button=e.target.closest('button');if(!button||button.disabled||this.disabled)return;if(button.dataset.action==='example'){this.emit('audition',{notes:[[60,64,67],[60],[60,64],[60,67],[60,64,67]][this.step],pattern:'together',duration:1600});return;}if(button.dataset.action==='previous')this.step=Math.max(0,this.step-1);if(button.dataset.action==='next')this.step=(this.step+1)%LESSON_SENTENCES.length;this.sync();this.emit('lessonstep',{step:this.step});});
  }
  disconnectedCallback(){
    cancelAnimationFrame(this.readoutFrame);
    this.readoutResizeObserver?.disconnect();
    this.scrollableReadouts=null;
    super.disconnectedCallback();
  }
}
if(!customElements.get('nota-lesson-display'))customElements.define('nota-lesson-display',NotaLessonDisplay);
