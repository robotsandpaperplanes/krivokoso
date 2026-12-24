import assert from 'node:assert/strict';
import { test } from 'node:test';
import { publishedHistoryErrors } from './published-history.mjs';

const previous = { manifest: { releaseVersion: '1.9.0', lessons: [{ id: 'legacy', contentVersion: '1.0.0' }] },
  course: { id: 'history' }, locales: {}, revisions: { 'legacy@1.0.0': 'original' } };

test('retains the entire published ledger and versions an edition change', () => {
  const next = structuredClone(previous);
  next.manifest.lessons[0].alternateInstrument = true;
  next.manifest.lessons[0].contentVersion = '1.0.1';
  next.revisions = { 'legacy@1.0.1': 'new' };
  assert.equal(publishedHistoryErrors(previous, next).length, 2);
  next.revisions['legacy@1.0.0'] = 'edited';
  assert.equal(publishedHistoryErrors(previous, next).length, 2);
  next.revisions['legacy@1.0.0'] = 'original';
  next.manifest.releaseVersion = '1.10.0';
  assert.deepEqual(publishedHistoryErrors(previous, next), []);
});
