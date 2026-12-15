import { useEffect, useState } from 'react';
import { course } from './catalog';

export const coursesUrl = '/courses';
export const courseUrl = `${coursesUrl}/${course.id}`;
export const lessonUrl = (id: string) => `${courseUrl}/lessons/${id}`;

/** Vercel redirects incoming bookmarks. Vite and static SPA hosts can also
 * serve the app directly at those URLs. Never push a second history entry. */
export function normalizeEntry() {
  const url = new URL(window.location.href);
  const original = url.pathname;
  let path = original.replace(/\/$/, '') || '/';
  if (path === '/v2') path = '/';
  if (/^\/v2\/courses(?:\/|$)/.test(path)) path = path.slice(3);
  if (['/pilot', '/pilot.html', '/nota-pilot.html'].includes(path)) path = courseUrl;
  if (path === courseUrl && url.searchParams.has('lesson')) {
    const lesson = course.lessons.find(item => item.id === url.searchParams.get('lesson'));
    if (lesson) path = lessonUrl(lesson.id);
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
  if (location === courseUrl) return { page: 'course' } as const;
  if (location === '/about') return { page: 'about' } as const;
  const tool = location.match(/^\/student\/playground(?:\/([^/]+))?$/);
  if (tool) return { page: 'playground', id: tool[1] } as const;
  const lesson = course.lessons.find(item => lessonUrl(item.id) === location);
  return lesson ? { page: 'lesson', lesson } as const : { page: 'missing' } as const;
}

export function followLink(href: string) {
  window.history.pushState(null, '', href);
  window.dispatchEvent(new PopStateEvent('popstate'));
}
