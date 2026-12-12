import { spawnSync } from 'node:child_process';

const previous = process.env.VERCEL_GIT_PREVIOUS_SHA;
const current = process.env.VERCEL_GIT_COMMIT_SHA;
const commitSha = /^[a-f0-9]{40}$/i;
const inputs = [
  '.storybook',
  '.npmrc',
  '.node-version',
  '.nvmrc',
  'package.json',
  'package-lock.json',
  'tsconfig.storybook.json',
  'packages/ui-kit',
  'packages/core',
  'packages/platform',
  'ui/src',
  'curriculum',
  'scripts/check-content.mjs',
  'docs/lesson-examples',
  'deploy/storybook',
];

let unchanged = false;
if (commitSha.test(previous ?? '') && commitSha.test(current ?? '') && previous !== current) {
  const diff = spawnSync('git', ['diff', '--quiet', previous, current, '--', ...inputs], {
    cwd: new URL('../../', import.meta.url),
    stdio: 'ignore',
  });
  unchanged = diff.status === 0;
}

// Vercel skips on exit 0. First builds, retries, and shallow-history gaps
// all proceed so a Storybook change cannot be missed.
console.log(unchanged ? 'Storybook inputs are unchanged.' : 'Build Storybook.');
process.exitCode = unchanged ? 0 : 1;
