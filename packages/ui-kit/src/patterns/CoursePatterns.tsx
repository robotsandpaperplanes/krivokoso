import { useCallback, useLayoutEffect, useRef } from 'react';
import {
  renderCourseDetails, renderCourseTile, renderLessonPath, renderWorkspaceHeader, renderWorkspaceTool,
} from '../../../../ui/src/course-view.js';

type Locale = 'en' | 'ru' | 'es';
type LocalizedText = string | Readonly<Partial<Record<Locale, string>> & { en: string }>;

export interface LessonLink {
  id: string;
  title: LocalizedText;
  state?: 'available' | 'in-progress' | 'completed' | 'locked';
  href?: string;
}

export interface CourseSummary {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  introduction?: LocalizedText;
  completed: number;
  total: number;
  illustration?: { src: string; alt?: LocalizedText };
}

export interface CourseDetailsModel extends CourseSummary {
  lessons: readonly LessonLink[];
}

export interface WorkspaceItem {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
}

function useDomView(render: () => HTMLElement) {
  const host = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = host.current;
    if (!node) return;
    const view = render();
    node.append(view);
    return () => view.remove();
  }, [render]);
  return host;
}

export function CourseTile({ course, locale = 'en', href }: {
  course: CourseSummary; locale?: Locale; href: string;
}) {
  const host = useDomView(useCallback(() => renderCourseTile({ course, locale, href }), [course, locale, href]));
  return <div ref={host} />;
}

export function CourseDetails({ course, locale = 'en' }: {
  course: CourseDetailsModel; locale?: Locale;
}) {
  const host = useDomView(useCallback(() => renderCourseDetails({ course, locale, lessonHref: undefined }), [course, locale]));
  return <div ref={host} />;
}

export function LessonList({ lessons, locale = 'en' }: {
  lessons: readonly LessonLink[]; locale?: Locale;
}) {
  const host = useDomView(useCallback(() => renderLessonPath({ course: { lessons }, locale, lessonHref: undefined }), [lessons, locale]));
  return <div ref={host} />;
}

export function PlaygroundTile({ tool, locale = 'en', href }: {
  tool: WorkspaceItem; locale?: Locale; href: string;
}) {
  const host = useDomView(useCallback(() => renderWorkspaceTool({ tool, locale, href }), [tool, locale, href]));
  return <div ref={host} />;
}

export interface WorkspaceLink {
  id: string;
  href: string;
  label: string;
}

export function WorkspaceNavigation({ links, currentId, label, backLabel }: {
  links: readonly WorkspaceLink[]; currentId: string; label: string; backLabel?: string;
}) {
  const host = useDomView(useCallback(() => renderWorkspaceHeader({ links, currentId, label, backLabel }), [links, currentId, label, backLabel]));
  return <div ref={host} />;
}
