import { loadLesson } from '@nota/core/content';
import { pilotCatalog } from '../../../ui/src/pilot-content.js';
import illustration from '../../../ui/src/course-triads.webp';

// Catalog metadata records which authored exercises permit an instrument substitution.
export const alternateInstruments = new Set(['pilot-04-major-triad']);
const selected = new Set(alternateInstruments);
if (import.meta.env.MODE === 'test') selected.add('pilot-02-pitch-distance');
const knownLessonIds = pilotCatalog.lessons.map(lesson => lesson.id);
const lessons = pilotCatalog.lessons.filter(lesson => selected.has(lesson.id)).map(record => loadLesson(record, knownLessonIds));
if (lessons.length !== selected.size || lessons.some(lesson => lesson.provenance.status !== 'approved')) {
  throw new Error('The V2 catalog requires the approved Pilot lesson');
}

export const course = {
  id: pilotCatalog.id,
  title: pilotCatalog.title,
  description: pilotCatalog.description,
  illustration: { src: illustration },
  lessons,
};
