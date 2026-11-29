/** Pilot-only, local device progress. No accounts, course gates or mastery policy. */
export const PILOT_PROGRESS_KEY = 'nota-pilot-course-v1';

const pilotCopy = value => structuredClone(value);
const pilotTimestamp = () => new Date().toISOString();
const pilotIsRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);

function pilotFresh(catalog, now = pilotTimestamp()) {
  return {
    version: 1,
    catalogVersion: catalog.catalogVersion,
    createdAt: now,
    updatedAt: now,
    lastLessonId: null,
    courseCompletedAt: null,
    lessons: {},
    learningSessions: [],
    feedback: {},
    questionnaire: null,
  };
}

function pilotSameAttempt(a, b) {
  if (!pilotIsRecord(a) || !pilotIsRecord(b)) return false;
  // A restored session can serialize the same attempt with a different property order.
  const sameAnswer = Array.isArray(a.answer)
    ? Array.isArray(b.answer) && a.answer.length === b.answer.length && a.answer.every((note, index) => note === b.answer[index])
    : a.answer === b.answer;
  return a.blockId === b.blockId && a.exerciseId === b.exerciseId && a.attempt === b.attempt
    && a.correct === b.correct && a.hintsUsed === b.hintsUsed && sameAnswer;
}

function pilotHintUsage(exportedState) {
  const result = {};
  const states = exportedState?.states;
  const entries = Array.isArray(states)
    ? states.map(entry => Array.isArray(entry) ? entry : [entry?.blockId, entry?.state])
    : pilotIsRecord(states) ? Object.entries(states) : [];
  for (const [blockId, blockState] of entries) {
    if (typeof blockId !== 'string' || !pilotIsRecord(blockState)) continue;
    const used = Number(blockState.hintsUsed ?? blockState.exercise?.hintsUsed ?? 0);
    if (Number.isInteger(used) && used > 0) result[blockId] = used;
  }
  return result;
}

/**
 * An intentionally small storage adapter for the approved, self-serve pilot.
 * The lesson framework owns the shape and validation of each exported session.
 */
export class PilotProgress {
  constructor(catalog, storage) {
    if (!catalog || !Array.isArray(catalog.lessons) || !catalog.lessons.length) throw new Error('Pilot catalog is required');
    this.catalog = catalog;
    this.ids = new Set(catalog.lessons.map(lesson => lesson.id));
    this.loadWarning = null;
    this.storageAvailable = true;
    try { this.storage = storage ?? globalThis.localStorage; }
    catch { this.storage = null; this.storageAvailable = false; this.loadWarning = 'Browser storage is unavailable. Progress will last only while this page is open.'; }
    this.state = pilotFresh(catalog);
    if (this.storage) this.load();
    else {
      this.storageAvailable = false;
      this.loadWarning ??= 'Browser storage is unavailable. Progress will last only while this page is open.';
    }
  }

  lesson(id) {
    const lesson = this.catalog.lessons.find(item => item.id === id);
    if (!lesson) throw new Error(`Unknown pilot lesson ${id}`);
    return lesson;
  }

  load() {
    let raw;
    try { raw = this.storage.getItem(PILOT_PROGRESS_KEY); }
    catch { this.storageAvailable = false; this.loadWarning = 'Browser storage is unavailable. Progress will last only while this page is open.'; return; }
    if (raw === null) return;
    try {
      const saved = JSON.parse(raw);
      if (!pilotIsRecord(saved) || saved.version !== 1 || saved.catalogVersion !== this.catalog.catalogVersion || !pilotIsRecord(saved.lessons) || !Array.isArray(saved.learningSessions) || !pilotIsRecord(saved.feedback)) throw new Error('unsupported or damaged progress');
      this.state = saved;
      // A browser can close without pagehide. Preserve the observed start and
      // mark the unfinished session; an end time would be invented here.
      for (const session of this.state.learningSessions) {
        if (session && session.endedAt === null) session.interrupted = true;
      }
    } catch {
      this.loadWarning = 'Saved pilot progress could not be read. A new local record has been started.';
    }
  }

  persist() {
    this.state.updatedAt = pilotTimestamp();
    if (!this.storage) return;
    try { this.storage.setItem(PILOT_PROGRESS_KEY, JSON.stringify(this.state)); this.storageAvailable = true; }
    catch { this.storageAvailable = false; this.loadWarning = 'Browser storage is full or unavailable. Export your pilot data before closing this page.'; }
  }

  getLessonState(id) {
    const lesson = this.lesson(id);
    const record = this.state.lessons[id];
    if (!record || record.contentVersion !== lesson.contentVersion || !pilotIsRecord(record.sessionState)) return null;
    return pilotCopy(record.sessionState);
  }

  saveLesson(id, exportedState, snapshot) {
    const lesson = this.lesson(id);
    if (!pilotIsRecord(exportedState) || !pilotIsRecord(snapshot) || snapshot.lessonId !== id || snapshot.contentVersion !== lesson.contentVersion) throw new Error(`Invalid pilot progress for ${id}`);
    const now = pilotTimestamp();
    const record = this.state.lessons[id] ?? {
      contentVersion: lesson.contentVersion,
      sessionState: null,
      snapshot: null,
      startedAt: now,
      completedAt: null,
      lastVisitedAt: now,
      firstAttempts: {},
      attemptHistory: [],
      retryCounts: {},
      hintUsage: {},
      hintHistory: [],
      lastSessionAttempts: [],
      lastSessionHintUsage: {},
    };
    if (record.contentVersion !== lesson.contentVersion) {
      // A new authored revision starts a fresh lesson session while retaining
      // earlier research results in the exported record until manual reset.
      record.previousVersions ??= [];
      record.previousVersions.push(pilotCopy({ ...record, previousVersions: undefined }));
      record.contentVersion = lesson.contentVersion;
      record.firstAttempts = {};
      record.attemptHistory = [];
      record.retryCounts = {};
      record.hintUsage = {};
      record.hintHistory = [];
      record.lastSessionAttempts = [];
      record.lastSessionHintUsage = {};
      record.completedAt = null;
      record.startedAt = now;
    }
    record.firstAttempts ??= {};
    record.attemptHistory ??= [];
    record.retryCounts ??= {};
    record.hintUsage ??= {};
    record.hintHistory ??= [];
    record.lastSessionAttempts ??= [];
    record.lastSessionHintUsage ??= {};
    const attempts = Array.isArray(snapshot.attempts) ? snapshot.attempts : [];
    const old = Array.isArray(record.lastSessionAttempts) ? record.lastSessionAttempts : [];
    const prefix = old.length <= attempts.length && old.every((attempt, index) => pilotSameAttempt(attempt, attempts[index]));
    const newlySubmitted = prefix ? attempts.slice(old.length) : attempts;
    for (const attempt of newlySubmitted) {
      if (!pilotIsRecord(attempt) || typeof attempt.blockId !== 'string') continue;
      const item = { ...pilotCopy(attempt), submittedAt: now };
      record.attemptHistory.push(item);
      if (!Object.hasOwn(record.firstAttempts, attempt.blockId)) record.firstAttempts[attempt.blockId] = pilotCopy(item);
      else record.retryCounts[attempt.blockId] = (record.retryCounts[attempt.blockId] ?? 0) + 1;
    }
    record.lastSessionAttempts = pilotCopy(attempts);
    record.sessionState = pilotCopy(exportedState);
    record.snapshot = pilotCopy(snapshot);
    record.lastVisitedAt = now;
    const used = pilotHintUsage(exportedState);
    for (const [blockId, count] of Object.entries(used)) {
      const previous = record.lastSessionHintUsage?.[blockId] ?? 0;
      const added = count >= previous ? count - previous : count;
      if (added > 0) {
        record.hintUsage[blockId] = (record.hintUsage[blockId] ?? 0) + added;
        record.hintHistory.push({ blockId, count: added, usedAt: now });
      }
    }
    record.lastSessionHintUsage = used;
    if (snapshot.complete && record.completedAt === null) record.completedAt = now;
    this.state.lessons[id] = record;
    this.state.lastLessonId = id;
    if (!this.state.courseCompletedAt && this.catalog.lessons.every(item => this.state.lessons[item.id]?.completedAt)) this.state.courseCompletedAt = now;
    this.persist();
    return pilotCopy(record);
  }

  startSession(id) {
    this.lesson(id);
    this.endSession();
    const now = pilotTimestamp();
    this.state.learningSessions.push({ lessonId: id, startedAt: now, endedAt: null });
    this.state.lastLessonId = id;
    this.persist();
  }

  endSession() {
    const active = [...this.state.learningSessions].reverse().find(session => session && session.endedAt === null && !session.interrupted);
    if (!active) return;
    active.endedAt = pilotTimestamp();
    this.persist();
  }

  saveFeedback(id, data) {
    this.lesson(id);
    if (!pilotIsRecord(data)) throw new Error('Feedback must be an object');
    this.state.feedback[id] = { ...pilotCopy(data), submittedAt: pilotTimestamp() };
    this.persist();
  }

  saveQuestionnaire(data) {
    if (!pilotIsRecord(data)) throw new Error('Questionnaire must be an object');
    this.state.questionnaire = { ...pilotCopy(data), submittedAt: pilotTimestamp() };
    this.persist();
  }

  /** JSON-ready research record, with no name, account or device identifier. */
  exportData() {
    const exported = pilotCopy(this.state);
    for (const record of Object.values(exported.lessons)) {
      delete record.lastSessionAttempts;
      delete record.lastSessionHintUsage;
    }
    return { exportVersion: 1, exportedAt: pilotTimestamp(), ...exported };
  }

  /** The host is responsible for asking the learner to confirm this action. */
  reset() {
    if (this.storage) {
      try { this.storage.removeItem(PILOT_PROGRESS_KEY); this.storageAvailable = true; }
      catch { this.storageAvailable = false; this.loadWarning = 'Browser storage is unavailable; saved progress may remain on this device.'; }
    }
    this.state = pilotFresh(this.catalog);
  }
}
