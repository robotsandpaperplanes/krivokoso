// Presentation fixtures only. These records never enter curriculum, assessment,
// or learner-progress adapters, and their placeholder lessons have no destination.
const mockCourses = [
  {
    id: 'mock-harmony', title: { en: 'Harmony', ru: 'Гармония' },
    description: { en: 'Explore how chords connect and give music its direction.', ru: 'Узнайте, как аккорды связаны между собой и направляют музыку.' },
    illustration: 'harmony', total: 6, completed: 0,
  },
  {
    id: 'mock-melody', title: { en: 'Melody', ru: 'Мелодия' },
    description: { en: 'Follow the shape of a tune, one musical phrase at a time.', ru: 'Исследуйте движение мелодии — от отдельных нот к музыкальным фразам.' },
    illustration: 'melody', total: 8, completed: 3,
  },
  {
    id: 'mock-rhythm', title: { en: 'Rhythm', ru: 'Ритм' },
    description: { en: 'Find the pulse and discover patterns of sound and silence.', ru: 'Почувствуйте пульс и откройте сочетания звуков и пауз.' },
    illustration: 'rhythm', total: 5, completed: 5,
  },
  {
    id: 'mock-scales-modes', title: { en: 'Scales & Modes', ru: 'Гаммы и лады' },
    description: { en: 'Discover the note patterns that give melodies their color.', ru: 'Откройте последовательности нот, которые придают мелодиям окраску.' },
    illustration: 'scales', total: 7, completed: 1,
  },
];

export function readMockCourses(language = 'en') {
  const localize = value => value[language] ?? value.en;
  return mockCourses.map(course => ({
    ...course,
    mock: true,
    title: localize(course.title),
    description: localize(course.description),
    illustration: { src: `/src/course-${course.illustration}.svg`, alt: '' },
    lessons: Array.from({ length: course.total }, (_, index) => ({
      id: `${course.id}-placeholder-${index + 1}`,
      title: language === 'ru' ? `Пример урока ${index + 1}` : `Placeholder lesson ${index + 1}`,
      state: index < course.completed ? 'completed' : index === course.completed && course.completed > 0 ? 'in-progress' : 'available',
    })),
  }));
}
