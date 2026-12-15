import type { ReactNode } from 'react';
import type { Preview } from '@storybook/react-vite';
import { themes } from 'storybook/theming';
import { NotaLocaleProvider, type NotaLocale } from '@nota/ui-kit/locale';
import '../packages/ui-kit/src/theme/index.css';

type ThemeName = 'dark' | 'light';

function PreviewFrame({
  theme,
  language,
  notation,
  viewMode,
  children,
}: NotaLocale & {
  theme: ThemeName;
  viewMode: string;
  children: ReactNode;
}) {
  return (
    <div
      className="nota-theme nota-components"
      data-nota-theme={theme}
      data-nota-preview={viewMode}
      lang={language}
    >
      <NotaLocaleProvider value={{ language, notation }}>{children}</NotaLocaleProvider>
    </div>
  );
}

const preview: Preview = {
  tags: ['autodocs'],
  decorators: [
    (Story, { globals, viewMode }) => (
      <PreviewFrame
        theme={globals.theme === 'light' ? 'light' : 'dark'}
        language={globals.language === 'ru' || globals.language === 'es' ? globals.language : 'en'}
        notation={globals.notation === 'solfege' ? 'solfege' : 'letters'}
        viewMode={viewMode}
      >
        <Story />
      </PreviewFrame>
    ),
  ],
  initialGlobals: {
    theme: 'dark',
    language: 'en',
    notation: 'letters',
  },
  globalTypes: {
    theme: {
      description: 'Nota preview theme',
      toolbar: {
        title: 'Theme',
        icon: 'mirror',
        items: [
          { value: 'dark', title: 'Nota dark' },
          { value: 'light', title: 'Nota light' },
        ],
        dynamicTitle: true,
      },
    },
    notation: {
      description: 'Note naming',
      toolbar: {
        title: 'Note names',
        icon: 'type',
        items: [
          { value: 'letters', title: 'C · D · E' },
          { value: 'solfege', title: 'Do · Re · Mi' },
        ],
        dynamicTitle: true,
      },
    },
    language: {
      description: 'Nota preview language',
      toolbar: {
        title: 'Language',
        icon: 'globe',
        items: [
          { value: 'en', title: 'English' },
          { value: 'ru', title: 'Русский' },
          { value: 'es', title: 'Español' },
        ],
        dynamicTitle: true,
      },
    },
  },
  parameters: {
    layout: 'fullscreen',
    docs: { theme: themes.dark },
    a11y: { test: 'error' },
    options: { storySort: { method: 'alphabetical' } },
  },
};

export default preview;
