import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { CourseTile } from './CoursePatterns';
import { notes, triads } from './courseFixtures';

const meta = {
  title: '07 Composite Patterns/Course Tile',
  component: CourseTile,
  args: { course: triads, href: '#triads' },
  parameters: {
    docs: { description: { component: 'The exact Student Workspace tile renderer. Provide localized title and description, a destination, and progress counts projected by the host. A native link and labeled progress element provide keyboard and screen-reader access. Existing colored course materials are retained within either theme.' } },
  },
} satisfies Meta<typeof CourseTile>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args, { globals }) => <CourseTile {...args} locale={globals.language === 'ru' ? 'ru' : 'en'} />,
};

export const States: Story = {
  render: (_, { globals }) => {
    const locale = globals.language === 'ru' ? 'ru' : 'en';
    return <div className="workspace-grid">
      <CourseTile locale={locale} course={triads} href="#triads" />
      <CourseTile locale={locale} course={notes} href="#notes" />
    </div>;
  },
  play: async ({ canvas }) => {
    const progress = canvas.getAllByRole('progressbar');
    await expect(progress[0]).toHaveAttribute('value', '2');
    await expect(progress[1]).toHaveAttribute('value', '1');
  },
};
