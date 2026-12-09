import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { Switch } from './TactileControls';

const meta = {
  title: '02 Primitives/Switch',
  component: Switch,
  args: { label: 'Sound', defaultChecked: true, onCheckedChange: fn() },
  argTypes: { variant: { control: 'inline-radio', options: ['slide', 'rocker'] } },
  parameters: {
    docs: { description: { component: 'Slide and rocker are materials for the same binary state. Use `checked` with `onCheckedChange` for a controlled switch. The underlying button announces its label and on/off state and accepts Space and Enter.' } },
  },
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Slide: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.tab();
    const control = canvas.getByRole('switch');
    await expect(control).toHaveFocus();
    await userEvent.keyboard(' ');
    await expect(control).not.toBeChecked();
    await expect(args.onCheckedChange).toHaveBeenCalledWith(false);
  },
};

export const Rocker: Story = { args: { variant: 'rocker' } };
export const Disabled: Story = { args: { disabled: true } };
