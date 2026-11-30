const courseCopy = {
  en: {
    path: 'Learning path', progress: 'Course progress',
    completed: 'Completed', 'in-progress': 'In progress',
    available: 'Available', locked: 'Locked',
    count: (completed, total) => `${completed} of ${total} lessons complete`,
  },
  ru: {
    path: 'Порядок уроков', progress: 'Прогресс по курсу',
    completed: 'Пройдено', 'in-progress': 'В процессе',
    available: 'Доступно', locked: 'Недоступно',
    count: (completed, total) => `Пройдено уроков: ${completed} из ${total}`,
  },
  es: {
    path: 'Ruta de aprendizaje', progress: 'Progreso del curso',
    completed: 'Completada', 'in-progress': 'En curso',
    available: 'Disponible', locked: 'Bloqueada',
    count: (completed, total) => `${completed} de ${total} lecciones completadas`,
  },
};

function element(tag, className, text) {
  const item = document.createElement(tag);
  if (className) item.className = className;
  if (text != null) item.textContent = text;
  return item;
}

function localized(value, locale) {
  return typeof value === 'string' ? value : value?.[locale] ?? value?.en ?? '';
}

function coursePresentation(course, locale, surface, tile) {
  const copy = courseCopy[locale] ?? courseCopy.en;
  const title = element(tile ? 'h2' : 'h1', 'course-title', localized(course.title, locale));
  const description = element('p', 'course-description', localized(course.description ?? course.summary, locale));
  const progress = element('progress', 'course-progress');
  const completed = course.completedLessons ?? course.completed ?? 0;
  const total = course.totalLessons ?? course.total ?? course.lessons?.length ?? 0;
  progress.max = total || 1;
  progress.value = completed;
  progress.setAttribute('aria-label', copy.progress);
  progress.setAttribute('aria-valuetext', copy.count(completed, total));
  title.dataset.workspaceShared = 'title';
  description.dataset.workspaceShared = 'description';
  progress.dataset.workspaceShared = 'progress';

  const content = element('div', 'course-surface-content');
  content.append(title, description, progress);
  if (!tile) {
    title.tabIndex = -1;
    const introduction = localized(course.introduction, locale);
    if (introduction) content.append(element('p', 'course-introduction', introduction));
  }

  const image = element('img', 'course-illustration');
  image.dataset.workspaceShared = 'illustration';
  if (typeof course.illustration === 'string') {
    surface.dataset.courseIllustration = course.illustration;
    image.src = `/src/course-${course.illustration}.webp`;
    image.alt = '';
  } else if (course.illustration?.src) {
    image.src = course.illustration.src;
    image.alt = localized(course.illustration.alt, locale);
  }

  return image.hasAttribute('src') ? [content, image] : [content];
}

export function renderCourseTile({ course, locale = 'en', href }) {
  const tile = element('a', 'course-surface course-tile');
  tile.dataset.workspaceItem = course.id;
  tile.href = href;
  tile.append(...coursePresentation(course, locale, tile, true));
  return tile;
}

export function renderCourseDetails({ course, locale = 'en', lessonHref }) {
  const copy = courseCopy[locale] ?? courseCopy.en;
  const main = element('main', 'course-main course-surface course-details');
  main.dataset.workspaceItem = course.id;
  const hero = element('section', 'course-hero');
  hero.append(...coursePresentation(course, locale, main, false));
  const path = element('ol', 'course-path');
  path.setAttribute('role', 'list');
  path.setAttribute('aria-label', copy.path);

  for (const lesson of course.lessons) {
    const status = lesson.status ?? lesson.state ?? 'available';
    const href = status === 'locked' ? null : lessonHref?.(lesson, course) ?? lesson.href;
    const row = element('li', 'course-path-row');
    const entry = element(href ? 'a' : 'div', 'course-path-entry');
    if (href) entry.href = href;
    if (status === 'locked') entry.setAttribute('aria-disabled', 'true');
    const mark = element('span', 'course-path-mark');
    mark.setAttribute('aria-hidden', 'true');
    const title = element('span', 'course-path-title', localized(lesson.title, locale));
    const state = element('span', 'course-sr-only', `, ${copy[status] ?? copy.available}`);
    row.dataset.status = status;
    entry.append(mark, title, state);
    row.append(entry);
    path.append(row);
  }

  main.append(hero, path);
  return main;
}
