import { intervalPitchLayout, validateIntervalStructure } from '@nota/core/interval-layout';
import { NotaControl } from './kit-elements.js';
import { escapeText as nxEsc } from './kit-primitives.js';
import { EXPLAINER_SCENES, explanationTimeline } from './kit-explainer-data.js';

const nxCopy=(en,ru,es)=>({en,ru,es});
const NX_COPY={
  name:nxCopy('The explanation screen','Экран объяснений','La pantalla de explicación'),
  intro:nxCopy('One idea, a few words, and a diagram you can hear.','Одна мысль, несколько слов и схема, которую можно услышать.','Una idea, unas palabras y un diagrama que puedes escuchar.'),
  topics:nxCopy('Learning topics','Темы для изучения','Temas de aprendizaje'),
  demo:nxCopy('DEMONSTRATION','ДЕМОНСТРАЦИЯ','DEMOSTRACIÓN'),
  screen:nxCopy('EXPLAIN / 01','ОБЪЯСНЕНИЕ / 01','EXPLICACIÓN / 01'),
  step:nxCopy('PART {n} / 03','ЧАСТЬ {n} / 03','PARTE {n} / 03'),
  remember:nxCopy('TAKE WITH YOU','ЗАПОМНИ','RECUERDA'),
  listen:nxCopy('▶ Listen & watch','▶ Слушать и смотреть','▶ Escucha y observa'),
  stop:nxCopy('■ Stop','■ Остановить','■ Detener'),
  back:nxCopy('← Back','← Назад','← Atrás'),
  next:nxCopy('Next →','Далее →','Siguiente →'),
  done:nxCopy('Got it ✓','Понятно ✓','Entendido ✓'),
  again:nxCopy('Start again ↺','Повторить ↺','Repetir ↺'),
  ready:nxCopy('Play the diagram at your own pace.','Запусти схему, когда будешь готов.','Reproduce el diagrama a tu ritmo.'),
  playing:nxCopy('Follow the light.','Следи за подсветкой.','Sigue la luz.'),
  complete:nxCopy('PIECE COMPLETE','ФРАГМЕНТ ПРОЙДЕН','FRAGMENTO COMPLETO'),
  completeHint:nxCopy('Keep this idea. Choose another topic or revisit any step.','Сохрани эту мысль. Выбери другую тему или вернись к любому шагу.','Quédate con esta idea. Elige otro tema o repasa cualquier paso.'),
  key:nxCopy('One step = one semitone','Один шаг = один полутон','Un paso = un semitono'),
  root:nxCopy('ROOT','ОСНОВНОЙ ТОН','FUNDAMENTAL'),
  third:nxCopy('THIRD','ТЕРЦИЯ','TERCERA'),
  fifth:nxCopy('FIFTH','КВИНТА','QUINTA'),
  higher:nxCopy('HIGHER','ВЫШЕ','MÁS AGUDO'),
  lower:nxCopy('LOWER','НИЖЕ','MÁS GRAVE'),
  octave:nxCopy('OCTAVE · 12 SEMITONES','ОКТАВА · 12 ПОЛУТОНОВ','OCTAVA · 12 SEMITONOS'),
  major:nxCopy('MAJOR','МАЖОР','MAYOR'),
  minor:nxCopy('MINOR','МИНОР','MENOR'),
  beat:nxCopy('BEAT','ДОЛЯ','PULSO'),
  silence:nxCopy('REST','ПАУЗА','SILENCIO'),
  count:nxCopy('COUNT','СЧЁТ','CUENTA'),
  and:nxCopy('&','и','y'),
  sec:nxCopy('seconds','секунды','segundos'),
  fullBar:nxCopy('ONE BAR · 4 BEATS · 80 BPM','ОДИН ТАКТ · 4 ДОЛИ · 80 BPM','UN COMPÁS · 4 PULSOS · 80 BPM'),
  scroll:nxCopy('↔ Slide the diagram to explore','↔ Сдвинь схему, чтобы увидеть целиком','↔ Desliza el diagrama para explorarlo'),
  diagram:nxCopy('Learning diagram','Учебная схема','Diagrama de aprendizaje'),
  time:nxCopy('SAME TIME WINDOW','ОДИН И ТОТ ЖЕ ПРОМЕЖУТОК ВРЕМЕНИ','EL MISMO INTERVALO DE TIEMPO'),
  scalePattern:nxCopy('STEPS IN SEMITONES','ШАГИ В ПОЛУТОНАХ','PASOS EN SEMITONOS')
};

function sceneRenderer({ language, note: kitNote, spelling: kitSpelling, semitones: kitSemitones, interval: kitInterval }) {
  const nxText = (copy, values = {}) => (copy[language] || copy.en).replace(/\{(\w+)\}/g, (match, key) => values[key] ?? match);
  const nxNote = midi => kitNote(midi, { octave: false });

  function nxLabel(x,y,text,cls='nx-label',anchor='middle'){return `<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}">${nxEsc(text)}</text>`;}
  function nxLine(x1,y1,x2,y2,cls='nx-line'){return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}"/>`;}
  function nxNode(x,y,midi,{active=true,role='',group='',radius=33,label=nxNote(midi)}={}){
    return `<g class="nx-note ${active?'is-revealed':'is-pending'}" data-midi="${midi}" ${group?`data-group="${group}"`:''}><circle cx="${x}" cy="${y}" r="${radius}" class="nx-halo"/><circle cx="${x}" cy="${y}" r="${radius-5}" class="nx-node"/>${nxLabel(x,y+7,label,'nx-note-label')}${role?nxLabel(x,y+radius+27,role):''}</g>`;
  }
  function nxBracket(x1,x2,y,text){return `<path d="M${x1} ${y+10}v-10H${x2}v10" class="nx-bracket"/>${nxLabel((x1+x2)/2,y-13,text,'nx-caption')}`;}
  function nxKeyboard(active){
    const white=[60,62,64,65,67,69,71,72],black=[[61,1],[63,2],[66,4],[68,5],[70,6]];
    return `<g class="nx-mini-piano">${white.map((midi,i)=>`<g class="nx-note ${active.includes(midi)?'is-revealed':'is-pending'}" data-midi="${midi}"><rect class="nx-key" x="${160+i*85}" y="75" width="81" height="160" rx="5"/>${nxLabel(200.5+i*85,209,nxNote(midi),'nx-key-label')}</g>`).join('')}${black.map(([midi,i])=>`<g class="nx-note ${active.includes(midi)?'is-revealed':'is-pending'}" data-midi="${midi}"><rect class="nx-black-key" x="${160+i*85-27}" y="75" width="50" height="99" rx="4"/>${nxLabel(158+i*85,146,nxNote(midi),'nx-black-label')}</g>`).join('')}</g>`;
  }

  const nxPitchLabels=(notes,labels)=>notes.map((note,i)=>labels?kitSpelling(labels[i]):kitNote(note));
  const nxLabelUnit=(labels,minimum)=>Math.max(minimum,...labels.map(label=>label.length*14+24));

  // All three layers use the same cumulative-pitch x coordinates.
  function nxPitchStructure(notes,{unit=120,start,y=100,radius=33,active=()=>true,roles=[],labels,group='',numeric=false}={}) {
    const displayed=nxPitchLabels(notes,labels);
    // Allow long explicit spellings without squeezing or redistributing markers.
    unit=nxLabelUnit(displayed,unit);
    const width=Math.max(1000,(notes.at(-1)-notes[0])*unit+160);
    const layout=intervalPitchLayout(notes,{unit,start:start??(width-(notes.at(-1)-notes[0])*unit)/2});
    const drawing=layout.intervals.map((interval,index)=>`<g class="nx-interval" data-semitones="${interval.semitones}">${interval.segments.map((segment,j)=>`<line class="nx-semitone" data-unit="${j+1}" x1="${segment.start+5}" x2="${segment.end-5}" y1="${y}" y2="${y}"/>${nxLabel((segment.start+segment.end)/2,195,String(j+1),'nx-count-label')}`).join('')}${nxBracket(layout.positions[index],layout.positions[index+1],235,numeric?String(interval.semitones):kitSemitones(interval.semitones))}</g>`).join('')+notes.map((midi,i)=>nxNode(layout.positions[i],y,midi,{radius,active:active(i),role:roles[i],label:displayed[i],group})).join('');
    return {drawing,layout,width};
  }
  function nxPitchSvg(drawing,width,description,height=300){return `<svg class="nx-diagram nx-pitch-diagram" viewBox="0 0 ${width} ${height}" style="min-width:${Math.max(620,width*.8)}px" role="img" aria-label="${nxEsc(description)}">${drawing}</svg>`;}

  function nxDiagram(topic,step){
    let drawing='';
    const t=key=>nxText(NX_COPY[key]);
    const description=nxText(EXPLAINER_SCENES.find(scene=>scene.id===topic).steps[step],{C:nxNote(60),D:nxNote(62),E:nxNote(64),F:nxNote(65),G:nxNote(67),B:nxNote(71),Eb:kitSpelling('E♭')});
    if(topic==='pitch'){
      const notes=[60,64,67,72];
      const diagram=nxPitchStructure(notes,{active:i=>step===1||i===0||i===3,roles:notes.map(note=>kitNote(note))});
      return nxPitchSvg(diagram.drawing,diagram.width,description);
    }
    if(topic==='semitone'){
      const notes=step===0?[60,61]:step===1?[60,61,62]:[64,65];
      drawing=nxKeyboard(notes)+nxBracket(step===2?373:200,step===0?243:step===1?370:458,50,kitSemitones(step===1?2:1));
      drawing+=nxLabel(500,267,t('key'),'nx-caption');
    }
    if(topic==='interval'){
      const distance=step===2?7:4;
      const diagram=nxPitchStructure([60,60+distance],{roles:[t('root'),kitInterval(distance)]});
      return nxPitchSvg(diagram.drawing,diagram.width,description);
    }
    if(topic==='chord'){
      const diagram=nxPitchStructure([60,64,67],{radius:49,active:i=>i<=step,roles:[t('root'),t('third'),t('fifth')]});
      return nxPitchSvg(diagram.drawing+nxLabel(diagram.width/2,285,`${nxNote(60)} ${nxText(NX_COPY.major)}`,'nx-result'),diagram.width,description);
    }
    if(topic==='quality'){
      const examples=[[60,64,67],[60,63,67]], spellings=[undefined,['C','E♭','G']];
      const unit=nxLabelUnit(examples.flatMap((notes,i)=>nxPitchLabels(notes,spellings[i])),55);
      const sideWidth=Math.max(500,7*unit+2*Math.max(57.5,unit/2+12));
      drawing=nxLine(sideWidth,30,sideWidth,280,'nx-guide');
      for(const [side,notes] of examples.entries()){
        const group=side?'minor':'major',active=step===2||step===side;
        const diagram=nxPitchStructure(notes,{unit,start:side*sideWidth+(sideWidth-7*unit)/2,active:()=>active,
          group,numeric:true,labels:spellings[side]});
        drawing+=`<g class="${active?'':'nx-dim'}">`+diagram.drawing+nxLabel((side+.5)*sideWidth,285,`${nxNote(60)} ${t(group)}`,'nx-result')+'</g>';
      }
      return nxPitchSvg(drawing,2*sideWidth,description);
    }
    if(topic==='scale'){
      const notes=[60,62,64,65,67,69,71,72];
      const diagram=nxPitchStructure(notes,{radius:29,numeric:true,active:i=>step===0?i<4:step===1?[2,3,6,7].includes(i):true});
      const degrees=notes.map((note,i)=>nxLabel(diagram.layout.positions[i],158,String(i===7?1:i+1),'nx-muted-label')).join('');
      return nxPitchSvg(diagram.drawing+degrees,diagram.width,description);
    }
    if(topic==='rhythm'){
      const frames=explanationTimeline(topic,step).frames;
      drawing=nxLabel(500,28,t('fullBar'),'nx-caption');
      for(let beat=0;beat<=4;beat++)drawing+=nxLine(120+beat*190,58,120+beat*190,230,beat===0||beat===4?'nx-line':'nx-guide');
      for(const f of frames){
        const x=120+f.beat*190,w=f.duration/750*190;
        drawing+=`<g class="nx-beat ${f.rest?'nx-rest':''}" data-beat="${f.beat}"><rect class="nx-duration" x="${x+7}" y="95" width="${w-14}" height="94" rx="8"/>${nxLabel(x+w/2,151,f.rest?t('silence'):f.duration===375?'♪':'♩',f.rest?'nx-label':'nx-music-symbol')}${nxLabel(x+w/2,218,Number.isInteger(f.beat)?String(f.beat+1):t('and'),'nx-label')}</g>`;
      }
      drawing+=nxLabel(75,217,t('count'),'nx-label','end')+nxBracket(120,880,257,'4/4');
    }
    if(topic==='tempo'){
      drawing=nxLabel(500,20,t('time'),'nx-caption');
      [60,90,120].forEach((bpm,row)=>{
        const y=72+row*68,active=row===step;
        drawing+=`<g class="${active?'nx-tempo-active':'nx-dim'}">`+nxLabel(75,y+6,`${bpm} BPM`,'nx-caption')+nxLine(170,y,925,y);
        for(let beat=0;beat<4;beat++){const x=170+beat*60000/bpm/1000*235;drawing+=`<g class="${active?'nx-beat':''}" data-beat="${beat}"><circle class="nx-pulse" cx="${x}" cy="${y}" r="17"/>${nxLabel(x,y+5,String(beat+1),'nx-label')}</g>`;}
        drawing+='</g>';
      });
      for(let second=0;second<4;second++)drawing+=nxLabel(170+second*235,277,String(second),'nx-muted-label');
      drawing+=nxLabel(75,277,t('sec'),'nx-label');
    }
    return `<svg class="nx-diagram" viewBox="0 0 1000 300" role="img" aria-label="${nxEsc(description)}">${drawing}</svg>`;
  }

  return { nxText, nxNote, nxPitchStructure, nxPitchSvg, nxDiagram };
}

class NotaExplainer extends NotaControl {
  static observedAttributes=[...NotaControl.observedAttributes,'topic','disabled','complete-label','interval-structure'];
  constructor(){super();this.step=0;this.complete=false;this.playing=false;this.timers=new Set();}
  get scene(){return EXPLAINER_SCENES.find(scene=>scene.id===this.getAttribute('topic'))||EXPLAINER_SCENES.find(scene=>scene.id==='chord');}
  get intervalStructure(){
    if(!this.hasAttribute('interval-structure'))return null;
    try{return validateIntervalStructure(JSON.parse(this.getAttribute('interval-structure')));}catch(error){return {error:error.message};}
  }
  render(){
    const { nxText } = sceneRenderer(this.notaLocale);
    this.innerHTML=`<section class="nx-console specimen" aria-label="${nxEsc(nxText(NX_COPY.name))}">
      <header class="nx-heading"><div class="panel-title"><span class="part-number">11</span><h2 data-copy="name"></h2></div><span class="nx-model">NOTA / EDU–01</span><i class="panel-screw" aria-hidden="true"></i></header>
      <p class="panel-description" data-copy="intro"></p>
      <div class="nx-topics" role="group">${EXPLAINER_SCENES.map(scene=>`<button type="button" class="nk-hit" data-topic="${scene.id}" aria-pressed="false"><span aria-hidden="true">${scene.mark}</span><strong></strong></button>`).join('')}</div>
      <div class="nx-glass">
        <div class="nx-screen-meta"><span><i class="nk-screen-power" aria-hidden="true"></i><span data-copy="demo"></span><b class="nx-topic-name"></b></span><span class="nx-step-count"></span></div>
        <div class="nx-copy" aria-live="polite" aria-atomic="true"><h3></h3><p></p></div>
        <div class="nx-stage" tabindex="0" role="region"></div><p class="nx-scroll-hint" data-copy="scroll"></p>
        <p class="nx-principle"><span data-copy="remember"></span><strong></strong></p>
        <div class="nx-steps" role="group">${[0,1,2].map(i=>`<button type="button" class="nk-hit" data-step="${i}"><span class="nx-step-light" aria-hidden="true"></span><span class="nx-step-number" aria-hidden="true">0${i+1}</span><span class="nx-step-label"></span></button>`).join('')}</div>
      </div>
      <footer class="nx-transport"><div class="nx-audition"><button type="button" class="nk-button nk-hit" data-action="listen" aria-pressed="false"></button><p class="nx-play-hint" role="status"></p></div><div class="nx-navigation"><button type="button" class="nk-button nk-secondary nk-hit" data-action="previous" data-copy="back"></button><button type="button" class="nk-button nk-secondary nk-hit" data-action="next"></button></div></footer>
    </section>`;
  }
  sync(){
    if(!this.querySelector('.nx-glass'))return;
    const { spelling: kitSpelling, note: kitNote, semitones: kitSemitones } = this.notaLocale;
    const { nxText, nxNote, nxPitchStructure, nxPitchSvg, nxDiagram } = sceneRenderer(this.notaLocale);
    const scene=this.scene;
    const values={C:nxNote(60),D:nxNote(62),E:nxNote(64),F:nxNote(65),G:nxNote(67),B:nxNote(71),Eb:kitSpelling('E♭')};
    this.querySelectorAll('[data-copy]').forEach(el=>el.textContent=nxText(NX_COPY[el.dataset.copy]));
    this.querySelector('.nx-console').setAttribute('aria-label',nxText(NX_COPY.name));
    this.querySelector('.nx-topics').setAttribute('aria-label',nxText(NX_COPY.topics));
    this.querySelectorAll('[data-topic]').forEach(button=>{const current=EXPLAINER_SCENES.find(s=>s.id===button.dataset.topic);button.querySelector('strong').textContent=nxText(current.name);button.setAttribute('aria-pressed',String(current===scene));});
    this.querySelector('.nx-topic-name').textContent=`/ ${nxText(scene.name)}`;
    this.querySelector('.nx-step-count').textContent=this.complete?nxText(NX_COPY.complete):nxText(NX_COPY.step,{n:String(this.step+1).padStart(2,'0')});
    this.querySelector('.nx-copy h3').textContent=nxText(scene.title);
    this.querySelector('.nx-copy p').textContent=nxText(scene.steps[this.step],values);
    this.querySelector('.nx-stage').setAttribute('aria-label',nxText(NX_COPY.diagram));
    const structure=this.intervalStructure;
    if(structure){
      const title=nxText(nxCopy('Intervals in semitones','Интервалы в полутонах','Intervalos en semitonos'));
      this.querySelector('.nx-copy h3').textContent=title;
      this.querySelector('.nx-copy p').textContent=structure.error||structure.intervals.map(gap=>kitSemitones(gap)).join(' + ');
      this.querySelector('.nx-topic-name').textContent=`/ ${title}`;
      this.querySelector('.nx-step-count').textContent='';
      const diagram=structure.error?null:nxPitchStructure(structure.notes,{radius:49,labels:structure.labels});
      this.querySelector('.nx-stage').innerHTML=diagram?nxPitchSvg(diagram.drawing,diagram.width,structure.notes.map((note,i)=>structure.labels?.[i]||kitNote(note)).join(' → ')):'';
    }else this.querySelector('.nx-stage').innerHTML=nxDiagram(scene.id,this.step);
    this.querySelector('.nx-principle strong').textContent=structure?nxText(NX_COPY.key):nxText(scene.takeaway);
    this.querySelector('.nx-glass').classList.toggle('is-complete',this.complete);
    this.querySelector('.nx-steps').setAttribute('aria-label',nxText(NX_COPY.step,{n:this.step+1}));
    this.querySelectorAll('[data-step]').forEach((button,i)=>{button.querySelector('.nx-step-label').textContent=nxText(scene.labels[i]);button.setAttribute('aria-current',i===this.step?'step':'false');});
    this.querySelectorAll('button').forEach(button=>button.disabled=this.disabled);
    this.querySelector('[data-action=previous]').disabled=this.disabled||this.step===0;
    this.querySelector('[data-action=next]').textContent=this.step===2&&this.hasAttribute('complete-label')?this.getAttribute('complete-label'):nxText(this.complete?NX_COPY.again:this.step===2?NX_COPY.done:NX_COPY.next);
    this.syncPlayback();
  }
  localize(){this.stop();this.sync();}
  attributeChangedCallback(name,oldValue,newValue){
    if(oldValue===newValue)return;
    if(name==='topic'){this.step=0;this.complete=false;}
    if(this.controller){this.stop();super.attributeChangedCallback();}
  }
  syncPlayback(){
    const { nxText } = sceneRenderer(this.notaLocale);
    const button=this.querySelector('[data-action=listen]');if(!button)return;
    button.textContent=nxText(this.playing?NX_COPY.stop:NX_COPY.listen);
    button.setAttribute('aria-pressed',String(this.playing));
    button.disabled=this.disabled||Boolean(this.intervalStructure?.error);
    this.querySelector('.nx-play-hint').textContent=nxText(this.playing?NX_COPY.playing:this.complete?NX_COPY.completeHint:NX_COPY.ready);
  }
  later(callback,ms){const id=setTimeout(()=>{this.timers.delete(id);callback();},ms);this.timers.add(id);}
  clearHighlight(){this.querySelectorAll('.is-playing').forEach(el=>el.classList.remove('is-playing'));}
  stop(){
    const wasPlaying=this.playing;this.timers.forEach(clearTimeout);this.timers.clear();this.playing=false;this.clearHighlight();
    if(wasPlaying)this.emit('explainstop',{});this.syncPlayback();
  }
  play(){
    if(this.disabled||this.intervalStructure?.error)return;
    this.stop();this.playing=true;this.emit('explainstart',{topic:this.scene.id});this.syncPlayback();
    const structure=this.intervalStructure;
    const timeline=structure?{frames:[...structure.notes.map((note,i)=>({at:i*600,duration:500,notes:[note]})),{at:structure.notes.length*600,duration:1000,notes:structure.notes}],duration:structure.notes.length*600+1100}:explanationTimeline(this.scene.id,this.step);
    for(const frame of timeline.frames){
      this.later(()=>{
        this.clearHighlight();
        this.querySelectorAll('.nx-note').forEach(node=>{if(frame.notes?.includes(Number(node.dataset.midi))&&(!frame.group||node.dataset.group===frame.group))node.classList.add('is-playing');});
        this.querySelectorAll('.nx-beat').forEach(node=>{if(Number(node.dataset.beat)===frame.beat)node.classList.add('is-playing');});
        this.emit('explainframe',frame);
      },frame.at);
      this.later(()=>this.clearHighlight(),frame.at+frame.duration-5);
    }
    this.later(()=>this.stop(),timeline.duration);
  }
  changeStep(step){this.stop();this.step=Math.max(0,Math.min(2,step));this.complete=false;this.sync();this.emit('explainstep',{topic:this.scene.id,step:this.step});}
  bind(){
    this.on(this,'click',event=>{
      const button=event.target.closest('button');if(!button||button.disabled||this.disabled)return;
      if(button.dataset.topic){this.setAttribute('topic',button.dataset.topic);return;}
      if(button.dataset.step!==undefined){this.changeStep(Number(button.dataset.step));return;}
      const action=button.dataset.action;
      if(action==='listen'){if(this.playing)this.stop();else this.play();}
      if(action==='previous')this.changeStep(this.step-1);
      if(action==='next'){
        if(this.complete&&!this.hasAttribute('complete-label'))this.changeStep(0);
        else if(this.step<2)this.changeStep(this.step+1);
        else{this.stop();this.complete=true;this.sync();this.emit('explaincomplete',{topic:this.scene.id});}
      }
    });
    this.on(this,'keydown',event=>{
      if(this.disabled||!event.target.matches('[data-topic],[data-step]'))return;
      const buttons=[...event.target.parentElement.querySelectorAll('button')];let index=buttons.indexOf(event.target);
      if(event.key==='ArrowRight')index=(index+1)%buttons.length;else if(event.key==='ArrowLeft')index=(index-1+buttons.length)%buttons.length;else if(event.key==='Home')index=0;else if(event.key==='End')index=buttons.length-1;else return;
      event.preventDefault();buttons[index].click();buttons[index].focus();
    });
    this.on(window,'blur',()=>this.stop());
    this.on(document,'visibilitychange',()=>{if(document.hidden)this.stop();});
    this.on(window,'pagehide',()=>this.stop());
  }
  disconnectedCallback(){this.stop();super.disconnectedCallback();}
}
if(!customElements.get('nota-explainer'))customElements.define('nota-explainer',NotaExplainer);
