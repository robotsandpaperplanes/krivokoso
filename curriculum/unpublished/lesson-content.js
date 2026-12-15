// Recovered teaching copy stays in its source. These compositions are validation
// fixtures, not a curriculum catalog or new placement decision.
import { lessons } from './prototype.js';
import { KIT_NOTES } from '../../packages/core/src/music.js';
function block(id,type,title,config,optional=false){return {id,type,title,optional,completion:['guided-practice','independent-practice','knowledge-check'].includes(type)?'correct':['interactive-demonstration','audio-example','comparison'].includes(type)?'interaction':'acknowledge',config};}
function base(id,title,description,status='prototype'){return {schemaVersion:1,contentVersion:'1.0.0',id,title,description,track:null,chapter:null,objectives:[],estimatedDurationMinutes:null,prerequisites:[],provenance:{status,sources:['ui/src/music.js','curriculum/content/README.md']},blocks:[],exercises:{},completion:{requiredBlockIds:[]}};}
function done(l){l.completion.requiredBlockIds=l.blocks.filter(b=>!b.optional).map(b=>b.id);return l;}
function noteTask(id,objective,instructions,answer,hint,mode='pitch-class-set',correctFeedback) {return {id,type:'note-selection',objective,instructions,initial:{notes:[]},interaction:{instrument:'piano',mode,count:answer.length},answer,hints:[hint],feedback:{correct:correctFeedback??`${instructions} ${answer.map(n=>KIT_NOTES[n%12]).join(' → ')}.`,incorrect:hint},retry:{maxAttempts:null},completion:{correctAnswers:1}};}
const notesSource=lessons.find(l=>l.id==='notes'),intervalSource=lessons.find(l=>l.id==='intervals');
const notesLesson=base('prototype-notes',notesSource.title,notesSource.subtitle);
notesLesson.objectives=['Find and play C, D and E on the piano.'];
notesSource.steps.forEach((step,i)=>{
  const id=`note-${i}`;notesLesson.exercises[id]=noteTask(id,notesLesson.objectives[0],step.task,step.demo,step.hint,'pitch-class-set',step.body);
  notesLesson.blocks.push(block(`explain-${i}`,'explanation',step.title,{text:step.body}),block(`practice-${i}`,'guided-practice',step.task,{exerciseId:id}));
});
done(notesLesson);
const intervalLesson=base('prototype-intervals',intervalSource.title,intervalSource.subtitle);intervalLesson.objectives=['Play a major second, major third and perfect fifth above C.'];
intervalSource.steps.forEach((step,i)=>{
  const id=`interval-${i}`;intervalLesson.exercises[id]=noteTask(id,intervalLesson.objectives[0],step.task,step.demo,step.hint,'midi-sequence',step.body);
  intervalLesson.blocks.push(block(`explain-${i}`,'definition',step.title,{term:i===0?'Interval':i===1?'Major third':'Perfect fifth',text:step.body}),block(`listen-${i}`,'audio-example','Listen to the distance',{text:step.task,notes:step.demo,pattern:'sequence',durationMs:550}),block(`practice-${i}`,'independent-practice',step.task,{exerciseId:id}));
});done(intervalLesson);
const chordLesson=base('prototype-chord','Your first chord','Build C major from its root, third and fifth.');
chordLesson.provenance.sources.push('ui/src/lesson-app.js','ui/src/kit-explainer-data.js');
chordLesson.objectives=['Build C major using the pitch classes C, E and G.'];
chordLesson.exercises.triad=noteTask('triad',chordLesson.objectives[0],'Choose C, E and G, then check your chord.',[60,64,67],'C is the root, E the major third, and G the perfect fifth.','pitch-class-set','C, E and G form C major: a root, major third and perfect fifth.');
chordLesson.blocks=[
  block('intro','introduction','Your first chord',{text:lessons.find(l=>l.id==='chords').steps[0].body}),
  block('explore','interactive-demonstration','Explore the notes',{text:'Play C, E and G on the piano.',component:'piano'}),
  block('instructions','practice-instructions','Build the triad',{text:chordLesson.exercises.triad.instructions}),
  block('practice','guided-practice','C major',{exerciseId:'triad'}),
  block('summary','summary','Root, third, fifth',{text:lessons.find(l=>l.id==='chords').steps[2].body}),
  block('finish','lesson-completion','Lesson complete',{text:'You’ve built a C major triad.'}),
];done(chordLesson);
export const validationLessons=[notesLesson,intervalLesson,chordLesson];
const sample=intervalSource.steps[1];
function template(id,title,blocks){const l=base(`template-${id}`,title,'Editable architecture example; curriculum adoption is not approved.','template');l.objectives=['Recognize and play the major third C → E.'];l.blocks=blocks;l.exercises.third=noteTask('third',l.objectives[0],sample.task,[60,64],sample.hint,'midi-sequence',sample.body);return done(l);}
const explanation=()=>block('explanation','explanation',sample.title,{text:sample.body,details:sample.hint});
const demo=()=>block('demo','interactive-demonstration','Explore semitone distance',{text:sample.body,component:'interval',rootMidi:60,value:4});
const listen=()=>block('listen','audio-example','Listen first',{text:sample.task,notes:[60,64],pattern:'sequence',durationMs:550});
const practice=(type='guided-practice')=>block('practice',type,'Play the major third',{exerciseId:'third'});
const summary=()=>block('summary','summary','A major third',{text:sample.body});
const theory=template('theory','Theory-focused lesson',[block('intro','introduction','A little more room',{text:sample.task}),explanation(),demo(),summary()]);
const guided=template('guided','Guided practice lesson',[block('instructions','practice-instructions','Your task',{text:sample.task}),practice(),explanation(),summary()]);
const ear=template('ear','Ear-training lesson',[listen(),block('check','knowledge-check','Identify the distance',{exerciseId:'identify'}),explanation()]);
ear.exercises.identify={id:'identify',type:'choice',objective:'Identify an interval by listening.',instructions:'What interval did you hear?',initial:{choice:null},interaction:{options:[{value:'second',label:'Major second'},{value:'third',label:'Major third'},{value:'fifth',label:'Perfect fifth'}]},answer:'third',hints:['Count four semitones from C to E.'],feedback:{correct:'C → E spans four semitones: a major third.',incorrect:'Listen again and compare the distance from C to E.'},retry:{maxAttempts:null},completion:{correctAnswers:1}};
ear.blocks[0].config.text='Listen to two notes and identify their interval.';
const review=template('review','Knowledge review',[practice('knowledge-check'),summary()]);review.assessment={blockIds:['practice'],passPercent:100};
const mixed=template('mixed','Mixed theory and practice',[practice('independent-practice'),explanation(),listen(),demo(),summary()]);
export const lessonTemplates=[theory,guided,ear,review,mixed];
// Catalog examples exercise every registered block with the same runtime renderer.
export function catalogLesson(type){
  if(type==='interactive-demonstration'){
    const lesson=base('catalog-interactive-demonstration','Interactive demonstration preview','Compare the two adjacent intervals in D♭ major.','template');
    lesson.provenance.sources=['ui/COMPONENT_LIBRARY.md'];
    lesson.objectives=['Compare the four- and three-semitone gaps in a major triad.'];
    lesson.blocks=[block('preview',type,'Compare the two thirds in D♭ major',{
      text:'Listen as the notes of D♭ major play from low to high, then together. Compare the four-semitone gap from D♭ to F with the three-semitone gap from F to A♭.',
      component:'explainer',
      intervalStructure:{root:61,intervals:[4,3],labels:['D♭4','F4','A♭4']},
    })];
    return done(lesson);
  }
  if(type==='knowledge-check'){
    const lesson=base('catalog-knowledge-check','Knowledge check preview','Identify an interval by listening.','template');
    const {notes,pattern,durationMs}=ear.blocks[0].config;
    lesson.objectives=[ear.exercises.identify.objective];
    lesson.exercises.identify={...ear.exercises.identify,audio:{notes,pattern,durationMs}};
    lesson.blocks=[block('preview',type,'Identify the distance',{exerciseId:'identify'})];
    return done(lesson);
  }
  const configs={
    introduction:{text:sample.task},explanation:{text:sample.body,details:sample.hint},definition:{term:'Major third',text:sample.body},
    'audio-example':{text:sample.task,notes:[60,64],pattern:'sequence',durationMs:550},
    comparison:{text:'Compare the two distances from C.',examples:[{label:'Major second',text:intervalSource.steps[0].task,notes:[60,62],pattern:'sequence',durationMs:550},{label:'Major third',text:sample.task,notes:[60,64],pattern:'sequence',durationMs:550}]},
    'practice-instructions':{text:sample.task},'guided-practice':{exerciseId:'third'},'independent-practice':{exerciseId:'third'},
    hint:{text:sample.hint},feedback:{tone:'retry',text:sample.hint},summary:{text:sample.body},'lesson-completion':{text:'You played C and E, a major third.'},
  };
  return template(`catalog-${type}`,`${type.replaceAll('-',' ')} preview`,[block('preview',type,'C → E',configs[type])]);
}
