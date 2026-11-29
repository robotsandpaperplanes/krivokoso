import { kitText, setKitPreferences } from './kit-i18n.js';

const languages = [
  ['en', 'English'],
  ['ru', 'Русский'],
  ['es', 'Español'],
];

const courseCopy = {
  en: {
    courses: 'Courses', path: 'Learning path', progress: 'Course progress',
    completed: 'Completed', 'in-progress': 'In progress',
    available: 'Available', locked: 'Locked',
    count: (completed, total) => `${completed} of ${total} lessons complete`,
  },
  ru: {
    courses: 'Курсы', path: 'Порядок уроков', progress: 'Прогресс по курсу',
    completed: 'Пройдено', 'in-progress': 'В процессе',
    available: 'Доступно', locked: 'Недоступно',
    count: (completed, total) => `Пройдено уроков: ${completed} из ${total}`,
  },
  es: {
    courses: 'Cursos', path: 'Ruta de aprendizaje', progress: 'Progreso del curso',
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

export function renderLanguageSelector({ locale = 'en', onLocaleChange } = {}) {
  const picker = element('div', 'mode-picker preference-picker course-language nota-language-selector');
  picker.setAttribute('role', 'radiogroup');
  picker.setAttribute('aria-label', kitText('Interface language', {}, locale));

  const buttons = languages.map(([language, name]) => {
    const button = element('button', 'nota-language-option', language.toUpperCase());
    button.type = 'button';
    button.lang = language;
    button.dataset.language = language;
    button.setAttribute('aria-label', name);
    button.setAttribute('role', 'radio');
    return button;
  });

  function updateSelection(language) {
    for (const button of buttons) {
      const selected = button.dataset.language === language;
      button.setAttribute('aria-checked', String(selected));
      button.tabIndex = selected ? 0 : -1;
    }
    picker.setAttribute('aria-label', kitText('Interface language', {}, language));
  }

  function select(button, moveFocus = false) {
    const language = button.dataset.language;
    if (moveFocus) button.focus();
    if (button.getAttribute('aria-checked') === 'true') return;
    updateSelection(language);
    setKitPreferences({ language });
    onLocaleChange?.(language);
  }

  buttons.forEach((button, index) => {
    button.addEventListener('click', () => select(button));
    button.addEventListener('keydown', event => {
      const offset = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key];
      if (!offset && event.key !== 'Home' && event.key !== 'End') return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
        : (index + offset + buttons.length) % buttons.length;
      select(buttons[next], true);
    });
  });

  updateSelection(courseCopy[locale] ? locale : 'en');
  picker.append(...buttons);
  return picker;
}

export function renderCourseHeader({ locale = 'en', catalogHref } = {}) {
  const header = element('header', 'course-header');
  const top = element('div', 'course-header-top');
  const brand = element('span', 'kit-brand', 'nota');
  brand.append(element('span', '', '.'));
  top.append(brand);
  header.append(top);

  if (catalogHref) {
    const back = element('a', 'course-back');
    back.href = catalogHref;
    const arrow = element('span', '', '←');
    arrow.setAttribute('aria-hidden', 'true');
    back.append(arrow, document.createTextNode((courseCopy[locale] ?? courseCopy.en).courses));
    header.append(back);
  }
  return header;
}

function coursePresentation(course, { locale, href }) {
  const tile = href != null;
  const copy = courseCopy[locale] ?? courseCopy.en;
  const surface = element(tile ? 'a' : 'section', `course-surface ${tile ? 'course-tile' : 'course-hero'}`);
  const title = element(tile ? 'h2' : 'h1', 'course-title', localized(course.title, locale));
  const description = element('p', 'course-description', localized(course.description ?? course.summary, locale));
  const progress = element('progress', 'course-progress');
  const completed = course.completedLessons ?? course.completed ?? 0;
  const total = course.totalLessons ?? course.total ?? course.lessons?.length ?? 0;
  progress.max = total || 1;
  progress.value = completed;
  progress.setAttribute('aria-label', copy.progress);
  progress.setAttribute('aria-valuetext', copy.count(completed, total));

  const image = element('img', 'course-illustration');
  if (typeof course.illustration === 'string') {
    surface.dataset.courseIllustration = course.illustration;
    image.src = `/src/course-${course.illustration}.webp`;
    image.alt = '';
  } else if (course.illustration?.src) {
    image.src = course.illustration.src;
    image.alt = localized(course.illustration.alt, locale);
  }

  surface.dataset.courseContainer = course.id;
  title.dataset.courseShared = 'title';
  description.dataset.courseShared = 'description';
  progress.dataset.courseShared = 'progress';
  image.dataset.courseShared = 'illustration';
  if (tile) surface.href = href;
  else title.tabIndex = -1;

  const content = element('div', 'course-surface-content');
  content.append(title, description, progress);
  surface.append(content);
  if (image.hasAttribute('src')) surface.append(image);
  return surface;
}

export function renderCourseCatalog({ courses, locale = 'en', detailsHref }) {
  const main = element('main', 'course-main course-catalog');
  const title = element('h1', 'course-catalog-title', (courseCopy[locale] ?? courseCopy.en).courses);
  title.tabIndex = -1;
  const grid = element('div', 'course-grid');
  for (const course of courses) grid.append(coursePresentation(course, { locale, href: detailsHref(course) }));
  main.append(title, grid);
  return main;
}

export function renderCourseDetails({ course, locale = 'en', lessonHref }) {
  const copy = courseCopy[locale] ?? courseCopy.en;
  const main = element('main', 'course-main course-details');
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

  main.append(coursePresentation(course, { locale }), path);
  return main;
}
