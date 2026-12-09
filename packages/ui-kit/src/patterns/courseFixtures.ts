import triadsArt from '../../../../ui/src/course-triads.webp';
import type { CourseDetailsModel } from './CoursePatterns';

export const triads: CourseDetailsModel = {
  id: 'major-minor-triads-pilot',
  title: { en: 'Hearing and Building Major and Minor Triads', ru: 'Учимся слышать и строить мажорные и минорные трезвучия' },
  description: {
    en: 'Ten short lessons on recognizing, explaining, and building major and minor triads from intervals.',
    ru: 'Десять коротких уроков о том, как различать на слух, объяснять и строить мажорные и минорные трезвучия из интервалов.',
  },
  introduction: {
    en: 'Start by listening to the distance between two notes. Use thirds and fifths to build triads, then move them to new roots.',
    ru: 'Прислушайтесь к расстоянию между двумя нотами. Постройте трезвучия из терций и квинт, а затем перенесите их на другие ноты.',
  },
  illustration: { src: triadsArt },
  completed: 2,
  total: 10,
  lessons: [
    { id: 'pilot-01-baseline', title: { en: 'What do you hear and build?', ru: 'Что вы уже слышите и умеете строить?' }, state: 'completed', href: '#baseline' },
    { id: 'pilot-02-pitch-distance', title: { en: 'Notes and distances', ru: 'Ноты и расстояния между ними' }, state: 'completed', href: '#distance' },
    { id: 'pilot-03-two-thirds', title: { en: 'Two kinds of third', ru: 'Два вида терции' }, state: 'in-progress', href: '#thirds' },
    { id: 'pilot-04-major-triad', title: { en: 'Build C major', ru: 'Постройте до-мажорное трезвучие' }, state: 'available', href: '#major-triad' },
  ],
};

export const notes = {
  id: 'notes',
  title: { en: 'Notes', ru: 'Ноты' },
  description: { en: 'An introduction to the musical alphabet.', ru: 'Знакомство с музыкальным алфавитом.' },
  completed: 1,
  total: 1,
};
