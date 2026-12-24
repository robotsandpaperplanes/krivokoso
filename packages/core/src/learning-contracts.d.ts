/** Schema v1. Runtime validation is provided by validateLesson. */
import type { Accent, MeterId, RhythmMode } from './rhythm.ts';
export type CourseId = string;
export type LessonId = string;
export type BlockId = string;
export type ExerciseId = string;
export type ContentRevision = string;
export type LessonSchemaVersion = 1;
export type SessionStateVersion = 1;
export type LessonRunId = string;
export type AttemptId = string;

export type BlockType = 'introduction' | 'explanation' | 'definition' | 'interactive-demonstration' | 'audio-example' | 'comparison' | 'practice-instructions' | 'guided-practice' | 'independent-practice' | 'knowledge-check' | 'hint' | 'feedback' | 'summary' | 'lesson-completion';
export interface CopyConfig { text: string; details?: string; }
export interface DefinitionConfig extends CopyConfig { term: string; }
export interface RhythmDemoConfig {
  component: 'rhythm';
  meter: MeterId;
  bpm: number;
  mode: RhythmMode;
  guide?: boolean;
  accents?: Accent[];
  bridges?: boolean[];
}
export type DemoConfig = CopyConfig & ({component:'piano'|'fretboard'} | {component:'interval';rootMidi:number;value?:number} | {component:'explainer';intervalStructure:{root?:number;intervals:number[];labels?:string[]}} | RhythmDemoConfig);
type AudioStimulus = { notes: number[]; pattern: 'sequence' | 'together'; durationMs: number; };
export interface AudioConfig extends CopyConfig, AudioStimulus {}
export interface ComparisonConfig extends CopyConfig { examples: [AudioConfig & {label:string}, AudioConfig & {label:string}]; }
export interface ExerciseConfig { exerciseId: ExerciseId; }
export interface BlockConfigs {
  introduction: CopyConfig; explanation: CopyConfig; definition: DefinitionConfig;
  'interactive-demonstration': DemoConfig; 'audio-example': AudioConfig; comparison: ComparisonConfig;
  'practice-instructions': CopyConfig; 'guided-practice': ExerciseConfig; 'independent-practice': ExerciseConfig;
  'knowledge-check': ExerciseConfig; hint: CopyConfig; feedback: CopyConfig & {tone:'success'|'retry'};
  summary: CopyConfig; 'lesson-completion': CopyConfig;
}
export type BlockCompletion<K extends BlockType> = K extends 'guided-practice'|'independent-practice'|'knowledge-check' ? 'correct' : K extends 'interactive-demonstration'|'audio-example'|'comparison' ? 'interaction' : 'acknowledge';
export type LearningBlock = {[K in BlockType]: { id:BlockId; type:K; title:string; optional?:boolean; completion:BlockCompletion<K>; config:BlockConfigs[K] }}[BlockType];
interface ExerciseBase { id:ExerciseId; objective:string; instructions:string; hints:string[]; feedback:{correct:string;incorrect:string}; retry:{maxAttempts:number|null}; completion:{correctAnswers:1}; }
export interface NoteExercise extends ExerciseBase { type:'note-selection'; initial:{notes:number[]}; interaction:{instrument:'piano'|'fretboard'; mode:'pitch-class-set'|'midi-sequence'; count:number}; answer:number[]; }
export interface ChoiceExercise extends ExerciseBase { type:'choice'; initial:{choice:string|null}; interaction:{options:{value:string;label:string}[]}; answer:string; audio?: AudioStimulus; referenceAudio?: AudioStimulus; }
export type Exercise = NoteExercise | ChoiceExercise;
export interface LessonDefinition {
  schemaVersion:LessonSchemaVersion; contentVersion:ContentRevision; id:LessonId; title:string; description:string;
  track:string|null; chapter:string|null; objectives:string[]; estimatedDurationMinutes:number|null;
  prerequisites:LessonId[]; provenance:{status:'prototype'|'template'|'approved';sources:string[]};
  blocks:LearningBlock[]; exercises:Record<ExerciseId,Exercise>;
  completion:{requiredBlockIds:BlockId[]}; assessment?:{blockIds:BlockId[];passPercent:number};
}
export interface Attempt { blockId:BlockId; exerciseId:ExerciseId; attempt:number; correct:boolean; answer:number[]|string|null; hintsUsed:number; }
export interface LessonProgress { lessonId:LessonId; contentVersion:ContentRevision; completedBlockIds:BlockId[]; complete:boolean; assessment:null|{correct:number;total:number;percent:number;passed:boolean}; attempts:Attempt[]; }
/** Adapter owns availability, prerequisites, persistence, mastery and cooldown policy. */
export interface LearningEnginePort { reportProgress(progress:LessonProgress):void; }

export interface ExerciseState {
  answer: number[] | string | null;
  attempts: number;
  correct: boolean;
  hintsUsed: number;
  checked: boolean;
}

export interface BlockState {
  exercise?: ExerciseState;
  seen?: number[];
  value?: number;
}

export interface LessonAttempt extends Attempt {
  attemptId: AttemptId;
  runId: LessonRunId;
}

export interface LessonState {
  stateVersion: SessionStateVersion;
  schemaVersion: LessonSchemaVersion;
  lessonId: LessonId;
  contentVersion: ContentRevision;
  runId: LessonRunId;
  index: number;
  currentBlockId: BlockId;
  completedBlockIds: BlockId[];
  states: [BlockId, BlockState][];
  attempts: LessonAttempt[];
}

export type BlockAction =
  | { type: 'interact'; example?: number; value?: number }
  | { type: 'note'; midi: number }
  | { type: 'choice'; value: string }
  | { type: 'clear' | 'hint' | 'submit' };
