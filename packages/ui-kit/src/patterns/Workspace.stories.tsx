import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Button } from '../primitives';
import { useNotaLocale } from '../locale';
import { CourseDetails, LessonList } from './CoursePatterns';
import { WorkspaceNavigation } from './WorkspaceNavigation';
import { triads } from './courseFixtures';

const meta = {
  title: '07 Composite Patterns/Student Workspace',
  parameters: {
    docs: { description: { component: 'The application supplies links, available actions and progress. The header marks the current destination and switches to parent navigation in a course or instrument. Locked rows expose their state without a link.' } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const copy = {
  en: { workspace: 'Student workspace', courses: 'Courses', playground: 'Playground', back: 'Back to courses',
    preferences: 'Preferences', resume: 'Resume lesson', locked: 'An unavailable lesson' },
  ru: { workspace: 'Учебное пространство', courses: 'Курсы', playground: 'Практика', back: 'К списку курсов',
    preferences: 'Настройки', resume: 'Продолжить урок', locked: 'Недоступный урок' },
  es: { workspace: 'Espacio de estudio', courses: 'Cursos', playground: 'Exploración', back: 'Volver a los cursos',
    preferences: 'Preferencias', resume: 'Reanudar lección', locked: 'Una lección no disponible' },
};

function Navigation({ compact = false }: { compact?: boolean }) {
  const { language } = useNotaLocale();
  const labels = copy[language];
  const [active, setActive] = useState('courses');
  return <div onClick={event => {
    const id = (event.target as Element).closest('a')?.dataset.workspaceDestination;
    if (id) { event.preventDefault(); setActive(id); }
  }}>
    <WorkspaceNavigation homeHref="#courses" label={labels.workspace} currentId={active}
      backLabel={compact && active === 'courses' ? labels.back : undefined}
      actions={<Button tone="dark" label={labels.preferences} />}
      links={[
        { id: 'courses', label: labels.courses, href: '#courses' },
        { id: 'playground', label: labels.playground, href: '#playground' },
      ]} />
  </div>;
}

export const Destinations: Story = {
  render: () => <Navigation />,
  play: async ({ canvas, userEvent }) => {
    const [courses, playground] = canvas.getByRole('navigation').querySelectorAll('a');
    await expect(courses).toHaveAttribute('aria-current', 'page');
    courses.focus();
    await userEvent.tab();
    await expect(playground).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(playground).toHaveAttribute('aria-current', 'page');
    await expect(courses).not.toHaveAttribute('aria-current');
  },
};

export const Compact: Story = {
  globals: { theme: 'light', language: 'es' },
  render: () => <div style={{ maxInlineSize: 360 }}><Navigation compact /></div>,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Volver a los cursos' })).toHaveAttribute('aria-current', 'location');
  },
};

function ResumeExample() {
  const { language } = useNotaLocale();
  return <CourseDetails embedded contentLanguage="en" course={triads}
    action={{ href: triads.lessons[triads.completed].href!, label: copy[language].resume }} />;
}

export const Details: Story = {
  render: () => <ResumeExample />,
  play: async ({ canvas }) => {
    const links = canvas.getAllByRole('link');
    await expect(links).toHaveLength(triads.total + 1);
    await expect(links[0]).toHaveAttribute('href', links[triads.completed + 1].getAttribute('href'));
    const progress = canvas.getByRole('progressbar');
    await expect(progress).toHaveAttribute('max', String(triads.total));
    await expect(canvas.getByText(progress.getAttribute('aria-valuetext')!)).toBeVisible();
  },
};

export const LessonStates: Story = {
  render: () => <div className="course-surface course-details">
    <LessonList contentLanguage="en" lessons={[...triads.lessons.slice(0, 4), {
      id: 'fixture-locked',
      title: { en: copy.en.locked, ru: copy.ru.locked, es: copy.es.locked },
      state: 'locked',
    }]} />
  </div>,
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('listitem')).toHaveLength(5);
    await expect(canvas.getAllByRole('link')).toHaveLength(4);
  },
};
