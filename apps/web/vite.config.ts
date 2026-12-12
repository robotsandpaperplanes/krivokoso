import { fileURLToPath } from 'node:url';
import { defineConfig, normalizePath } from 'vite';
import { scopeLegacyCss } from '@nota/ui-kit/vite/legacy-css';

const legacyDirectory = fileURLToPath(new URL('../../ui/src/', import.meta.url));
const legacyKitLocale = normalizePath(`${legacyDirectory}kit-i18n.js`);
const preferences = fileURLToPath(new URL('./src/legacy-preferences.ts', import.meta.url));

export default defineConfig({
  base: '/v2/',
  oxc: { jsx: { runtime: 'automatic' } },
  css: { postcss: { plugins: [scopeLegacyCss(legacyDirectory)] } },
  plugins: [{
    name: 'nota-v2-isolated-preferences',
    enforce: 'pre',
    resolveId(source, importer) {
      if (source !== './learner-storage.js' || !importer) return;
      if (normalizePath(importer.split('?')[0]) === legacyKitLocale) return preferences;
      this.error(`Legacy learner storage is outside V2: ${importer}`);
    },
  }],
  build: {
    outDir: fileURLToPath(new URL('../../ui/dist/v2/', import.meta.url)),
    emptyOutDir: true,
  },
});
