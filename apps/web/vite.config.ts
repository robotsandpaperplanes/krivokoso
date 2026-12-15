import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const entry = (file: string) => fileURLToPath(new URL(file, import.meta.url));

export default defineConfig({
  oxc: { jsx: { runtime: 'automatic' } },
  build: {
    rolldownOptions: {
      input: { app: entry('index.html'), research: entry('research.html') },
    },
  },
});
