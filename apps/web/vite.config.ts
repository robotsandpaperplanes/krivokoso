import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import { accountBuildConfig } from '@nota/platform/account-config';

const entry = (file: string) => fileURLToPath(new URL(file, import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, entry('../../'), 'NOTA_');
  const accounts = env.NOTA_ACCOUNTS_ENABLED === 'true' ? accountBuildConfig(env) : null;
  if (accounts && !accounts.url) throw new Error('Enabled Nota accounts require a Supabase URL and publishable key.');
  return {
    define: { __NOTA_ACCOUNT_CONFIG__: JSON.stringify(accounts) },
    oxc: { jsx: { runtime: 'automatic' } },
    build: {
      rolldownOptions: {
        input: { app: entry('index.html'), research: entry('research.html') },
      },
    },
  };
});
