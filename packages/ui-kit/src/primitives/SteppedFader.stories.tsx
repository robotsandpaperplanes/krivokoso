import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { SteppedFader } from './TactileControls';

const meta = {
  title: '03 Musical Controls/Stepped Fader',
  component: SteppedFader,
  args: { label: 'Output level', defaultValue: 65, step: 1, onValueChange: fn() },
  parameters: {
    docs: { description: { component: 'The original vertical fader shares the keyboard and value contracts with Rotary Knob. A pointer down jumps to the position in its track. Use `disabled` to remove it from focus and `step` for integer or fractional values.' } },
  },
} satisfies Meta<typeof SteppedFader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.tab();
    const slider = canvas.getByRole('slider');
    await expect(slider).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect(slider).toHaveAttribute('aria-valuenow', '100');
    await expect(args.onValueChange).toHaveBeenCalledWith({ value: 100, source: 'keyboard' });
  },
};
export const FractionalStep: Story = { args: { step: 0.1, defaultValue: 42.5 } };
export const Disabled: Story = { args: { disabled: true } };
