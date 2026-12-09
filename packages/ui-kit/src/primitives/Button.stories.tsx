import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { expect, fn } from 'storybook/test';
import { Button } from './TactileControls';

const meta = {
  title: '02 Primitives/Button',
  component: Button,
  args: { label: 'Listen', tone: 'ivory', onActivate: fn() },
  argTypes: {
    tone: { control: 'inline-radio', options: ['ivory', 'dark', 'amber'] },
    icon: { control: 'select', options: [undefined, 'play', 'stop', 'arrow', 'reset', 'sound'] },
  },
  parameters: {
    docs: { description: { component: 'Nota’s original tactile button. Enter, Space, and pointer input emit `onActivate({ value, selected })`. Set `toggle` for persistent pressed state. Tone and icon are presentation; the host owns the action. Size follows the shared target and instrument scaling tokens.' } },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const button = canvas.getByRole('button', { name: args.label });
    await userEvent.tab();
    await expect(button).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(args.onActivate).toHaveBeenCalledWith({ value: args.label, selected: false });
  },
};

export const Variants: Story = {
  render: (_, { globals }) => {
    const labels = globals.language === 'ru'
      ? ['Слушать', 'Остановить', 'Следующий шаг', 'Недоступно']
      : ['Listen', 'Stop', 'Next step', 'Unavailable'];
    return <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--nota-space-3)' }}>
      <Button label={labels[0]} icon="play" />
      <Button label={labels[1]} icon="stop" tone="dark" />
      <Button label={labels[2]} icon="arrow" tone="amber" />
      <Button label={labels[3]} disabled />
    </div>;
  },
};

export const Selected: Story = {
  args: { value: 'sound', icon: 'sound', label: 'Sound', toggle: true, selected: true },
  render: (args) => {
    const [, updateArgs] = useArgs();
    return <Button {...args} onActivate={(event) => {
      args.onActivate?.(event);
      updateArgs({ selected: event.selected });
    }} />;
  },
};
