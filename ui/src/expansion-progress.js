import { curriculumPracticeSignature, materializeCurriculumLesson } from './curriculum-exercises.js';
import { LessonSession } from './lesson-session.js';

const expansionStoragePrefix = 'nota-experimental-courses-v1:';

/** Browser-local progress, independent of Student Preview and the Pilot. */
export class ExpansionProgress {
  constructor(storage, onChange = () => {}) {
    this.storage = storage;
    this.onChange = onChange;
    this.entries = new Map();
    this.storageFailed = !storage;
  }

  read(id) {
    return this.entries.get(id) ?? this.readStored(id);
  }

  readStored(id) {
    try {
      const saved = JSON.parse(this.storage?.getItem(expansionStoragePrefix + id) ?? 'null');
      if (Number.isSafeInteger(saved?.seed) && saved.seed >= 0 && typeof saved.complete === 'boolean') return saved;
    } catch {
      // Treat an unreadable entry as absent. A later write can repair it.
    }
    return null;
  }

  completed(id) {
    return Boolean(this.entries.get(id)?.complete || this.readStored(id)?.complete);
  }

  hadResumeIssue(id) {
    return this.entries.get(id)?.resumeIssue ?? false;
  }

  open(lesson) {
    const saved = this.read(lesson.id);
    if (saved?.session) return saved.session;
    return this.prepare(lesson, saved, saved?.seed ?? 0, true);
  }

  restart(lesson) {
    const saved = this.read(lesson.id);
    return this.prepare(lesson, saved, saved?.seed ?? 0);
  }

  newSet(lesson) {
    const current = this.open(lesson);
    const saved = this.read(lesson.id);
    const firstSeed = Math.max(saved.seed, this.readStored(lesson.id)?.seed ?? 0) + 1;
    const signature = curriculumPracticeSignature(lesson, current.lesson);
    for (let seed = firstSeed; seed < firstSeed + 32 && Number.isSafeInteger(seed); seed++) {
      const candidate = materializeCurriculumLesson(lesson, seed);
      if (curriculumPracticeSignature(lesson, candidate) !== signature) {
        return this.prepare(lesson, saved, seed, false, candidate);
      }
    }
    return current;
  }

  prepare(lesson, saved, seed, resume = false, definition = materializeCurriculumLesson(lesson, seed)) {
    const entry = { seed, complete: saved?.complete ?? false, session: null, resumeIssue: false };
    const port = { reportProgress: snapshot => {
      // The renderer can finish a queued report after this session was replaced.
      if (this.entries.get(lesson.id) !== entry) return;
      const stored = this.readStored(lesson.id);
      entry.complete ||= snapshot.complete || stored?.complete === true;
      try {
        if (!stored || stored.seed <= seed) {
          this.storage?.setItem(expansionStoragePrefix + lesson.id, JSON.stringify({
            seed, complete: entry.complete, state: entry.session.exportState(),
          }));
        } else if (entry.complete && !stored.complete) {
          this.storage?.setItem(expansionStoragePrefix + lesson.id, JSON.stringify({ ...stored, complete: true }));
        }
      } catch {
        this.storageFailed = true;
      }
      this.onChange(snapshot);
    } };

    if (resume && saved?.state) {
      try {
        entry.session = LessonSession.restore(definition, saved.state, port);
      } catch {
        entry.resumeIssue = true;
      }
    }
    entry.session ??= new LessonSession(definition, port);
    this.entries.set(lesson.id, entry);
    entry.session.report();
    return entry.session;
  }
}
