import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { expect, fn, within } from 'storybook/test';
import { Select } from './Fields';

const meta = {
  title: '02 Primitives/Select',
  component: Select,
  args: {
    label: 'How difficult was this lesson?',
    name: 'difficulty',
    placeholder: 'Choose an answer',
    value: null,
    options: [
      { value: '1', label: '1 · Very easy' },
      { value: '2', label: '2' },
      { value: '3', label: '3' },
      { value: '4', label: '4' },
      { value: '5', label: '5 · Very hard' },
    ],
    onValueChange: fn(),
  },
  parameters: {
    docs: { description: { component: 'Single selection with Base UI keyboard navigation, typeahead, focus return and popup positioning. Its trigger, list and popup use Nota semantic tokens. Connect `value` with `onValueChange` for controlled forms. Use stable values independent of display language. Keep native controls for file input and simple existing forms.' } },
  },
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => {
    const [, updateArgs] = useArgs();
    return <Select {...args} onValueChange={(value) => {
      args.onValueChange?.(value);
      updateArgs({ value });
    }} />;
  },
};

export const Keyboard: Story = {
  args: { value: undefined, defaultValue: '1' },
  play: async ({ canvas, canvasElement, userEvent, args }) => {
    const trigger = canvas.getByRole('combobox', { name: args.label });
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.tab();
    await expect(trigger).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(body.getByRole('listbox')).toBeVisible();
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await expect(trigger).toHaveTextContent('2');
    await expect(trigger).toHaveFocus();
    await expect(args.onValueChange).toHaveBeenCalledWith('2');
  },
};

export const Validation: Story = {
  args: { error: 'Choose a value before continuing.', required: true },
};

export const Disabled: Story = {
  args: { disabled: true, value: '3' },
};

export const LongLocalizedLabels: Story = {
  render: (_, { globals }) => {
    const russian = globals.language === 'ru';
    return <Select
      label={russian ? 'Что изменилось между занятиями?' : 'What changed between sessions?'}
      options={[
        { value: 'helped', label: russian ? 'Перерыв помог вспомнить материал урока' : 'The break helped me remember material from the lesson' },
        { value: 'harder', label: russian ? 'После перерыва было сложнее вернуться' : 'It was harder to return to the lesson after a break' },
        { value: 'none', label: russian ? 'Без перерывов' : 'I did not take breaks', disabled: true },
      ]}
      defaultValue="helped"
    />;
  },
};
