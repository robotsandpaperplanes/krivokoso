import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor } from 'storybook/test';
import { Checkbox, Dialog, ProgressIndicator, TextField } from './Fields';
import { Button } from './TactileControls';

const meta = {
  title: '02 Primitives/Native Fields and Dialog',
  parameters: {
    docs: { description: { component: 'Native controls used by the library, lab, Pilot and account surfaces. These Nota wrappers provide labels, focus and token styling. Keep credentials, validation rules, actions and data in the host.' } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const TextFields: Story = {
  render: (_, { globals }) => {
    const russian = globals.language === 'ru';
    return <div style={{ display: 'grid', gap: 'var(--nota-space-4)' }}>
      <TextField type="search" label={russian ? 'Найти компонент' : 'Find a component'} />
      <TextField multiline label={russian ? 'Что было непонятно?' : 'What was confusing?'} />
      <TextField type="email" label={russian ? 'Электронная почта' : 'Email'}
        error={russian ? 'Проверьте адрес.' : 'Check the address.'} />
    </div>;
  },
};

export const CheckboxState: Story = {
  render: () => <Checkbox label="Show key labels" defaultChecked />,
};

export const CourseProgress: Story = {
  render: (_, { globals }) => <ProgressIndicator label={globals.language === 'ru' ? 'Прогресс по курсу' : 'Course progress'} value={3} max={10} />,
};

export const Modal: Story = {
  render: () => {
    const [open, setOpen] = useState(false);
    return <>
      <Button label="Open settings" onActivate={() => setOpen(true)} />
      <Dialog open={open} onOpenChange={setOpen} title="Settings">
        <Checkbox label="Show key labels" defaultChecked />
        <Button label="Close" onActivate={() => setOpen(false)} />
      </Dialog>
    </>;
  },
  play: async ({ canvas, userEvent }) => {
    const opener = canvas.getByRole('button', { name: 'Open settings' });
    await userEvent.click(opener);
    await expect(canvas.getByRole('dialog')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(canvas.queryByRole('dialog')).not.toBeInTheDocument());
    await expect(opener).toHaveFocus();
  },
};
