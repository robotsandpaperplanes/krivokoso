import { actionButton } from './kit-primitives.js';
import { kitText, kitNote, kitSpelling, kitChord, kitInterval, kitSemitones } from './kit-i18n.js';
import { NotaControl } from './kit-elements.js';
import { INTERVAL_NOTES, CHORD_NOTE_LABELS, matchesChord, rhythmHit, clamp } from './kit-model.js';

class NotaRhythmPad extends NotaControl {
  static observedAttributes=[...NotaControl.observedAttributes,'disabled','tempo'];
  constructor(){super();this.running=false;this.hits=new Map();this.timers=new Set();}
  get tempo(){return clamp(Number(this.getAttribute('tempo'))||90,40,200);}
  render(){this.innerHTML=`<div class="nk-rhythm-top"><span class="nk-engraved">PULSE / <b class="nk-tempo"></b> BPM</span><span class="nk-session-label">FREE PLAY</span></div>
    <div class="nk-count-lamps" aria-label="Four count-in beats">${[1,2,3,4].map(n=>`<span>${n}</span>`).join('')}</div>
    <button class="nk-rhythm-pad nk-hit" type="button" aria-labelledby="${this.uid}-tap"><span class="nk-pad-light" aria-hidden="true"></span><span class="nk-pad-mark" aria-hidden="true">◎</span><strong id="${this.uid}-tap">TAP</strong><small aria-hidden="true">CLICK · TOUCH · SPACE</small></button>
    <div class="nk-timing-meter" aria-hidden="true"><span>EARLY</span><div class="nk-timing-track"><i class="nk-timing-center"></i><i class="nk-timing-needle"></i></div><span>LATE</span></div>
    <div class="nk-rhythm-result" role="status">Your beat, your pace. Try a tap.</div>
    <div class="nk-beat-results" aria-label="Eight practice beats">${Array.from({length:8},(_,i)=>`<span aria-label="Beat ${i+1}, waiting">${i+1}</span>`).join('')}</div>
    <div class="nk-widget-actions">${actionButton({label:'▶ Start 8 beats',action:'start'})}${actionButton({label:'■ Stop',action:'stop',secondary:true,disabled:true})}</div>
    <p class="nk-widget-hint">Four clicks to count in. Then tap on each click.<br>Use the tempo selector above to change the pace.</p>`;}
  sync(){if(!this.controller)return;this.querySelector('.nk-tempo').textContent=this.tempo;this.querySelectorAll('button').forEach(b=>b.disabled=this.disabled);this.querySelector('[data-action=stop]').disabled=this.disabled||!this.running;if(this.disabled&&this.running)this.stop();}
  localize(){this.sync();this.refreshCopy();this.querySelector('.nk-rhythm-pad').setAttribute('aria-description',kitText('CLICK · TOUCH · SPACE'));this.querySelectorAll('.nk-beat-results span').forEach((el,i)=>el.setAttribute('aria-label',kitText('Beat {n}, {timing}',{n:i+1,timing:kitText({'on-time':'On time',early:'Early',late:'Late',missed:'missed'}[el.dataset.result]||'waiting')})));}
  later(fn,delay){const timer=setTimeout(()=>{this.timers.delete(timer);fn();},Math.max(0,delay));this.timers.add(timer);}
  bind(){
    const pad=this.querySelector('.nk-rhythm-pad');
    this.on(pad,'pointerdown',e=>{if(this.disabled||e.button!==0)return;e.preventDefault();pad.focus({preventScroll:true});pad.setPointerCapture(e.pointerId);pad.classList.add('is-held');this.hit();});
    ['pointerup','pointercancel','lostpointercapture'].forEach(type=>this.on(pad,type,()=>pad.classList.remove('is-held')));
    this.on(pad,'keydown',e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat&&!this.disabled){pad.classList.add('is-held');this.hit();}}});
    this.on(pad,'keyup',e=>{if([' ','Enter'].includes(e.key))pad.classList.remove('is-held');});
    this.on(pad,'blur',()=>pad.classList.remove('is-held'));
    this.on(pad,'click',e=>{if(e.detail===0&&!this.disabled)this.hit();});
    this.on(this.querySelector('[data-action=start]'),'click',()=>this.start());
    this.on(this.querySelector('[data-action=stop]'),'click',()=>this.stop());
    this.on(window,'blur',()=>this.stop(false));
    this.on(document,'visibilitychange',()=>{if(document.hidden)this.stop(false);});
  }
  start(){
    if(this.disabled)return;this.stop(false);this.clearFeedback();this.hits.clear();this.running=true;
    this.emit('audio-unlock',{});
    this.period=60000/this.tempo;this.origin=performance.now()+200;this.practiceStart=this.origin+this.period*4;this.nextBeat=0;
    this.say('[data-action=start]','↺ Restart');this.querySelector('[data-action=stop]').disabled=false;
    this.say('.nk-session-label','COUNT IN');this.say('.nk-rhythm-result','Listen to four clicks, then join in.');
    this.querySelectorAll('.nk-beat-results span').forEach((el,i)=>{el.textContent=i+1;el.dataset.result='';el.setAttribute('aria-label',kitText('Beat {n}, {timing}',{n:i+1,timing:kitText('waiting')}));});
    const schedule=()=>{
      const now=performance.now();
      while(this.nextBeat<12&&this.origin+this.nextBeat*this.period<now+100){
        const beat=this.nextBeat++,at=this.origin+beat*this.period;
        this.emit('rhythmbeat',{accent:beat%4===0,delay:Math.max(0,at-now)/1000});
        this.later(()=>{
          this.querySelectorAll('.nk-count-lamps span').forEach((el,i)=>el.classList.toggle('lit',i===beat%4));
          this.say('.nk-session-label',beat<4?'COUNT IN · {n} / 4':'YOUR TURN · {n} / 8',{n:beat<4?beat+1:beat-3});
          this.querySelector('.nk-rhythm-pad').classList.add('is-pulsing');
          this.later(()=>this.querySelector('.nk-rhythm-pad').classList.remove('is-pulsing'),110);
        },at-now);
      }
      if(now>this.practiceStart+7.5*this.period)this.finishRound();
    };
    schedule();this.scheduler=setInterval(schedule,25);
  }
  hit(){
    this.emit('padstrike',{});this.querySelector('.nk-rhythm-pad').classList.add('is-struck');
    clearTimeout(this.flash);this.flash=setTimeout(()=>this.querySelector('.nk-rhythm-pad')?.classList.remove('is-struck'),120);
    if(!this.running){this.say('.nk-rhythm-result','● Tap received · free play');return;}
    const result=rhythmHit(performance.now()-this.practiceStart,this.period);
    if(!result){this.say('.nk-rhythm-result',performance.now()<this.practiceStart?'Listen first — join after the count-in.':'Aim for the next click.');return;}
    if(this.hits.has(result.index)){this.say('.nk-rhythm-result','One tap per beat. Listen for the next click.');return;}
    this.hits.set(result.index,result);
    const timing=result.judgment==='on-time'?'On time':result.judgment==='early'?'Early':'Late';
    this.say('.nk-rhythm-result','{mark} {timing} · {ms} ms {side} the click',()=>({mark:result.judgment==='on-time'?'✓':'↺',timing:kitText(timing),ms:Math.round(Math.abs(result.delta)),side:kitText(result.delta<0?'before':'after')}));
    this.querySelector('.nk-timing-needle').style.setProperty('--nk-timing',`${50+clamp(result.delta/(this.period*.45),-1,1)*48}%`);
    const lamp=this.querySelectorAll('.nk-beat-results span')[result.index];lamp.dataset.result=result.judgment;lamp.textContent=result.judgment==='on-time'?'✓':result.judgment==='early'?'‹':'›';lamp.setAttribute('aria-label',kitText('Beat {n}, {timing}',{n:result.index+1,timing:kitText(timing)}));
  }
  finishRound(){
    const good=[...this.hits.values()].filter(hit=>hit.judgment==='on-time').length;
    this.querySelectorAll('.nk-beat-results span').forEach((el,i)=>{if(!this.hits.has(i)){el.dataset.result='missed';el.textContent='–';el.setAttribute('aria-label',kitText('Beat {n}, {timing}',{n:i+1,timing:kitText('missed')}));}});
    this.stop(false);this.say('.nk-session-label','ROUND COMPLETE');
    this.say('.nk-rhythm-result','{played} of 8 beats played · {good} on time',{played:this.hits.size,good});
    this.setFeedback(good>=6?'success':'retry',good>=6?'Steady pulse. Keep that feeling.':'Try again. Listen for the click and stay relaxed.');
  }
  stop(announce=true){
    clearInterval(this.scheduler);this.timers.forEach(clearTimeout);this.timers.clear();this.running=false;
    this.querySelectorAll('.lit,.is-pulsing,.is-held').forEach(el=>el.classList.remove('lit','is-pulsing','is-held'));
    const stop=this.querySelector('[data-action=stop]');if(stop)stop.disabled=true;
    const start=this.querySelector('[data-action=start]');if(start)this.say('[data-action=start]','▶ Start 8 beats');
    const label=this.querySelector('.nk-session-label');if(label)this.say('.nk-session-label','FREE PLAY');
    if(announce)this.say('.nk-rhythm-result','Stopped. Tap freely or start a new round.');
  }
  disconnectedCallback(){this.stop(false);clearTimeout(this.flash);super.disconnectedCallback();}
}

class NotaChordBuilder extends NotaControl {
  static observedAttributes=[...NotaControl.observedAttributes,'disabled'];
  constructor(){super();this.notes=new Set();this.quality='major';}
  render(){this.innerHTML=`<div class="nk-chord-task"><span class="nk-engraved">BUILD A CHORD</span><div class="nk-task-choices" role="group" aria-label="Chord exercise"><button class="nk-hit" data-quality="major" aria-pressed="true">C major</button><button class="nk-hit" data-quality="minor" aria-pressed="false">C minor</button></div></div>
    <p class="nk-chord-instruction">Choose three notes for C major.</p>
    <div class="nk-note-chips" role="group" aria-label="Choose chord notes">${CHORD_NOTE_LABELS.map((name,i)=>`<button type="button" class="nk-note-chip nk-hit" data-note="${60+i}" aria-pressed="false" aria-label="Add ${name} to chord"><span class="nk-chip-lamp" aria-hidden="true"></span><strong>${name}</strong></button>`).join('')}</div>
    <div class="nk-chord-sockets" aria-label="Selected notes">${[0,1,2].map(()=>'<span>—</span>').join('')}</div>
    <output class="nk-chord-name" aria-live="polite">Three notes. One new sound.</output>
    <div class="nk-widget-actions">${actionButton({label:'▶ Hear chord',action:'listen',disabled:true})}${actionButton({label:'✓ Check',action:'check',secondary:true,disabled:true})}<button class="nk-text-button nk-hit" data-action="clear" disabled>↺ Clear</button></div>
    <p class="nk-widget-hint">Tap a note to add it; tap again to remove it.<br><span class="nk-chord-hint">A major chord uses a root, a major third, and a fifth.</span></p>`;}
  sync(){if(!this.controller)return;this.querySelectorAll('button').forEach(b=>b.disabled=this.disabled);this.querySelector('[data-action=listen]').disabled=this.disabled||!this.notes.size;this.querySelector('[data-action=check]').disabled=this.disabled||this.notes.size!==3;this.querySelector('[data-action=clear]').disabled=this.disabled||!this.notes.size;}
  localize(){this.update();}
  update(){
    this.querySelectorAll('[data-quality]').forEach(el=>{el.textContent=kitChord([60,el.dataset.quality==='major'?64:63,67]);el.setAttribute('aria-pressed',String(el.dataset.quality===this.quality));});
    this.querySelector('.nk-chord-instruction').textContent=kitText('Choose three notes for {chord}.',{chord:kitChord([60,this.quality==='major'?64:63,67])});
    this.querySelector('.nk-chord-hint').textContent=kitText(this.quality==='major'?'A major chord uses a root, a major third, and a fifth.':'A minor chord uses a root, a minor third, and a fifth.');
    const sorted=[...this.notes].sort((a,b)=>a-b);
    this.querySelectorAll('[data-note]').forEach(el=>{const selected=this.notes.has(Number(el.dataset.note)),name=kitNote(Number(el.dataset.note),{octave:false,flat:true});el.querySelector('strong').textContent=name;el.setAttribute('aria-pressed',String(selected));el.setAttribute('aria-label',kitText(selected?'Remove {note} from chord':'Add {note} to chord',{note:name}));});
    this.querySelectorAll('.nk-chord-sockets span').forEach((el,i)=>{el.textContent=sorted[i]===undefined?'—':kitNote(sorted[i],{octave:false,flat:true});el.classList.toggle('filled',sorted[i]!==undefined);});
    this.querySelector('.nk-chord-name').value=kitChord(sorted)||(sorted.length===3?kitText('An unexpected combination'):kitText('{n} / 3 notes selected',{n:sorted.length}));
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
      this.setFeedback(correct?'success':'retry',()=>kitText(correct?'{chord} · {notes}. You built it!':'Try {notes}. Change one note, then listen again.',{chord:kitChord([60,this.quality==='major'?64:63,67]),notes:[60,this.quality==='major'?64:63,67].map(n=>kitNote(n,{octave:false,flat:true})).join(', ')}));
      this.emit('answer',{correct,exercise:'chord'});
    }
  });}
}

class NotaIntervalMeter extends NotaControl {
  static observedAttributes=[...NotaControl.observedAttributes,'value','disabled'];
  get value(){return Math.round(clamp(Number(this.getAttribute('value'))||0,0,12));}
  set value(value){this.setAttribute('value',Math.round(clamp(value,0,12)));}
  render(){this.innerHTML=`<div class="nk-interval-face"><button class="nk-note-plate nk-hit" data-action="root" aria-label="Play interval root C4"><small>ROOT</small><strong>C4</strong><span>▶ Listen</span></button>
    <div class="nk-interval-readout"><div class="nk-interval-arc" aria-hidden="true"><div class="nk-interval-pointer"></div><i></i></div><span class="nk-interval-distance"></span><output class="nk-interval-name"></output></div>
    <button class="nk-note-plate nk-hit" data-action="target"><small>SECOND NOTE</small><strong class="nk-interval-note"></strong><span>▶ Listen</span></button></div>
    <label class="nk-interval-slider-label"><span class="nk-engraved">DISTANCE IN SEMITONES</span><input class="nk-hit" type="range" min="0" max="12" step="1" aria-label="Interval in semitones"></label>
    <div class="nk-interval-ticks" aria-hidden="true">${Array.from({length:13},(_,i)=>`<span>${i}</span>`).join('')}</div>
    <div class="nk-interval-bottom"><div class="nk-widget-actions">${actionButton({label:'▶ One after another',action:'sequence'})}${actionButton({label:'♫ Together',action:'together',secondary:true})}</div><div class="nk-interval-challenge"><span>Try it: find a perfect fifth.</span><button class="nk-text-button nk-hit" data-action="check">✓ Check interval</button></div></div>`;}
  sync(){
    if(!this.controller)return;const value=this.value;
    this.style.setProperty('--nk-interval-angle',`${-70+value/12*140}deg`);
    this.querySelector('[data-action=root] strong').textContent=kitNote(60);
    this.querySelector('[data-action=root]').setAttribute('aria-label',kitText('Play interval root {note}',{note:kitNote(60)}));
    this.querySelector('.nk-interval-note').textContent=kitSpelling(INTERVAL_NOTES[value]);
    this.querySelector('.nk-interval-name').value=kitInterval(value);
    this.querySelector('.nk-interval-distance').textContent=kitSemitones(value).toLocaleUpperCase();
    const input=this.querySelector('input');input.value=value;input.setAttribute('aria-valuetext',kitText('{distance}, {name}',{distance:kitSemitones(value),name:kitInterval(value)}));
    this.querySelector('[data-action=target]').setAttribute('aria-label',kitText('Play interval second note {note}',{note:kitSpelling(INTERVAL_NOTES[value])}));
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
      if(action==='check'){const correct=this.value===7;this.setFeedback(correct?'success':'retry',()=>correct?kitText('Perfect fifth · {notes}, seven semitones.',{notes:`${kitNote(60,{octave:false})} → ${kitNote(67,{octave:false})}`}):kitText('Try again. A perfect fifth spans seven semitones.'));this.emit('answer',{correct,exercise:'interval'});}
    });
  }
}

for(const [name,element] of Object.entries({'nota-rhythm-pad':NotaRhythmPad,'nota-chord-builder':NotaChordBuilder,'nota-interval-meter':NotaIntervalMeter}))if(!customElements.get(name))customElements.define(name,element);
