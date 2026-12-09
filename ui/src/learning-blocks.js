import { blockRegistry } from './learning-block-registry.js';
import { createExerciseState, collectNote, submitAnswer, canSubmit } from './exercise-engine.js';
import { kitNote } from './kit-i18n.js';
import './kit-explainer.js';
export function node(tag,text,className) {const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(className)el.className=className;return el;}
export function kitButton(label,handler,tone='ivory') {const b=node('nota-button');b.setAttribute('label',label);b.setAttribute('tone',tone);b.addEventListener('activate',handler);return b;}
function blockText(source, values = {}) {
  return source.replace(/\{(\w+)\}/g, (match, key) => values[key] ?? match);
}
function copy(root,c,text) {
  root.append(node('p',c.text));
  if(c.details){const d=node('details');d.append(node('summary',text('Explore further')),node('p',c.details));root.append(d);}
}
function audioExample(root,c,ctx,label=ctx.text('Listen')) {
  copy(root,c,ctx.text);root.append(kitButton(label,()=>{ctx.play(c);ctx.complete();},'amber'));
}
function mountBlockInstrument(root, kind, onNote, shortcutScope) {
  const viewport = node('div', undefined, 'nk-instrument-viewport');
  const instrument = node(kind === 'piano' ? 'nota-piano' : 'nota-fretboard');
  instrument.setAttribute('labels', '');
  if (kind === 'piano' && shortcutScope) instrument.setAttribute('shortcut-scope', shortcutScope);
  instrument.addEventListener('noteon', onNote);
  viewport.append(instrument);
  root.append(viewport);
  return instrument;
}
function exerciseBlock(root,b,ctx) {
  const e=ctx.exercises[b.config.exerciseId];
  const state=ctx.state.exercise ||= createExerciseState(e);
  const { text } = ctx;
  root.append(node('p',e.objective,'block-objective'),node('p',e.instructions));
  if(e.type==='choice'&&(e.audio||e.referenceAudio)){
    const listening=node('div',undefined,'block-actions');
    if(e.referenceAudio)listening.append(kitButton(text('Listen to root'),()=>ctx.play(e.referenceAudio)));
    if(e.audio)listening.append(kitButton(text('Listen'),()=>ctx.play(e.audio)));
    root.append(listening);
  }
  let control;
  if(e.type==='note-selection') {
    control = mountBlockInstrument(root, e.interaction.instrument, event => {
      collectNote(e, state, event.detail.midi);
      sync();
    }, ctx.shortcutScope);
  } else {
    control=node('nota-segments');control.setAttribute('label',e.instructions);control.setAttribute('options',JSON.stringify(e.interaction.options));
    // Empty selection forces an intentional answer even when the first choice is correct.
    control.setAttribute('value',state.answer??'');
    control.addEventListener('change',event=>{state.answer=event.detail.value;state.checked=false;sync();});
    root.append(control);
  }
  const selected=node('p',undefined,'block-answer');selected.setAttribute('aria-live','polite');root.append(selected);
  const actions=node('div',undefined,'block-actions');
  const check=kitButton(text('Check answer'),()=>{const attempt=submitAnswer(e,state);if(attempt)ctx.attempt(attempt);sync();},'amber');
  const clear=kitButton(text('Clear answer'),()=>{state.answer=e.type==='choice'?null:[];state.checked=false;if(e.type==='choice')control.value='';sync();},'dark');
  actions.append(check,clear);
  let hintButton;
  const hint=node('p');
  if(b.type!=='independent-practice'&&e.hints.length){hintButton=kitButton(text('Hint'),()=>{state.hintsUsed=Math.min(e.hints.length,state.hintsUsed+1);sync();});actions.append(hintButton);}
  const result=node('p',undefined,'block-result');result.setAttribute('role','status');
  root.append(actions,hint,result);
  function sync(){
    selected.textContent=e.type==='choice'
      ? text('Selected: {choice}', {choice:e.interaction.options.find(o=>o.value===state.answer)?.label??'—'})
      : text('Selected ({count}/{total}): {notes}', {count:state.answer.length,total:e.interaction.count,notes:state.answer.map(n=>kitNote(n)).join(' · ')||'—'});
    if(e.type==='choice'&&state.answer===null){const first=control.querySelector('button');if(first)first.tabIndex=0;}
    const locked=!canSubmit(e,state);check.disabled=locked;clear.disabled=locked;control.disabled=locked;
    if(hintButton)hintButton.disabled=state.correct||state.hintsUsed>=e.hints.length;
    hint.textContent=state.hintsUsed?e.hints.slice(0,state.hintsUsed).join(' '):'';
    const exhausted=locked&&!state.correct ? ` ${text('Attempt limit reached. Restart the {view} to try again.', {view:text(ctx.learner?'lesson':'preview')})}` : '';
    result.textContent=state.checked?`${state.correct?'✓':'↺'} ${state.correct?e.feedback.correct:e.feedback.incorrect}${exhausted}`:'';
    result.dataset.tone=state.correct?'success':'retry';
  }
  ctx.onPreferences(()=>queueMicrotask(sync));sync();queueMicrotask(sync);
}
const blockRenderers={
  copy(root,b,ctx){copy(root,b.config,ctx.text);},
  definition(root,b,ctx){root.append(node('strong',b.config.term));copy(root,b.config,ctx.text);},
  hint(root,b){const d=node('details');d.append(node('summary',b.title),node('p',b.config.text));root.append(d);},
  feedback(root,b,ctx){root.dataset.tone=b.config.tone;copy(root,b.config,ctx.text);},
  audio(root,b,ctx){audioExample(root,b.config,ctx);},
  comparison(root,b,ctx){copy(root,b.config,ctx.text);const seen=ctx.state.seen ||= [];for(const [i,e]of b.config.examples.entries()){const panel=node('section',undefined,'block-comparison');panel.append(node('h3',e.label));audioExample(panel,e,{...ctx,complete(){if(!seen.includes(i))seen.push(i);if(seen.length===2)ctx.complete();}},ctx.text('Listen: {label}', {label:e.label}));root.append(panel);}},
  demo(root,b,ctx){
    copy(root,b.config,ctx.text);const c=b.config;
    if(c.component==='interval') {
      // Use the configurable range control; the older interval widget embeds a fixed fifth quiz.
      const knob=node('nota-knob');for(const [k,v]of Object.entries({min:0,max:12,positions:13,value:ctx.state.value??c.value??0,unit:` ${ctx.text('semitones')}`,label:b.title}))knob.setAttribute(k,v);
      const readout=node('p');const update=()=>{readout.textContent=ctx.text('{count} semitones',{count:knob.value});};
      knob.addEventListener('input',()=>{ctx.state.value=knob.value;update();ctx.complete();});
      root.append(knob,readout,kitButton(ctx.text('Listen'),()=>{ctx.play({notes:[c.rootMidi,c.rootMidi+knob.value],pattern:'sequence',durationMs:500});ctx.complete();},'amber'));update();
    }else if(c.component==='explainer'){
      const explainer=node('nota-explainer');
      explainer.setAttribute('interval-structure',JSON.stringify(c.intervalStructure));
      explainer.addEventListener('explainstart',()=>ctx.complete());
      root.append(explainer);
    } else {
      mountBlockInstrument(root, c.component, () => ctx.complete(), ctx.shortcutScope);
    }
  },
  exercise:exerciseBlock,
};
/** Every preview and lesson calls the same registered implementation. */
export function renderLearningBlock(block,context) {
  const meta=blockRegistry[block.type];if(!meta)throw new Error(`Unsupported block type ${block.type}`);
  const text=context.text??blockText;
  const root=node('section',undefined,'learning-block');root.dataset.blockId=block.id;root.dataset.blockType=block.type;
  if(!context.learner)root.append(node('p',text(block.type.replaceAll('-',' ')),'kit-eyebrow'));
  root.append(node(context.learner?'h3':'h2',block.title));
  blockRenderers[meta.renderer](root,block,{...context,text});
  return root;
}
