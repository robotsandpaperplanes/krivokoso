import { getKitPreferences, KIT_PREFERENCE_KEY, refreshKitPreferences } from './kit-i18n.js';
import { LEGACY_PROGRESS_KEY } from './music.js';
import { PILOT_PROGRESS_KEY } from './pilot-progress.js';
import { readCourses } from './course-data.js';
import { renderCourseDetails, renderCourseTile } from './course-view.js';
import { mountWorkspaceInstrument, workspaceInstruments } from './workspace-instruments.js';

const destinations = {
  courses: { href: '/courses', en: 'Courses', ru: 'Курсы', es: 'Cursos' },
  playground: { href: '/student/playground', en: 'Playground', ru: 'Практика', es: 'Exploración' },
};
const messages = {
  en: {
    navigation: 'Student Workspace',
    back: { courses: 'Back to Courses', playground: 'Back to Playground' },
    missing: { courses: 'Course not found.', playground: 'Instrument not found.' },
  },
  ru: {
    navigation: 'Учебное пространство',
    back: { courses: 'Назад · Курсы', playground: 'Назад · Практика' },
    missing: { courses: 'Курс не найден.', playground: 'Инструмент не найден.' },
  },
  es: {
    navigation: 'Espacio de aprendizaje',
    back: { courses: 'Volver a Cursos', playground: 'Volver a Exploración' },
    missing: { courses: 'Curso no encontrado.', playground: 'Instrumento no encontrado.' },
  },
};

const mount = document.querySelector('#course-app');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const scrollPrefix = 'nota-workspace-scroll:';
const positions = new Map();
let active;
let disposeInstrument;
let pendingTransition;

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function parseRoute(pathname) {
  const path = pathname.replace(/\/$/, '');
  if (path === '/courses.html') return { area: 'courses' };
  for (const [area, { href }] of Object.entries(destinations)) {
    if (path === href) return { area };
    if (!path.startsWith(href + '/')) continue;
    const id = path.slice(href.length + 1);
    if (/^[a-z0-9-]+$/.test(id)) return { area, id };
  }
}

function entryState(fromCatalog) {
  return { notaWorkspaceEntry: `${Date.now()}-${Math.random().toString(36).slice(2)}`, fromCatalog };
}

function getEntry() {
  if (history.state?.notaWorkspaceEntry) return history.state;
  const state = { ...history.state, ...entryState() };
  history.replaceState(state, '', location.href);
  return state;
}

function rememberPosition(key, y) {
  positions.set(key, y);
  try { sessionStorage.setItem(scrollPrefix + key, String(y)); } catch { /* Positions remain available in this document. */ }
}

function readPosition(key) {
  if (positions.has(key)) return positions.get(key);
  try { return Number(sessionStorage.getItem(scrollPrefix + key)) || 0; } catch { return 0; }
}

function saveScroll() {
  if (!active) return;
  const y = window.scrollY;
  rememberPosition(active.entry.notaWorkspaceEntry, y);
  if (!active.item) rememberPosition(active.route.area, y);
}

function renderHeader(area, expanded, locale, copy) {
  const header = element('header', `workspace-header${expanded ? ' workspace-header--compact' : ''}`);
  const nav = element('nav', 'workspace-navigation');
  nav.setAttribute('aria-label', copy.navigation);
  for (const [key, destination] of Object.entries(destinations)) {
    const label = destination[locale] ?? destination.en;
    const link = element('a', 'workspace-destination');
    link.href = destination.href;
    link.dataset.workspaceDestination = key;
    if (key === area) {
      link.setAttribute('aria-current', 'page');
      if (expanded) {
        link.dataset.workspaceBack = '';
        link.setAttribute('aria-label', copy.back[area]);
        const arrow = element('span', 'workspace-back-arrow', '←');
        arrow.setAttribute('aria-hidden', 'true');
        link.append(arrow);
      }
    }
    link.append(element('span', 'workspace-nav-label', label));
    nav.append(link);
  }
  header.append(nav);
  return header;
}

function renderTool(tool, locale, href) {
  const surface = element(href ? 'a' : 'section', `workspace-tool workspace-tool--${href ? 'tile' : 'expanded'}`);
  surface.dataset.workspaceItem = tool.id;
  const intro = element('div', href ? 'course-surface-content' : 'workspace-tool-intro');
  const title = element(href ? 'h2' : 'h1', 'course-title', tool.title[locale] ?? tool.title.en);
  const description = element('p', 'course-description', tool.description[locale] ?? tool.description.en);
  title.dataset.workspaceShared = 'title';
  description.dataset.workspaceShared = 'description';
  intro.append(title, description);
  surface.append(intro);
  if (href) surface.href = href;
  else surface.append(element('div', 'workspace-instrument-host'));
  return surface;
}

function renderCatalog(route, items, locale, copy) {
  const { area, id } = route;
  const destination = destinations[area];
  const catalog = element('main', 'workspace-main workspace-catalog');
  catalog.append(element('h1', 'course-sr-only', destination[locale] ?? destination.en));
  if (id) {
    const message = element('p', 'workspace-not-found', copy.missing[area]);
    message.setAttribute('role', 'status');
    catalog.append(message);
  }
  const grid = element('div', `workspace-grid${area === 'playground' ? ' workspace-grid--playground' : ''}`);
  for (const item of items) {
    const href = `${destination.href}/${item.id}`;
    grid.append(area === 'courses'
      ? renderCourseTile({ course: item, locale, href })
      : renderTool(item, locale, href));
  }
  catalog.append(grid);
  return catalog;
}

function render(route, entry, { moveFocus = false, returnTo, locale = getKitPreferences().language } = {}) {
  const copy = messages[locale] ?? messages.en;
  const items = route.area === 'courses' ? readCourses(locale) : workspaceInstruments;
  const item = items.find(candidate => candidate.id === route.id);
  const header = renderHeader(route.area, Boolean(item), locale, copy);
  const previousFocus = mount.contains(document.activeElement) ? document.activeElement.href : undefined;
  let content;
  if (!item) {
    content = renderCatalog(route, items, locale, copy);
  } else if (route.area === 'courses') {
    content = renderCourseDetails({ course: item, locale });
    content.classList.add('workspace-main');
  } else {
    content = element('main', 'workspace-main');
    content.append(renderTool(item, locale));
  }

  disposeInstrument?.();
  disposeInstrument = undefined;
  document.documentElement.lang = locale;
  const heading = content.querySelector('h1');
  heading.tabIndex = -1;
  document.title = `${heading.textContent} · Nota`;
  mount.replaceChildren(header, content);
  if (item && route.area === 'playground') {
    disposeInstrument = mountWorkspaceInstrument(content.querySelector('.workspace-instrument-host'), item.id, locale);
  }
  active = { route, entry, item, locale };
  window.scrollTo(0, readPosition(entry.notaWorkspaceEntry));

  if (moveFocus) {
    const origin = returnTo && content.querySelector(`a[data-workspace-item="${CSS.escape(returnTo)}"]`);
    (origin || heading).focus({ preventScroll: true });
  } else if (previousFocus) {
    [...mount.querySelectorAll('a[href]')].find(link => link.href === previousFocus)?.focus({ preventScroll: true });
  }
}

function markShared(itemId) {
  const surface = mount.querySelector(`[data-workspace-item="${CSS.escape(itemId)}"]`);
  const names = [...mount.querySelectorAll('.workspace-destination')].map(link =>
    [link.querySelector('.workspace-nav-label'), 'nav-' + link.dataset.workspaceDestination]);
  if (surface) {
    names.push([surface, 'surface']);
    for (const node of surface.querySelectorAll('[data-workspace-shared]')) {
      names.push([node, node.dataset.workspaceShared]);
    }
  }
  for (const [node, name] of names) node.style.viewTransitionName = 'workspace-' + name;
  return () => names.forEach(([node]) => { node.style.viewTransitionName = ''; });
}

function finishPendingTransition() {
  if (!pendingTransition) return;
  const pending = pendingTransition;
  pendingTransition = undefined;
  pending.transition.skipTransition();
  pending.clear();
  pending.update();
  delete document.documentElement.dataset.workspaceTransition;
}

function renderNavigation(route, entry) {
  const previous = active;
  const sameArea = previous.route.area === route.area;
  const opening = sameArea && !previous.route.id && route.id;
  const closing = sameArea && previous.item && !route.id;
  const returnTo = closing ? previous.item.id : undefined;
  let applied = false;
  const update = () => {
    if (applied) return;
    applied = true;
    render(route, entry, { moveFocus: true, returnTo });
  };
  if ((!opening && !closing) || reducedMotion.matches || !document.startViewTransition) {
    update();
    return;
  }

  const sharedId = opening || returnTo;
  const clearOld = markShared(sharedId);
  let clearNew;
  let cleared = false;
  const clear = () => {
    if (cleared) return;
    cleared = true;
    clearOld();
    clearNew?.();
  };
  document.documentElement.dataset.workspaceTransition = opening ? 'forward' : 'reverse';
  const transition = document.startViewTransition(() => {
    if (pendingTransition?.transition !== transition) return;
    update();
    clearNew = markShared(sharedId);
  });
  pendingTransition = { transition, update, clear };
  transition.ready.catch(() => {});
  transition.finished.finally(() => {
    clear();
    if (pendingTransition?.transition === transition) {
      pendingTransition = undefined;
      delete document.documentElement.dataset.workspaceTransition;
    }
  }).catch(() => {});
}

history.scrollRestoration = 'manual';
const initialRoute = parseRoute(location.pathname) ?? { area: 'courses' };
render(initialRoute, getEntry());

// Earlier experimental previews used course and lesson fragments on the catalog URL.
if (initialRoute.area === 'courses' && !initialRoute.id && location.hash) {
  const bookmark = new URL(location.href);
  import('./expansion-content.js').then(({ expansionCourses }) => {
    const id = bookmark.hash.slice(1);
    const known = expansionCourses.some(course => course.id === id || course.lessons.some(lesson => lesson.id === id));
    if (known && location.href === bookmark.href) {
      bookmark.pathname = '/experimental-courses';
      location.replace(bookmark.href);
    }
  }).catch(() => { /* The workspace remains available if experimental content cannot load. */ });
}

mount.addEventListener('click', event => {
  const link = event.target.closest('a[href]');
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target || link.hasAttribute('download')) return;
  const destination = new URL(link.href);
  const route = parseRoute(destination.pathname);
  if (destination.origin !== location.origin || !route) return;
  event.preventDefault();
  finishPendingTransition();
  if (route.area === active.route.area && route.id === active.route.id) return;
  saveScroll();

  if (link.hasAttribute('data-workspace-back') && active.entry.fromCatalog === route.area) {
    history.back();
    return;
  }
  const fromCatalog = route.id && !active.item && route.area === active.route.area ? route.area : undefined;
  const next = entryState(fromCatalog);
  if (!route.id) rememberPosition(next.notaWorkspaceEntry, readPosition(route.area));
  history.pushState(next, '', destination.href);
  renderNavigation(route, next);
});

window.addEventListener('popstate', () => {
  const route = parseRoute(location.pathname);
  if (!route) return;
  finishPendingTransition();
  saveScroll();
  renderNavigation(route, getEntry());
});
window.addEventListener('pagehide', () => {
  finishPendingTransition();
  saveScroll();
});

function refreshWorkspace({ progress = false, locale = getKitPreferences().language } = {}) {
  finishPendingTransition();
  if (locale === active.locale && !(progress && active.route.area === 'courses')) return;
  saveScroll();
  render(active.route, active.entry, { locale });
}

window.addEventListener('pageshow', event => {
  if (event.persisted) refreshWorkspace({ progress: true, locale: refreshKitPreferences().language });
});
window.addEventListener('nota-preferences', event => refreshWorkspace({ locale: event.detail.language }));
window.addEventListener('storage', event => {
  if (event.key === null || event.key === KIT_PREFERENCE_KEY) {
    refreshWorkspace({ progress: event.key === null, locale: refreshKitPreferences().language });
  } else if (event.key === PILOT_PROGRESS_KEY || event.key === LEGACY_PROGRESS_KEY) {
    refreshWorkspace({ progress: true });
  }
});
