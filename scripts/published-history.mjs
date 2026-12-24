import { isDeepStrictEqual } from 'node:util';

/** Compare repository artifacts. The standalone build still verifies local digests. */
export function publishedHistoryErrors(previous, next) {
  const errors = [];
  for (const [key, hash] of Object.entries(previous.revisions)) {
    if (next.revisions[key] !== hash) errors.push(`Historical revision must retain its digest: ${key}`);
  }
  const edited = ['manifest', 'course', 'locales'].some(key => !isDeepStrictEqual(previous[key], next[key]));
  if (edited) {
    const former = previous.manifest.releaseVersion.split('.').map(Number);
    const current = next.manifest.releaseVersion.split('.').map(Number);
    const firstDifference = current.findIndex((part, index) => part !== former[index]);
    if (firstDifference === -1 || current[firstDifference] < former[firstDifference]) {
      errors.push('Published content, translations or manifest flags changed. Increment the release edition.');
    }
  }
  return errors;
}
