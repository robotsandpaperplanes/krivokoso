import { readMockCourses } from './course-mock-data.js';
import { getKitPreferences, kitText } from './kit-i18n.js';
import { lessons as legacyLessons, readLegacyProgress } from './music.js';
import { pilotCatalog } from './pilot-content.js';
import { PilotProgress } from './pilot-progress.js';

const pilotRussian = {
  title: 'Учимся слышать и строить мажорные и минорные трезвучия',
  description: 'Десять коротких уроков о том, как различать на слух, объяснять и строить мажорные и минорные трезвучия из интервалов.',
  lessons: {
    'pilot-01-baseline': 'Что вы уже слышите и умеете строить?',
    'pilot-02-pitch-distance': 'Ноты и расстояния между ними',
    'pilot-03-two-thirds': 'Два вида терции',
    'pilot-04-major-triad': 'Постройте до-мажорное трезвучие',
    'pilot-05-hear-quality': 'Услышьте разницу',
    'pilot-06-minor-triad': 'Измените одну ноту',
    'pilot-07-new-root': 'Перенесите схему на соль',
    'pilot-08-retrieve': 'Вспомните звучание и строение',
    'pilot-09-apply': 'Объясните и исправьте аккорд',
    'pilot-10-final': 'Что вы теперь слышите и умеете строить?',
  },
};

const intervalLessons = legacyLessons.filter(lesson => lesson.category === 'INTERVALS');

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
  const intervals = intervalLessons.map(lesson => ({
    id: lesson.id,
    title: kitText(lesson.title, {}, language),
    state: legacyCompleted.includes(lesson.id) ? 'completed' : 'available',
    href: `/?lesson=${encodeURIComponent(lesson.id)}`,
  }));

  return [
    withProgress({
      id: pilotCatalog.id,
      title: russian ? pilotRussian.title : pilotCatalog.title,
      description: russian ? pilotRussian.description : pilotCatalog.description,
      illustration: 'triads',
    }, pilotLessons),
    withProgress({
      id: 'intervals',
      title: russian ? 'Интервалы' : 'Intervals',
      description: russian ? 'Расстояние между двумя нотами.' : intervalLessons[0].subtitle,
      illustration: 'intervals',
    }, intervals),
    ...readMockCourses(language),
  ];
}
