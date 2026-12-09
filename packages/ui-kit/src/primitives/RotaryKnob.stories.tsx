import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { expect, fn } from 'storybook/test';
import { RotaryKnob } from './TactileControls';

const meta = {
  title: '03 Musical Controls/Rotary Knob',
  component: RotaryKnob,
  args: {
    label: 'Output level', value: 65, min: 0, max: 100, step: 1, unit: '%',
    onValueInput: fn(), onValueChange: fn(),
  },
  parameters: {
    docs: { description: { component: 'Existing rotary range control, with pointer drag, fine Shift adjustment, arrow keys, Page Up/Down, Home and End. `onValueInput` reports live changes, and `onValueChange` reports commits. Supply valid bounds, a positive step, and at least two positions for detents. The waveform or musical meaning of a value belongs to the host.' } },
  },
} satisfies Meta<typeof RotaryKnob>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => {
    const [, updateArgs] = useArgs();
    return <RotaryKnob {...args} onValueChange={(change) => {
      args.onValueChange?.(change);
      updateArgs({ value: change.value });
    }} />;
  },
};

export const Detents: Story = {
  args: { min: 0, max: 12, positions: 13, value: undefined, defaultValue: 4, unit: '', label: 'Interval' },
  play: async ({ canvas, userEvent, args }) => {
    const dial = canvas.getByRole('slider');
    await userEvent.tab();
    await expect(dial).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    await expect(dial).toHaveAttribute('aria-valuenow', '5');
    await expect(args.onValueChange).toHaveBeenCalledWith({ value: 5, source: 'keyboard' });
  },
};

export const NoteReadout: Story = {
  args: { min: 0, max: 24, positions: 25, value: undefined, defaultValue: 7, format: 'note', baseNote: 60 },
};

export const Disabled: Story = { args: { disabled: true } };
