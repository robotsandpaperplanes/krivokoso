import './account-startup.js';
import { blockRegistry } from './learning-block-registry.js';
import { lessonTemplates, validationLessons, catalogLesson } from './lesson-content.js';
import { validateLesson } from './lesson-schema.js';
import { LessonRenderer } from './lesson-renderer.js';
import { node, kitButton } from './learning-blocks.js';
export function mountBlockDocumentation(catalog,type){
  const meta=blockRegistry[type],lesson=catalogLesson(type),b=lesson.blocks[0];
  const heading=node('h1',type.replaceAll('-',' '));heading.id='component-title';heading.tabIndex=-1;
  const breadcrumb=node('p','Learning Blocks / Educational units','library-breadcrumb');
  const contents=node('nav',undefined,'library-contents');contents.setAttribute('aria-label','On this page');
  const section=(id,title)=>{const el=node('section',undefined,'library-section');el.id=id;el.append(node('h2',title));const link=node('a',title);link.href=`#block-${type}/${id}`;contents.append(link);return el;};
  const preview=section('preview','Interactive preview');preview.classList.add('lesson-workshop');
  preview.append(node('p','This uses the same registry, block implementation and renderer as the Lesson Playground.'));
  const previewHost=node('div');preview.append(previewHost);
  const variants=section('variants','Supported configurations');
  variants.append(node('p',meta.renderer==='demo'?'Use a piano, fretboard, semitone knob or proportional Explainer diagram. The knob sweeps 0–12 semitones above a configured MIDI root.':meta.renderer==='exercise'?'Learners select notes on piano or fretboard, or answer one of two to four choices. A choice can also replay a listening prompt. Each block has its own attempt state.':meta.renderer==='audio'||meta.renderer==='comparison'?'Sequential or simultaneous synthesized pitches; authored labels and duration.':'Plain text with optional details. Definitions add a term; feedback has success/retry tone.'));
  const states=section('states','States');states.append(node('p',meta.renderer==='exercise'?'Initial, selected, incorrect, hint revealed, retry, correct, attempt limit. Configure maxAttempts in the exercise; null permits unlimited attempts. Independent practice does not reveal hints.':'Initial, in progress, complete. Disclosure can be collapsed or expanded. Playback stops on navigation, blur and page hiding.'));
  const properties=section('properties','Required and optional properties');
  const table=node('table',undefined,'library-table');
  const rows=[['id / type / title','Required','Unique block ID, registered type, visible heading.'],['completion','Required',meta.completion],['optional','Optional','Boolean; excluded from required IDs to permit skipping.'],...Object.keys(b.config).map(key=>[`config.${key}`,['details','value'].includes(key)?'Optional':'Required',JSON.stringify(b.config[key])]),...(meta.renderer!=='exercise'&&!Object.hasOwn(b.config,'details')?[['config.details','Optional','Progressive disclosure of additional plain text.']]:[])];
  const thead=node('thead'),hr=node('tr');for(const title of ['Property','Requirement','Contract / example']){const th=node('th',title);th.scope='col';hr.append(th);}thead.append(hr);table.append(thead);
  for(const row of rows){const tr=node('tr');for(const cell of row)tr.append(node('td',cell));table.append(tr);}const tableWrap=node('div',undefined,'library-table-wrap');tableWrap.append(table);properties.append(tableWrap);
  const behavior=section('behavior','Interaction and completion');
  behavior.append(node('p',meta.renderer==='exercise'?'Collect an answer, Check answer, read explanatory feedback, clear and retry. Guided practice and knowledge checks expose configured hints. Validation is performed by the pure exercise engine. A correct submission completes this block.':meta.completion==='interaction'?(type==='comparison'?'Listen to both examples to complete the block.':'Play, adjust or request playback to complete the block.'):'Read the content, then explicitly Mark as read. Details are optional disclosure.'));
  const usage=section('usage','Usage examples and limitations');
  const code=node('pre',undefined,'library-code');code.append(node('code',JSON.stringify(b,null,2)));usage.append(code);
  if(b.config.exerciseId){const referenced=node('details');referenced.append(node('summary','Referenced exercise configuration'),node('pre',JSON.stringify(lesson.exercises[b.config.exerciseId],null,2),'library-code'));usage.append(referenced);}
  usage.append(node('p',meta.renderer==='exercise'?'v1 supports pitch-class sets, ordered MIDI sequences and choices. One correct submission completes an exercise. Optional choice audio and root reference audio use MIDI notes, a playback pattern and a duration in milliseconds.':meta.renderer==='demo'?'Instrument ranges are fixed. The Explainer uses positive semitone gaps and optional authored spellings. Listen & watch plays the diagram and completes the block.':meta.renderer==='audio'||meta.renderer==='comparison'?'Synthesized MIDI notes only. Completion acknowledges a playback request, not a verified listening duration.':'Plain text only; HTML, Markdown and arbitrary external media are not interpreted.'));
  const link=node('a','Edit a complete JSON configuration in the Lesson Playground ↗');link.href=location.protocol==='file:'?'nota-playground.html':'/playground';usage.append(link);
  catalog.replaceChildren(breadcrumb,heading,node('p',meta.purpose,'library-description'),contents,preview,variants,states,properties,behavior,usage);
  return new LessonRenderer(previewHost,lesson);
}
const playground=document.querySelector('#lesson-playground');
if(playground){
  const select=playground.querySelector('#lesson-preset'),editor=playground.querySelector('#lesson-json'),errors=playground.querySelector('#lesson-errors'),host=playground.querySelector('#lesson-preview'),report=playground.querySelector('#lesson-report'),actions=playground.querySelector('#playground-actions');
  const presets=[...lessonTemplates,...validationLessons];
  presets.forEach(l=>{const option=node('option',`${l.provenance.status==='prototype'?'Recovered prototype':'Template'} · ${l.title}`);option.value=l.id;select.append(option);});
  let renderer;
  function apply(){
    let lesson;try{lesson=JSON.parse(editor.value);}catch(error){errors.textContent=`JSON: ${error.message}`;return;}
    const diagnostics=validateLesson(lesson,{knownLessonIds:presets.map(l=>l.id)});
    if(diagnostics.length){errors.textContent=diagnostics.join('\n');return;}
    renderer?.destroy();errors.textContent='Valid schema v1. Preview restarted. All progress is local to this preview.';
    try {renderer=new LessonRenderer(host,lesson,{learningEngine:{reportProgress(result){report.textContent=JSON.stringify(result,null,2);}}});}catch(error){errors.textContent=error.message;}
  }
  function preset(){editor.value=JSON.stringify(presets.find(l=>l.id===select.value),null,2);apply();}
  select.addEventListener('change',preset);
  actions.append(kitButton('Validate & preview',apply,'amber'),kitButton('Download JSON',()=>{let parsed;try{parsed=JSON.parse(editor.value);}catch(error){errors.textContent=error.message;return;}const url=URL.createObjectURL(new Blob([JSON.stringify(parsed,null,2)],{type:'application/json'}));const a=node('a');a.href=url;a.download='lesson.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);},'dark'));
  playground.querySelector('#lesson-file').addEventListener('change',async event=>{const file=event.target.files[0];if(file){editor.value=await file.text();apply();}});
  preset();
}
