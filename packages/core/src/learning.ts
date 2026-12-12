import { lessonVersionKey } from './content.ts';
import type { LessonDefinition, LessonRunId, LessonState } from './learning-contracts.js';

type LessonReference = Pick<LessonDefinition, 'id' | 'contentVersion'>;

export interface CompletionRecord {
  lessonId: LessonReference['id'];
  contentVersion: LessonReference['contentVersion'];
  runId: LessonRunId;
  completedAt: string;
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
    if (Object.hasOwn(completions, key)) return 'completed';
    return Object.hasOwn(sessions, key) ? 'in-progress' : 'available';
  },
};
