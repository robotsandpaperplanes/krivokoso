import { createKitLocale, bindKitText } from './kit-i18n.js';
import { kitNoteName, fretMidi, KIT_NOTES, TUNING } from '@nota/core/music';
import { snapValue, dragValue, knobAngle, faderValue, pianoLayout, KIT_SHORTCUTS } from './kit-model.js';
import { escapeText } from './kit-primitives.js';
let sequence = 0;
const glyph = name => ({play:'▶',stop:'■',arrow:'→',reset:'↺',sound:'♪'})[name] || '';

const defaultLocale = createKitLocale();

export class NotaControl extends HTMLElement {
  static observedAttributes = ['feedback','feedback-message'];
  constructor() { super(); this.uid = `nk-${++sequence}`; }
  #locale = defaultLocale;
  get notaLocale() { return this.#locale; }
  set notaLocale(locale) {
    if (this.#locale === locale) return;
    this.#locale = locale ?? defaultLocale;
    if (this.isConnected && this.controller) this.applyLocale();
  }
  applyLocale() {
    this.dataset.notation = this.notaLocale.notation;
    this.updateTranslations(this.notaLocale.text);
    this.localize();
    this.syncFeedback();
  }
  connectedCallback() {
    this.controller?.abort();
    this.controller = new AbortController();
    this.render();
    this.updateTranslations = bindKitText(this);
    this.bind();
    this.applyLocale();
  }
  disconnectedCallback() { this.controller?.abort(); }
  on(target, event, handler, options = {}) { target.addEventListener(event, handler, {...options, signal:this.controller.signal}); }
  emit(type, detail) { this.dispatchEvent(new CustomEvent(type,{detail,bubbles:true,composed:true})); }
  attributeChangedCallback() { if(this.isConnected && this.controller) {this.sync();this.syncFeedback();} }
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(value) { this.toggleAttribute('disabled',Boolean(value)); }
  get label() { return this.notaLocale.text(this.getAttribute('label') || this.localName); }
  sync() {}
  localize() { this.sync(); }
  say(selector,source,values={}) {
    this.copy ||= new Map();
    const update=()=>{const node=this.querySelector(selector);if(node)node.textContent=this.notaLocale.text(source,typeof values==='function'?values():values);};
    this.copy.set(selector,update);update();
  }
  refreshCopy() { this.copy?.forEach(update=>update()); }
  setFeedback(state,message) {this.feedbackCopy=typeof message==='function'?message:null;this.setAttribute('feedback-message',typeof message==='function'?message():message);this.setAttribute('feedback',state);}
  clearFeedback() {this.feedbackCopy=null;this.removeAttribute('feedback');this.removeAttribute('feedback-message');}
  syncFeedback() {
    const state=this.getAttribute('feedback');
    let message=this.querySelector(':scope > .nk-feedback');
    const described=`${this.uid}-feedback`;
    if(!['success','retry'].includes(state)) {
      message?.remove();this.querySelectorAll(`[aria-describedby="${described}"]`).forEach(el=>el.removeAttribute('aria-describedby'));return;
    }
    if(!message){message=document.createElement('div');message.className='nk-feedback';message.id=described;message.setAttribute('role','status');this.append(message);}
    message.replaceChildren();
    const icon=document.createElement('span');icon.setAttribute('aria-hidden','true');icon.textContent=state==='success'?'✓':'↺';
    const copy=document.createElement('span');copy.textContent=this.notaLocale.text(this.feedbackCopy?this.feedbackCopy():this.getAttribute('feedback-message')||(state==='success'?'Correct':'Try again'));
    message.append(icon,copy);
    this.querySelectorAll('button,[role=slider],input').forEach(el=>el.setAttribute('aria-describedby',described));
  }
}

class NotaButton extends NotaControl {
  static observedAttributes = [...NotaControl.observedAttributes,'disabled','label','selected','toggle'];
  render() { this.innerHTML = `<button type="button" class="nk-button nk-hit"><span class="nk-button-icon" aria-hidden="true">${glyph(this.getAttribute('icon'))}</span><span class="nk-button-label"></span></button>`; }
  sync() { const b=this.querySelector('button'); if(!b)return; b.disabled=this.disabled; b.querySelector('.nk-button-label').textContent=this.label;if(this.hasAttribute('toggle'))b.setAttribute('aria-pressed',String(this.hasAttribute('selected')));else b.removeAttribute('aria-pressed'); }
  bind() { this.on(this,'click',()=>{if(this.disabled)return;if(this.hasAttribute('toggle'))this.toggleAttribute('selected');this.emit('activate',{value:this.getAttribute('value')||this.label,selected:this.hasAttribute('selected')});}); }
}

class NotaToggle extends NotaControl {
  static observedAttributes = [...NotaControl.observedAttributes,'checked','disabled','label'];
  get checked() { return this.hasAttribute('checked'); }
  set checked(value) { this.toggleAttribute('checked',Boolean(value)); }
  render() { this.innerHTML=`<button type="button" class="nk-switch nk-hit" role="switch"><span class="nk-switch-body" aria-hidden="true"><span class="nk-switch-arm"></span><span class="nk-switch-led"></span></span><span class="nk-switch-copy"><strong></strong><small></small></span></button>`; }
  sync() {const b=this.querySelector('button');if(!b)return;b.disabled=this.disabled;b.setAttribute('aria-checked',String(this.checked));b.setAttribute('aria-label',this.label);b.querySelector('strong').textContent=this.label;b.querySelector('small').textContent=this.notaLocale.text(this.checked?'ON':'OFF');}
  bind() {this.on(this,'click',()=>{if(this.disabled)return;this.checked=!this.checked;this.emit('input',{value:this.checked});this.emit('change',{value:this.checked});});}
}

class NotaSegments extends NotaControl {
  static observedAttributes = [...NotaControl.observedAttributes,'value','disabled','label'];
  get options() {try{return JSON.parse(this.getAttribute('options')||'[]').slice(0,4);}catch{return [];}}
  get value() {return this.getAttribute('value')??this.options[0]?.value;}
  set value(value) {this.setAttribute('value',value);}
  render() {this.innerHTML=`<div class="nk-segments" role="radiogroup" aria-label="${escapeText(this.label)}">${this.options.map(o=>`<button class="nk-segment nk-hit" type="button" role="radio" data-value="${escapeText(o.value)}"><span class="nk-segment-light" aria-hidden="true"></span><span class="nk-segment-text">${escapeText(o.label)}</span></button>`).join('')}</div>`;}
  sync() {
    this.querySelector('[role=radiogroup]')?.setAttribute('aria-label', this.label);
    const options = this.options;
    const value = this.value;
    this.querySelectorAll('button').forEach((button, index) => {
      const option = options.find(item => item.value === button.dataset.value);
      button.querySelector('.nk-segment-text').textContent = this.hasAttribute('note-labels') ? this.notaLocale.spelling(option.label) : this.notaLocale.text(option.label);
      const selected = button.dataset.value === value;
      button.setAttribute('aria-checked', String(selected));
      // An unanswered question still needs a keyboard entry point.
      button.tabIndex = selected || (value === '' && index === 0) ? 0 : -1;
      button.disabled = this.disabled;
    });
  }
  choose(button) {if(!button||this.disabled||button.dataset.value===this.value)return;this.value=button.dataset.value;this.emit('input',{value:this.value});this.emit('change',{value:this.value});}
  bind() {
    this.on(this,'click',e=>this.choose(e.target.closest('button')));
    this.on(this,'keydown',e=>{
      if(this.disabled)return;
      const buttons=[...this.querySelectorAll('button')];let index=buttons.indexOf(e.target);
      if(index<0)return;
      if(['ArrowRight','ArrowDown'].includes(e.key))index=(index+1)%buttons.length;
      else if(['ArrowLeft','ArrowUp'].includes(e.key))index=(index-1+buttons.length)%buttons.length;
      else if(e.key==='Home')index=0;else if(e.key==='End')index=buttons.length-1;else return;
      e.preventDefault();this.choose(buttons[index]);buttons[index].focus();
    });
  }
}

class NotaRange extends NotaControl {
  static observedAttributes = [...NotaControl.observedAttributes,'value','disabled','label'];
  get min() {return Number(this.getAttribute('min')??0);}
  get max() {return Number(this.getAttribute('max')??100);}
  get step() {return this.hasAttribute('positions')?(this.max-this.min)/(Number(this.getAttribute('positions'))-1):Number(this.getAttribute('step')??0.1);}
  get value() {return snapValue(this.getAttribute('value')??this.min,this.min,this.max,this.step);}
  set value(value) {this.setAttribute('value',snapValue(value,this.min,this.max,this.step));}
  get formattedValue() {return this.getAttribute('format')==='note'?this.notaLocale.note(Number(this.getAttribute('base-note')??48)+this.value):`${Number(this.value.toFixed(1))}${this.getAttribute('unit')??'%'}`;}
  setFromInput(value, source) {const previous=this.value;this.value=value;if(previous!==this.value){this.dirty=true;this.emit('input',{value:this.value,source});}}
  sync() {
    const control=this.querySelector('[role=slider]');if(!control)return;
    control.setAttribute('aria-valuemin',this.min);control.setAttribute('aria-valuemax',this.max);control.setAttribute('aria-valuenow',this.value);control.setAttribute('aria-valuetext',this.formattedValue);control.setAttribute('aria-label',this.label);control.setAttribute('aria-disabled',String(this.disabled));control.tabIndex=this.disabled?-1:0;
    const output=this.querySelector('.nk-value');
    if(output)output.textContent=this.formattedValue;
    const position=this.querySelector('.nk-position');
    if(position)position.textContent=this.hasAttribute('positions')?`${Math.round((this.value-this.min)/this.step)+1} / ${this.getAttribute('positions')}`:this.notaLocale.text('CONTINUOUS');
    this.style.setProperty('--nk-angle',`${knobAngle(this.value,this.min,this.max)}deg`);
    this.style.setProperty('--nk-fill',`${(this.value-this.min)/(this.max-this.min)*100}%`);
  }
  finish(event) {
    if(!this.drag||event&&event.pointerId!==this.drag.id)return;
    const target=this.querySelector('[role=slider]');const id=this.drag.id;this.drag=null;
    this.classList.remove('is-dragging');
    if(target.hasPointerCapture(id))target.releasePointerCapture(id);
    if(this.dirty)this.emit('change',{value:this.value,source:'pointer'});
    this.dirty=false;
  }
  attributeChangedCallback(name) {
    if(name==='disabled'&&this.disabled&&this.drag)this.finish();
    super.attributeChangedCallback();
  }
  bindRange(onDown,onMove) {
    const control=this.querySelector('[role=slider]');
    this.on(control,'pointerdown',e=>{
      if(this.disabled||e.button!==0||this.drag)return;e.preventDefault();
      control.focus({preventScroll:true});control.setPointerCapture(e.pointerId);
      this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,value:this.value};this.dirty=false;this.classList.add('is-dragging');onDown?.(e);
    });
    this.on(control,'pointermove',e=>{if(this.drag&&this.drag.id===e.pointerId)onMove(e);});
    ['pointerup','pointercancel','lostpointercapture'].forEach(name=>this.on(control,name,e=>this.finish(e)));
    this.on(control,'keydown',e=>{
      if(this.disabled)return;let value=this.value;
      const increment=this.hasAttribute('positions')?this.step:(e.shiftKey?this.step:Math.max(this.step,(this.max-this.min)/100));
      if(['ArrowUp','ArrowRight'].includes(e.key))value+=increment;
      else if(['ArrowDown','ArrowLeft'].includes(e.key))value-=increment;
      else if(e.key==='PageUp')value+=increment*5;
      else if(e.key==='PageDown')value-=increment*5;
      else if(e.key==='Home')value=this.min;else if(e.key==='End')value=this.max;else return;
      e.preventDefault();this.setFromInput(value,'keyboard');if(this.dirty)this.emit('change',{value:this.value,source:'keyboard'});this.dirty=false;
    });
    this.on(window,'blur',()=>this.finish());
  }
  disconnectedCallback() {this.finish();super.disconnectedCallback();}
}

class NotaKnob extends NotaRange {
  render() {
    const count=Number(this.getAttribute('positions')||21);
    const ticks=Array.from({length:count},(_,i)=>{const a=(-135+i/(count-1)*270)*Math.PI/180;return `<line x1="${82+Math.sin(a)*70}" y1="${82-Math.cos(a)*70}" x2="${82+Math.sin(a)*76}" y2="${82-Math.cos(a)*76}"/>`;}).join('');
    this.innerHTML=`<div class="nk-knob nk-hit" role="slider" aria-orientation="vertical"><svg class="nk-dial-ticks" viewBox="0 0 164 164" aria-hidden="true">${ticks}</svg><span class="nk-knob-well" aria-hidden="true"><span class="nk-knob-rim"></span><span class="nk-knob-face"><i></i></span></span><span class="nk-knob-label-min" aria-hidden="true">MIN</span><span class="nk-knob-label-max" aria-hidden="true">MAX</span></div><div class="nk-knob-output"><output class="nk-value"></output><small class="nk-position"></small></div>`;
  }
  bind() {this.bindRange(null,e=>this.setFromInput(dragValue(this.drag.value,e.clientX-this.drag.x,e.clientY-this.drag.y,this.min,this.max,e.shiftKey), 'pointer'));}
}

class NotaFader extends NotaRange {
  static observedAttributes = [...NotaRange.observedAttributes,'position-labels'];
  get isAccent() {return this.getAttribute('variant')==='accent';}
  get formattedValue() {
    if(!this.isAccent)return super.formattedValue;
    let labels;
    try {labels=JSON.parse(this.getAttribute('position-labels')||'[]');}catch {labels=[];}
    const label=labels?.[this.value];
    return typeof label==='string' ? `${this.value} · ${label}` : String(this.value);
  }
  render() {
    const scale=this.isAccent?[3,2,1,0]:[100,75,50,25,0];
    const output=this.isAccent?'':'<div class="nk-knob-output"><output class="nk-value"></output><small>OUTPUT LEVEL</small></div>';
    this.innerHTML=`<div class="nk-fader nk-hit" role="slider" aria-orientation="vertical"><span class="nk-fader-scale" aria-hidden="true">${scale.map(n=>`<i>${n}</i>`).join('')}</span><span class="nk-fader-slot" aria-hidden="true"><span class="nk-fader-fill"></span><span class="nk-fader-thumb"><i></i></span></span></div>${output}`;
  }
  bind() {const update=e=>{const r=this.querySelector('.nk-fader-slot').getBoundingClientRect();this.setFromInput(faderValue(e.clientY,r.top,r.height,this.min,this.max),'pointer');};this.bindRange(update,update);}
}

// F06 · Release the same physical key even when Shift changes its character.
// Code-less input can report the shifted forms of our punctuation shortcuts.
function keyboardToken(event) {
  const { code, key } = event;
  if (code && code !== 'Unidentified') return `key-${code}`;
  return 'key-logical-' + (key === ':' ? ';' : key === '"' ? "'" : key.toLowerCase());
}

class NotaInstrument extends NotaControl {
  clickSequence = 0;
  static observedAttributes=[...NotaControl.observedAttributes,'labels','disabled','hidden'];
  constructor(){super();this.active=new Map();this.highlightedPitches=new Set();this.highlightPitchClasses=false;}
  get labels(){return this.hasAttribute('labels');}
  set labels(v){this.toggleAttribute('labels',Boolean(v));}
  get timbre(){return this.localName==='nota-piano'?'piano':'guitar';}
  setHighlightedPitches(notes,{matchPitchClass=false}={}){
    const pitches=new Set(Array.from(notes,midi=>matchPitchClass?midi%12:midi));
    if(this.highlightPitchClasses===matchPitchClass&&pitches.size===this.highlightedPitches.size&&
      [...pitches].every(pitch=>this.highlightedPitches.has(pitch)))return;
    this.highlightPitchClasses=matchPitchClass;
    this.highlightedPitches=pitches;
    this.sync();
  }
  scrollRail(label){return `<div class="nk-scroll-control" hidden><span>←</span><input type="range" min="0" max="100" value="0" aria-label="${label} horizontal position"><span>→</span><small>SLIDE TO EXPLORE</small></div>`;}
  sync(){
    this.querySelectorAll('[data-midi]').forEach(b=>{
      b.disabled=this.disabled;const midi=Number(b.dataset.midi);
      const noteName=this.notaLocale.note(midi,{octave:false});
      b.querySelector('.nk-note-label').textContent=noteName;
      const shortcut=b.querySelector('.nk-key-shortcut')?.textContent;
      if(shortcut)b.setAttribute('aria-keyshortcuts',shortcut);
      const play=this.timbre==='piano'?this.notaLocale.text('Play {note}',{note:this.notaLocale.note(midi)}):this.notaLocale.text('Play {note}, string {string}, {fret}',{note:this.notaLocale.note(midi),string:Number(b.dataset.string)+1,fret:Number(b.dataset.fret)===0?this.notaLocale.text('open'):this.notaLocale.text('fret {n}',{n:b.dataset.fret})});
      const visible = [this.labels ? noteName : '', shortcut].filter(Boolean).join(' ');
      const label = visible ? `${visible} · ${play}` : play;
      const highlighted=this.highlightedPitches.has(this.highlightPitchClasses?midi%12:midi);
      b.toggleAttribute('data-nk-highlighted',highlighted);
      b.setAttribute('aria-label',highlighted?this.notaLocale.text('{note} · highlighted',{note:label}):label);
    });
    if(this.disabled||this.hidden)this.allNotesOff();
    this.syncScrollFocus();
  }
  syncScrollFocus(){
    const scroller=this.querySelector('.nk-instrument-scroll');
    if(!scroller)return;
    if(this.disabled&&scroller.scrollWidth-scroller.clientWidth>=2){
      scroller.tabIndex=0;
      scroller.setAttribute('role','region');
      scroller.setAttribute('aria-label',this.notaLocale.text(this.timbre==='piano'?'Piano keyboard':'Guitar fretboard'));
    }else{
      scroller.removeAttribute('tabindex');
      scroller.removeAttribute('role');
      scroller.removeAttribute('aria-label');
    }
  }
  noteStart(token,element,source){
    if(!element||this.disabled||this.hidden||this.active.get(token)?.element===element)return;
    this.noteStop(token);
    const midi=Number(element.dataset.midi),voiceId=`${this.uid}-${token}`;
    const note = { element, midi, voiceId };
    // F03 · A click-only action has no corresponding up event. Give each
    // activation its own short hold, cancellable like any other voice.
    if (source === 'click') note.timer = setTimeout(() => this.noteStop(token), 120);
    this.active.set(token, note);
    element.classList.add('is-playing');
    this.emit('noteon',{midi,voiceId,timbre:this.timbre,source});
  }
  noteStop(token) {
    const note = this.active.get(token);
    if (!note) return;
    this.active.delete(token);
    if (note.timer !== undefined) clearTimeout(note.timer);
    if (![...this.active.values()].some(n => n.element === note.element)) note.element.classList.remove('is-playing');
    this.emit('noteoff', { midi: note.midi, voiceId: note.voiceId });
  }
  allNotesOff(){for(const token of [...this.active.keys()])this.noteStop(token);}
  rove(button,focus=false){this.querySelectorAll('[data-midi]').forEach(el=>el.tabIndex=el===button?0:-1);if(focus)button.focus({preventScroll:true});}
  bind(){
    this.on(this,'pointerdown',e=>{const key=e.target.closest('[data-midi]');if(!key||this.disabled||e.button!==0)return;e.preventDefault();this.setPointerCapture(e.pointerId);this.rove(key,true);this.noteStart(`pointer-${e.pointerId}`,key,'pointer');});
    this.on(this,'pointermove',e=>{
      if(!this.hasPointerCapture(e.pointerId))return;
      const key=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-midi]');
      if(key&&this.contains(key))this.noteStart(`pointer-${e.pointerId}`,key,'pointer');else this.noteStop(`pointer-${e.pointerId}`);
    });
    ['pointerup','pointercancel','lostpointercapture'].forEach(name=>this.on(this,name,e=>{this.noteStop(`pointer-${e.pointerId}`);if(name!=='lostpointercapture'&&this.hasPointerCapture(e.pointerId))this.releasePointerCapture(e.pointerId);}));
    this.on(this, 'click', event => {
      // Pointer-generated clicks carry a click count. Space and Enter
      // suppress their native button activation in the key handler below.
      if (event.detail !== 0 || event.defaultPrevented) return;
      const key = event.target.closest('button[data-midi]');
      if (key && !key.disabled) this.noteStart(`click-${++this.clickSequence}`, key, 'click');
    });
    this.on(this,'keydown',e=>{
      const key=e.target.closest('[data-midi]');if(!key)return;
      if([' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)this.noteStart(keyboardToken(e),key,'keyboard');return;}
      const all=[...this.querySelectorAll('[data-midi]')];
      let target;
      if(this.timbre==='piano'){
        const midi=Number(key.dataset.midi);
        if(e.key==='ArrowRight')target=all.find(b=>Number(b.dataset.midi)===midi+1);
        if(e.key==='ArrowLeft')target=all.find(b=>Number(b.dataset.midi)===midi-1);
        if(e.key==='Home')target=all.find(b=>Number(b.dataset.midi)===60);
        if(e.key==='End')target=all.find(b=>Number(b.dataset.midi)===84);
      } else {
        let string=Number(key.dataset.string),fret=Number(key.dataset.fret);
        if(e.key==='ArrowRight')fret++;else if(e.key==='ArrowLeft')fret--;else if(e.key==='ArrowUp')string--;else if(e.key==='ArrowDown')string++;else if(e.key==='Home')fret=0;else if(e.key==='End')fret=12;else return;
        target=all.find(b=>Number(b.dataset.string)===string&&Number(b.dataset.fret)===fret);
      }
      if(target){e.preventDefault();this.rove(target,true);target.scrollIntoView({block:'nearest',inline:'nearest'});}
    });
    this.on(document, 'keyup', event => this.noteStop(keyboardToken(event)));
    this.on(this, 'focusout', event => {
      if (this.contains(event.relatedTarget)) return;
      for (const token of this.active.keys()) {
        if (token.startsWith('key-')) this.noteStop(token);
      }
    });
    if(this.timbre==='piano')this.on(document,'keydown',e=>{
      if(this.disabled||this.hidden||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,textarea,select,[role=slider],[role=radio],nota-fretboard,nota-rhythm-pad,nota-chord-builder,nota-interval-meter,[contenteditable=true]'))return;
      if(this.getAttribute('shortcut-scope')==='focused'&&!this.contains(document.activeElement))return;
      const midi=KIT_SHORTCUTS[e.key.toLowerCase()];if(midi===undefined)return;
      const button=this.querySelector(`[data-midi="${midi}"]`);if(button){e.preventDefault();this.noteStart(keyboardToken(e),button,'keyboard');}
    });
    this.on(window,'blur',()=>this.allNotesOff());
    this.on(document,'visibilitychange',()=>{if(document.hidden)this.allNotesOff();});
    const scroller=this.querySelector('.nk-instrument-scroll'),rail=this.querySelector('.nk-scroll-control'),input=rail.querySelector('input');
    const update=()=>{const overflow=scroller.scrollWidth-scroller.clientWidth;rail.hidden=overflow<2;input.value=overflow>0?Math.round(scroller.scrollLeft/overflow*100):0;this.syncScrollFocus();};
    this.on(input,'input',()=>{scroller.scrollLeft=Number(input.value)/100*(scroller.scrollWidth-scroller.clientWidth);});
    this.on(scroller,'scroll',update,{passive:true});
    this.resizeObserver=new ResizeObserver(update);this.resizeObserver.observe(scroller);this.resizeObserver.observe(scroller.firstElementChild);update();
  }
  disconnectedCallback(){this.allNotesOff();this.resizeObserver?.disconnect();super.disconnectedCallback();}
}

class NotaPiano extends NotaInstrument {
  render(){
    const {whites,blacks}=pianoLayout();
    const shortcut=midi=>Object.entries(KIT_SHORTCUTS).find(([,note])=>note===midi)?.[0]?.toUpperCase()||'';
    this.innerHTML=`<div class="nk-instrument-scroll"><div class="nk-piano-shell"><div class="nk-wood nk-wood-left" aria-hidden="true"></div><div class="nk-piano-bed"><div class="nk-keyboard" style="--nk-white-count:${whites.length}"><div class="nk-white-keys">${whites.map(({midi},i)=>`<button type="button" class="nk-piano-key nk-white-key nk-hit" data-midi="${midi}" aria-label="Play ${kitNoteName(midi)}" tabindex="${i===0?0:-1}"><span class="nk-note-label">${KIT_NOTES[midi%12]}</span> <span class="nk-key-shortcut" aria-hidden="true">${shortcut(midi)}</span><i class="nk-note-lamp" aria-hidden="true"></i></button>`).join('')}</div>${blacks.map(({midi,boundary})=>`<button type="button" class="nk-piano-key nk-black-key nk-hit" data-midi="${midi}" aria-label="Play ${kitNoteName(midi)}" tabindex="-1" style="--nk-key-boundary:${boundary}"><span class="nk-note-label">${KIT_NOTES[midi%12]}</span></button>`).join('')}</div></div><div class="nk-wood nk-wood-right" aria-hidden="true"></div></div></div>${this.scrollRail('Piano keyboard')}`;
  }
}

class NotaFretboard extends NotaInstrument {
  render(){
    this.innerHTML=`<div class="nk-instrument-scroll"><div class="nk-guitar-shell"><div class="nk-fret-numbers" aria-hidden="true">${Array.from({length:13},(_,i)=>`<span>${i===0?'0 · OPEN':i}</span>`).join('')}</div><div class="nk-fretboard"><div class="nk-fret-inlays" aria-hidden="true">${Array.from({length:13},(_,i)=>`<span>${[3,5,7,9,12].includes(i)?`<i></i>${i===12?'<i></i>':''}`:''}</span>`).join('')}</div>${TUNING.map((midi,string)=>`<div class="nk-guitar-string" style="--nk-string-thickness:${0.8+string*.36}px"><span class="nk-string-wire" aria-hidden="true"></span>${Array.from({length:13},(_,fret)=>`<button type="button" class="nk-fret nk-hit ${fret===0?'nk-open-string':''}" data-midi="${fretMidi(string,fret)}" data-string="${string}" data-fret="${fret}" aria-label="Play ${kitNoteName(fretMidi(string,fret))}, string ${string+1}, ${fret===0?'open':`fret ${fret}`}" tabindex="${string===0&&fret===0?0:-1}"><span class="nk-fret-note nk-note-label">${KIT_NOTES[(midi+fret)%12]}</span></button>`).join('')}</div>`).join('')}</div></div></div>${this.scrollRail('Guitar fretboard')}`;
  }
}

for(const [name,element] of Object.entries({'nota-button':NotaButton,'nota-toggle':NotaToggle,'nota-segments':NotaSegments,'nota-knob':NotaKnob,'nota-fader':NotaFader,'nota-piano':NotaPiano,'nota-fretboard':NotaFretboard}))if(!customElements.get(name))customElements.define(name,element);
