import type { CourseProgressEvidence } from '@nota/core/learning';
import type { publications } from './catalog';
import type { translator } from './i18n';
import { courseUrl, lessonUrl } from './routes';

export function courseModel(publication: typeof publications[number], evidence: CourseProgressEvidence) {
  const { course, locales, policy, illustration } = publication;
  const lessons = course.lessons.map(item => ({
    id: item.id,
    title: { en: item.title, ru: locales.ru.lessons[item.id] },
    state: policy.lessonStatus(item, evidence),
    href: lessonUrl(course.id, item.id),
  }));
  return {
    id: course.id,
    href: courseUrl(course.id),
    title: { en: course.title, ru: locales.ru.title },
    description: { en: course.description, ru: locales.ru.description },
    introduction: locales.introduction,
    illustration,
    lessons,
    completed: lessons.filter(item => item.state === 'completed').length,
    total: lessons.length,
  };
}

export function courseAction(model: ReturnType<typeof courseModel>, text: ReturnType<typeof translator>) {
  const resume = model.lessons.find(item => item.state === 'in-progress');
  if (resume) return { href: resume.href, label: text('resumeLesson') };
  const next = model.lessons.find(item => item.state === 'available');
  if (next) return { href: next.href, label: text(model.completed ? 'continueCourse' : 'startCourse') };
  if (model.total && model.completed === model.total) {
    return { href: model.lessons[0].href, label: text('reviewCourse') };
  }
}
