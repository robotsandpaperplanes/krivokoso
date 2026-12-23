import assert from 'node:assert/strict';

export async function checkPlayground(page, open) {
  const role = (role, name) => page.getByRole(role, { name, exact: true });
  const click = name => role('radio', name).click();
  const heading = name => role('heading', name).waitFor();
  const highlights = () => page.locator('[data-nk-highlighted]').evaluateAll(keys =>
    keys.map(key => Number(key.dataset.midi)).sort((a, b) => a - b));
  const fits = async () => assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  const geometry = () => page.evaluate(() =>
    ['header', 'header nav', 'main nav', '[role="group"]', '.nk-instrument-viewport'].map(selector => {
      const { x, y, width, height } = document.querySelector(selector).getBoundingClientRect();
      return [x, y + scrollY, width, height];
    }));
  await open(page, '/student/playground');
  await heading('Playground');
  await fits();
  await page.getByRole('link', { name: /Piano Roll/ }).click();
  await heading('Piano Roll');
  await click('Interval');
  await page.getByText('Perfect fifth · C4 · G4', { exact: true }).waitFor();
  assert.deepEqual(await highlights(), [60, 67]);
  await role('slider', 'Root note').press('ArrowRight');
  await role('slider', 'Interval').press('ArrowLeft');
  assert.deepEqual(await highlights(), [61, 67]);
  await fits();
  await click('Scale');
  await click('Natural minor');
  await role('slider', 'Root note').press('Home');
  await page.getByText('C4 · D4 · D♯4 · F4 · G4 · G♯4 · A♯4 · C5', { exact: true }).waitFor();
  await role('switch', 'Note labels').click();
  await page.locator('nota-piano:not([labels])').waitFor();
  await role('button', 'Listen').click();
  await page.waitForFunction(() => window.notaQa.notes.some(notes => notes[0] === 60));
  // A real URL change switches the mounted instrument. Both the selected
  // pattern and its controls stay in place while the old playback stops.
  await page.evaluate(() => document.fonts.ready);
  const piano = await geometry();
  const guitar = role('link', 'Guitar Fretboard');
  await guitar.press('Enter');
  await page.locator('nota-fretboard:not([labels])').waitFor();
  assert.equal(new URL(page.url()).pathname, '/student/playground/guitar-fretboard');
  assert.equal(await guitar.getAttribute('aria-current'), 'page');
  assert(await guitar.evaluate(link => link === document.activeElement));
  assert.deepEqual(await geometry(), piano);
  await page.getByText('C3 · D3 · D♯3 · F3 · G3 · G♯3 · A♯3 · C4', { exact: true }).waitFor();
  await page.waitForFunction(() => window.notaQa.notes.at(-1)?.length === 0);
  await page.goBack();
  await page.locator('nota-piano:not([labels])').waitFor();
  assert.equal(await role('radio', 'Natural minor').getAttribute('aria-checked'), 'true');
  await page.goForward();
  await page.locator('nota-fretboard:not([labels])').waitFor();
  await role('link', 'Piano Roll').click();
  await page.locator('nota-piano:not([labels])').waitFor();
  assert.deepEqual(await geometry(), piano);
  await page.getByRole('link', { name: /Back to Playground/ }).click();
  await heading('Playground');
  await page.waitForFunction(() => window.notaQa.notes.at(-1)?.length === 0);
  await page.getByRole('link', { name: /Guitar Fretboard/ }).click();
  await heading('Guitar Fretboard');
  await page.reload();
  await page.locator('nota-fretboard:not([labels])').waitFor();
  await click('Chord');
  await click('Diminished');
  await page.getByText('C3 · D♯3 · F♯3', { exact: true }).waitFor();
  await fits();
  await role('button', 'Listen').click();
  await page.waitForFunction(() => window.notaQa.notes.some(notes => notes.join() === '48,51,54'));
  await role('button', 'Reset').click();
  await page.locator('nota-fretboard[labels]').waitFor();
  assert.deepEqual(await highlights(), []);
  await page.goBack();
  await heading('Playground');
  await page.getByRole('link', { name: /Rhythm/ }).click();
  await heading('Rhythm Playground');
  await role('link', 'Piano Roll').press('Enter');
  await page.locator('nota-piano').waitFor();
  await role('link', 'Rhythm').press('Enter');
  assert(await role('link', 'Rhythm').evaluate(link => link === document.activeElement));
  assert.equal(await role('link', 'Rhythm').getAttribute('aria-current'), 'page');
  await heading('Rhythm Playground');
  await fits();
}
