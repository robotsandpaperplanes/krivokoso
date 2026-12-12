import { useEffect, useState } from 'react';
import { course } from './catalog';

export const coursesUrl = `${import.meta.env.BASE_URL}courses`;
export const courseUrl = `${coursesUrl}/${course.id}`;
export const lessonUrl = (id: string) => `${courseUrl}/lessons/${id}`;

export function useRoute() {
  const [path, setPath] = useState(window.location.pathname);
  useEffect(() => {
    function update() { setPath(window.location.pathname); }
    window.addEventListener('popstate', update);
    return () => window.removeEventListener('popstate', update);
  }, []);
  const location = path.replace(/\/$/, '');
  if (location === coursesUrl || location === import.meta.env.BASE_URL.replace(/\/$/, '')) return { page: 'courses' } as const;
  if (location === courseUrl) return { page: 'course' } as const;
  const lesson = course.lessons.find(item => lessonUrl(item.id) === location);
  return lesson ? { page: 'lesson', lesson } as const : { page: 'missing' } as const;
}

export function followLink(href: string) {
  window.history.pushState(null, '', href);
  window.dispatchEvent(new PopStateEvent('popstate'));
}
