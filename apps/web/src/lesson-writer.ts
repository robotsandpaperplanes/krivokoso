import { lessonVersionKey } from '@nota/core/content';
import type { LessonState } from '@nota/core/contracts';
import { LessonWriteConflict, type LearnerRepository } from '@nota/platform/learner';

export type LessonWrite = {
  session: LessonState;
  completedAt?: string;
  status: 'pending' | 'saved' | 'conflict' | 'quota' | 'unavailable' | 'error';
};

type Channel = {
  revision: number;
  queue: Promise<void>;
  failure?: { error: unknown };
};

function failedStatus(error: unknown): LessonWrite['status'] {
  if (error instanceof LessonWriteConflict) return 'conflict';
  const cause = error instanceof Error ? error.cause ?? error : error;
  if (cause instanceof DOMException) {
    if (cause.name === 'QuotaExceededError') return 'quota';
    if (cause.name === 'InvalidStateError' || cause.name === 'SecurityError') return 'unavailable';
  }
  return 'error';
}

function keyOf(session: LessonState) {
  return lessonVersionKey({ id: session.lessonId, contentVersion: session.contentVersion });
}

/** F04: persistence outlives the route. Publish only the latest write for each lesson. */
export function createLessonWriter(repository: LearnerRepository) {
  const channels = new Map<string, Channel>();
  const listeners = new Set<() => void>();
  let snapshot: ReadonlyMap<string, LessonWrite> = new Map();

  function publish(key: string, write: LessonWrite) {
    snapshot = new Map(snapshot).set(key, write);
    listeners.forEach(listener => listener());
  }

  function save(session: LessonState, initialRevision: number, completedAt?: string) {
    const key = keyOf(session);
    const channel: Channel = channels.get(key) ?? { revision: initialRevision, queue: Promise.resolve() };
    channels.set(key, channel);
    const write: LessonWrite = { session, completedAt, status: 'pending' };
    const commit = channel.queue.then(async () => {
      if (channel.failure) throw channel.failure.error;
      channel.revision = await repository.saveLesson(session, channel.revision, completedAt);
      return channel.revision;
    });
    function settle(status: LessonWrite['status']) {
      if (snapshot.get(key) === write) publish(key, { ...write, status });
    }
    channel.queue = commit.then(() => settle('saved'), error => {
      channel.failure = { error };
      settle(failedStatus(error));
    });
    publish(key, write);
    return commit;
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    snapshot: () => snapshot,
    whenIdle: () => Promise.all([...channels.values()].map(channel => channel.queue)),
    save,
    async retry(write: LessonWrite) {
      const key = keyOf(write.session);
      const channel = channels.get(key);
      if (!channel || snapshot.get(key) !== write || (write.status !== 'quota' && write.status !== 'error')) {
        throw new Error('This save cannot be retried.');
      }
      channel.failure = undefined;
      return save(write.session, channel.revision, write.completedAt);
    },
  };
}

export type LessonWriter = ReturnType<typeof createLessonWriter>;
