import { createHash } from 'node:crypto';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import ts from 'typescript';
import { validateRelease } from '../packages/core/src/release-schema.js';

const root = resolve(import.meta.dirname, '..');
const content = resolve(root, 'curriculum/content');
const recordNew = process.argv.includes('--record-new');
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

function checkSources(sources, path) {
  sources.forEach((source, i) => {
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
const assets = ['ui/src/course-triads.webp'].filter(exists);
errors.push(...validateRelease(manifest, course, locales, assets));
if (errors.length) throw new Error(errors.join('\n'));

checkSources(manifest.sources, 'release.json:sources');
for (const [index, lesson] of course.lessons.entries()) {
  const path = `pilot.json:lessons[${index}]`;
  checkSources(lesson.provenance.sources, path + '.provenance.sources');
  const key = lesson.id + '@' + lesson.contentVersion;
  const hash = createHash('sha256').update(JSON.stringify(lesson)).digest('hex');
  if (recordNew && !Object.hasOwn(revisions, key)) revisions[key] = hash;
  if (revisions[key] !== hash) {
    const message = Object.hasOwn(revisions, key)
      ? 'published lesson changed, assign a new contentVersion'
      : 'unrecorded revision, review and run npm run check:content -- --record-new';
    errors.push(`curriculum/content/${path}.contentVersion: ${key}: ${message}`);
  }
}
if (errors.length) throw new Error(errors.join('\n'));
if (recordNew) writeFileSync(resolve(content, 'revisions.json'), JSON.stringify(revisions, null, 2) + '\n');
console.log(`Validated ${course.id} release ${manifest.releaseVersion} (${course.lessons.length} lessons).`);
