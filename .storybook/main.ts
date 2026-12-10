import { fileURLToPath } from 'node:url';
import type { StorybookConfig } from '@storybook/react-vite';
import { mergeConfig, normalizePath } from 'vite';
import { scopeLegacyCss } from '../packages/ui-kit/src/theme/legacy-css.ts';

const legacyDirectory = fileURLToPath(new URL('../ui/src/', import.meta.url));
const legacySourcePath = normalizePath(legacyDirectory);
const isolatedStorageConsumers = new Set(
  ['kit-i18n.js', 'music.js'].map(file => legacySourcePath + file),
);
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
          if (source !== './learner-storage.js' || !importer) return;
          const sourceFile = normalizePath(importer.split('?')[0]);
          if (isolatedStorageConsumers.has(sourceFile)) return fixturePreferences;
          if (sourceFile.startsWith(legacySourcePath)) {
            this.error(`Storybook cannot bundle learner storage through ${sourceFile}.`);
          }
        },
      }],
    });
  },
};

export default config;
