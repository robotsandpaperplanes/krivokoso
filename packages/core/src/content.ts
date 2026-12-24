import { validateRelease } from './release-schema.js';
import { validateLesson } from './lesson-schema.js';
import type { LessonDefinition } from './learning-contracts.js';

export { validateRelease };

export function loadLesson(record: unknown, knownLessonIds?: string[]): LessonDefinition {
  const errors = validateLesson(record, { knownLessonIds });
  if (errors.length) throw new Error(errors.join('\n'));
  return structuredClone(record as LessonDefinition);
}

export function lessonVersionKey(lesson: Pick<LessonDefinition, 'id' | 'contentVersion'>) {
  return JSON.stringify([lesson.id, lesson.contentVersion]);
}

export type ContentClassification = 'approved' | 'experimental' | 'reference' | 'test-fixture' | 'draft';

export interface CourseDefinition {
  catalogVersion: 1;
  id: string;
  title: string;
  description: string;
  objectives: string[];
  advisorySchedule: { day: number; lessonIds: string[] }[];
  lessons: LessonDefinition[];
}

export interface ReleaseManifest {
  schemaVersion: 1;
  readerVersion: 1;
  releaseVersion: string;
  status: 'published' | 'unpublished';
  classification: ContentClassification;
  courseId: string;
  catalogVersion: 1;
  source: string;
  locale: 'en';
  illustration: string;
  sources: string[];
  lessons: { id: string; contentVersion: string; alternateInstrument?: boolean }[];
  overlays: string;
}

/** Only the existing workspace metadata has translations. No exercise or grading fields. */
export interface LocaleOverlays {
  courseId: string;
  releaseVersion: string;
  source: string;
  introduction: { en: string; ru: string; es: string };
  ru: { title: string; description: string; lessons: Record<string, string> };
}

interface ReleaseFiles { source: string; overlays: string; }

export function loadRelease(manifest: unknown, course: unknown, locales: unknown, availableAssets: readonly string[], files?: ReleaseFiles) {
  const errors = validateRelease(manifest, course, locales, availableAssets, files);
  if (errors.length) throw new Error(errors.join('\n'));
  return structuredClone({ manifest, course, locales }) as {
    manifest: ReleaseManifest; course: CourseDefinition; locales: LocaleOverlays;
  };
}

export function loadPublications(inputs: readonly {
  manifest: unknown;
  course: unknown;
  locales: unknown;
  availableAssets: readonly string[];
  files?: ReleaseFiles;
}[]) {
  const courses = new Set<string>();
  const lessons = new Set<string>();
  return inputs.map(input => {
    const published = loadRelease(input.manifest, input.course, input.locales, input.availableAssets, input.files);
    if (courses.has(published.course.id)) throw new Error('Duplicate published course ID: ' + published.course.id);
    courses.add(published.course.id);
    for (const lesson of published.course.lessons) {
      if (lessons.has(lesson.id)) throw new Error('Duplicate published lesson ID: ' + lesson.id);
      lessons.add(lesson.id);
    }
    return published;
  });
}
