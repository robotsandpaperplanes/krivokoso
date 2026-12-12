import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { CourseDetails, LessonList, PlaygroundTile, WorkspaceNavigation } from './CoursePatterns';
import { triads } from './courseFixtures';

const meta = {
  title: '07 Composite Patterns/Student Workspace',
  parameters: {
    docs: { description: { component: 'Pure presentation pulled from the real Student Workspace. Header, tool destinations, course detail, and lesson path take display models. The caller owns routes, transition state, progress, and course policy. Destinations use links; lesson rows use supplied status labels and locked rows present no link.' } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Details: Story = {
  render: (_, { globals }) => <CourseDetails embedded contentLanguage="en" course={triads} locale={globals.language === 'ru' ? 'ru' : 'en'} />,
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('link')).toHaveLength(triads.total);
    const progress = canvas.getByRole('progressbar');
    await expect(progress).toHaveAttribute('max', String(triads.total));
    await expect(canvas.getByText(progress.getAttribute('aria-valuetext')!)).toBeVisible();
  },
};

export const LessonStates: Story = {
  render: (_, { globals }) => {
    const russian = globals.language === 'ru';
    const lesson = {
      id: 'fixture-locked',
      title: { en: 'An unavailable lesson', ru: 'Недоступный урок' },
      state: 'locked' as const,
    };
    return <div className="course-surface course-details">
      <LessonList locale={russian ? 'ru' : 'en'} lessons={[...triads.lessons.slice(0, 4), lesson]} />
    </div>;
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('listitem')).toHaveLength(5);
    await expect(canvas.getAllByRole('link')).toHaveLength(4);
  },
};

export const Playground: Story = {
  render: (_, { globals }) => {
    const ru = globals.language === 'ru';
    const links = [
      { id: 'courses', label: ru ? 'Курсы' : 'Courses', href: '#courses' },
      { id: 'playground', label: ru ? 'Практика' : 'Playground', href: '#playground' },
    ];
    return <>
      <WorkspaceNavigation currentId="playground" label={ru ? 'Учебное пространство' : 'Student Workspace'} links={links} />
      <div className="workspace-grid workspace-grid--playground">
        <PlaygroundTile locale={ru ? 'ru' : 'en'} href="#piano" tool={{
          id: 'piano-roll', title: { en: 'Piano Roll', ru: 'Пианоролл' },
          description: { en: 'Hear how notes, intervals, and chords fit together.', ru: 'Послушайте, как звучат ноты, интервалы и аккорды.' },
        }} />
        <PlaygroundTile locale={ru ? 'ru' : 'en'} href="#guitar" tool={{
          id: 'guitar-fretboard', title: { en: 'Guitar Fretboard', ru: 'Гриф гитары' },
          description: { en: 'Play across six strings.', ru: 'Играйте на шести струнах.' },
        }} />
      </div>
    </>;
  },
};
