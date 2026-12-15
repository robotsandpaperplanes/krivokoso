import triadsArt from '../../../../curriculum/content/assets/course-triads.webp';
import { pilotCatalog, pilotIntroduction, pilotRussian } from '../../../../curriculum/content/pilot.js';
import type { CourseDetailsModel } from './CoursePatterns';

// Only the progress and local story links are fixtures. Keep copy and order authored.
const lessonTitles: Readonly<Record<string, string>> = pilotRussian.lessons;
const completed = 2;

export const triads: CourseDetailsModel = {
  id: pilotCatalog.id,
  title: { en: pilotCatalog.title, ru: pilotRussian.title },
  description: { en: pilotCatalog.description, ru: pilotRussian.description },
  introduction: pilotIntroduction,
  illustration: { src: triadsArt },
  completed,
  total: pilotCatalog.lessons.length,
  lessons: pilotCatalog.lessons.map(({ id, title }, index) => ({
    id,
    title: { en: title, ru: lessonTitles[id] },
    state: index < completed ? 'completed' : index === completed ? 'in-progress' : 'available',
    href: `#${id}`,
  })),
};

export const notes = {
  id: 'notes',
  title: { en: 'Notes', ru: 'Ноты' },
  description: { en: 'An introduction to the musical alphabet.', ru: 'Знакомство с музыкальным алфавитом.' },
  completed: 1,
  total: 1,
};
