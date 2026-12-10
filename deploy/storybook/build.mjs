import { spawnSync } from 'node:child_process';
import { access, cp, rm } from 'node:fs/promises';

const repository = new URL('../../', import.meta.url);
const buildOutput = new URL('storybook-static/', repository);
const deployOutput = new URL('storybook-static/', import.meta.url);

if (process.env.NOTA_STORYBOOK_PUBLISH !== '1') {
  throw new Error('Enable deployment protection for the Storybook project before setting NOTA_STORYBOOK_PUBLISH=1.');
}

// Storybook and Vite make their respective prefixed variables available to
// client code. The catalog uses bundled fixtures and needs no application env.
const env = Object.fromEntries(Object.entries(process.env)
  .filter(([name]) => !/^(?:STORYBOOK_|VITE_|NOTA_SUPABASE_|SUPABASE_)/.test(name)));
env.STORYBOOK_DISABLE_TELEMETRY = '1';

const build = spawnSync('npm', ['run', 'build:storybook'], {
  cwd: repository, env, stdio: 'inherit',
});
if (build.error) throw build.error;
if (build.status !== 0) process.exit(build.status ?? 1);

await Promise.all(['index.html', 'iframe.html', 'index.json'].map(name =>
  access(new URL(name, buildOutput))));
await rm(deployOutput, { recursive: true, force: true });
await cp(buildOutput, deployOutput, { recursive: true });
