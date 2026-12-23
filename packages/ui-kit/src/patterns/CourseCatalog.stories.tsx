import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { CourseCatalog } from './CoursePatterns';
import { catalogFixtures } from './courseFixtures';

const meta = {
  title: '07 Composite Patterns/Course Catalog',
  component: CourseCatalog,
  args: { courses: catalogFixtures, contentLanguage: 'en' },
  parameters: {
    docs: { description: { component: 'The catalog responds to its available width. A single course spans the row. The additional five courses, their links and all progress here are examples for layout testing.' } },
  },
} satisfies Meta<typeof CourseCatalog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SixCourses: Story = {
  play: async ({ canvas, userEvent }) => {
    const links = canvas.getAllByRole('link');
    await expect(links).toHaveLength(6);
    await expect(canvas.getAllByRole('progressbar')).toHaveLength(6);
    await userEvent.tab();
    await expect(links[0]).toHaveFocus();
    await userEvent.tab();
    await expect(links[1]).toHaveFocus();
    await expect(links[1]).toHaveAttribute('href', '#notes');
  },
};

export const Tablet: Story = {
  globals: { theme: 'light', language: 'ru' },
  render: args => <div style={{ maxInlineSize: 768 }}><CourseCatalog {...args} /></div>,
};

export const Mobile: Story = {
  globals: { language: 'es' },
  render: args => <div style={{ maxInlineSize: 390 }}><CourseCatalog {...args} /></div>,
  play: async ({ canvas }) => {
    const links = canvas.getAllByRole('link');
    await expect(links[1].getBoundingClientRect().top).toBeGreaterThan(links[0].getBoundingClientRect().top);
    await expect(canvas.getByRole('heading', { name: /Hear and build/ })).toHaveAttribute('lang', 'en');
  },
};

export const SingleCourse: Story = { args: { courses: catalogFixtures.slice(0, 1) } };
