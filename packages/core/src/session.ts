import { applyExerciseAction, createExerciseState, validateAnswer } from './exercise-engine.js';
import { LessonSession } from './lesson-session.js';
import type {
  Attempt, BlockAction, BlockState, LessonAttempt, LessonDefinition, LessonProgress, LessonRunId, LessonState,
} from './learning-contracts.js';

export { applyExerciseAction, canSubmit, createExerciseState } from './exercise-engine.js';
export type { BlockAction, BlockState, LessonAttempt, LessonState } from './learning-contracts.js';

export type LessonAction = BlockAction | { type: 'acknowledge' } | { type: 'next' } | { type: 'previous' };
export type LessonRun = { runId: LessonRunId } | { saved: unknown };

type SessionSnapshot = Omit<LessonState, 'schemaVersion' | 'runId' | 'currentBlockId' | 'attempts'> & { attempts: Attempt[] };

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isRunId(value: unknown): value is LessonRunId {
  return typeof value === 'string' && value.trim().length > 0;
}

function identifyAttempt(runId: LessonRunId, attempt: Attempt): LessonAttempt {
  return { ...attempt, runId, attemptId: JSON.stringify([runId, attempt.blockId, attempt.attempt]) };
}

/** F01 A repeat retains the original submissions but no longer has the first run's cursor. */
export function supportsCompletion(lesson: LessonDefinition, attempts: readonly LessonAttempt[]) {
  const passed = new Set<string>();
  const latest = new Map<string, LessonAttempt>();
  for (const attempt of attempts) {
    const block = lesson.blocks.find(item => item.id === attempt.blockId);
    if (!block || !('exerciseId' in block.config) || block.config.exerciseId !== attempt.exerciseId) return false;
    const exercise = lesson.exercises[attempt.exerciseId];
    const previous = latest.get(block.id);
    if (previous?.correct || attempt.attempt !== (previous?.attempt ?? 0) + 1 ||
      attempt.hintsUsed < (previous?.hintsUsed ?? 0) || attempt.hintsUsed > exercise.hints.length ||
      validateAnswer(exercise, attempt.answer) !== attempt.correct) return false;
    latest.set(block.id, attempt);
    if (attempt.correct) passed.add(block.id);
  }
  return lesson.blocks.every(block => block.completion !== 'correct' ||
    !lesson.completion.requiredBlockIds.includes(block.id) || passed.has(block.id));
}

/** Check restored progress against the same navigation and interaction rules as act(). */
function validateHistory(lesson: LessonDefinition, state: SessionSnapshot, stored: unknown[], runId: LessonRunId) {
  const latest = new Map<string, Attempt>();
  const completed = new Set(state.completedBlockIds);
  const required = new Set(lesson.completion.requiredBlockIds);
  const interaction = new Map(state.states);

  for (const [index, attempt] of state.attempts.entries()) {
    const record = stored[index];
    const last = latest.get(attempt.blockId);
    const { attemptId } = identifyAttempt(runId, attempt);
    const exercise = lesson.exercises[attempt.exerciseId];
    if (!isRecord(record) || record.runId !== runId || record.attemptId !== attemptId ||
      attempt.attempt !== (last?.attempt ?? 0) + 1 || last?.correct || attempt.hintsUsed < (last?.hintsUsed ?? 0) ||
      validateAnswer(exercise, attempt.answer) !== attempt.correct) {
      throw new Error('Saved exercise history is invalid');
    }
    latest.set(attempt.blockId, attempt);
  }

  // F07 Back moves the cursor but cannot erase evidence of having reached a later block.
  let furthest = state.index;
  for (const [index, { id }] of lesson.blocks.entries()) {
    if (completed.has(id) || interaction.has(id) || latest.has(id)) furthest = Math.max(furthest, index);
  }
  for (const [index, block] of lesson.blocks.entries()) {
    const { id } = block;
    if (index < furthest && required.has(id) && !completed.has(id)) {
      throw new Error('Saved lesson cursor skips a required block');
    }
    if (block.type === 'comparison' && completed.has(id) !== (interaction.get(id)?.seen?.length === block.config.examples.length)) {
      throw new Error('Saved comparison completion does not match the played examples');
    }
    if (!('exerciseId' in block.config)) continue;
    const last = latest.get(id);
    const current = interaction.get(id)?.exercise;
    const correct = last?.correct ?? false;
    if ((current?.attempts ?? 0) !== (last?.attempt ?? 0) || (current?.correct ?? false) !== correct ||
      completed.has(id) !== correct || (current && current.hintsUsed < (last?.hintsUsed ?? 0)) ||
      (block.type === 'independent-practice' && current?.hintsUsed) ||
      (correct && !current?.checked) ||
      (current?.checked && (!last || JSON.stringify(current.answer) !== JSON.stringify(last.answer)))) {
      throw new Error('Saved exercise state does not match the recorded attempts');
    }
  }
}

/** Drives the shared schema-v1 session without a renderer or a storage dependency. */
export class LessonEngine {
  readonly #session: LessonSession;
  readonly lesson: LessonDefinition;
  readonly runId: LessonRunId;

  constructor(lesson: LessonDefinition, run: LessonRun) {
    if ('saved' in run) {
      const { saved } = run;
      if (!isRecord(saved) || !isRunId(saved.runId) || saved.schemaVersion !== lesson.schemaVersion || !Array.isArray(saved.attempts)) {
        throw new Error('Saved lesson run is invalid');
      }
      this.#session = LessonSession.restore(lesson, saved);
      if (saved.currentBlockId !== lesson.blocks[this.#session.index].id) {
        throw new Error('Saved lesson cursor does not match this revision');
      }
      this.runId = saved.runId;
      validateHistory(lesson, this.#sessionSnapshot(), saved.attempts, this.runId);
    } else {
      if (!isRunId(run.runId)) throw new Error('A lesson run ID is required');
      this.runId = run.runId;
      this.#session = new LessonSession(lesson);
    }
    this.lesson = this.#session.lesson as LessonDefinition;
  }

  #sessionSnapshot(): SessionSnapshot { return this.#session.exportState() as SessionSnapshot; }
  get block() { return this.lesson.blocks[this.#session.index]; }
  get blockState(): BlockState { return structuredClone(this.#session.states.get(this.block.id) ?? {}); }
  get progress(): Omit<LessonProgress, 'attempts'> & { currentBlockIndex: number; currentBlockId: string; attempts: LessonAttempt[] } {
    const { attempts, ...progress } = this.#session.snapshot();
    return { ...progress, attempts: attempts.map(attempt => identifyAttempt(this.runId, attempt)) };
  }
  get canAdvance() {
    return !this.lesson.completion.requiredBlockIds.includes(this.block.id) || this.#session.completed.has(this.block.id);
  }
  serialize(): LessonState {
    const { attempts, ...state } = this.#sessionSnapshot();
    return { ...state, schemaVersion: this.lesson.schemaVersion, runId: this.runId, currentBlockId: this.block.id,
      attempts: attempts.map(attempt => identifyAttempt(this.runId, attempt)) };
  }

  act(action: LessonAction) {
    const session = this.#session;
    const block = this.block;
    if (action.type === 'next') {
      if (this.canAdvance && session.index < this.lesson.blocks.length - 1) session.index++;
      return;
    }
    if (action.type === 'previous') {
      if (session.index > 0) session.index--;
      return;
    }
    if (action.type === 'acknowledge') {
      if (block.completion === 'acknowledge') session.completeBlock(block.id);
      return;
    }
    if (action.type === 'interact') {
      if (block.completion !== 'interaction') return;
      const state = this.blockState;
      if (block.type === 'comparison') {
        if (action.example !== 0 && action.example !== 1) return;
        state.seen = [...new Set([...(state.seen ?? []), action.example])];
        session.states.set(block.id, state);
        if (state.seen.length < 2) return;
      }
      if (block.type === 'interactive-demonstration' && block.config.component === 'interval' && action.value !== undefined) {
        if (!Number.isInteger(action.value) || action.value < 0 || action.value > 12) return;
        state.value = action.value;
        session.states.set(block.id, state);
      }
      session.completeBlock(block.id);
      return;
    }
    if ('exerciseId' in block.config) {
      const exercise = this.lesson.exercises[block.config.exerciseId];
      const state = this.blockState;
      state.exercise ??= createExerciseState(exercise);
      const attempt = applyExerciseAction(exercise, state.exercise, action, block.type !== 'independent-practice');
      session.states.set(block.id, state);
      if (attempt) session.recordAttempt(block.id, attempt);
    }
  }
}
