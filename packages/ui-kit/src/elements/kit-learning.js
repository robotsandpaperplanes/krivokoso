import { actionButton } from './kit-primitives.js';
import { NotaControl } from './kit-elements.js';
import { rhythmHit } from '@nota/core/music';
import { clamp } from './kit-model.js';

class NotaRhythmPad extends NotaControl {
  static observedAttributes=[...NotaControl.observedAttributes,'disabled','tempo'];
  constructor(){super();this.running=false;this.hits=new Map();this.timers=new Set();}
  get tempo(){return clamp(Number(this.getAttribute('tempo'))||90,40,200);}
  render(){this.innerHTML=`<div class="nk-rhythm-top"><span class="nk-engraved">PULSE / <b class="nk-tempo"></b> BPM</span><span class="nk-session-label">FREE PLAY</span></div>
    <div class="nk-count-lamps" aria-label="Four count-in beats">${[1,2,3,4].map(n=>`<span>${n}</span>`).join('')}</div>
    <button class="nk-rhythm-pad nk-hit" type="button"><span class="nk-pad-light" aria-hidden="true"></span><span class="nk-pad-mark" aria-hidden="true">◎</span><strong>TAP</strong><small aria-hidden="true">CLICK · TOUCH · SPACE</small></button>
    <div class="nk-timing-meter" aria-hidden="true"><span>EARLY</span><div class="nk-timing-track"><i class="nk-timing-center"></i><i class="nk-timing-needle"></i></div><span>LATE</span></div>
    <div class="nk-rhythm-result" role="status">Your beat, your pace. Try a tap.</div>
    <div class="nk-beat-results" aria-label="Eight practice beats">${Array.from({length:8},(_,i)=>`<span aria-label="Beat ${i+1}, waiting">${i+1}</span>`).join('')}</div>
    <div class="nk-widget-actions">${actionButton({label:'▶ Start 8 beats',action:'start'})}${actionButton({label:'■ Stop',action:'stop',secondary:true,disabled:true})}</div>
    <p class="nk-widget-hint">Four clicks to count in. Then tap on each click.<br>Use the tempo selector above to change the pace.</p>`;}
  sync(){if(!this.controller)return;this.querySelector('.nk-tempo').textContent=this.running?this.roundTempo:this.tempo;this.querySelectorAll('button').forEach(b=>b.disabled=this.disabled);this.querySelector('[data-action=stop]').disabled=this.disabled||!this.running;if(this.disabled&&this.running)this.stop();}
  localize(){this.sync();this.refreshCopy();this.querySelector('.nk-rhythm-pad').setAttribute('aria-description',this.notaLocale.text('CLICK · TOUCH · SPACE'));this.querySelectorAll('.nk-beat-results span').forEach((el,i)=>el.setAttribute('aria-label',this.notaLocale.text('Beat {n}, {timing}',{n:i+1,timing:this.notaLocale.text({'on-time':'On time',early:'Early',late:'Late',missed:'missed'}[el.dataset.result]||'waiting')})));}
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
    this.roundTempo=this.tempo;this.querySelector('.nk-tempo').textContent=this.roundTempo;
    this.period=60000/this.roundTempo;this.origin=performance.now()+200;this.practiceStart=this.origin+this.period*4;this.nextBeat=0;
    this.say('[data-action=start]','↺ Restart');this.querySelector('[data-action=stop]').disabled=false;
    this.say('.nk-session-label','COUNT IN');this.say('.nk-rhythm-result','Listen to four clicks, then join in.');
    this.querySelectorAll('.nk-beat-results span').forEach((el,i)=>{el.textContent=i+1;el.dataset.result='';el.setAttribute('aria-label',this.notaLocale.text('Beat {n}, {timing}',{n:i+1,timing:this.notaLocale.text('waiting')}));});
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
    this.say('.nk-rhythm-result','{mark} {timing} · {ms} ms {side} the click',()=>({mark:result.judgment==='on-time'?'✓':'↺',timing:this.notaLocale.text(timing),ms:Math.round(Math.abs(result.delta)),side:this.notaLocale.text(result.delta<0?'before':'after')}));
    this.querySelector('.nk-timing-needle').style.setProperty('--nk-timing',`${50+clamp(result.delta/(this.period*.45),-1,1)*48}%`);
    const lamp=this.querySelectorAll('.nk-beat-results span')[result.index];lamp.dataset.result=result.judgment;lamp.textContent=result.judgment==='on-time'?'✓':result.judgment==='early'?'‹':'›';lamp.setAttribute('aria-label',this.notaLocale.text('Beat {n}, {timing}',{n:result.index+1,timing:this.notaLocale.text(timing)}));
  }
  finishRound(){
    const good=[...this.hits.values()].filter(hit=>hit.judgment==='on-time').length;
    this.querySelectorAll('.nk-beat-results span').forEach((el,i)=>{if(!this.hits.has(i)){el.dataset.result='missed';el.textContent='–';el.setAttribute('aria-label',this.notaLocale.text('Beat {n}, {timing}',{n:i+1,timing:this.notaLocale.text('missed')}));}});
    this.stop(false);this.say('.nk-session-label','ROUND COMPLETE');
    this.say('.nk-rhythm-result','{played} of 8 beats played · {good} on time',{played:this.hits.size,good});
    this.setFeedback(good>=6?'success':'retry',good>=6?'Steady pulse. Keep that feeling.':'Try again. Listen for the click and stay relaxed.');
  }
  stop(announce=true){
    clearInterval(this.scheduler);this.timers.forEach(clearTimeout);this.timers.clear();this.running=false;
    const tempo=this.querySelector('.nk-tempo');if(tempo)tempo.textContent=this.tempo;
    this.querySelectorAll('.lit,.is-pulsing,.is-held').forEach(el=>el.classList.remove('lit','is-pulsing','is-held'));
    const stop=this.querySelector('[data-action=stop]');if(stop)stop.disabled=true;
    const start=this.querySelector('[data-action=start]');if(start)this.say('[data-action=start]','▶ Start 8 beats');
    const label=this.querySelector('.nk-session-label');if(label)this.say('.nk-session-label','FREE PLAY');
    if(announce)this.say('.nk-rhythm-result','Stopped. Tap freely or start a new round.');
  }
  disconnectedCallback(){this.stop(false);clearTimeout(this.flash);super.disconnectedCallback();}
}

if (!customElements.get('nota-rhythm-pad')) customElements.define('nota-rhythm-pad', NotaRhythmPad);
