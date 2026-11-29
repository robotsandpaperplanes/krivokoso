/** Schema v1. Runtime validation is provided by validateLesson. */
export type BlockType = 'introduction' | 'explanation' | 'definition' | 'interactive-demonstration' | 'audio-example' | 'comparison' | 'practice-instructions' | 'guided-practice' | 'independent-practice' | 'knowledge-check' | 'hint' | 'feedback' | 'summary' | 'lesson-completion';
export interface CopyConfig { text: string; details?: string; }
export interface DefinitionConfig extends CopyConfig { term: string; }
export type DemoConfig = CopyConfig & ({component:'piano'|'fretboard'} | {component:'interval';rootMidi:number;value?:number} | {component:'explainer';intervalStructure:{root?:number;intervals:number[];labels?:string[]}});
type AudioStimulus = { notes: number[]; pattern: 'sequence' | 'together'; durationMs: number; };
export interface AudioConfig extends CopyConfig, AudioStimulus {}
export interface ComparisonConfig extends CopyConfig { examples: [AudioConfig & {label:string}, AudioConfig & {label:string}]; }
export interface ExerciseConfig { exerciseId: string; }
export interface BlockConfigs {
  introduction: CopyConfig; explanation: CopyConfig; definition: DefinitionConfig;
  'interactive-demonstration': DemoConfig; 'audio-example': AudioConfig; comparison: ComparisonConfig;
  'practice-instructions': CopyConfig; 'guided-practice': ExerciseConfig; 'independent-practice': ExerciseConfig;
  'knowledge-check': ExerciseConfig; hint: CopyConfig; feedback: CopyConfig & {tone:'success'|'retry'};
  summary: CopyConfig; 'lesson-completion': CopyConfig;
}
export type BlockCompletion<K extends BlockType> = K extends 'guided-practice'|'independent-practice'|'knowledge-check' ? 'correct' : K extends 'interactive-demonstration'|'audio-example'|'comparison' ? 'interaction' : 'acknowledge';
export type LearningBlock = {[K in BlockType]: { id:string; type:K; title:string; optional?:boolean; completion:BlockCompletion<K>; config:BlockConfigs[K] }}[BlockType];
interface ExerciseBase { id:string; objective:string; instructions:string; hints:string[]; feedback:{correct:string;incorrect:string}; retry:{maxAttempts:number|null}; completion:{correctAnswers:1}; }
export interface NoteExercise extends ExerciseBase { type:'note-selection'; initial:{notes:number[]}; interaction:{instrument:'piano'|'fretboard'; mode:'pitch-class-set'|'midi-sequence'; count:number}; answer:number[]; }
export interface ChoiceExercise extends ExerciseBase { type:'choice'; initial:{choice:string|null}; interaction:{options:{value:string;label:string}[]}; answer:string; audio?: AudioStimulus; referenceAudio?: AudioStimulus; }
export type Exercise = NoteExercise | ChoiceExercise;
export interface LessonDefinition {
  schemaVersion:1; contentVersion:string; id:string; title:string; description:string;
  track:string|null; chapter:string|null; objectives:string[]; estimatedDurationMinutes:number|null;
  prerequisites:string[]; provenance:{status:'prototype'|'template'|'approved';sources:string[]};
  blocks:LearningBlock[]; exercises:Record<string,Exercise>;
  completion:{requiredBlockIds:string[]}; assessment?:{blockIds:string[];passPercent:number};
}
export interface Attempt { blockId:string; exerciseId:string; attempt:number; correct:boolean; answer:number[]|string|null; hintsUsed:number; }
export interface LessonProgress { lessonId:string; contentVersion:string; completedBlockIds:string[]; complete:boolean; assessment:null|{correct:number;total:number;percent:number;passed:boolean}; attempts:Attempt[]; }
/** Adapter owns availability, prerequisites, persistence, mastery and cooldown policy. */
export interface LearningEnginePort { reportProgress(progress:LessonProgress):void; }
