import type { ReactNode } from 'react';
import { useNotaLocale } from '../locale';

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

const courseCopy = {
  en: {
    path: 'Learning path', progress: 'Course progress',
    completed: 'Completed', 'in-progress': 'In progress',
    available: 'Available', locked: 'Locked',
    count: (completed: number, total: number) => `${completed} of ${total} lessons complete`,
  },
  ru: {
    path: 'Порядок уроков', progress: 'Прогресс по курсу',
    completed: 'Пройдено', 'in-progress': 'В процессе',
    available: 'Доступно', locked: 'Недоступно',
    count: (completed: number, total: number) => `Пройдено уроков: ${completed} из ${total}`,
  },
  es: {
    path: 'Ruta de aprendizaje', progress: 'Progreso del curso',
    completed: 'Completada', 'in-progress': 'En curso',
    available: 'Disponible', locked: 'Bloqueada',
    count: (completed: number, total: number) => `${completed} de ${total} lecciones completadas`,
  },
};

export interface WorkspaceLink {
  id: string;
  href: string;
  label: string;
}

function localized(value: LocalizedText, locale: Locale) {
  return typeof value === 'string' ? value : value[locale] ?? value.en;
}

function copyLanguage(value: LocalizedText, locale: Locale, fallback?: string) {
  if (!fallback || typeof value === 'string') return fallback;
  return value[locale] == null ? 'en' : locale;
}

interface CourseProps {
  course: CourseSummary;
  locale?: Locale;
  contentLanguage?: string;
}

function CoursePresentation({ course, locale, contentLanguage, tile, embedded }: CourseProps & {
  locale: Locale; tile?: boolean; embedded?: boolean;
}) {
  const Heading = tile ? 'h2' : 'h1';
  const copy = courseCopy[locale];
  const count = copy.count(course.completed, course.total);
  const { title, description, introduction, illustration } = course;

  return <>
    <div className="course-surface-content">
      <Heading className="course-title" tabIndex={tile ? undefined : -1} data-workspace-shared="title"
        lang={copyLanguage(title, locale, contentLanguage)}>{localized(title, locale)}</Heading>
      <p className="course-description" data-workspace-shared="description"
        lang={copyLanguage(description, locale, contentLanguage)}>{localized(description, locale)}</p>
      <progress className="course-progress" data-workspace-shared="progress" max={course.total || 1}
        value={course.completed} aria-label={copy.progress} aria-valuetext={count} />
      {embedded && <p className="course-description" aria-hidden="true">{count}</p>}
      {!tile && introduction && <p className="course-introduction"
        lang={copyLanguage(introduction, locale, contentLanguage)}>{localized(introduction, locale)}</p>}
    </div>
    {illustration?.src && <img className="course-illustration" data-workspace-shared="illustration"
      src={illustration.src} alt={localized(illustration.alt ?? '', locale)} />}
  </>;
}

export function CourseTile({ course, locale, href, contentLanguage }: CourseProps & { href: string }) {
  const { language } = useNotaLocale();
  return <div>
    <a className="course-surface course-tile" data-workspace-item={course.id} href={href}
      data-course-illustration={course.illustration?.src ? '' : undefined}>
      <CoursePresentation tile course={course} locale={locale ?? language} contentLanguage={contentLanguage} />
    </a>
  </div>;
}

export function CourseDetails({ course, locale, embedded = false, contentLanguage }: {
  course: CourseDetailsModel; locale?: Locale; embedded?: boolean; contentLanguage?: string;
}) {
  const { language } = useNotaLocale();
  const Surface = embedded ? 'div' : 'main';
  return <div>
    <Surface className="course-main course-surface course-details" data-workspace-item={course.id}
      data-course-illustration={course.illustration?.src ? '' : undefined}>
      <section className="course-hero">
        <CoursePresentation course={course} locale={locale ?? language} embedded={embedded} contentLanguage={contentLanguage} />
      </section>
      <LessonPath lessons={course.lessons} locale={locale ?? language} contentLanguage={contentLanguage} />
    </Surface>
  </div>;
}

interface ListProps {
  lessons: readonly LessonLink[];
  locale?: Locale;
  contentLanguage?: string;
}

function LessonPath({ lessons, locale, contentLanguage }: ListProps & { locale: Locale }) {
  const copy = courseCopy[locale];
  return <ol className="course-path" role="list" aria-label={copy.path}>
    {lessons.map(({ id, title, state = 'available', href }) => {
      const locked = state === 'locked';
      const name = <>
        <span className="course-path-mark" aria-hidden="true" />
        <span className="course-path-title" lang={copyLanguage(title, locale, contentLanguage)}>{localized(title, locale)}</span>
        <span className="course-sr-only">, {copy[state]}</span>
      </>;
      return <li key={id} className="course-path-row" data-status={state}>
        {href && !locked
          ? <a className="course-path-entry" href={href}>{name}</a>
          : <div className="course-path-entry" aria-disabled={locked || undefined}>{name}</div>}
      </li>;
    })}
  </ol>;
}

export function LessonList(props: ListProps) {
  const { language } = useNotaLocale();
  return <div><LessonPath {...props} locale={props.locale ?? language} /></div>;
}

interface ToolProps {
  tool: WorkspaceItem;
  locale?: Locale;
}

function ToolIntroduction({ tool, locale, tile }: ToolProps & { tile?: boolean }) {
  const { language } = useNotaLocale();
  const Heading = tile ? 'h2' : 'h1';
  return <div className={tile ? 'course-surface-content' : 'workspace-tool-intro'}>
    <Heading className="course-title" tabIndex={tile ? undefined : -1} data-workspace-shared="title">
      {localized(tool.title, locale ?? language)}
    </Heading>
    <p className="course-description" data-workspace-shared="description">{localized(tool.description, locale ?? language)}</p>
  </div>;
}

export function PlaygroundTile({ tool, locale, href }: ToolProps & { href: string }) {
  return <div>
    <a className="workspace-tool workspace-tool--tile" data-workspace-item={tool.id} href={href}>
      <ToolIntroduction tile tool={tool} locale={locale} />
    </a>
  </div>;
}

export function PlaygroundDetails({ tool, locale, children }: ToolProps & { children: ReactNode }) {
  return <section className="workspace-tool workspace-tool--expanded" data-workspace-item={tool.id}>
    <ToolIntroduction tool={tool} locale={locale} />
    <div className="workspace-instrument-host">{children}</div>
  </section>;
}

export function WorkspaceNavigation({ links, currentId, label, backLabel }: {
  links: readonly WorkspaceLink[]; currentId: string; label: string; backLabel?: string;
}) {
  return <div>
    <header className={backLabel ? 'workspace-header workspace-header--compact' : 'workspace-header'}>
      <nav className="workspace-navigation" aria-label={label}>
        {links.map(link => {
          const current = link.id === currentId;
          const back = current && backLabel;
          return <a key={link.id} className="workspace-destination" href={link.href}
            data-workspace-destination={link.id} aria-current={current ? 'page' : undefined}
            data-workspace-back={back ? '' : undefined} aria-label={back || undefined}>
            {back && <span className="workspace-back-arrow" aria-hidden="true">←</span>}
            <span className="workspace-nav-label">{link.label}</span>
          </a>;
        })}
      </nav>
    </header>
  </div>;
}
