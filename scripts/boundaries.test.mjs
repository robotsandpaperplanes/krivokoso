import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { checkBoundaries } from './check-boundaries.mjs';

function fixture(t, files) {
  const root = mkdtempSync(join(tmpdir(), 'nota-graph-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [name, source] of Object.entries(files)) {
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(join(root, name), source);
  }
  return () => checkBoundaries(root);
}

test('retired modules cannot return through static imports, dynamic imports or CSS', t => {
  for (const [file, source] of [
    ['apps/web/src/main.tsx', "import '../../../ui/src/kit.js'"],
    ['.storybook/preview.tsx', "void import('../ui/src/kit.js')"],
    ['packages/ui-kit/src/theme.css', "@import '../../../ui/src/kit.css'"],
  ]) assert.throws(fixture(t, { [file]: source }), /retired import/);
});

test('pure modules cannot depend on the browser, the UI or a host', t => {
  assert.throws(fixture(t, { 'packages/core/src/music.js': 'window.document' }), /outside platform/);
  assert.throws(fixture(t, {
    'packages/core/src/music.js': "export * from '../../ui-kit/src/index.ts'",
    'packages/ui-kit/src/index.ts': '',
  }), /forbidden dependency/);
  assert.throws(fixture(t, {
    'packages/ui-kit/src/label.js': "import '../../../apps/web/src/main.tsx'",
    'apps/web/src/main.tsx': '',
  }), /forbidden dependency/);
});

test('cycles, duplicate implementations and unpublished learner imports are rejected', t => {
  assert.throws(fixture(t, {
    'packages/core/src/a.ts': "export * from './b'",
    'packages/core/src/b.ts': "import './a'",
  }), /Cycle/);
  assert.throws(fixture(t, { 'apps/web/audio.js': 'export class KitAudio {}' }), /duplicate owner/);
  assert.throws(fixture(t, {
    'apps/web/catalog.ts': "import '../../curriculum/unpublished/draft.json'",
    'curriculum/unpublished/draft.json': '{}',
  }), /forbidden dependency/);
});

test('F10 legal layer direction still requires a public package entry point', t => {
  const files = {
    'packages/core/package.json': JSON.stringify({ exports: { './music': './src/music.js' } }),
    'packages/core/src/music.js': '',
    'packages/core/src/private.ts': '',
    'packages/ui-kit/src/theme/index.css': '',
  };
  for (const [file, source] of [
    ['packages/platform/src/audio.ts', "import '../../core/src/music.js'"],
    ['packages/platform/src/integrations/expansion-progress.js', "export * from '../../../core/src/private'"],
    ['apps/web/src/app.tsx', "void import('../../../packages/core/src/private.ts?raw')"],
    ['apps/web/src/model.ts', "type X = import('../../../packages/core/src/private').X"],
    ['.storybook/preview.tsx', "import '../packages/ui-kit/src/theme/index.css'"],
    ['scripts/tool.mjs', "import '../packages/core/src/private.ts'"],
  ]) assert.throws(fixture(t, { ...files, [file]: source }), /use a public package entry/, file);
  assert.throws(fixture(t, { ...files, 'packages/platform/src/audio.ts': "import '@nota/core/src/private'" }), /unknown package entry/);
  assert.doesNotThrow(fixture(t, {
    ...files,
    'packages/platform/src/audio.ts': "import '@nota/core/music'",
    'packages/core/src/model.ts': "import './private'",
    'packages/core/test/model.test.mjs': "import '../src/private.ts'",
  }));
});
