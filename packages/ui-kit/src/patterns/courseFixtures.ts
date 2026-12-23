import triadsArt from '../../../../curriculum/content/assets/course-triads.webp';
import { pilotCatalog, pilotIntroduction, pilotRussian } from '../../../../curriculum/content/pilot.js';
import type { CourseDetailsModel, CourseSummary } from './CoursePatterns';

// The Pilot keeps its published copy and order. Progress and links are local examples.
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

// Illustrative courses and their cover art belong exclusively to Storybook.
function cover(shapes: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" fill="#eddfc5" opacity=".85">${shapes}</svg>`;
  return { src: `data:image/svg+xml,${encodeURIComponent(svg)}` };
}

export const notes = {
  id: 'notes',
  title: { en: 'Notes', ru: 'Ноты', es: 'Notas' },
  description: {
    en: 'An introduction to the musical alphabet.', ru: 'Знакомство с музыкальным алфавитом.',
    es: 'Una introducción al alfabeto musical.',
  },
  completed: 1,
  total: 1,
  illustration: cover('<path stroke="#26333e" stroke-width="2" d="M4 28h112M4 44h112M4 60h112M4 76h112M4 92h112"/><circle cx="60" cy="60" r="31" fill="#26333e"/>'),
};

export const catalogFixtures: readonly (CourseSummary & { href: string })[] = [
  { ...triads, href: '#triads' },
  { ...notes, href: '#notes' },
  {
    id: 'intervals', href: '#intervals',
    title: { en: 'Intervals by ear', ru: 'Интервалы на слух', es: 'Intervalos de oído' },
    description: {
      en: 'Recognize the distance between two notes as a melody rises and falls.',
      ru: 'Определяйте расстояние между звуками в восходящей и нисходящей мелодии.',
      es: 'Reconoce la distancia entre dos notas cuando sube y baja la melodía.',
    },
    completed: 0, total: 8,
    illustration: cover('<path stroke="#eddfc5" stroke-width="2" d="M32 88 88 32"/><circle cx="32" cy="88" r="26"/><circle cx="88" cy="32" r="26" fill="#e5ad55"/>'),
  },
  {
    id: 'rhythm', href: '#rhythm',
    title: { en: 'Rhythm and meter', ru: 'Ритм и метр', es: 'Ritmo y compás' },
    description: {
      en: 'Find the pulse in a song and hear how accents shape each bar.',
      ru: 'Уловите пульс песни и послушайте, как акценты формируют такт.',
      es: 'Encuentra el pulso de una canción y escucha los acentos de cada compás.',
    },
    completed: 3, total: 6,
    illustration: cover('<path fill="#e5ad55" d="M5 8h20v104H5z"/><path d="M35 44h20v68H35zM65 24h20v88H65zM95 44h20v68H95z"/>'),
  },
  {
    id: 'chords', href: '#chords',
    title: { en: 'Chord inversions', ru: 'Обращения аккордов', es: 'Inversiones de acordes' },
    description: {
      en: 'Change the bass note of a chord and compare its different shapes.',
      ru: 'Меняйте басовую ноту аккорда и сравнивайте его обращения.',
      es: 'Cambia la nota del bajo y compara las inversiones del acorde.',
    },
    completed: 0, total: 5,
    illustration: cover('<ellipse cx="60" cy="86" rx="54" ry="25" fill="#88abb8"/><ellipse cx="60" cy="60" rx="54" ry="25" opacity=".75"/><ellipse cx="60" cy="34" rx="54" ry="25" fill="#e5ad55" opacity=".8"/>'),
  },
  {
    id: 'scales', href: '#scales',
    title: { en: 'Scales and modes', ru: 'Гаммы и лады', es: 'Escalas y modos' },
    description: {
      en: 'Play a scale from a new starting note and listen for changes in color.',
      ru: 'Сыграйте гамму от другой ступени и сравните окраску звучания.',
      es: 'Toca una escala desde otra nota y escucha cómo cambia su color.',
    },
    completed: 7, total: 8,
    illustration: cover('<path fill="#26333e" d="M4 88h28V60h28V32h28V4h28v112H4z"/><circle cx="46" cy="42" r="12" fill="#754a13"/>'),
  },
];
