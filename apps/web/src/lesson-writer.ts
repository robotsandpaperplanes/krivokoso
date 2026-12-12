import { lessonVersionKey } from '@nota/core/content';
import type { LessonDefinition, LessonState } from '@nota/core/contracts';
import { LessonWriteConflict, type LearnerRepository } from '@nota/platform/learner';

type Channel = {
  revision: number;
  queue: Promise<void>;
  pending?: Promise<number>;
  session?: LessonState;
  completedAt?: string;
  failure?: unknown;
};

/** Keeps in-flight autosaves ordered when a lesson is immediately reopened. */
export function createLessonWriter(repository: LearnerRepository) {
  const channels = new Map<string, Channel>();
  return {
    current(lesson: LessonDefinition) { return channels.get(lessonVersionKey(lesson)); },
    save(session: LessonState, initialRevision: number, completedAt?: string, retry = false) {
      const key = lessonVersionKey({ id: session.lessonId, contentVersion: session.contentVersion });
      const channel = channels.get(key) ?? { revision: initialRevision, queue: Promise.resolve() };
      channels.set(key, channel);
      channel.session = session;
      if (completedAt) channel.completedAt = completedAt;
      const commit = channel.queue.then(async () => {
        if (retry && !(channel.failure instanceof LessonWriteConflict)) channel.failure = undefined;
        if (channel.failure) throw channel.failure;
        channel.revision = await repository.saveLesson(session, channel.revision, completedAt);
        return channel.revision;
      });
      channel.pending = commit;
      function settled() {
        if (channel.pending === commit) channel.pending = undefined;
      }
      channel.queue = commit.then(settled, error => { channel.failure = error; settled(); });
      return commit;
    },
  };
}

export type LessonWriter = ReturnType<typeof createLessonWriter>;
