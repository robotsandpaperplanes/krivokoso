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
    open: 'Open course', path: 'Learning path', progress: 'Course progress',
    completed: 'Completed', 'in-progress': 'In progress',
    available: 'Available', locked: 'Locked',
    count: (completed: number, total: number) => `${completed} of ${total} ${total === 1 ? 'lesson' : 'lessons'} complete`,
  },
  ru: {
    open: 'Открыть курс', path: 'Порядок уроков', progress: 'Прогресс по курсу',
    completed: 'Пройдено', 'in-progress': 'В процессе',
    available: 'Доступно', locked: 'Недоступно',
    count: (completed: number, total: number) => `Пройдено уроков: ${completed} из ${total}`,
  },
  es: {
    open: 'Abrir curso', path: 'Ruta de aprendizaje', progress: 'Progreso del curso',
    completed: 'Completada', 'in-progress': 'En curso',
    available: 'Disponible', locked: 'Bloqueada',
    count: (completed: number, total: number) => `${completed} de ${total} ${total === 1 ? 'lección completada' : 'lecciones completadas'}`,
  },
};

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

interface CourseAction {
  href: string;
  label: string;
}

function CoursePresentation({ course, locale, contentLanguage, tile, action }: CourseProps & {
  locale: Locale; tile?: boolean; action?: CourseAction;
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
      <div className="course-completion">
        <span aria-hidden="true">{count}</span>
        <progress className="course-progress" data-workspace-shared="progress" max={course.total || 1}
          value={course.completed} aria-label={copy.progress} aria-valuetext={count} />
      </div>
      {tile && <span className="course-open">{copy.open} <span aria-hidden="true">→</span></span>}
      {action && <a className="course-action" href={action.href}>{action.label} <span aria-hidden="true">→</span></a>}
      {!tile && introduction && <p className="course-introduction"
        lang={copyLanguage(introduction, locale, contentLanguage)}>{localized(introduction, locale)}</p>}
    </div>
    {illustration?.src && <img className="course-illustration" data-workspace-shared="illustration"
      src={illustration.src} alt={localized(illustration.alt ?? '', locale)} />}
  </>;
}

export function CourseTile({ course, locale, href, contentLanguage }: CourseProps & { href: string }) {
  const { language } = useNotaLocale();
  return <div className="course-cell">
    <a className="course-surface course-tile" data-workspace-item={course.id} href={href}
      data-course-illustration={course.illustration?.src ? '' : undefined}>
      <CoursePresentation tile course={course} locale={locale ?? language} contentLanguage={contentLanguage} />
    </a>
  </div>;
}

export function CourseCatalog({ courses, contentLanguage }: {
  courses: readonly (CourseSummary & { href: string })[]; contentLanguage?: string;
}) {
  return <div className="workspace-catalog">
    <div className="workspace-grid course-catalog">
      {courses.map(course => <CourseTile key={course.id} course={course} href={course.href}
        contentLanguage={contentLanguage} />)}
    </div>
  </div>;
}

export function CourseDetails({ course, locale, embedded = false, contentLanguage, action }: {
  course: CourseDetailsModel; locale?: Locale; embedded?: boolean; contentLanguage?: string; action?: CourseAction;
}) {
  const { language } = useNotaLocale();
  const Surface = embedded ? 'div' : 'main';
  return <div>
    <Surface className="course-main course-surface course-details" data-workspace-item={course.id}
      data-course-illustration={course.illustration?.src ? '' : undefined}>
      <section className="course-hero">
        <CoursePresentation course={course} locale={locale ?? language} action={action} contentLanguage={contentLanguage} />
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
    {lessons.map(({ id, title, state = 'available', href }, index) => {
      const locked = state === 'locked';
      const name = <>
        <span className="course-path-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
        <span className="course-path-title" lang={copyLanguage(title, locale, contentLanguage)}>{localized(title, locale)}</span>
        <span className="course-path-mark" aria-hidden="true" />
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
