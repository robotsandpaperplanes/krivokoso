import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { CourseCatalog, CourseTile } from './CoursePatterns';
import { catalogFixtures, triads } from './courseFixtures';

const meta = {
  title: '07 Composite Patterns/Course Tile',
  component: CourseTile,
  args: { course: triads, href: '#triads', contentLanguage: 'en' },
  parameters: {
    docs: { description: { component: 'The exact Student Workspace tile renderer. Provide localized title and description, a destination, and progress counts projected by the host. A native link and labeled progress element provide keyboard and screen-reader access. Existing colored course materials are retained within either theme.' } },
  },
} satisfies Meta<typeof CourseTile>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const States: Story = {
  render: () => <CourseCatalog courses={catalogFixtures.slice(0, 2)} contentLanguage="en" />,
  play: async ({ canvas }) => {
    const progress = canvas.getAllByRole('progressbar');
    await expect(progress[0]).toHaveAttribute('value', '2');
    await expect(progress[1]).toHaveAttribute('value', '1');
  },
};
