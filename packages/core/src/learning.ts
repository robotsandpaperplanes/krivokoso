import { lessonVersionKey } from './content.ts';
import type { LessonDefinition, LessonRunId, LessonState } from './learning-contracts.js';

type LessonReference = Pick<LessonDefinition, 'id' | 'contentVersion'>;

export interface CompletionRecord {
  lessonId: LessonReference['id'];
  contentVersion: LessonReference['contentVersion'];
  runId: LessonRunId;
  completedAt: string;
}

// F01 Storage writes UTC timestamps with Date.toISOString(). Round-trip to reject impossible dates.
export function isCompletion(lesson: LessonReference, record: unknown): record is CompletionRecord {
  if (!record || typeof record !== 'object') return false;
  const { lessonId, contentVersion, runId, completedAt } = record as Partial<CompletionRecord>;
  if (lessonId !== lesson.id || contentVersion !== lesson.contentVersion ||
    typeof runId !== 'string' || !runId.trim() || typeof completedAt !== 'string') return false;
  const time = Date.parse(completedAt);
  return Number.isFinite(time) && new Date(time).toISOString() === completedAt;
}

export interface CourseProgressEvidence {
  sessions: Readonly<Record<string, LessonState>>;
  completions: Readonly<Record<string, CompletionRecord>>;
}

export interface LearningPolicy {
  lessonStatus(lesson: LessonReference, evidence: CourseProgressEvidence): 'available' | 'in-progress' | 'completed' | 'locked';
}

/** The Pilot exposes its lessons without prerequisites or scheduling gates. */
export const pilotLearningPolicy: LearningPolicy = {
  lessonStatus(lesson, { sessions, completions }) {
    const key = lessonVersionKey(lesson);
    if (Object.hasOwn(completions, key) && isCompletion(lesson, completions[key])) return 'completed';
    return Object.hasOwn(sessions, key) ? 'in-progress' : 'available';
  },
};
