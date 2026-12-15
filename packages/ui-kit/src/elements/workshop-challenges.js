// Archival examples of fixed challenges. Production grading belongs to @nota/core.
import { INTERVAL_NOTES, CHORD_NOTE_LABELS, matchesChord } from '@nota/core/music';
import { clamp } from './kit-model.js';
import { actionButton } from './kit-primitives.js';
import { NotaControl } from './kit-elements.js';

class NotaChordBuilder extends NotaControl {
  static observedAttributes=[...NotaControl.observedAttributes,'disabled'];
  constructor(){super();this.notes=new Set();this.quality='major';}
  render(){this.innerHTML=`<div class="nk-chord-task"><span class="nk-engraved">BUILD A CHORD</span><div class="nk-task-choices" role="group" aria-label="Chord exercise"><button class="nk-hit" data-quality="major" aria-pressed="true">C major</button><button class="nk-hit" data-quality="minor" aria-pressed="false">C minor</button></div></div>
    <p class="nk-chord-instruction">Choose three notes for C major.</p>
    <div class="nk-note-chips" role="group" aria-label="Choose chord notes">${CHORD_NOTE_LABELS.map((name,i)=>`<button type="button" class="nk-note-chip nk-hit" data-note="${60+i}" aria-pressed="false" aria-label="Add ${name} to chord"><span class="nk-chip-lamp" aria-hidden="true"></span><strong>${name}</strong></button>`).join('')}</div>
    <div class="nk-chord-sockets" role="group" aria-label="Selected notes">${[0,1,2].map(()=>'<span>—</span>').join('')}</div>
    <output class="nk-chord-name" aria-live="polite">Three notes. One new sound.</output>
    <div class="nk-widget-actions">${actionButton({label:'▶ Hear chord',action:'listen',disabled:true})}${actionButton({label:'✓ Check',action:'check',secondary:true,disabled:true})}<button class="nk-text-button nk-hit" data-action="clear" disabled>↺ Clear</button></div>
    <p class="nk-widget-hint">Tap a note to add it; tap again to remove it.<br><span class="nk-chord-hint">A major chord uses a root, a major third, and a fifth.</span></p>`;}
  sync(){if(!this.controller)return;this.querySelectorAll('button').forEach(b=>b.disabled=this.disabled);this.querySelector('[data-action=listen]').disabled=this.disabled||!this.notes.size;this.querySelector('[data-action=check]').disabled=this.disabled||this.notes.size!==3;this.querySelector('[data-action=clear]').disabled=this.disabled||!this.notes.size;}
  localize(){this.update();}
  update(){
    this.querySelectorAll('[data-quality]').forEach(el=>{el.textContent=this.notaLocale.chord([60,el.dataset.quality==='major'?64:63,67]);el.setAttribute('aria-pressed',String(el.dataset.quality===this.quality));});
    this.querySelector('.nk-chord-instruction').textContent=this.notaLocale.text('Choose three notes for {chord}.',{chord:this.notaLocale.chord([60,this.quality==='major'?64:63,67])});
    this.querySelector('.nk-chord-hint').textContent=this.notaLocale.text(this.quality==='major'?'A major chord uses a root, a major third, and a fifth.':'A minor chord uses a root, a minor third, and a fifth.');
    const sorted=[...this.notes].sort((a,b)=>a-b);
    this.querySelectorAll('[data-note]').forEach(el=>{const selected=this.notes.has(Number(el.dataset.note)),name=this.notaLocale.note(Number(el.dataset.note),{octave:false,flat:true});el.querySelector('strong').textContent=name;el.setAttribute('aria-pressed',String(selected));el.setAttribute('aria-label',this.notaLocale.text(selected?'Remove {note} from chord':'Add {note} to chord',{note:name}));});
    this.querySelectorAll('.nk-chord-sockets span').forEach((el,i)=>{el.textContent=sorted[i]===undefined?'—':this.notaLocale.note(sorted[i],{octave:false,flat:true});el.classList.toggle('filled',sorted[i]!==undefined);});
    this.querySelector('.nk-chord-name').value=this.notaLocale.chord(sorted)||(sorted.length===3?this.notaLocale.text('An unexpected combination'):this.notaLocale.text('{n} / 3 notes selected',{n:sorted.length}));
    this.sync();
  }
  bind(){this.on(this,'click',e=>{
    const button=e.target.closest('button');if(!button||this.disabled||button.disabled)return;
    if(button.dataset.quality){this.quality=button.dataset.quality;this.clearFeedback();this.update();return;}
    if(button.dataset.note){const note=Number(button.dataset.note);if(this.notes.has(note)){this.notes.delete(note);}else if(this.notes.size<3){this.notes.add(note);this.emit('audition',{notes:[note],pattern:'together'});}else{this.setFeedback('retry','Three notes at a time. Remove one to try another.');return;}this.clearFeedback();this.update();return;}
    if(button.dataset.action==='listen')this.emit('audition',{notes:[...this.notes],pattern:'together'});
    if(button.dataset.action==='clear'){this.notes.clear();this.clearFeedback();this.update();}
    if(button.dataset.action==='check'){
      const correct=matchesChord([...this.notes],this.quality);
      this.setFeedback(correct?'success':'retry',()=>this.notaLocale.text(correct?'{chord} · {notes}. You built it!':'Try {notes}. Change one note, then listen again.',{chord:this.notaLocale.chord([60,this.quality==='major'?64:63,67]),notes:[60,this.quality==='major'?64:63,67].map(n=>this.notaLocale.note(n,{octave:false,flat:true})).join(', ')}));
      this.emit('answer',{correct,exercise:'chord'});
    }
  });}
}

class NotaIntervalMeter extends NotaControl {
  static observedAttributes=[...NotaControl.observedAttributes,'value','disabled'];
  get value(){return Math.round(clamp(Number(this.getAttribute('value'))||0,0,12));}
  set value(value){this.setAttribute('value',Math.round(clamp(value,0,12)));}
  render(){this.innerHTML=`<div class="nk-interval-face"><button class="nk-note-plate nk-hit" data-action="root" aria-description="Play interval root C4"><small>ROOT</small><strong>C4</strong><span>▶ Listen</span></button>
    <div class="nk-interval-readout"><div class="nk-interval-arc" aria-hidden="true"><div class="nk-interval-pointer"></div><i></i></div><span class="nk-interval-distance"></span><output class="nk-interval-name"></output></div>
    <button class="nk-note-plate nk-hit" data-action="target"><small>SECOND NOTE</small><strong class="nk-interval-note"></strong><span>▶ Listen</span></button></div>
    <label class="nk-interval-slider-label"><span class="nk-engraved">DISTANCE IN SEMITONES</span><input class="nk-hit" type="range" min="0" max="12" step="1"></label>
    <div class="nk-interval-ticks" aria-hidden="true">${Array.from({length:13},(_,i)=>`<span>${i}</span>`).join('')}</div>
    <div class="nk-interval-bottom"><div class="nk-widget-actions">${actionButton({label:'▶ One after another',action:'sequence'})}${actionButton({label:'♫ Together',action:'together',secondary:true})}</div><div class="nk-interval-challenge"><span>Try it: find a perfect fifth.</span><button class="nk-text-button nk-hit" data-action="check">✓ Check interval</button></div></div>`;}
  sync(){
    if(!this.controller)return;const value=this.value;
    this.style.setProperty('--nk-interval-angle',`${-70+value/12*140}deg`);
    this.querySelector('[data-action=root] strong').textContent=this.notaLocale.note(60);
    this.querySelector('[data-action=root]').setAttribute('aria-description',this.notaLocale.text('Play interval root {note}',{note:this.notaLocale.note(60)}));
    this.querySelector('.nk-interval-note').textContent=this.notaLocale.spelling(INTERVAL_NOTES[value]);
    this.querySelector('.nk-interval-name').value=this.notaLocale.interval(value);
    this.querySelector('.nk-interval-distance').textContent=this.notaLocale.semitones(value).toLocaleUpperCase();
    const input=this.querySelector('input');input.value=value;input.setAttribute('aria-valuetext',this.notaLocale.text('{distance}, {name}',{distance:this.notaLocale.semitones(value),name:this.notaLocale.interval(value)}));
    this.querySelector('[data-action=target]').setAttribute('aria-description',this.notaLocale.text('Play interval second note {note}',{note:this.notaLocale.spelling(INTERVAL_NOTES[value])}));
    this.querySelectorAll('button,input').forEach(el=>el.disabled=this.disabled);
    this.querySelectorAll('.nk-interval-ticks span').forEach((el,i)=>el.classList.toggle('selected',i===value));
  }
  bind(){
    this.on(this.querySelector('input'),'input',e=>{this.value=Number(e.target.value);this.clearFeedback();this.emit('audition',{notes:[60+this.value],pattern:'together'});this.emit('input',{value:this.value});});
    this.on(this.querySelector('input'),'change',()=>this.emit('change',{value:this.value}));
    this.on(this,'click',e=>{
      const button=e.target.closest('button');if(!button||this.disabled)return;
      const action=button.dataset.action;
      if(action==='root')this.emit('audition',{notes:[60],pattern:'together'});
      if(action==='target')this.emit('audition',{notes:[60+this.value],pattern:'together'});
      if(['sequence','together'].includes(action))this.emit('audition',{notes:[60,60+this.value],pattern:action});
      if(action==='check'){const correct=this.value===7;this.setFeedback(correct?'success':'retry',()=>correct?this.notaLocale.text('Perfect fifth · {notes}, seven semitones.',{notes:`${this.notaLocale.note(60,{octave:false})} → ${this.notaLocale.note(67,{octave:false})}`}):this.notaLocale.text('Try again. A perfect fifth spans seven semitones.'));this.emit('answer',{correct,exercise:'interval'});}
    });
  }
}

for(const [name,element] of Object.entries({'nota-chord-builder':NotaChordBuilder,'nota-interval-meter':NotaIntervalMeter}))if(!customElements.get(name))customElements.define(name,element);
