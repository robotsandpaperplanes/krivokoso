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

function localizedElement(tag, className, value, locale, contentLanguage) {
  const item = element(tag, className, localized(value, locale));
  if (contentLanguage) item.lang = typeof value === 'string' ? contentLanguage : value?.[locale] != null ? locale : 'en';
  return item;
}

function coursePresentation(course, locale, surface, tile, contentLanguage, embedded = false) {
  const copy = courseCopy[locale] ?? courseCopy.en;
  const title = localizedElement(tile ? 'h2' : 'h1', 'course-title', course.title, locale, contentLanguage);
  const description = localizedElement('p', 'course-description', course.description ?? course.summary, locale, contentLanguage);
  const progress = element('progress', 'course-progress');
  const completed = course.completedLessons ?? course.completed ?? 0;
  const total = course.totalLessons ?? course.total ?? course.lessons?.length ?? 0;
  progress.max = total || 1;
  progress.value = completed;
  progress.setAttribute('aria-label', copy.progress);
  const count = copy.count(completed, total);
  progress.setAttribute('aria-valuetext', count);
  title.dataset.workspaceShared = 'title';
  description.dataset.workspaceShared = 'description';
  progress.dataset.workspaceShared = 'progress';

  const content = element('div', 'course-surface-content');
  content.append(title, description, progress);
  if (embedded) {
    const caption = element('p', 'course-description', count);
    caption.setAttribute('aria-hidden', 'true');
    content.append(caption);
  }
  if (!tile) {
    title.tabIndex = -1;
    const introduction = localizedElement('p', 'course-introduction', course.introduction, locale, contentLanguage);
    if (introduction.textContent) content.append(introduction);
  }

  const image = element('img', 'course-illustration');
  image.dataset.workspaceShared = 'illustration';
  if (typeof course.illustration === 'string') {
    surface.dataset.courseIllustration = course.illustration;
    image.src = `/src/course-${course.illustration}.webp`;
    image.alt = '';
  } else if (course.illustration?.src) {
    surface.dataset.courseIllustration = '';
    image.src = course.illustration.src;
    image.alt = localized(course.illustration.alt, locale);
  }

  return image.hasAttribute('src') ? [content, image] : [content];
}

export function renderCourseTile({ course, locale = 'en', href, contentLanguage = '' }) {
  const tile = element('a', 'course-surface course-tile');
  tile.dataset.workspaceItem = course.id;
  tile.href = href;
  tile.append(...coursePresentation(course, locale, tile, true, contentLanguage));
  return tile;
}

export function renderLessonPath({ course, locale = 'en', lessonHref, contentLanguage = '' }) {
  const copy = courseCopy[locale] ?? courseCopy.en;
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
    const title = localizedElement('span', 'course-path-title', lesson.title, locale, contentLanguage);
    const state = element('span', 'course-sr-only', `, ${copy[status] ?? copy.available}`);
    row.dataset.status = status;
    entry.append(mark, title, state);
    row.append(entry);
    path.append(row);
  }

  return path;
}

export function renderCourseDetails({ course, locale = 'en', lessonHref, embedded = false, contentLanguage = '' }) {
  const surface = element(embedded ? 'div' : 'main', 'course-main course-surface course-details');
  surface.dataset.workspaceItem = course.id;
  const hero = element('section', 'course-hero');
  hero.append(...coursePresentation(course, locale, surface, false, contentLanguage, embedded));
  surface.append(hero, renderLessonPath({ course, locale, lessonHref, contentLanguage }));
  return surface;
}

export function renderWorkspaceHeader({ links, currentId, label, backLabel }) {
  const header = element('header', `workspace-header${backLabel ? ' workspace-header--compact' : ''}`);
  const nav = element('nav', 'workspace-navigation');
  nav.setAttribute('aria-label', label);
  for (const destination of links) {
    const link = element('a', 'workspace-destination');
    link.href = destination.href;
    link.dataset.workspaceDestination = destination.id;
    if (destination.id === currentId) {
      link.setAttribute('aria-current', 'page');
      if (backLabel) {
        link.dataset.workspaceBack = '';
        link.setAttribute('aria-label', backLabel);
        const arrow = element('span', 'workspace-back-arrow', '←');
        arrow.setAttribute('aria-hidden', 'true');
        link.append(arrow);
      }
    }
    link.append(element('span', 'workspace-nav-label', destination.label));
    nav.append(link);
  }
  header.append(nav);
  return header;
}

export function renderWorkspaceTool({ tool, locale = 'en', href }) {
  const surface = element(href ? 'a' : 'section', `workspace-tool workspace-tool--${href ? 'tile' : 'expanded'}`);
  surface.dataset.workspaceItem = tool.id;
  const intro = element('div', href ? 'course-surface-content' : 'workspace-tool-intro');
  const title = element(href ? 'h2' : 'h1', 'course-title', localized(tool.title, locale));
  const description = element('p', 'course-description', localized(tool.description, locale));
  title.dataset.workspaceShared = 'title';
  description.dataset.workspaceShared = 'description';
  intro.append(title, description);
  surface.append(intro);
  if (href) surface.setAttribute('href', href);
  else surface.append(element('div', 'workspace-instrument-host'));
  return surface;
}
