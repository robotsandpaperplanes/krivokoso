import { fileURLToPath } from 'node:url';
import type { StorybookConfig } from '@storybook/react-vite';
import { mergeConfig, normalizePath } from 'vite';
import { scopeLegacyCss } from '../packages/ui-kit/src/theme/legacy-css.ts';

const legacyDirectory = fileURLToPath(new URL('../ui/src/', import.meta.url));
const kitI18n = normalizePath(fileURLToPath(new URL('../ui/src/kit-i18n.js', import.meta.url)));
const fixturePreferences = fileURLToPath(new URL('../packages/ui-kit/src/theme/preview-preferences.ts', import.meta.url));

const config: StorybookConfig = {
  stories: ['../packages/ui-kit/src/**/*.mdx', '../packages/ui-kit/src/**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y'],
  framework: { name: '@storybook/react-vite', options: {} },
  async viteFinal(config) {
    return mergeConfig(config, {
      css: { postcss: { plugins: [scopeLegacyCss(legacyDirectory)] } },
      plugins: [{
        name: 'nota-isolated-preview-preferences',
        enforce: 'pre',
        resolveId(source, importer) {
          if (source === './learner-storage.js' && importer?.split('?')[0] === kitI18n) {
            return fixturePreferences;
          }
        },
      }],
    });
  },
};

export default config;
