import { lessonVersionKey } from '@nota/core/content';
import { LessonEngine, supportsCompletion, validLessonAttemptId } from '@nota/core/lesson';
import { isCompletion, type CompletionRecord } from '@nota/core/learning';
import type { LessonDefinition, LessonState } from '@nota/core/contracts';
import { defaultPreferences, type AttemptRecord, type LearnerDocument, type Preferences } from '../learner.ts';

export type LearningOperation = { version: 1 } & (
  | { kind: 'lesson'; session: LessonState; completedAt?: string; imported?: true }
  | { kind: 'preferences'; patch: Partial<Preferences>; imported?: true }
  | { kind: 'history'; attempts: AttemptRecord[] }
  | { kind: 'credit'; completion: CompletionRecord }
);

export interface PendingOperation { id: string; payload: LearningOperation }
export interface CloudOperation extends PendingOperation { sequence: number }
export interface AccountEvidence {
  preferences: Partial<Preferences>;
  sessions: LearnerDocument['sessions'];
  completions: LearnerDocument['completions'];
  attempts: LearnerDocument['attempts'];
  revisions: LearnerDocument['revisions'];
}

export function emptyEvidence(): AccountEvidence {
  return { preferences: {}, sessions: {}, completions: {}, attempts: {}, revisions: {} };
}

export function learnerProjection(evidence: AccountEvidence): LearnerDocument {
  return {
    ...evidence, stateVersion: 1, invalidLessonKeys: [],
    preferences: { ...defaultPreferences, ...evidence.preferences },
  };
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype;
}

function hasId(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isCounter(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function invalid(): never { throw new Error('Invalid account learning evidence'); }

const validPreference: { [K in keyof Required<Preferences>]: (v: unknown) => boolean } = {
  theme: v => v === 'dark' || v === 'light',
  language: v => v === 'en' || v === 'ru' || v === 'es',
  notation: v => v === 'letters' || v === 'solfege',
  instrument: v => v === 'piano' || v === 'fretboard',
  labels: v => typeof v === 'boolean',
  sound: v => typeof v === 'boolean',
  volume: v => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100,
  feedback: v => typeof v === 'boolean',
};

function updatePreferences(evidence: AccountEvidence, patch: unknown, imported: boolean) {
  if (!record(patch)) invalid();
  const values = Object.entries(patch);
  for (const [key, value] of values) {
    if (!Object.hasOwn(validPreference, key) || !validPreference[key as keyof Preferences](value)) invalid();
  }
  for (const [key, value] of values) {
    if (!imported || !Object.hasOwn(evidence.preferences, key)) {
      Object.assign(evidence.preferences, { [key]: value });
    }
  }
}

function sameAttempt(a: AttemptRecord, b: AttemptRecord) {
  return a.lessonId === b.lessonId && a.contentVersion === b.contentVersion && a.runId === b.runId &&
    a.blockId === b.blockId && a.exerciseId === b.exerciseId && a.attempt === b.attempt &&
    a.correct === b.correct && a.hintsUsed === b.hintsUsed && JSON.stringify(a.answer) === JSON.stringify(b.answer);
}

function checkAttempt(attempt: AttemptRecord) {
  if (!record(attempt) || !hasId(attempt.lessonId) || !hasId(attempt.contentVersion) || !hasId(attempt.runId) ||
    !hasId(attempt.blockId) || !hasId(attempt.exerciseId) || !isCounter(attempt.attempt) || attempt.attempt === 0 ||
    !isCounter(attempt.hintsUsed) || typeof attempt.correct !== 'boolean' || !validLessonAttemptId(attempt) ||
    !(attempt.answer === null || hasId(attempt.answer) ||
      (Array.isArray(attempt.answer) && Array.from(attempt.answer).every(n => isCounter(n) && n <= 127)))) invalid();
}

function addAttempts(evidence: AccountEvidence, attempts: AttemptRecord[]) {
  const incoming = new Map<string, AttemptRecord>();
  for (const attempt of attempts) {
    checkAttempt(attempt);
    const previous = incoming.get(attempt.attemptId) ?? evidence.attempts[attempt.attemptId];
    if (previous && !sameAttempt(previous, attempt)) invalid();
    incoming.set(attempt.attemptId, attempt);
  }
  for (const [key, attempt] of incoming) evidence.attempts[key] ??= attempt;
}

function applyLesson(evidence: AccountEvidence, operation: Extract<LearningOperation, { kind: 'lesson' }>,
  lessons: ReadonlyMap<string, LessonDefinition>) {
  const { session, completedAt, imported } = operation;
  if ((imported !== undefined && imported !== true) || !record(session) ||
    !hasId(session.lessonId) || !hasId(session.contentVersion) || !hasId(session.runId) ||
    session.stateVersion !== 1 || session.schemaVersion !== 1 || !hasId(session.currentBlockId) ||
    !isCounter(session.index) || !Array.isArray(session.states) || !Array.isArray(session.completedBlockIds) ||
    !Array.isArray(session.attempts)) invalid();
  const key = lessonVersionKey({ id: session.lessonId, contentVersion: session.contentVersion });
  const lesson = lessons.get(key);
  const engine = lesson && new LessonEngine(lesson, { saved: session });
  if (new Set(session.attempts.map(attempt => attempt.attemptId)).size !== session.attempts.length ||
    session.attempts.some(attempt => attempt.runId !== session.runId)) invalid();
  let credit: CompletionRecord | undefined;
  if (completedAt !== undefined) {
    credit = { lessonId: session.lessonId, contentVersion: session.contentVersion, runId: session.runId, completedAt };
    if (!isCompletion({ id: session.lessonId, contentVersion: session.contentVersion }, credit) ||
      (engine && !engine.progress.complete)) invalid();
  }
  addAttempts(evidence, session.attempts.map(attempt => ({ ...attempt, lessonId: session.lessonId, contentVersion: session.contentVersion })));
  if (credit && engine) evidence.completions[key] ??= credit;
  // Foreign revisions stay in the operation history. Only current authored definitions enter the view.
  if (lesson && (!imported || !Object.hasOwn(evidence.sessions, key))) {
    evidence.sessions[key] = session;
    evidence.revisions[key] = (evidence.revisions[key] ?? 0) + 1;
  }
}

export function applyLearningOperation(evidence: AccountEvidence, operation: LearningOperation,
  lessons: ReadonlyMap<string, LessonDefinition>) {
  if (!record(operation) || operation.version !== 1) invalid();
  switch (operation.kind) {
    case 'lesson': return applyLesson(evidence, operation, lessons);
    case 'preferences':
      if (operation.imported !== undefined && operation.imported !== true) invalid();
      return updatePreferences(evidence, operation.patch, operation.imported === true);
    case 'history':
      if (!Array.isArray(operation.attempts) || operation.attempts.length > 100) invalid();
      return addAttempts(evidence, operation.attempts);
    case 'credit': {
      const completion = operation.completion;
      if (!record(completion) || !hasId(completion.lessonId) || !hasId(completion.contentVersion)) invalid();
      const reference = { id: completion.lessonId, contentVersion: completion.contentVersion };
      if (!isCompletion(reference, completion)) invalid();
      const key = lessonVersionKey(reference);
      const lesson = lessons.get(key);
      if (!lesson || evidence.completions[key]) return;
      const attempts = Object.values(evidence.attempts).filter(attempt =>
        attempt.lessonId === completion.lessonId && attempt.contentVersion === completion.contentVersion &&
        attempt.runId === completion.runId &&
        attempt.attemptId === JSON.stringify([attempt.runId, attempt.blockId, attempt.attempt]));
      // Earlier guest repeats retain a first-credit record and its graded submissions.
      attempts.sort((a, b) => a.attempt - b.attempt);
      if (!attempts.length || !supportsCompletion(lesson, attempts)) invalid();
      evidence.completions[key] = completion;
      return;
    }
    default: invalid();
  }
}

export function guestImportOperations(guest: LearnerDocument): LearningOperation[] {
  const operations: LearningOperation[] = [];
  const preferences = Object.fromEntries(Object.entries(guest.preferences).filter(([key, value]) =>
    value !== defaultPreferences[key as keyof Preferences]));
  if (Object.keys(preferences).length) operations.push({ version: 1, kind: 'preferences', patch: preferences, imported: true });

  const attempts = Object.values(guest.attempts);
  for (let i = 0; i < attempts.length; i += 100) {
    operations.push({ version: 1, kind: 'history', attempts: attempts.slice(i, i + 100) });
  }
  for (const [key, session] of Object.entries(guest.sessions)) {
    const completion = guest.completions[key];
    operations.push({
      version: 1, kind: 'lesson', session, imported: true,
      ...(completion?.runId === session.runId && { completedAt: completion.completedAt }),
    });
    if (completion && completion.runId !== session.runId) operations.push({ version: 1, kind: 'credit', completion });
  }
  return operations;
}
