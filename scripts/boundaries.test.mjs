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
