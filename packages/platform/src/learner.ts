import { lessonVersionKey } from '@nota/core/content';
import { LessonEngine, supportsCompletion } from '@nota/core/lesson';
import { isCompletion, type CourseProgressEvidence, type CompletionRecord } from '@nota/core/learning';
import type { AttemptId, ContentRevision, LessonAttempt, LessonId, LessonDefinition, LessonState } from '@nota/core/contracts';

export interface LearnerIdentity { scope: string; kind: 'guest' | 'account'; }
export interface IdentityService { current(): Promise<LearnerIdentity>; }
export const localGuest: IdentityService = { async current() { return { scope: 'local-guest', kind: 'guest' }; } };

export interface Preferences {
  theme: 'dark' | 'light';
  language: 'en' | 'ru' | 'es';
  notation: 'letters' | 'solfege';
  instrument: 'piano' | 'fretboard';
  /** Free exploration only. Individual exercises own their label policy. */
  labels?: boolean;
  sound: boolean;
  volume: number;
  feedback: boolean;
}

export const defaultPreferences: Readonly<Preferences> = {
  theme: 'dark', language: 'en', notation: 'letters', instrument: 'piano', sound: true, volume: 65, feedback: true,
};

/** Historical answers remain readable even after opening a different run. */
export interface AttemptRecord extends LessonAttempt {
  lessonId: LessonId;
  contentVersion: ContentRevision;
}

export interface LearnerDocument extends CourseProgressEvidence {
  /** F01 Read-only projection, never persisted. */
  invalidLessonKeys: string[];
  stateVersion: 1;
  preferences: Preferences;
  sessions: Record<string, LessonState>;
  completions: Record<string, CompletionRecord>;
  attempts: Record<AttemptId, AttemptRecord>;
  revisions: Record<string, number>;
}

export interface LearnerRepository {
  read(): Promise<LearnerDocument>;
  savePreferences(patch: Partial<Preferences>): Promise<void>;
  saveLesson(session: LessonState, expectedRevision: number, completedAt?: string): Promise<number>;
  dispose(): void;
}

export class LessonWriteConflict extends Error {
  constructor() { super('The lesson was updated in another window.'); }
}

export class LearnerStorageError extends Error {
  constructor(message: string, cause?: unknown) {
    super(message, { cause });
    this.name = 'LearnerStorageError';
  }
}

interface StoredLearnerDocument extends Omit<LearnerDocument, 'sessions' | 'invalidLessonKeys'> {
  sessions: Record<string, Omit<LessonState, 'attempts'> & { attemptIds: AttemptId[] }>;
}

function emptyDocument(): StoredLearnerDocument {
  return { stateVersion: 1, preferences: { ...defaultPreferences }, sessions: {}, completions: {}, attempts: {}, revisions: {} };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype;
}

function normalizePreferences(value?: Readonly<Preferences>): Preferences {
  const p = value ?? defaultPreferences;
  return {
    theme: p.theme === 'light' ? 'light' : 'dark',
    language: p.language === 'ru' || p.language === 'es' ? p.language : 'en',
    notation: p.notation === 'solfege' ? 'solfege' : 'letters',
    instrument: p.instrument === 'fretboard' ? 'fretboard' : 'piano',
    ...(typeof p.labels === 'boolean' && { labels: p.labels }),
    sound: typeof p.sound === 'boolean' ? p.sound : defaultPreferences.sound,
    volume: Number.isFinite(p.volume) ? Math.min(100, Math.max(0, p.volume)) : defaultPreferences.volume,
    feedback: typeof p.feedback === 'boolean' ? p.feedback : defaultPreferences.feedback,
  };
}

function readDocument(value: unknown): StoredLearnerDocument {
  if (value === undefined) return emptyDocument();
  if (!isRecord(value) || value.stateVersion !== 1 ||
    !isRecord(value.sessions) || !isRecord(value.completions) || !isRecord(value.attempts) || !isRecord(value.revisions)) {
    throw new LearnerStorageError('Unsupported Nota learner record.');
  }
  return value as unknown as StoredLearnerDocument;
}

function id(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function counter(value: number) {
  return Number.isSafeInteger(value) && value >= 0;
}

function distinctIds(value: unknown): value is string[] {
  return Array.isArray(value) && new Set(value).size === value.length && Array.from(value).every(id);
}

function validAttempt(key: string, value: AttemptRecord) {
  if (!isRecord(value) || !id(value.lessonId) || !id(value.contentVersion) || !id(value.runId) ||
    !id(value.blockId) || !id(value.exerciseId) || !counter(value.attempt) || !value.attempt ||
    !counter(value.hintsUsed) || typeof value.correct !== 'boolean') return false;
  const { answer } = value;
  return key === value.attemptId && key === JSON.stringify([value.runId, value.blockId, value.attempt]) &&
    (answer === null || id(answer) || (Array.isArray(answer) && Array.from(answer).every(n => counter(n) && n <= 127)));
}

// F01 A cursor, its revision, and first credit form one writable unit. Validate the
// stored representation before exposing it or allowing a replacement on that key.
function restoreLesson(document: StoredLearnerDocument, key: string, lesson?: LessonDefinition) {
  // Core restore throws for invalid authored references, answers and history.
  try { return validateEvidence(document, key, lesson); }
  catch { return; }
}

function validateEvidence(document: StoredLearnerDocument, key: string, lesson?: LessonDefinition) {
  const cursor = document.sessions[key];
  const revision = document.revisions[key];
  if (!isRecord(cursor) || cursor.stateVersion !== 1 || cursor.schemaVersion !== 1 || !counter(revision) ||
    !id(cursor.lessonId) || !id(cursor.contentVersion) || !id(cursor.runId) || !id(cursor.currentBlockId) ||
    !counter(cursor.index) || !distinctIds(cursor.attemptIds) || !distinctIds(cursor.completedBlockIds) ||
    !Array.isArray(cursor.states) || !cursor.states.every(pair => Array.isArray(pair) && pair.length === 2 && isRecord(pair[1])) ||
    !distinctIds(cursor.states.map(pair => pair[0]))) return;

  const { attemptIds, ...state } = cursor;
  const reference = { id: cursor.lessonId, contentVersion: cursor.contentVersion };
  if (lessonVersionKey(reference) !== key) return;
  const attempts: LessonAttempt[] = [];
  const latest = new Map<string, LessonAttempt>();
  for (const attemptId of attemptIds) {
    const record = document.attempts[attemptId];
    if (!validAttempt(attemptId, record) || record.lessonId !== cursor.lessonId ||
      record.contentVersion !== cursor.contentVersion || record.runId !== cursor.runId) return;
    const { lessonId, contentVersion, ...attempt } = record;
    const previous = latest.get(attempt.blockId);
    if (attempt.attempt !== (previous?.attempt ?? 0) + 1 || previous?.correct ||
      (previous && (previous.exerciseId !== attempt.exerciseId || attempt.hintsUsed < previous.hintsUsed))) return;
    latest.set(attempt.blockId, attempt);
    attempts.push(attempt);
  }
  const session = { ...state, attempts };
  // F07 Only a matching authored revision can verify navigation, grading and block state.
  const engine = lesson && new LessonEngine(lesson, { saved: session });
  const completion = document.completions[key];
  if (Object.hasOwn(document.completions, key)) {
    if (!isCompletion(reference, completion)) return;
    if (completion.runId === cursor.runId && engine && !engine.progress.complete) return;
  }

  // Repeats replace the cursor, never the first completion or its immutable submissions.
  const creditAttempts: AttemptRecord[] = [];
  let activeAttempts = 0;
  for (const [attemptId, record] of Object.entries(document.attempts)) {
    if (record?.lessonId !== cursor.lessonId || record.contentVersion !== cursor.contentVersion) continue;
    if (!validAttempt(attemptId, record)) return;
    if (record.runId === cursor.runId) activeAttempts++;
    else if (record.runId === completion?.runId) creditAttempts.push(record);
  }
  if (activeAttempts !== attempts.length) return;
  if (completion && completion.runId !== cursor.runId &&
    !(lesson ? supportsCompletion(lesson, creditAttempts) : creditAttempts.length)) return;
  return { session, revision, completion };
}

function hydrate(document: StoredLearnerDocument, lessons: readonly LessonDefinition[]): LearnerDocument {
  const result: LearnerDocument = {
    ...emptyDocument(), sessions: {}, invalidLessonKeys: [], preferences: normalizePreferences(document.preferences),
  };
  const keys = new Set([...Object.keys(document.sessions), ...Object.keys(document.completions), ...Object.keys(document.revisions)]);
  for (const key of keys) {
    const restored = restoreLesson(document, key, lessons.find(item => lessonVersionKey(item) === key));
    if (!restored) { result.invalidLessonKeys.push(key); continue; }
    result.sessions[key] = restored.session;
    result.revisions[key] = restored.revision;
    if (restored.completion) result.completions[key] = restored.completion;
  }
  for (const [attemptId, record] of Object.entries(document.attempts)) {
    if (validAttempt(attemptId, record)) result.attempts[attemptId] = record;
  }
  return result;
}

function sameAttempt(a: AttemptRecord, b: AttemptRecord) {
  return a.lessonId === b.lessonId && a.contentVersion === b.contentVersion && a.runId === b.runId &&
    a.blockId === b.blockId && a.exerciseId === b.exerciseId && a.attempt === b.attempt &&
    a.correct === b.correct && a.hintsUsed === b.hintsUsed && JSON.stringify(a.answer) === JSON.stringify(b.answer);
}

function updateLesson(document: StoredLearnerDocument, lessons: readonly LessonDefinition[],
  session: LessonState, expectedRevision: number, completedAt?: string) {
  if (!isRecord(session) || !id(session.lessonId) || !id(session.contentVersion) || !id(session.runId) ||
    !Array.isArray(session.attempts) || !counter(expectedRevision) || !counter(expectedRevision + 1)) {
    throw new LearnerStorageError('Invalid lesson or write revision.');
  }
  const { attempts, ...cursor } = session;
  const { lessonId, contentVersion, runId } = cursor;
  const reference = { id: lessonId, contentVersion };
  const key = lessonVersionKey(reference);
  const lesson = lessons.find(item => lessonVersionKey(item) === key);
  if ([document.sessions, document.revisions, document.completions].some(map => Object.hasOwn(map, key)) &&
    !restoreLesson(document, key, lesson)) {
    throw new LearnerStorageError('Damaged lesson evidence has been left unchanged.');
  }
  if ((document.revisions[key] ?? 0) !== expectedRevision) throw new LessonWriteConflict();

  const previous = document.sessions[key];
  const attemptIds = attempts.map(attempt => attempt?.attemptId);
  if (previous?.runId === runId && !previous.attemptIds.every((id, i) => attemptIds[i] === id)) {
    throw new LearnerStorageError('Saved attempt history must be append-only for a lesson run.');
  }
  for (const attempt of attempts) {
    const record = { ...attempt, lessonId, contentVersion };
    if (!validAttempt(record.attemptId, record) || record.runId !== runId) {
      throw new LearnerStorageError('Incompatible attempt identity.');
    }
    if (Object.hasOwn(document.attempts, record.attemptId)) {
      const existing = document.attempts[record.attemptId];
      if (!validAttempt(record.attemptId, existing) || !sameAttempt(existing, record)) {
        throw new LearnerStorageError('Saved attempts are immutable.');
      }
    } else document.attempts[record.attemptId] = record;
  }

  document.sessions[key] = { ...cursor, attemptIds };
  if (completedAt !== undefined) {
    const completion = { lessonId, contentVersion, runId, completedAt };
    if (!isCompletion(reference, completion)) throw new LearnerStorageError('Invalid completion.');
    document.completions[key] ??= completion;
  }
  document.revisions[key] = expectedRevision + 1;
  if (!restoreLesson(document, key, lesson)) throw new LearnerStorageError('Invalid lesson evidence.');
  return document.revisions[key];
}

export function createMemoryLearnerRepository(initial?: unknown, lessons: readonly LessonDefinition[] = []): LearnerRepository {
  let stored = structuredClone(initial);
  return {
    async read() { return hydrate(readDocument(structuredClone(stored)), lessons); },
    async savePreferences(patch) {
      const document = readDocument(stored);
      document.preferences = normalizePreferences({ ...document.preferences, ...patch });
      stored = document;
    },
    async saveLesson(session, revision, completedAt) {
      // As in IndexedDB, publish only after validating the whole transaction.
      const document = readDocument(structuredClone(stored));
      const next = updateLesson(document, lessons, structuredClone(session), revision, completedAt);
      stored = document;
      return next;
    },
    dispose() {},
  };
}

/** Versioned browser-local records. IndexedDB serializes writes against the same learner. */
export async function openBrowserLearnerRepository(identity: LearnerIdentity, lessons: readonly LessonDefinition[] = []): Promise<LearnerRepository> {
  if (typeof indexedDB === 'undefined') throw new LearnerStorageError('IndexedDB is unavailable.');
  const storeName = 'learners';
  const learnerKey = [identity.kind, identity.scope];
  const database = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('nota-v2', 1);
    let blocked = false;
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onsuccess = () => {
      if (blocked) request.result.close();
      else resolve(request.result);
    };
    request.onerror = () => reject(new LearnerStorageError('Could not open Nota storage.', request.error));
    request.onblocked = () => {
      blocked = true;
      reject(new LearnerStorageError('Close other Nota windows before reopening learner storage.'));
    };
  });
  let disposed = false;
  function dispose() {
    disposed = true;
    database.close();
  }
  database.onversionchange = dispose;

  function transact<T>(mode: IDBTransactionMode, update: (document: StoredLearnerDocument) => T): Promise<T> {
    return new Promise((resolve, reject) => {
      if (disposed) { reject(new LearnerStorageError('Nota storage is closed.', new DOMException('Storage closed', 'InvalidStateError'))); return; }
      const transaction = database.transaction(storeName, mode);
      const store = transaction.objectStore(storeName);
      const request = store.get(learnerKey);
      let result: T;
      let error: unknown;
      request.onsuccess = () => {
        try {
          const document = readDocument(request.result);
          result = update(document);
          if (mode === 'readwrite') store.put(document, learnerKey);
        } catch (reason) {
          error = reason;
          transaction.abort();
        }
      };
      transaction.oncomplete = () => resolve(result);
      transaction.onabort = () => reject(error ?? new LearnerStorageError('Learner transaction interrupted.', transaction.error));
    });
  }

  return {
    read: () => transact('readonly', document => hydrate(document, lessons)),
    savePreferences: async patch => {
      const changes = { ...patch };
      return transact('readwrite', document => { document.preferences = normalizePreferences({ ...document.preferences, ...changes }); });
    },
    saveLesson: async (session, revision, completedAt) => {
      const snapshot = structuredClone(session);
      return transact('readwrite', document => updateLesson(document, lessons, snapshot, revision, completedAt));
    },
    dispose,
  };
}
