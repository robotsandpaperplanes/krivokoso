import { useEffect, useState } from 'react';
import { pilotId, publications } from './catalog';

export const coursesUrl = '/courses';
export const courseUrl = (id: string) => `${coursesUrl}/${id}`;
export const lessonUrl = (courseId: string, id: string) => `${courseUrl(courseId)}/lessons/${id}`;

/** Vercel redirects incoming bookmarks. Vite and static SPA hosts can also
 * serve the app directly at those URLs. Never push a second history entry. */
export function normalizeEntry() {
  const url = new URL(window.location.href);
  const original = url.pathname;
  let path = original.replace(/\/$/, '') || '/';
  if (path === '/v2') path = '/';
  if (/^\/v2\/courses(?:\/|$)/.test(path)) path = path.slice(3);
  if (['/pilot', '/pilot.html', '/nota-pilot.html'].includes(path)) path = courseUrl(pilotId);
  const entry = publications.find(({ course }) => path === courseUrl(course.id));
  if (entry && url.searchParams.has('lesson')) {
    const lesson = entry.course.lessons.find(item => item.id === url.searchParams.get('lesson'));
    if (lesson) path = lessonUrl(entry.course.id, lesson.id);
    url.searchParams.delete('lesson');
  }
  if (path !== original || url.search !== window.location.search) {
    url.pathname = path;
    window.history.replaceState(window.history.state, '', url);
  }
}

export function useRoute() {
  const [path, setPath] = useState(window.location.pathname);
  useEffect(() => {
    function update() { setPath(window.location.pathname); }
    window.addEventListener('popstate', update);
    return () => window.removeEventListener('popstate', update);
  }, []);
  const location = path.replace(/\/$/, '');
  if (location === coursesUrl || location === '') return { page: 'courses' } as const;
  if (location === '/about') return { page: 'about' } as const;
  const tool = location.match(/^\/student\/playground(?:\/([^/]+))?$/);
  if (tool) return { page: 'playground', id: tool[1] } as const;
  for (const publication of publications) {
    const { course } = publication;
    if (location === courseUrl(course.id)) return { page: 'course', publication } as const;
    const lesson = course.lessons.find(item => lessonUrl(course.id, item.id) === location);
    if (lesson) return { page: 'lesson', publication, lesson } as const;
  }
  return { page: 'missing' } as const;
}

export function followLink(href: string) {
  if (href === window.location.pathname + window.location.search + window.location.hash) return;
  window.history.pushState(null, '', href);
  window.dispatchEvent(new PopStateEvent('popstate'));
}
