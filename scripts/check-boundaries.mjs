import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const layers = {
  core: ['core'],
  platform: ['core', 'platform'],
  content: ['content'],
  unpublished: ['unpublished', 'content', 'core'],
  kit: ['kit', 'core', 'platform'],
  web: ['web', 'kit', 'core', 'platform', 'content'],
  stories: ['stories', 'kit', 'core', 'platform', 'content', 'unpublished'],
};
function owner(file) {
  if (/^packages\/core\/src\//.test(file)) return 'core';
  if (/^packages\/platform\/src\//.test(file)) return 'platform';
  if (/^curriculum\/content\//.test(file)) return 'content';
  if (/^curriculum\/unpublished\//.test(file)) return 'unpublished';
  if (/^apps\/web\//.test(file)) return 'web';
  if (/^\.storybook\//.test(file)) return 'stories';
  if (/^packages\/ui-kit\/src\//.test(file)) {
    return /\.stories\.|\.mdx$|[Ff]ixtures\.|\/(?:workshop-challenges|kit-display)\.js$/.test(file) ? 'stories' : 'kit';
  }
  return 'tools';
}

// F10. Only these offline consumers need the private JS contracts.
const privateCoreFiles = new Map([
  ['packages/platform/src/integrations/expansion-progress.js', ['curriculum-exercises.js', 'exercise-engine.js', 'lesson-session.js']],
  ['curriculum/unpublished/student-session.js', ['lesson-schema.js', 'lesson-session.js']],
  ['curriculum/unpublished/expansion-content.js', ['curriculum-music.js']],
  ['scripts/validate-lesson.mjs', ['lesson-schema.js', 'curriculum-exercises.js']],
  ['scripts/check-content.mjs', ['release-schema.js']],
  ['scripts/build-test-catalog.mjs', ['release-schema.js']],
]);

function packageName(file) {
  return /^packages\/([^/]+)\//.exec(file)?.[1];
}

function privateImportAllowed(file, target) {
  if (packageName(file) === packageName(target)) return true;
  if (/^(packages\/[^/]+|curriculum)\/test\/.*\.test\.mjs$/.test(file)) return true;
  if (file === 'apps/web/index.html' && /^packages\/ui-kit\/src\/theme\/fonts\/[^/]+\.txt$/.test(target)) return true;
  return privateCoreFiles.get(file)?.some(name => target === 'packages/core/src/' + name);
}

const owners = new Map([
  ['LessonEngine', 'packages/core/src/session.ts'],
  ['LessonSession', 'packages/core/src/lesson-session.js'],
  ['validateAnswer', 'packages/core/src/exercise-engine.js'],
  ['validateLesson', 'packages/core/src/lesson-schema.js'],
  ['KitAudio', 'packages/platform/src/kit-audio.js'],
  ['createBrowserAudio', 'packages/platform/src/audio.ts'],
  ['openBrowserLearnerRepository', 'packages/platform/src/learner.ts'],
  ['LearningBlock', 'packages/ui-kit/src/learning/LearningBlock.tsx'],
  ['createKitLocale', 'packages/ui-kit/src/elements/kit-i18n.js'],
]);

function dependencies(file, source, layer) {
  const imports = new Set();
  if (file.endsWith('.css')) {
    for (const m of source.matchAll(/(?:@import\s+|url\(\s*)["']?([^"'\s;)]+)/g)) {
      if (!m[1].startsWith('data:')) imports.add(m[1]);
    }
    return imports;
  }
  if (file.endsWith('.html')) {
    for (const m of source.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)=["']([^"']+)/g)) imports.add(m[1]);
    source = [...source.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n');
  }
  if (file.endsWith('.mdx')) source = source.split('\n').filter(line => line.startsWith('import ')).join('\n');
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  function visit(node) {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) {
      imports.add(node.moduleSpecifier.text);
    }
    if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword || node.expression.getText() === 'require')) {
      if (!ts.isStringLiteralLike(node.arguments[0])) throw Error(file + ': use a literal module path');
      imports.add(node.arguments[0].text);
    }
    if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) imports.add(node.argument.literal.text);
    if (ts.isIdentifier(node)) {
      const name = node.text;
      if ((layer === 'core' && /^(window|document|navigator|HTMLElement|AudioContext|fetch)$/.test(name)) ||
          (['kit','core','stories'].includes(layer) && /^(localStorage|sessionStorage|indexedDB)$/.test(name))) {
        throw Error(file + ': browser service outside platform: ' + name);
      }
      if (ts.isFunctionDeclaration(node.parent) || ts.isClassDeclaration(node.parent) || ts.isVariableDeclaration(node.parent)) {
        if (node.parent.name === node && owners.has(name) && owners.get(name) !== file && layer !== 'tools') {
          throw Error(file + ': duplicate owner of ' + name);
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
  return imports;
}

export function checkBoundaries(root) {
  const graph = new Map();
  const read = file => readFileSync(join(root, file), 'utf8');
  const fileExists = file => statSync(join(root, file), { throwIfNoEntry: false })?.isFile();
  function inspect(file) {
    if (graph.has(file)) return;
    const layer = owner(file);
    const edges = [];
    graph.set(file, edges);
    for (let spec of dependencies(file, read(file), layer)) {
      spec = spec.split('?')[0];
      if (/(^|\/)ui\//.test(spec) || spec.includes('legacy-preferences')) throw Error(file + ': retired import ' + spec);
      let target;
      if (spec.startsWith('@nota/')) {
        const [, pkg, ...rest] = spec.split('/');
        const base = 'packages/' + pkg;
        const entry = JSON.parse(read(base + '/package.json')).exports['./' + rest.join('/')];
        if (!entry) throw Error(file + ': unknown package entry ' + spec);
        target = join(base, entry);
      } else if (spec.startsWith('/')) {
        target = 'apps/web/' + (spec.startsWith('/src/') ? '' : 'public/') + spec.slice(1);
      } else if (spec.startsWith('.')) {
        target = join(dirname(file), spec);
      } else {
        if (['content','unpublished','core'].includes(layer) || (layer === 'platform' && !spec.startsWith('@supabase/'))) {
          throw Error(file + ': unexpected external dependency ' + spec);
        }
        continue;
      }
      const resolved = [target, ...['.ts','.tsx','.js','/index.ts','/index.tsx'].map(ext => target + ext),
        target.replace(/\.js$/, '.d.ts')].find(fileExists);
      if (!resolved || resolved.startsWith('..')) throw Error(file + ': unresolved import ' + spec);
      const to = owner(resolved);
      if (layer !== 'tools' && (!layers[layer].includes(to) ||
          (to === 'platform' && ['kit','stories'].includes(layer) && spec !== '@nota/platform/audio') ||
          (to === 'platform' && layer === 'web' && !spec.startsWith('@nota/platform/')) ||
          (to === 'platform' && resolved.includes('/integrations/') && !file.includes('/integrations/') && file !== 'apps/web/research.html'))) {
        throw Error(file + ': forbidden dependency ' + resolved);
      }
      if (packageName(resolved) && !spec.startsWith('@nota/') && !privateImportAllowed(file, resolved)) {
        throw Error(file + ': use a public package entry for ' + resolved);
      }
      if (/\.(?:[cm]?[jt]sx?|css|mdx|html)$/.test(resolved)) {
        edges.push(resolved);
        inspect(resolved);
      }
    }
  }

  if (existsSync(join(root, 'ui/package.json')) || existsSync(join(root, 'ui/index.html'))) throw Error('Retired UI host');
  for (const dir of ['packages', 'apps', 'curriculum', '.storybook', 'scripts', 'deploy']) {
    if (!existsSync(join(root, dir))) continue;
    for (const path of readdirSync(join(root, dir), { recursive: true })) {
      if (!/\.(?:[cm]?[jt]sx?|css|mdx|html)$/.test(path) || /(^|\/)(dist|storybook-static|node_modules)\//.test(path)) continue;
      inspect(join(dir, path).split(sep).join('/'));
    }
  }
  const done = new Set(), stack = new Set();
  function visit(file) {
    if (stack.has(file)) throw Error('Cycle: ' + [...stack, file].join(' -> '));
    if (done.has(file)) return;
    stack.add(file);
    graph.get(file).forEach(visit);
    stack.delete(file);
    done.add(file);
  }
  for (const file of graph.keys()) visit(file);
  return graph.size;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log('Checked dependency boundaries across', checkBoundaries(resolve(import.meta.dirname, '..')), 'files.');
}
