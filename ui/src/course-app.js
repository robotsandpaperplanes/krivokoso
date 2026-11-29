import { getKitPreferences } from './kit-i18n.js';
import { LEGACY_PROGRESS_KEY } from './music.js';
import { PILOT_PROGRESS_KEY } from './pilot-progress.js';
import { readCourses } from './course-data.js';
import { renderCourseCatalog, renderCourseDetails, renderCourseHeader } from './course-view.js';

const catalogHref = '/courses';
const detailsHref = course => `${catalogHref}/${course.id}`;
const mount = document.querySelector('#course-app');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const storedScrollPrefix = 'nota-course-scroll:';
const scrollPositions = new Map();
let entry;
let activeCourse;
let pendingTransition;

// Earlier experimental previews used course and lesson fragments on the catalog URL.
const previewBookmark = new URL(location.href);
if (['/courses', '/courses/', '/courses.html'].includes(previewBookmark.pathname) && previewBookmark.hash) {
  import('./expansion-content.js').then(({ expansionCourses }) => {
    const id = previewBookmark.hash.slice(1);
    const knownId = expansionCourses.some(course => course.id === id || course.lessons.some(lesson => lesson.id === id));
    if (knownId && location.href === previewBookmark.href) {
      previewBookmark.pathname = '/experimental-courses';
      location.replace(previewBookmark.href);
    }
  }).catch(() => { /* The main catalog remains available if the experimental preview cannot load. */ });
}

function courseId(pathname) {
  return /^\/courses\/([a-z0-9-]+)\/?$/.exec(pathname)?.[1];
}

function getEntry() {
  if (history.state?.notaCourseEntry) return history.state;
  const state = { notaCourseEntry: `${Date.now()}-${Math.random().toString(36).slice(2)}` };
  history.replaceState(state, '', location.href);
  return state;
}

function saveScroll() {
  if (!entry) return;
  const key = entry.notaCourseEntry;
  scrollPositions.set(key, window.scrollY);
  try { sessionStorage.setItem(storedScrollPrefix + key, window.scrollY); } catch { /* In-memory positions still work. */ }
}

function restoreScroll(state) {
  let position = scrollPositions.get(state.notaCourseEntry);
  if (position === undefined) {
    try { position = Number(sessionStorage.getItem(storedScrollPrefix + state.notaCourseEntry)); } catch { /* Storage can be disabled. */ }
  }
  window.scrollTo(0, position || 0);
}

function render(id, state, { moveFocus = false, returnTo } = {}) {
  const locale = getKitPreferences().language;
  const courses = readCourses(locale);
  const course = courses.find(item => item.id === id);
  const showBack = Boolean(id);
  const focusedLanguage = document.activeElement?.getAttribute('data-language');
  const header = renderCourseHeader({ locale, catalogHref: showBack ? catalogHref : undefined });
  const content = course
    ? renderCourseDetails({ course, locale, catalogHref, lessonHref: lesson => lesson.href })
    : renderCourseCatalog({ courses, locale, detailsHref });

  if (showBack && !course) {
    const message = document.createElement('p');
    message.className = 'course-not-found';
    message.setAttribute('role', 'status');
    message.textContent = { ru: 'Курс не найден.', es: 'Curso no encontrado.' }[locale] ?? 'Course not found.';
    content.prepend(message);
  }

  mount.replaceChildren(header, content);
  document.documentElement.lang = locale;
  document.title = `${course?.title ?? content.querySelector('h1')?.textContent ?? 'Courses'} · Nota`;
  entry = state;
  activeCourse = course?.id;
  restoreScroll(state);

  const focusTarget = moveFocus
    ? (returnTo && mount.querySelector(`a[data-course-container="${CSS.escape(returnTo)}"]`)) || content.querySelector('h1')
    : focusedLanguage && header.querySelector(`[data-language="${CSS.escape(focusedLanguage)}"]`);
  focusTarget?.focus({ preventScroll: true });
}

function markSharedCourse(id) {
  const container = mount.querySelector(`[data-course-container="${CSS.escape(id)}"]`);
  if (!container) return () => {};
  const nodes = [container, ...container.querySelectorAll('[data-course-shared]')];
  container.style.viewTransitionName = 'course-surface';
  for (const node of nodes.slice(1)) node.style.viewTransitionName = 'course-' + node.dataset.courseShared;
  return () => nodes.forEach(node => { node.style.viewTransitionName = ''; });
}

function renderNavigation(id, state) {
  const previous = activeCourse;
  const sharedId = previous || id;
  const transitionDirection = previous ? 'reverse' : 'forward';
  const update = () => render(id, state, { moveFocus: true, returnTo: !id && previous });
  if (pendingTransition) {
    pendingTransition.skipTransition();
    pendingTransition = undefined;
    delete document.documentElement.dataset.courseTransition;
    update();
    return;
  }
  if (!sharedId || (previous && id) || reducedMotion.matches || !document.startViewTransition) {
    update();
    return;
  }

  const clearOld = markSharedCourse(sharedId);
  let clearNew = () => {};
  document.documentElement.dataset.courseTransition = transitionDirection;
  const transition = document.startViewTransition(() => {
    if (pendingTransition !== transition) return;
    update();
    clearNew = markSharedCourse(sharedId);
  });
  pendingTransition = transition;

  // A hidden document or canceled traversal may skip the animation. The DOM update still applies.
  transition.ready.catch(() => {});
  transition.finished.finally(() => {
    clearOld();
    clearNew();
    if (pendingTransition === transition) {
      pendingTransition = undefined;
      delete document.documentElement.dataset.courseTransition;
    }
  }).catch(() => {});
}

history.scrollRestoration = 'manual';
render(courseId(location.pathname), getEntry());

mount.addEventListener('click', event => {
  const link = event.target.closest('a[href]');
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target || link.hasAttribute('download')) return;
  const destination = new URL(link.href);
  const destinationId = courseId(destination.pathname);
  if (destination.origin !== location.origin || (destination.pathname !== catalogHref && !destinationId)) return;
  event.preventDefault();
  if (activeCourse === destinationId && location.pathname === destination.pathname) return;
  saveScroll();

  if (!destinationId && entry.fromCatalog) {
    history.back();
    return;
  }

  history.pushState(null, '', destination.href);
  const next = getEntry();
  if (destinationId && !activeCourse) {
    next.fromCatalog = true;
    history.replaceState(next, '', destination.href);
  }
  renderNavigation(destinationId, next);
});

window.addEventListener('popstate', () => {
  saveScroll();
  renderNavigation(courseId(location.pathname), getEntry());
});
window.addEventListener('pagehide', saveScroll);
window.addEventListener('pageshow', event => {
  if (event.persisted) render(courseId(location.pathname), getEntry());
});
window.addEventListener('nota-preferences', () => {
  saveScroll();
  render(courseId(location.pathname), getEntry());
});
window.addEventListener('storage', event => {
  if (event.key !== null && event.key !== PILOT_PROGRESS_KEY && event.key !== LEGACY_PROGRESS_KEY) return;
  saveScroll();
  render(courseId(location.pathname), getEntry());
});
