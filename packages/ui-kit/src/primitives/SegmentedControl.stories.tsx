import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { expect, fn, waitFor } from 'storybook/test';
import { SegmentedControl } from './TactileControls';

const meta = {
  title: '02 Primitives/Segmented Control',
  component: SegmentedControl,
  args: {
    label: 'Note naming',
    options: [{ value: 'letters', label: 'Letters' }, { value: 'solfege', label: 'Solfège' }],
    value: 'letters',
    onValueChange: fn(),
  },
  parameters: {
    docs: { description: { component: 'Original Nota radio-style segments. Supply two to four stable values with translated labels. Arrow keys move and select, Home and End reach the endpoints. Choose independent navigation links for destinations. Changing the option structure remounts the underlying custom element.' } },
  },
} satisfies Meta<typeof SegmentedControl>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => {
    const [, updateArgs] = useArgs();
    return <SegmentedControl {...args} onValueChange={(value) => {
      args.onValueChange?.(value);
      updateArgs({ value });
    }} />;
  },
  play: async ({ canvas, userEvent }) => {
    const initial = canvas.getByRole('radio', { name: 'Letters' });
    await userEvent.tab();
    await expect(initial).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(canvas.getByRole('radio', { name: 'Solfège' })).toBeChecked());
    await expect(canvas.getByRole('radio', { name: 'Solfège' })).toHaveFocus();
  },
};

export const FourOptions: Story = {
  render: ({ disabled }, { globals }) => <SegmentedControl
    label={globals.language === 'ru' ? 'Структура' : 'Structure'}
    disabled={disabled}
    options={[
      { value: 'free', label: globals.language === 'ru' ? 'Свободно' : 'Free play' },
      { value: 'scale', label: globals.language === 'ru' ? 'Гамма' : 'Scale' },
      { value: 'chord', label: globals.language === 'ru' ? 'Аккорд' : 'Chord' },
      { value: 'interval', label: globals.language === 'ru' ? 'Интервал' : 'Interval' },
    ]}
  />,
};

export const Disabled: Story = { args: { disabled: true } };

export const NarrowLabels: Story = {
  render: () => <div style={{ container: 'responsive-segments / inline-size', maxInlineSize: 260 }}>
    <SegmentedControl label="Chord type" value="major" options={[
      { value: 'major', label: 'Major' }, { value: 'minor', label: 'Minor' },
      { value: 'diminished', label: 'Diminished' }, { value: 'augmented', label: 'Augmented' },
    ]} />
  </div>,
  play: async ({ canvas }) => {
    const [major, minor, diminished] = canvas.getAllByRole('radio').map(node => node.getBoundingClientRect());
    await expect(minor.top).toBe(major.top);
    await expect(diminished.top).toBeGreaterThan(major.top);
    await expect(diminished.left).toBe(major.left);
  },
};
