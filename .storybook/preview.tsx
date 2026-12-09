import { useLayoutEffect, type ReactNode } from 'react';
import type { Preview } from '@storybook/react-vite';
import { themes } from 'storybook/theming';
import { setKitPreferences } from '../ui/src/kit-i18n.js';
import '../packages/ui-kit/src/theme/legacy.css';
import '../packages/ui-kit/src/theme/index.css';

type ThemeName = 'dark' | 'light';
type Language = 'en' | 'ru';

function PreviewFrame({
  theme,
  language,
  viewMode,
  children,
}: {
  theme: ThemeName;
  language: Language;
  viewMode: string;
  children: ReactNode;
}) {
  useLayoutEffect(() => {
    setKitPreferences({ language });
  }, [language]);

  return (
    <div
      className="nota-theme nota-legacy"
      data-nota-theme={theme}
      data-nota-preview={viewMode}
      lang={language}
    >
      {children}
    </div>
  );
}

const preview: Preview = {
  tags: ['autodocs'],
  decorators: [
    (Story, { globals, viewMode }) => (
      <PreviewFrame
        theme={globals.theme === 'light' ? 'light' : 'dark'}
        language={globals.language === 'ru' ? 'ru' : 'en'}
        viewMode={viewMode}
      >
        <Story />
      </PreviewFrame>
    ),
  ],
  initialGlobals: {
    theme: 'dark',
    language: 'en',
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
    language: {
      description: 'Nota preview language',
      toolbar: {
        title: 'Language',
        icon: 'globe',
        items: [
          { value: 'en', title: 'English' },
          { value: 'ru', title: 'Русский' },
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
