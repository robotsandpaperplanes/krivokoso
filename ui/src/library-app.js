import { validateIntervalStructure } from './kit-interval-layout.js';
import { mountBlockDocumentation } from './lesson-workshop.js';
import { blockRegistry } from './learning-block-registry.js';
import './kit.js';
import { components, categories, sharedProps } from './library-catalog.js';
import { escapeText } from './kit-primitives.js';
import { KitAudio } from './kit-audio.js';
import { getKitPreferences, setKitPreferences, kitText } from './kit-i18n.js';
import { hitSize } from './kit-model.js';

const content=document.querySelector('#library-content');
const nav=document.querySelector('#component-nav');
const menu=document.querySelector('.library-menu');
const audio=new KitAudio();
const timers=new Set();
let current, specimen, variantIndex=0, lastRoute, previewMode='auto', previewScale=1;
let blockPreview;
const coarse=matchMedia('(pointer: coarse)');
const markup=(tag,attrs={})=>`<${tag}${Object.entries(attrs).filter(([,value])=>value!==false&&value!=null).map(([key,value])=>value===true?` ${key}`:` ${key}="${escapeText(value)}"`).join('')}></${tag}>`;
const instrumentOptions=[['nota-piano','Piano'],['nota-fretboard','Fretboard']];
const isInstrument=()=>instrumentOptions.some(([tag])=>tag===current.tag);
const instrumentMarkup=(active,attrs)=>instrumentOptions.map(([tag])=>markup(tag,{...attrs,hidden:tag!==active}));
const viewportPreview=()=>content.querySelector('#playground > .nk-instrument-viewport');
const table=(headers,rows)=>`<div class="library-table-wrap"><table class="library-table"><thead><tr>${headers.map(x=>`<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(x=>`<td>${escapeText(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const select=(label,key,options,value)=>`<label>${label}<select data-config="${key}">${options.map(([id,text])=>`<option value="${id}" ${String(value)===String(id)?'selected':''}>${text}</option>`).join('')}</select></label>`;
const check=(label,key,value)=>`<label class="check-label"><input type="checkbox" data-config="${key}" ${value?'checked':''}>${label}</label>`;
const field=(label,key,type,value,extra='')=>`<label>${label}<input type="${type}" data-config="${key}" value="${escapeText(value)}" ${extra}></label>`;
function stopPreview(){
  timers.forEach(clearTimeout);timers.clear();
  content.querySelectorAll('nota-piano,nota-fretboard').forEach(node=>node.allNotesOff());
  content.querySelectorAll('nota-rhythm-pad,nota-explainer').forEach(node=>node.stop(false));
  audio.stopAll();
}
function applySize(){
  const mode=previewMode==='auto'?(coarse.matches?'touch':'pc'):previewMode;
  document.body.dataset.target=mode;
  document.documentElement.style.setProperty('--nk-scale',previewScale);
  document.documentElement.style.setProperty('--nk-hit',`${hitSize(mode,previewScale)}px`);
  const measure=content.querySelector('#preview-size');
  if(measure)measure.textContent=`${Math.round(previewScale*100)}% · ${hitSize(mode,previewScale)} px minimum`;
}
coarse.addEventListener('change',applySize);
function syncNavigation(){
  document.querySelector('.skip-link').href=`#${current.id}/component-title`;
  nav.querySelectorAll('a').forEach(link=>{if(link.hash===`#${current.id}`)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');});
  const active=nav.querySelector('[aria-current=page]');if(active)active.closest('details').open=true;
}
nav.innerHTML=categories.map(category=>`<details open><summary>${category}</summary>${components.filter(c=>c.category===category).map(c=>`<a href="#${c.id}" data-name="${c.name.toLowerCase()} ${c.tag}">${c.name}</a>`).join('')}</details>`).join('');
nav.insertAdjacentHTML('beforeend', `<details open><summary>Learning Blocks</summary>${Object.keys(blockRegistry).map(type=>`<a href="#block-${type}" data-name="learning block ${type.replaceAll('-',' ')}">${type.replaceAll('-',' ')}</a>`).join('')}</details>`);
document.querySelector('#component-search').addEventListener('input',event=>{
  const query=event.target.value.trim().toLowerCase();let matches=0;
  nav.querySelectorAll('details').forEach(group=>{
    let count=0;group.querySelectorAll('a').forEach(link=>{link.hidden=!link.dataset.name.includes(query);if(!link.hidden)count++;});
    group.hidden=count===0;if(query)group.open=true;matches+=count;
  });
  document.querySelector('#search-empty').hidden=matches>0;
});
menu.addEventListener('click',()=>{const open=document.body.classList.toggle('nav-open');menu.setAttribute('aria-expanded',String(open));});
document.addEventListener('keydown',event=>{if(event.key==='Escape'){document.body.classList.remove('nav-open');menu.setAttribute('aria-expanded','false');}});
function configFields(){
  if(current.composition)return '';
  const attrs=current.variants[variantIndex].attrs;
  let html=select('Variant','variant',current.variants.map((v,i)=>[i,v.name]),variantIndex);
  if(['button','toggle','segments','knob','fader'].includes(current.id))html+=field('Label','label','text',attrs.label||current.name);
  if(current.id==='button')html+=select('Icon','icon',[['','None'],...['play','stop','arrow','reset','sound'].map(x=>[x,x])],attrs.icon||'')+check('Toggle selection','toggle',attrs.toggle)+check('Selected','selected',attrs.selected);
  if(current.id==='toggle')html+=check('Checked','checked',attrs.checked);
  if(current.id==='segments')html+=select('Value','value',JSON.parse(attrs.options).map(o=>[o.value,o.label]),attrs.value);
  if(['knob','fader','interval-meter'].includes(current.id))html+=field('Value','value','range',attrs.value,`min="${attrs.min||0}" max="${attrs.max??12}" step="${attrs.positions?1:attrs.step||1}"`);
  if(isInstrument())html+=select('Instrument','instrument',instrumentOptions,current.tag)
    +select('Preview width','instrument-width',[['full','Available width'],['compact','Compact']], 'full')
    +check('Note labels','labels',attrs.labels);
  if(current.id==='rhythm-pad')html+=field('Tempo (BPM)','tempo','number',attrs.tempo,'min="40" max="200"');
  if(current.id==='explainer')html+=field('Interval structure (JSON; empty uses topic)','interval-structure','text',attrs['interval-structure']||'').replace('</label>','<output id="interval-config-error" role="status"></output></label>')+select('Topic','topic',['pitch','semitone','interval','chord','quality','scale','rhythm','tempo'].map(x=>[x,x]),attrs.topic)+select('Step','step',[[0,'1'],[1,'2'],[2,'3']],0);
  if(current.id==='lesson-display')html+=select('Sounding notes','notes',[['','Idle'],['60','C4'],['60,64','C4 + E4'],['60,64,67','C major']], '')+(attrs.mode==='practice'?field('Selected-note count','count','number',0,'min="0" max="3"'):'');
  html+=check('Disabled','disabled',false)+select('Feedback','feedback',[['','None'],['success','Success'],['retry','Try again']],'');
  return html;
}
function settings(){
  const preferences=getKitPreferences();
  return `<div class="library-preview-settings" aria-label="Preview preferences">
    ${select('Preview language','language',[['en','English'],['ru','Русский'],['es','Español']],preferences.language)}
    ${select('Note names','notation',[['letters','C · D · E'],['solfege','Do · Re · Mi']],preferences.notation)}
    ${select('Input targets','target',[['auto','Auto'],['pc','PC'],['touch','Touch']],previewMode)}
    ${field('Scale','scale','range',previewScale,'min="0.85" max="1.4" step="0.05"')}
    <button class="sound-control" id="preview-sound" aria-pressed="${!audio.muted}"><span class="sound-indicator"></span><span>${audio.muted?'Sound off':'Sound on'}</span></button>
  </div>`;
}
function scrollToSection(id){
  const target=document.getElementById(id);
  if(target&&content.contains(target))target.scrollIntoView();
}
function render(){
  document.body.classList.remove('nav-open');menu.setAttribute('aria-expanded','false');
  stopPreview();
  const [id,section]=location.hash.slice(1).split('/');
  if(blockPreview&&lastRoute===id){blockPreview.stop();if(section)content.querySelector(`#${section}`)?.scrollIntoView();return;}
  blockPreview?.destroy();blockPreview=null;
  if(id?.startsWith('block-')&&Object.hasOwn(blockRegistry,id.slice(6))){
    current={id};lastRoute=id;specimen=null;document.body.classList.remove('nav-open');menu.setAttribute('aria-expanded','false');
    applySize();
    blockPreview=mountBlockDocumentation(content,id.slice(6));document.title=`${id.slice(6).replaceAll('-',' ')} — Nota Learning Blocks`;syncNavigation();
    if(section)scrollToSection(section);else {window.scrollTo(0,0);content.querySelector('h1').focus({preventScroll:true});}
    return;
  }
  const entry=components.find(c=>c.id===id)||components[0];
  if(lastRoute===entry.id&&content.childElementCount){if(section)scrollToSection(section);return;}
  current=entry;lastRoute=entry.id;variantIndex=0;
  document.title=`${current.name} — Nota component library`;
  document.body.classList.remove('nav-open');menu.setAttribute('aria-expanded','false');
  const index=components.indexOf(current);
  const sections=['Preview','Variants','States','Properties','Behavior','Usage'];
  content.innerHTML=`<p class="library-breadcrumb">Components / ${current.category}</p>
    <h1 id="component-title" tabindex="-1">${current.name}<span>.</span></h1>
    <p class="library-description">${current.description}</p><code class="library-tag">&lt;${current.tag}&gt;</code>
    <nav class="library-contents" aria-label="On this page">${sections.map(s=>`<a href="#${current.id}/${s.toLowerCase()}">${s}</a>`).join('')}</nav>
    <section class="library-section" id="preview"><h2>Interactive preview</h2>
    ${current.composition?'<p>The canonical room runs below. Complete the three explanation steps to unlock practice, then try both instruments. <a href="/lesson">Open the full lesson room</a>.</p><iframe class="library-room" title="Live lesson room preview" src="/lesson"></iframe>':`${settings()}<div class="library-demo-layout ${current.single?'wide':''}"><div class="library-demo specimen"><div class="library-specimen" id="playground"></div></div><form class="library-controls" aria-label="Component properties" onsubmit="return false">${configFields()}</form></div><div class="library-preview-caption"><span>REAL COMPONENT / ${current.module}</span><output id="preview-size"></output><button class="library-utility" data-reset>Reset preview</button></div><h3>Emitted events</h3><pre class="library-events" id="event-log" aria-live="polite" aria-atomic="true">Interact with the preview to inspect its events.</pre>`}
    <div class="library-code-header"><span>Usage example</span><button class="library-utility" data-library-copy>Copy code</button></div><pre class="library-code"><code id="example-code"></code></pre></section>
    <section class="library-section" id="variants"><h2>Variants</h2><p>Configurations of the same component, kept together on this page.</p><div class="library-variants">${current.variants.map((v,i)=>`<article class="library-variant"><h3>${v.name}</h3>${!current.single?`<div class="library-variant-preview">${markup(current.tag,v.attrs)}</div>`:''}<p>${v.description||'Uses the same element, styles and interaction contract.'}</p>${current.composition?'':`<button class="library-utility" data-variant="${i}">Try ${v.name}</button>`}</article>`).join('')}</div></section>
    <section class="library-section" id="states"><h2>States</h2><p>${current.states}</p>${current.id==='button'?buttonStates():`<p>Use the actual preview to reach interactive states. ${current.composition?'Complete the explanation, check an incorrect answer, then play C, E and G and check again.':'The Disabled and Feedback controls expose host states. Tab to focus; press, drag or play to see the live interaction.'}</p>`}<p class="library-note">Feedback is presentation state. It does not change the value, submit an answer or play a sound. Hover and focus samples, where shown, hold a visual state for comparison.</p></section>
    <section class="library-section" id="properties"><h2>Properties & methods</h2><p>Boolean attributes use presence. Set structural options before insertion; only the mutable APIs listed here are supported at runtime.</p>${table(['Name','Contract / default','Usage'],[...current.props,...(current.composition?[]:sharedProps.filter(row=>!current.props.some(p=>p[0]===row[0])))])}<h3 style="margin-top:28px">Events</h3>${table(['Event','Detail'],current.events)}</section>
    <section class="library-section" id="behavior"><h2>Interaction & behavior</h2><p>${current.behavior}</p><p>Components render into light DOM. User events bubble; NotaControl events are also composed. Setting a property synchronizes the view without simulating a user event. The host owns playback and cleanup.</p></section>
    <section class="library-section" id="usage"><h2>Usage guidelines</h2><p>${current.usage}</p>${isInstrument()?'<h3>Instrument Viewport</h3><p>Switch instruments to compare their dimensions in the same viewport. Choose Compact to try horizontal scrolling. The viewport fills its parent, and both instruments keep the same height. The input target and scale settings apply to both. Size the parent to constrain width and allow the viewport to take its intrinsic height.</p>':''}<p>Documentation is in English, matching the project’s component reference. Preview language and note naming use the existing independent preferences, shared with the workshop and lesson room.</p><h3>Integration boundaries</h3><p>${current.composition?'The coordinator requires the existing composition. Reuse lesson.html and its controller; do not create an empty room element and expect it to generate a lesson.':'Import the public registration entry and the shared styles. Listen for the documented events in your page controller. Keep authored content, learning rules and audio outside reusable visual controls.'}</p><p>Existing limitations: global CSS, some configuration fixed at connection, prototype exercise content and unverified physical multi-touch/audio latency. See <code>ui/UNRESOLVED_ISSUES.md</code> and <code>ui/COMPONENT_AUDIT.md</code> for the full inventory.</p></section>
    <footer class="library-page-footer">${index?`<a href="#${components[index-1].id}">Previous: ${components[index-1].name}</a>`:'<span></span>'}${index<components.length-1?`<a href="#${components[index+1].id}">Next: ${components[index+1].name}</a>`:'<a href="/kit">Open the workshop</a>'}</footer>`;
  syncNavigation();
  if(current.composition){specimen=null;updateExample();}else mountSpecimen();
  if(section)scrollToSection(section);else{window.scrollTo(0,0);content.querySelector('h1').focus({preventScroll:true});}
}
function buttonStates(){
  return `<div class="library-state-grid">${[['Resting',{}],['Hover',{'data-preview-state':'hover'}],['Pressed',{'data-preview-state':'pressed'}],['Selected',{toggle:true,selected:true}],['Disabled',{disabled:true}],['Keyboard focus',{'data-preview-state':'focus'}],['Success',{feedback:'success','feedback-message':'Correct. You found it.'}],['Retry',{feedback:'retry','feedback-message':'Try again. Take your time.'}]].map(([name,attrs])=>`<div><h3>${name}</h3>${markup('nota-button',{label:'Check answer',tone:'dark',...attrs})}</div>`).join('')}</div>`;
}
function mountSpecimen(){
  stopPreview();
  const attrs=current.variants[variantIndex].attrs;
  const playground=content.querySelector('#playground');
  playground.innerHTML=isInstrument()
    ?`<div class="nk-instrument-viewport">${instrumentMarkup(current.tag,attrs).join('')}</div>`
    :markup(current.tag,attrs);
  specimen=playground.querySelector(current.tag);
  if(current.id==='lesson-display'&&attrs.mode==='practice')specimen.setPractice({count:0,message:kitText('Choose three notes for {chord}.',{chord:kitText('C major')})});
  const controls=content.querySelector('.library-controls');controls.innerHTML=configFields();
  content.querySelector('#event-log').textContent='Interact with the preview to inspect its events.';
  delete content.querySelector('#event-log').dataset.started;
  applySize();updateExample();
}
function updateExample(){
  if(current?.id.startsWith('block-'))return;
  const code=content.querySelector('#example-code');if(!code)return;
  if(current.composition){code.textContent='<!-- Reuse the complete markup from ui/lesson.html. -->\n<!-- Styles: kit.css, lesson.css, kit-explainer.css, lesson-room.css -->\n<script type="module" src="/src/lesson-app.js"></script>\n// room.show("practice") is gated by explanation completion.\n// Evaluation and audio are wired by lesson-app.js.';return;}
  if(!specimen)return;
  const attrs=Object.fromEntries([...specimen.attributes].filter(attr=>!['style','class'].includes(attr.name)).map(attr=>[attr.name,attr.value]));
  if(isInstrument()){
    const active=specimen.localName;
    code.textContent=`<link rel="stylesheet" href="/src/kit.css">
<body class="nota-kit">
  <label>Instrument
    <select id="instrument">
      ${instrumentOptions.map(([tag,label])=>`<option value="${tag}"${tag===active?' selected':''}>${label}</option>`).join('\n      ')}
    </select>
  </label>
  <div class="nk-instrument-viewport">
    ${instrumentMarkup(active,attrs).join('\n    ')}
  </div>
  <script type="module">
    import '/src/kit.js';
    const viewport = document.querySelector('.nk-instrument-viewport');
    document.querySelector('#instrument').addEventListener('change', event => {
      for (const instrument of viewport.children) {
        instrument.hidden = instrument.localName !== event.target.value;
      }
    });
    viewport.addEventListener('noteon', event => console.log(event.detail));
  </script>
</body>`;
    return;
  }
  const example=markup(current.tag,attrs).replace('></','>\n</');
  const event=current.events[0][0].split(' / ')[0];
  const script=`import '/src/kit.js';\nconst control = document.querySelector('${current.tag}');\ncontrol.addEventListener('${event}', event => {\n  console.log(event.detail);\n});`;
  let methods='';
  if(current.id==='lesson-display')methods=`\ncontrol.setNotes([${content.querySelector('[data-config=notes]')?.value||''}]);`+(specimen.getAttribute('mode')==='practice'?`\ncontrol.setPractice({count: ${content.querySelector('[data-config=count]')?.value||0}, message: 'Choose three notes', status: ''});`:'');
  code.textContent=`<link rel="stylesheet" href="/src/kit.css">\n${current.id==='explainer'?'<link rel="stylesheet" href="/src/kit-explainer.css">\n':''}<body class="nota-kit">\n${example}\n<script type="module">\n${script}${methods}\n</script>\n</body>`;
}
content.addEventListener('click',async event=>{
  const target=event.target.closest('button');if(!target)return;
  if(target.hasAttribute('data-variant')){variantIndex=Number(target.dataset.variant);mountSpecimen();content.querySelector('#preview').scrollIntoView();}
  if(target.hasAttribute('data-reset'))mountSpecimen();
  if(target.id==='preview-sound'){audio.setMuted(!audio.muted);target.setAttribute('aria-pressed',String(!audio.muted));target.querySelector('span:last-child').textContent=audio.muted?'Sound off':'Sound on';if(!audio.muted)audio.ensure();}
  if(target.hasAttribute('data-library-copy')){
    try{await navigator.clipboard.writeText(content.querySelector('#example-code').textContent);target.textContent='Copied';}
    catch{target.textContent='Select code to copy';}
  }
});
function configure(event){
  const input=event.target,key=input.dataset.config;if(!key)return;
  const value=input.type==='checkbox'?input.checked:input.value;
  if(key==='variant'){variantIndex=Number(value);mountSpecimen();return;}
  if(['language','notation'].includes(key)){stopPreview();setKitPreferences({[key]:value});return;}
  if(key==='target'){previewMode=value;applySize();return;}
  if(key==='scale'){previewScale=Number(value);applySize();return;}
  if(!specimen)return;
  if(key==='instrument-width'){
    viewportPreview().classList.toggle('library-compact-instrument',value==='compact');
    return;
  }
  if(key==='instrument'){
    stopPreview();
    specimen=viewportPreview().querySelector(value);
    for(const instrument of viewportPreview().children)instrument.hidden=instrument!==specimen;
    updateExample();
    return;
  }
  if(key==='icon'){
    // Structural icon markup is intentionally configured before connection.
    stopPreview();const attrs=Object.fromEntries([...specimen.attributes].filter(attr=>attr.name!=='style').map(attr=>[attr.name,attr.value]));attrs.icon=value;
    content.querySelector('#playground').innerHTML=markup(current.tag,attrs);specimen=content.querySelector('#playground').firstElementChild;
  }else if(key==='feedback'){
    for(const node of isInstrument()?viewportPreview().children:[specimen]){
      if(value)node.setFeedback(value,value==='success'?'Correct':'Try again');else node.clearFeedback();
    }
  }else if(['disabled','checked','selected','toggle','labels'].includes(key)){
    if(key==='disabled')stopPreview();
    for(const node of isInstrument()?viewportPreview().children:[specimen])node.toggleAttribute(key,value);
  }
  else if(key==='interval-structure'){
    const errorOutput=content.querySelector('#interval-config-error');errorOutput.textContent='';input.removeAttribute('aria-invalid');
    if(!value.trim()){specimen.removeAttribute(key);input.setCustomValidity('');}
    else {
      try{validateIntervalStructure(JSON.parse(value));specimen.setAttribute(key,value);input.setCustomValidity('');}
      catch{input.setCustomValidity('Use {"root":60,"intervals":[1,7]} with positive integer gaps and MIDI pitches 0–127.');input.setAttribute('aria-invalid','true');errorOutput.textContent=input.validationMessage;}
    }
  }
  else if(key==='step')specimen.changeStep(Number(value));
  else if(key==='notes')specimen.setNotes(value?value.split(',').map(Number):[]);
  else if(key==='count')specimen.setPractice({count:Math.max(0,Math.min(3,Number(value)||0)),message:'Choose three notes'});
  else{if(key==='tempo'){specimen.stop(false);audio.stopAll();}specimen.setAttribute(key,value);}
  updateExample();
}
content.addEventListener('input',event=>{if(event.target.tagName!=='SELECT')configure(event);});
content.addEventListener('change',event=>{if(event.target.tagName==='SELECT')configure(event);});
const later=(fn,delay)=>{const timer=setTimeout(()=>{timers.delete(timer);fn();},delay);timers.add(timer);};
const eventTypes=['activate','input','change','noteon','noteoff','audio-unlock','rhythmbeat','padstrike','audition','answer','lessonstep','explainstart','explainframe','explainstop','explainstep','explaincomplete'];
for(const type of eventTypes)content.addEventListener(type,event=>{
  if(current?.id.startsWith('block-'))return;
  if(!event.target.closest('nota-button,nota-toggle,nota-segments,nota-knob,nota-fader,nota-piano,nota-fretboard,nota-rhythm-pad,nota-chord-builder,nota-interval-meter,nota-lesson-display,nota-explainer'))return;
  const log=content.querySelector('#event-log');
  if(log){const line=`${event.type} ${JSON.stringify(event.detail||{})}`;log.textContent=[line,...(log.dataset.started?log.textContent.split('\n'):[])].slice(0,5).join('\n');log.dataset.started='true';}
  const detail=event.detail||{};
  if(type==='noteon')audio.startNote(detail.midi,detail.timbre,detail.voiceId);
  if(type==='noteoff')audio.endNote(detail.voiceId);
  if(type==='audio-unlock')audio.ensure();
  if(type==='rhythmbeat')audio.beat(detail.accent,detail.delay);
  if(type==='padstrike')audio.drum();
  if(type==='audition'){
    timers.forEach(clearTimeout);timers.clear();audio.stopPreviews();audio.ensure();
    detail.notes.forEach((note,index)=>{if(detail.pattern==='sequence')later(()=>audio.note(note,'piano',500),index*550);else audio.note(note,'piano',detail.duration||650);});
  }
  if(type==='explainstart'){audio.stopPreviews();audio.ensure();}
  if(type==='explainframe'){if(detail.percussion)audio.beat(detail.accent);for(const note of detail.notes||[])audio.note(note,'piano',detail.duration);}
  if(type==='explainstop')audio.stopPreviews();
  if(type==='activate')audio.effect('press');
  if(['input','change'].includes(type)&&event.target===specimen){const field=content.querySelector('[data-config=value]');if(field&&detail.value!==undefined)field.value=detail.value;const checked=content.querySelector('[data-config=checked]');if(checked)checked.checked=specimen.checked;}
  if(type==='activate'&&event.target===specimen){const selected=content.querySelector('[data-config=selected]');if(selected)selected.checked=specimen.hasAttribute('selected');}
  updateExample();
});
window.addEventListener('nota-audio-notes',event=>{if(current?.id==='lesson-display')specimen?.setNotes(event.detail.notes);});
window.addEventListener('nota-audio-error',()=>{const log=content.querySelector('#event-log');if(log)log.textContent='Audio is unavailable in this browser. Visual controls remain usable.';});
window.addEventListener('blur',stopPreview);
window.addEventListener('pagehide',stopPreview);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopPreview();});
window.addEventListener('hashchange',render);
render();
