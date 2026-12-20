import assert from 'node:assert/strict';
import { pilotCatalog } from '../curriculum/content/pilot.js';

const lesson = pilotCatalog.lessons[0];
const path = '/courses/' + pilotCatalog.id + '/lessons/' + lesson.id;
const button = (page, name) => page.getByRole('button', { name, exact: true });
const next = page => button(page, 'Next').click();
const back = page => page.getByRole('link', { name: /Back to course/ }).click();
const saved = page => page.getByText('Progress saved', { exact: true }).waitFor();
const warns = page => page.evaluate(() => !window.dispatchEvent(new Event('beforeunload', { cancelable: true })));

// The transaction really aborts. Only dispatch of the failure to the app is deferred.
async function interrupt(page, failure) {
  await page.evaluate(failure => {
    const original = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function () {
      IDBObjectStore.prototype.put = original;
      if (failure === 'delayed') {
        const notify = this.transaction.onabort;
        this.transaction.onabort = event => {
          window.deliverAbort = () => notify.call(this.transaction, event);
        };
      }
      if (failure === 'abort') {
        this.transaction.abort();
        return;
      }
      throw new DOMException('Full', 'QuotaExceededError');
    };
  }, failure);
}

async function reachFinish(page) {
  const note = midi => page.locator('nota-piano [data-midi="' + midi + '"]').click();
  await note(60);
  await next(page);
  for (const exercise of ['pitch', 'interval', 'triad']) {
    for (const midi of lesson.exercises[exercise].answer) await note(midi);
    await button(page, 'Check answer').click();
    await next(page);
  }
  for (const { label } of lesson.blocks[5].config.examples) await button(page, 'Listen: ' + label).click();
  await next(page);
  const { interaction, answer } = lesson.exercises.ear;
  await page.getByRole('radio', { name: interaction.options.find(item => item.value === answer).label }).click();
  await button(page, 'Check answer').click();
  await next(page);
  await saved(page);
}

export async function testPersistence(browser, baseURL) {
  const context = await browser.newContext({ baseURL });
  context.setDefaultTimeout(8000);
  try {
    const page = await context.newPage();
    await page.goto(path);
    await button(page, 'Next').waitFor();
    await interrupt(page, 'quota');
    await next(page);
    await page.getByText('Step 2 of 8').waitFor();
    await page.getByRole('alert').waitFor();
    await back(page);
    await page.getByRole('heading', { name: pilotCatalog.title }).waitFor();
    assert.equal(await page.getByRole('alert').count(), 1, 'F04 quota warning must follow navigation');
    await page.getByRole('alert').filter({ hasText: /storage is full/i }).waitFor();
    assert(await warns(page));
    const reopen = () => page.locator('ol a[href="' + path + '"]').click();
    await reopen();
    await page.getByText('Step 2 of 8').waitFor();
    await button(page, 'Try again').click();
    await saved(page);
    assert(!await warns(page));
    await page.reload();
    await page.getByText('Step 2 of 8').waitFor();

    await interrupt(page, 'delayed');
    await button(page, 'Previous').click();
    await page.waitForFunction(() => window.deliverAbort !== undefined);
    await back(page);
    await page.getByText('Saving…', { exact: true }).waitFor();
    assert(await warns(page));
    await page.evaluate(() => window.deliverAbort());
    const warning = page.getByRole('alert').filter({ hasText: /storage is full/i });
    await warning.waitFor();
    await page.getByRole('link', { name: /Back to courses/ }).click();
    await page.locator('h1:focus').filter({ hasText: 'Courses' }).waitFor();
    await warning.waitFor();
    await page.getByRole('link', { name: 'Playground' }).click();
    await page.locator('h1:focus').filter({ hasText: 'Playground' }).waitFor();
    await warning.waitFor();
    await button(page, 'Try again').press('Enter');
    await page.getByText('Saving…', { exact: true }).waitFor({ state: 'hidden' });
    assert(!await warns(page));
    await page.goBack();
    await page.goBack();
    await reopen();
    await page.getByText('Step 1 of 8').waitFor();

    // Both tabs read the same revision. Only the first writer can commit.
    const other = await context.newPage();
    await other.goto(path);
    await other.getByText('Step 1 of 8').waitFor();
    await next(page);
    await saved(page);
    await next(other);
    await other.getByRole('alert').filter({ hasText: /another tab/ }).waitFor();
    assert(await button(other, 'Previous').isDisabled());
    await back(other);
    await other.getByRole('alert').filter({ hasText: /another tab/ }).waitFor();
    assert.equal(await button(other, 'Try again').count(), 0);
    assert(await warns(other));
    await other.reload();
    await other.locator('ol a[href="' + path + '"]').click();
    await other.getByText('Step 2 of 8').waitFor();
    assert(!await warns(other));
    await other.close();

    await reachFinish(page);
    await interrupt(page, 'abort');
    await button(page, 'Finish lesson').click();
    await page.getByRole('alert').waitFor();
    const completion = page.getByRole('heading', { name: 'Lesson complete', exact: true });
    assert.equal(await completion.count(), 0);
    await back(page);
    const progress = page.getByRole('progressbar', { name: 'Course progress' });
    assert.equal(await progress.getAttribute('value'), '0');
    await button(page, 'Try again').click();
    await progress.and(page.locator('[value="1"]')).waitFor();
    await page.reload();
    await reopen();
    await completion.waitFor();

    // First credit must not cause an unsaved Finish on a repeat to show as saved.
    await button(page, 'Repeat lesson').click();
    await next(page);
    await reachFinish(page);
    await interrupt(page, 'abort');
    await button(page, 'Finish lesson').click();
    await page.getByRole('alert').waitFor();
    await back(page);
    assert.equal(await progress.getAttribute('value'), '1');
    await reopen();
    assert.equal(await completion.count(), 0);
    await button(page, 'Try again').click();
    await completion.waitFor();
    assert(!await warns(page));

    await page.evaluate(() => {
      const original = IDBDatabase.prototype.transaction;
      IDBDatabase.prototype.transaction = function (...args) {
        this.close();
        return original.apply(this, args);
      };
    });
    await button(page, 'Repeat lesson').click();
    await page.getByRole('alert').filter({ hasText: /storage is unavailable/i }).waitFor();
    assert(await warns(page));
    await page.reload();
    await completion.waitFor();
    console.log('F04 storage failures, cross-route retry, reload, two tabs and Finish passed');
  } finally {
    await context.close();
  }
}
