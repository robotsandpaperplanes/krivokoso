import { getKitPreferences, kitText } from './kit-i18n.js';
import { lessons as legacyLessons, readLegacyProgress } from './music.js';
import { pilotCatalog, pilotRussian, pilotIntroduction } from './pilot-content.js';
import { PilotProgress } from './pilot-progress.js';

const legacyCourses = [
  {
    id: 'intervals',
    title: { en: 'Intervals', ru: 'Интервалы', es: 'Intervalos' },
    description: { ru: 'Расстояние между двумя нотами.', es: 'La distancia entre dos notas.' },
    introduction: {
      en: 'Play a major second, a major third and a perfect fifth on the piano or guitar. Compare how each distance sounds.',
      ru: 'Сыграйте большую секунду, большую терцию и чистую квинту на фортепиано или гитаре. Сравните, как звучат эти интервалы.',
      es: 'Toca una segunda mayor, una tercera mayor y una quinta justa en el piano o la guitarra. Compara cómo suena cada intervalo.',
    },
    illustration: 'intervals',
  },
  {
    id: 'notes',
    title: { en: 'Notes', ru: 'Ноты', es: 'Notas' },
    description: { ru: 'Знакомство с музыкальным алфавитом.', es: 'Conoce el alfabeto musical.' },
    introduction: {
      en: 'Find and play C, D and E on the piano or guitar. These three notes are the beginning of the C major scale.',
      ru: 'Найдите и сыграйте до, ре и ми на фортепиано или гитаре. С этих трёх нот начинается гамма до мажор.',
      es: 'Encuentra y toca do, re y mi en el piano o la guitarra. Estas tres notas son el comienzo de la escala de do mayor.',
    },
    lessonTitle: { ru: 'Знакомство с нотами', es: 'Conoce las notas' },
  },
  {
    id: 'chords',
    title: { en: 'Chords', ru: 'Аккорды', es: 'Acordes' },
    description: { ru: 'Соберите аккорд из трёх нот.', es: 'Forma un acorde con tres notas.' },
    introduction: {
      en: 'Build a C major triad one note at a time. Listen to how its root, third and fifth sound together.',
      ru: 'Постройте трезвучие до мажор нота за нотой. Послушайте, как вместе звучат основной тон, терция и квинта.',
      es: 'Construye una tríada de do mayor nota a nota. Escucha cómo suenan juntas la fundamental, la tercera y la quinta.',
    },
    lessonTitle: { ru: 'Ваш первый аккорд', es: 'Tu primer acorde' },
  },
  {
    id: 'rhythm',
    title: { en: 'Rhythm', ru: 'Ритм', es: 'Ritmo' },
    description: { ru: 'Почувствуйте пульс музыки.', es: 'Siente el pulso de la música.' },
    introduction: {
      en: 'Choose a tempo, listen to four count-in clicks and tap along with the next eight beats.',
      ru: 'Выберите темп, прослушайте четыре вступительных щелчка и отбейте следующие восемь долей.',
      es: 'Elige un tempo, escucha cuatro pulsos de entrada y marca los ocho tiempos siguientes.',
    },
    lessonTitle: { ru: 'Поймайте ритм', es: 'Encuentra tu ritmo' },
  },
];

function withProgress(course, lessons) {
  return {
    ...course,
    lessons,
    completed: lessons.filter(lesson => lesson.state === 'completed').length,
    total: lessons.length,
  };
}

// The catalog reads from each course's existing host. It does not write progress.
export function readCourses(language = getKitPreferences().language, storage) {
  const russian = language === 'ru';
  const pilot = new PilotProgress(pilotCatalog, storage).state;
  const legacy = readLegacyProgress(storage);
  const legacyCompleted = Array.isArray(legacy.completed) ? legacy.completed : [];
  const pilotLessons = pilotCatalog.lessons.map(lesson => {
    const record = pilot.lessons[lesson.id];
    const started = record?.startedAt || pilot.lastLessonId === lesson.id;
    return {
      id: lesson.id,
      title: russian ? pilotRussian.lessons[lesson.id] ?? lesson.title : lesson.title,
      state: record?.completedAt ? 'completed' : started ? 'in-progress' : 'available',
      href: `/pilot?lesson=${encodeURIComponent(lesson.id)}`,
    };
  });
  return [
    withProgress({
      id: pilotCatalog.id,
      title: russian ? pilotRussian.title : pilotCatalog.title,
      description: russian ? pilotRussian.description : pilotCatalog.description,
      introduction: pilotIntroduction[language] ?? pilotIntroduction.en,
      illustration: 'triads',
    }, pilotLessons),
    ...legacyCourses.map(({ id, title, description, introduction, illustration, lessonTitle }) => {
      const sourceLessons = legacyLessons.filter(lesson => id === 'intervals'
        ? lesson.category === 'INTERVALS'
        : lesson.id === id);
      return withProgress({
        id,
        title: title[language] ?? title.en,
        description: description[language] ?? sourceLessons[0].subtitle,
        introduction: introduction[language] ?? introduction.en,
        illustration,
      }, sourceLessons.map(lesson => ({
        id: lesson.id,
        title: lessonTitle?.[language] ?? kitText(lesson.title, {}, language),
        state: legacyCompleted.includes(lesson.id) ? 'completed' : 'available',
        href: `/?lesson=${encodeURIComponent(lesson.id)}`,
      })));
    }),
  ];
}
