import { validateLesson } from './lesson-schema.js';
import type { LessonDefinition } from './learning-contracts.js';

export function loadLesson(record: unknown, knownLessonIds?: string[]): LessonDefinition {
  const errors = validateLesson(record, { knownLessonIds });
  if (errors.length) throw new Error(errors.join('\n'));
  return structuredClone(record as LessonDefinition);
}

export function lessonVersionKey(lesson: Pick<LessonDefinition, 'id' | 'contentVersion'>) {
  return JSON.stringify([lesson.id, lesson.contentVersion]);
}
