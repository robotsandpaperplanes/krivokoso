import { getKitPreferences, bindKitText } from './kit-i18n.js';

const ROOM_COPY={
  skip:['Go to lesson','К уроку','Ir a la lección'],
  explanation:['Explanation','Объяснение','Explicación'],
  practice:['Practice','Практика','Práctica'],
  result:['Result','Результат','Resultado'],
  intro:['Explore the three steps. Your instrument opens when you move to practice.','Изучи три шага. Инструмент появится, когда ты перейдёшь к практике.','Explora los tres pasos. El instrumento aparecerá al pasar a la práctica.'],
  summary:['Three notes make a chord. Now try it yourself.','Три ноты составляют аккорд. Теперь попробуй сам.','Tres notas forman un acorde. Ahora inténtalo.'],
  review:['↶ Review explanation','↶ К объяснению','↶ Ver explicación'],
  continue:['To practice →','К практике →','A practicar →'],
  success:['Your first chord is ready','Первый аккорд готов','Tu primer acorde está listo'],
  successHint:['Practice completed. You can repeat it or try the other instrument.','Практика пройдена. Можно повторить или попробовать другой инструмент.','Práctica completada. Puedes repetirla o probar el otro instrumento.'],
  repeat:['↺ Try again','↺ Повторить задание','↺ Repetir ejercicio'],
  stages:['Lesson stages','Этапы урока','Etapas de la lección']
};
const roomText=key=>ROOM_COPY[key][{en:0,ru:1,es:2}[getKitPreferences().language]||0];

/** Coordinates the existing monitors and instrument without rebuilding their DOM.
 * roomphase announces a visibility change; roomcomplete announces a correct answer.
 * State is intentionally session-local in this prototype. */
class NotaLessonRoom extends HTMLElement {
  constructor(){super();this.phase='explanation';this.unlocked=false;this.completed=false;}
  connectedCallback(){
    this.controller?.abort();this.controller=new AbortController();
    const on=(target,name,fn)=>target.addEventListener(name,fn,{signal:this.controller.signal});
    this.updateRoomTranslations=bindKitText(this);
    on(this,'explaincomplete',()=>{this.unlocked=true;this.show('practice');});
    on(this,'click',event=>{
      const button=event.target.closest('[data-room-view]');
      if(button&&!button.disabled)this.show(button.dataset.roomView);
    });
    on(window,'nota-preferences',()=>this.sync());
    this.sync();
  }
  sync(){
    this.updateRoomTranslations();
    const skip=document.querySelector('.skip-link');if(skip)skip.textContent=roomText('skip');
    this.querySelectorAll('[data-room-copy]').forEach(node=>node.textContent=roomText(node.dataset.roomCopy));
    this.querySelector('.room-phases').setAttribute('aria-label',roomText('stages'));
    this.querySelector('#room-explanation').setAttribute('aria-label',roomText('explanation'));
    this.querySelector('#room-practice').setAttribute('aria-label',roomText('practice'));
    this.querySelector('nota-explainer').setAttribute('complete-label',roomText('continue'));
    this.querySelectorAll('.room-phases [data-room-view]').forEach(button=>{
      button.setAttribute('aria-current',button.dataset.roomView===this.phase?'step':'false');
      button.disabled=button.dataset.roomView==='practice'&&!this.unlocked;
      button.setAttribute('aria-controls',`room-${button.dataset.roomView}`);
    });
    this.querySelector('.room-completion').classList.toggle('is-complete',this.completed);
    this.querySelector('.room-success').classList.toggle('is-visible',this.completed);
    this.dataset.phase=this.phase;
  }
  show(phase){
    if(!['explanation','practice'].includes(phase)||phase===this.phase||(phase==='practice'&&!this.unlocked))return;
    const explainer=this.querySelector('nota-explainer');
    explainer.stop();
    this.phase=phase;
    this.querySelector('#room-explanation').hidden=phase!=='explanation';
    this.querySelector('#room-practice').hidden=phase!=='practice';
    this.querySelector('.room-summary').hidden=phase!=='practice';
    if(phase==='explanation'){explainer.complete=false;explainer.sync();}
    this.sync();
    this.dispatchEvent(new CustomEvent('roomphase',{bubbles:true,detail:{phase}}));
    // Focus follows the newly revealed content; hidden instruments never receive input.
    const target=phase==='practice'?this.querySelector('#room-practice'):explainer.querySelector(`[data-step="${explainer.step}"]`);
    target.focus({preventScroll:true});
    this.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  setCompleted(value){
    const changed=this.completed!==Boolean(value);this.completed=Boolean(value);this.sync();
    if(changed&&this.completed)this.dispatchEvent(new CustomEvent('roomcomplete',{bubbles:true}));
  }
  disconnectedCallback(){this.controller?.abort();}
}
if(!customElements.get('nota-lesson-room'))customElements.define('nota-lesson-room',NotaLessonRoom);
