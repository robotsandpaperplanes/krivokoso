import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import ts from 'typescript';
import { validateRelease } from '../packages/core/src/release-schema.js';
import { publishedHistoryErrors } from './published-history.mjs';

const root = resolve(import.meta.dirname, '..');
const content = resolve(root, 'curriculum/content');
const recordNew = process.argv.includes('--record-new');
const against = process.argv.indexOf('--against');
const errors = [];

function read(name) {
  const file = 'curriculum/content/' + name;
  const source = readFileSync(resolve(root, file), 'utf8');
  let value;
  try { value = JSON.parse(source); }
  catch (error) { throw new Error(file + ': ' + error.message); }
  // JSON.parse alone silently overwrites duplicate exercise keys and answer fields.
  function visit(node, path) {
    if (ts.isArrayLiteralExpression(node)) {
      node.elements.forEach((element, index) => visit(element, path + '[' + index + ']'));
    } else if (ts.isObjectLiteralExpression(node)) {
      const keys = new Set();
      for (const property of node.properties) {
        const key = property.name.text;
        if (keys.has(key)) errors.push(`${file}:${path}.${key}: duplicate property`);
        keys.add(key);
        visit(property.initializer, path + '.' + key);
      }
    }
  }
  visit(ts.parseJsonText(file, source).statements[0].expression, '$');
  return value;
}

function exists(path) {
  const file = resolve(root, path.split('#')[0]);
  return file.startsWith(root + sep) && statSync(file, { throwIfNoEntry: false })?.isFile();
}

// These immutable Pilot revisions cite paths in archive/nota-v1-final
// (60f1ef61534b6f8c4270804c85b1eca6a5b2a030). Builds may use a shallow checkout.
const historicalSources = new Map([
  ['pilot-02-pitch-distance@1.0.0', ['ui/src/music.js', 'ui/src/student-content.js']],
  ['pilot-03-two-thirds@1.0.0', ['ui/src/music.js', 'ui/src/student-content.js']],
  ['pilot-04-major-triad@1.0.0', ['ui/src/lesson-app.js', 'ui/src/kit-explainer-data.js', 'ui/src/student-content.js']],
]);

function checkSources(sources, path, revision) {
  sources.forEach((source, i) => {
    if (historicalSources.get(revision)?.includes(source)) return;
    if (!exists(source)) errors.push(`curriculum/content/${path}[${i}]: missing source ${source}`);
  });
}

const manifest = read('release.json');
const course = read('pilot.json');
const locales = read('locales.json');
const revisions = read('revisions.json');
if (!revisions || Array.isArray(revisions) || typeof revisions !== 'object') {
  errors.push('curriculum/content/revisions.json:$: expected a revision ledger');
} else {
  for (const [key, hash] of Object.entries(revisions)) {
    if (typeof hash !== 'string' || !/^[0-9a-f]{64}$/.test(hash)) {
      errors.push(`curriculum/content/revisions.json:${key}: expected a SHA-256 digest`);
    }
  }
}
const assets = ['curriculum/content/assets/course-triads.webp'].filter(exists);
errors.push(...validateRelease(manifest, course, locales, assets));
if (errors.length) throw new Error(errors.join('\n'));

checkSources(manifest.sources, 'release.json:sources');
for (const [index, lesson] of course.lessons.entries()) {
  const path = `pilot.json:lessons[${index}]`;
  const key = lesson.id + '@' + lesson.contentVersion;
  checkSources(lesson.provenance.sources, path + '.provenance.sources', key);
  const hash = createHash('sha256').update(JSON.stringify(lesson)).digest('hex');
  if (recordNew && !Object.hasOwn(revisions, key)) revisions[key] = hash;
  if (revisions[key] !== hash) {
    const message = Object.hasOwn(revisions, key)
      ? 'published lesson changed, assign a new contentVersion'
      : 'unrecorded revision, review and run npm run check:content -- --record-new';
    errors.push(`curriculum/content/${path}.contentVersion: ${key}: ${message}`);
  }
}
if (against !== -1) {
  const ref = process.argv[against + 1];
  if (!ref) throw new Error('--against requires a checked-out review base.');
  const sha = execFileSync('git', ['rev-parse', '--verify', '--end-of-options', ref + '^{commit}'],
    { cwd: root, encoding: 'utf8' }).trim();
  const readBase = name => JSON.parse(execFileSync('git', ['show', sha + ':curriculum/content/' + name],
    { cwd: root, encoding: 'utf8' }));
  errors.push(...publishedHistoryErrors({
    manifest: readBase('release.json'), course: readBase('pilot.json'),
    locales: readBase('locales.json'), revisions: readBase('revisions.json'),
  }, { manifest, course, locales, revisions }));
}
if (errors.length) throw new Error(errors.join('\n'));
if (recordNew) writeFileSync(resolve(content, 'revisions.json'), JSON.stringify(revisions, null, 2) + '\n');
console.log(`Validated ${course.id} release ${manifest.releaseVersion} (${course.lessons.length} lessons).`);
