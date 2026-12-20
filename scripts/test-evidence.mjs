import assert from 'node:assert/strict';
import { pilotCatalog } from '../curriculum/content/pilot.js';

// Operate on the same origin as the app and wait for the real transaction to commit.
function guestRecord(page, replacement) {
  return page.evaluate(async data => {
    const db = await new Promise((resolve, reject) => {
      const open = indexedDB.open('nota-v2');
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction('learners', data ? 'readwrite' : 'readonly');
        const store = tx.objectStore('learners');
        const scope = ['guest', 'local-guest'];
        const request = data ? store.put(data, scope) : store.get(scope);
        tx.oncomplete = () => resolve(request.result);
        tx.onabort = () => reject(tx.error);
      });
    } finally { db.close(); }
  }, replacement);
}

export async function testEvidence(browser, baseURL) {
  const page = await browser.newPage({ baseURL });
  const [first, second] = pilotCatalog.lessons;
  const course = '/courses/' + pilotCatalog.id;
  const path = lesson => course + '/lessons/' + lesson.id;
  const key = JSON.stringify([first.id, first.contentVersion]);
  const next = page.getByRole('button', { name: 'Next', exact: true });
  const saved = page.getByText('Progress saved', { exact: true });
  try {
    await page.goto(path(first));
    await next.click();
    await saved.waitFor();
    const original = await guestRecord(page);
    const errors = [];
    for (const [name, corrupt] of [
      ['F01 missing attempt', row => { row.sessions[key].attemptIds = ['missing']; }],
      ['F01 null credit', row => { row.completions[key] = null; }],
      ['F01 string revision', row => { row.revisions[key] = '1'; }],
      ['F07 impossible history', row => {
        const cursor = row.sessions[key];
        cursor.index = 0;
        cursor.currentBlockId = first.blocks[0].id;
        cursor.completedBlockIds = [first.blocks[1].id];
      }],
    ]) {
      const row = structuredClone(original);
      corrupt(row);
      await guestRecord(page, row);
      try {
        await page.goto('/student/playground');
        assert.equal(await page.locator('h1').innerText(), 'Playground');
        await page.goto('/');
        assert.equal(await page.locator('h1').innerText(), 'Courses');
        await page.goto(course);
        assert.equal(await page.getByRole('progressbar', { name: 'Course progress' }).getAttribute('value'), '0');
        await page.goto(path(first));
        await page.locator('h1').waitFor();
        if (await next.count()) {
          const previous = page.getByRole('button', { name: 'Previous', exact: true });
          await (await previous.isEnabled() ? previous : next).click();
          await saved.waitFor();
          assert.deepEqual(await guestRecord(page), row);
        }
        await page.getByRole('alert').waitFor({ timeout: 2000 });
        assert.equal(await next.count(), 0);
        await page.goto(path(second));
        await next.click();
        await saved.waitFor();
        await page.reload();
        await page.getByText(/^Step 2 of /).waitFor();
        const after = await guestRecord(page);
        for (const field of ['sessions', 'revisions', 'completions']) {
          assert.deepEqual(after[field][key], row[field][key], field);
        }
        assert.deepEqual(after.attempts, row.attempts);
      } catch (error) {
        errors.push(new Error(name, { cause: error }));
      }
    }
    if (errors.length) throw new AggregateError(errors, 'F01/F07 damaged records');

    const future = { ...original, stateVersion: 2 };
    await guestRecord(page, future);
    await page.reload();
    await page.getByRole('alert').waitFor();
    assert.deepEqual(await guestRecord(page), future);
  } finally { await page.close(); }
}
