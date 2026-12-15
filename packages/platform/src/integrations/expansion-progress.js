import { curriculumPracticeSignature, materializeCurriculumLesson } from '../../../core/src/curriculum-exercises.js';
import { createExerciseState } from '../../../core/src/exercise-engine.js';
import { LessonSession } from '../../../core/src/lesson-session.js';

const expansionStoragePrefix = 'nota-experimental-courses-v1:';
export const EXPANSION_RESUME_KEY = 'nota-expansion-resume-v1';

function expansionIdentity() {
  if (globalThis.crypto.randomUUID) return globalThis.crypto.randomUUID();
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function expansionStableJson(value) {
  return JSON.stringify(value, (_, item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return item;
    return Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]]));
  });
}

function expansionCursorMatches(left, right) {
  if (left?.raw === right?.raw) return true;
  if (!left || !right) return false;
  const a = left.value, b = right.value;
  return a.seed === b.seed && a.runId === b.runId &&
    expansionStableJson(a.state) === expansionStableJson(b.state) &&
    expansionStableJson(a.attemptIds) === expansionStableJson(b.attemptIds);
}

// The renderer initializes block state on mount. Those defaults carry no learner activity.
function expansionReportSignature(lesson, state) {
  const states = state.states.filter(([id, blockState]) => {
    if (blockState.seen?.length || blockState.value !== undefined) return true;
    if (!blockState.exercise) return false;
    const block = lesson.blocks.find(candidate => candidate.id === id);
    const defaults = createExerciseState(lesson.exercises[block.config.exerciseId]);
    return expansionStableJson(blockState.exercise) !== expansionStableJson(defaults);
  });
  return expansionStableJson({ ...state, states });
}

/** Persist authored lesson sessions through the host's storage adapter. */
export class ExpansionProgress {
  constructor(storage, onChange = () => {}, write) {
    this.storage = storage;
    this.onChange = onChange;
    this.write = write;
    this.entries = new Map();
    this.storageFailed = !storage;
  }

  readStored(key) {
    let raw;
    try {
      raw = this.storage?.getItem(key) ?? null;
    } catch {
      this.storageFailed = true;
      return null;
    }
    try {
      return raw === null ? null : { raw, value: JSON.parse(raw) };
    } catch {
      return null;
    }
  }

  readLesson(id) {
    const saved = this.readStored(expansionStoragePrefix + id);
    if (Number.isSafeInteger(saved?.value?.seed) && saved.value.seed >= 0 && typeof saved.value.complete === 'boolean') return saved;
    return null;
  }

  save(key, value, previous, current, preserveResume = false) {
    if (!this.storage) return null;
    try {
      let durable = true;
      if (this.write) {
        durable = this.write(key, JSON.stringify(value), { previous: previous?.raw ?? null, preserveResume }) !== false;
      } else if (!preserveResume) {
        this.storage.setItem(key, JSON.stringify(value));
      } else if (value.complete && current && !current.value.complete) {
        this.storage.setItem(key, JSON.stringify({ ...current.value, complete: true }));
      }
      this.storageFailed = !durable;
      return this.readStored(key);
    } catch {
      this.storageFailed = true;
      return null;
    }
  }

  completed(id) {
    return Boolean(this.entries.get(id)?.complete || this.readLesson(id)?.value.complete);
  }

  lastLessonId() {
    return this.readStored(EXPANSION_RESUME_KEY)?.value?.lessonId ?? null;
  }

  noteAccess(id) {
    const current = this.readStored(EXPANSION_RESUME_KEY);
    if (current?.value?.lessonId !== id) this.save(EXPANSION_RESUME_KEY, { lessonId: id }, current, current);
  }

  hadResumeIssue(id) {
    return this.entries.get(id)?.resumeIssue ?? false;
  }

  open(lesson) {
    const current = this.readLesson(lesson.id);
    const entry = this.entries.get(lesson.id);
    if (entry && (!current || expansionCursorMatches(entry.source, current))) return entry.session;
    return this.prepare(lesson, current, current?.value.seed ?? 0, true);
  }

  restart(lesson) {
    const current = this.readLesson(lesson.id);
    const entry = this.entries.get(lesson.id);
    return this.prepare(lesson, current, entry?.seed ?? current?.value.seed ?? 0, false);
  }

  newSet(lesson) {
    const active = this.entries.get(lesson.id)?.session ?? this.open(lesson);
    const entry = this.entries.get(lesson.id);
    const current = this.readLesson(lesson.id);
    const firstSeed = Math.max(entry.seed, current?.value.seed ?? 0) + 1;
    const signature = curriculumPracticeSignature(lesson, active.lesson);
    for (let seed = firstSeed; seed < firstSeed + 32 && Number.isSafeInteger(seed); seed++) {
      const candidate = materializeCurriculumLesson(lesson, seed);
      if (curriculumPracticeSignature(lesson, candidate) !== signature) {
        return this.prepare(lesson, current, seed, false, candidate);
      }
    }
    return active;
  }

  prepare(lesson, source, seed, resume, definition = materializeCurriculumLesson(lesson, seed)) {
    const previousEntry = this.entries.get(lesson.id);
    const saved = source?.value;
    const key = expansionStoragePrefix + lesson.id;
    const entry = {
      seed, source, complete: Boolean(saved?.complete || previousEntry?.complete), session: null,
      resumeIssue: false, lastReport: null, forceSave: !resume,
    };
    const port = { reportProgress: snapshot => {
      // A detached renderer can finish a queued report after its session was replaced.
      if (this.entries.get(lesson.id) !== entry) return;
      const current = this.readLesson(lesson.id);
      entry.complete ||= snapshot.complete || current?.value.complete === true;
      const state = entry.session.exportState();
      const signature = expansionReportSignature(definition, state);
      if (entry.forceSave || entry.lastReport !== signature) {
        const preserveResume = Boolean(current && (current.value.seed > seed || !expansionCursorMatches(entry.source, current)));
        while (entry.attemptIds.length < state.attempts.length) entry.attemptIds.push(expansionIdentity());
        const value = { seed, complete: entry.complete, state, attemptIds: entry.attemptIds };
        if (entry.runId) value.runId = entry.runId;
        if (entry.runStartedAt !== undefined) value.runStartedAt = entry.runStartedAt;
        if (snapshot.assessment) value.assessment = snapshot.assessment;
        const written = this.save(key, value, entry.source, current, preserveResume);
        if (!preserveResume && written && expansionCursorMatches(written, { raw: null, value })) {
          entry.source = written;
          this.noteAccess(lesson.id);
        }
        if (written || !this.storage) {
          entry.forceSave = false;
          entry.lastReport = signature;
        }
      }
      this.onChange(snapshot);
    } };

    if (resume && saved?.state) {
      try {
        entry.session = LessonSession.restore(definition, saved.state, port);
        entry.runId = typeof saved.runId === 'string' ? saved.runId : undefined;
        entry.runStartedAt = Number.isSafeInteger(saved.runStartedAt) ? saved.runStartedAt : undefined;
        entry.attemptIds = saved.state.attempts.map((_, index) => {
          const id = saved.attemptIds?.[index];
          return typeof id === 'string' ? id : null;
        });
      } catch {
        entry.resumeIssue = true;
      }
    }
    if (!entry.session) {
      entry.session = new LessonSession(definition, port);
      entry.runId = expansionIdentity();
      const savedRunTime = Number.isSafeInteger(saved?.runStartedAt) ? saved.runStartedAt : 0;
      entry.runStartedAt = Math.max(Date.now(), (previousEntry?.runStartedAt ?? 0) + 1, savedRunTime + 1);
      entry.attemptIds = [];
    }
    entry.lastReport = expansionReportSignature(definition, entry.session.exportState());
    this.entries.set(lesson.id, entry);
    entry.session.report();
    return entry.session;
  }
}
