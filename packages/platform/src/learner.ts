import { lessonVersionKey } from '@nota/core/content';
import type { CourseProgressEvidence, CompletionRecord } from '@nota/core/learning';
import type { AttemptId, ContentRevision, LessonAttempt, LessonId, LessonState } from '@nota/core/contracts';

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

interface StoredLearnerDocument extends Omit<LearnerDocument, 'sessions'> {
  sessions: Record<string, Omit<LessonState, 'attempts'> & { attemptIds: AttemptId[] }>;
}

function emptyDocument(): StoredLearnerDocument {
  return { stateVersion: 1, preferences: { ...defaultPreferences }, sessions: {}, completions: {}, attempts: {}, revisions: {} };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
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

function hydrate(document: StoredLearnerDocument): LearnerDocument {
  const sessions = Object.fromEntries(Object.entries(document.sessions).map(([key, { attemptIds, ...cursor }]) => {
    const attempts = attemptIds.map(id => {
      const record = Object.hasOwn(document.attempts, id) ? document.attempts[id] : undefined;
      if (!record || record.lessonId !== cursor.lessonId || record.contentVersion !== cursor.contentVersion || record.runId !== cursor.runId) {
        throw new LearnerStorageError('Saved attempt references an incompatible lesson run.');
      }
      const { lessonId: _lessonId, contentVersion: _contentVersion, ...attempt } = record;
      return attempt;
    });
    return [key, { ...cursor, attempts }];
  }));
  return { ...document, sessions, preferences: normalizePreferences(document.preferences) };
}

function sameAttempt(a: AttemptRecord, b: AttemptRecord) {
  return a.lessonId === b.lessonId && a.contentVersion === b.contentVersion && a.runId === b.runId &&
    a.blockId === b.blockId && a.exerciseId === b.exerciseId && a.attempt === b.attempt &&
    a.correct === b.correct && a.hintsUsed === b.hintsUsed && JSON.stringify(a.answer) === JSON.stringify(b.answer);
}

function updateLesson(document: StoredLearnerDocument, session: LessonState, expectedRevision: number, completedAt?: string) {
  const { attempts, ...cursor } = session;
  const { lessonId, contentVersion, runId } = cursor;
  const key = lessonVersionKey({ id: lessonId, contentVersion });
  if ((document.revisions[key] ?? 0) !== expectedRevision) throw new LessonWriteConflict();

  const previous = document.sessions[key];
  const attemptIds = attempts.map(attempt => attempt.attemptId);
  if (new Set(attemptIds).size !== attempts.length ||
    (previous?.runId === runId && !previous.attemptIds.every((id, i) => attemptIds[i] === id))) {
    throw new LearnerStorageError('Saved attempt history must be append-only for a lesson run.');
  }
  const additions: AttemptRecord[] = [];
  for (const attempt of attempts) {
    if (attempt.runId !== runId || attempt.attemptId !== JSON.stringify([runId, attempt.blockId, attempt.attempt])) {
      throw new LearnerStorageError('Incompatible attempt identity.');
    }
    const existing = Object.hasOwn(document.attempts, attempt.attemptId) ? document.attempts[attempt.attemptId] : undefined;
    const record = { ...attempt, lessonId, contentVersion };
    if (existing && !sameAttempt(existing, record)) throw new LearnerStorageError('Saved attempts are immutable.');
    if (!existing) additions.push(record);
  }

  // Commit progress, first submissions and retries together with the cursor and completion.
  for (const attempt of additions) document.attempts[attempt.attemptId] = attempt;
  document.sessions[key] = { ...cursor, attemptIds };
  if (completedAt && !document.completions[key]) {
    document.completions[key] = { lessonId, contentVersion, runId, completedAt };
  }
  return document.revisions[key] = expectedRevision + 1;
}

export function createMemoryLearnerRepository(): LearnerRepository {
  const document = emptyDocument();
  return {
    async read() { return hydrate(structuredClone(document)); },
    async savePreferences(patch) { document.preferences = normalizePreferences({ ...document.preferences, ...patch }); },
    async saveLesson(session, revision, completedAt) { return updateLesson(document, structuredClone(session), revision, completedAt); },
    dispose() {},
  };
}

/** Versioned browser-local records. IndexedDB serializes writes against the same learner. */
export async function openBrowserLearnerRepository(identity: LearnerIdentity): Promise<LearnerRepository> {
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
      if (disposed) { reject(new LearnerStorageError('Nota storage is closed.')); return; }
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
    read: () => transact('readonly', hydrate),
    savePreferences: async patch => {
      const changes = { ...patch };
      return transact('readwrite', document => { document.preferences = normalizePreferences({ ...document.preferences, ...changes }); });
    },
    saveLesson: async (session, revision, completedAt) => {
      const snapshot = structuredClone(session);
      return transact('readwrite', document => updateLesson(document, snapshot, revision, completedAt));
    },
    dispose,
  };
}
