import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { chromium } from 'playwright';

const base = new URL(process.argv[2] ?? 'http://127.0.0.1:6006/');
if (!base.pathname.endsWith('/')) base.pathname += '/';
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ??
  (existsSync(chromium.executablePath()) ? undefined : '/usr/bin/chromium');
const browser = await chromium.launch({ executablePath });
let failures = 0;

async function check(name, id, run, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', ...options });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const url = new URL('iframe.html', base);
    url.searchParams.set('id', `04-musical-instruments-rhythm-playground--${id}`);
    url.searchParams.set('viewMode', 'story');
    const response = await page.goto(url.href, { waitUntil: 'domcontentloaded' });
    assert(response?.ok(), `Could not open ${url}. Start Storybook or pass its URL.`);
    await page.locator('.nk-instrument-viewport').waitFor();
    await run(page);
    assert.deepEqual(errors, [], 'Browser page errors');
    console.log(`PASS ${name}`);
  } catch (error) {
    failures += 1;
    console.error(`FAIL ${name}\n${error.stack}`);
  } finally {
    await context.close();
  }
}

const meters = [['4/4', 4], ['3/4', 3], ['2/4', 2], ['6/8', 6], ['5/4', 5], ['6/4', 6], ['8/8', 8]];
const steps = page => page.locator('[data-rhythm-step]');
const meter = page => page.getByRole('combobox', { name: 'Time signature' });
const tempoKnob = page => page.getByRole('slider', { name: /^Tempo\b/ });
const accent = (page, step) => page.getByRole('slider', { name: new RegExp(`^Accent for step ${step}\\b`) });

async function selectMeter(page, signature) {
  await meter(page).click();
  await page.getByRole('option', { name: new RegExp(signature) }).click();
  await meter(page).getByText(new RegExp(signature)).waitFor();
}

try {
  await check('Meter order, grid lengths, and reversible duration editing', 'sequencer', async page => {
    await meter(page).click();
    const options = await page.getByRole('option').allTextContents();
    assert.deepEqual(options.map(label => label.match(/\d+\/\d+/)?.[0]), meters.map(([signature]) => signature));
    await page.keyboard.press('Escape');
    for (const [signature, count] of meters) {
      await selectMeter(page, signature);
      assert.equal(await steps(page).count(), count, signature);
      const knob = tempoKnob(page);
      const bpm = Number(await knob.getAttribute('aria-valuenow'));
      const play = page.getByRole('button', { name: 'Play', exact: true });
      await play.click();
      await page.locator('[data-rhythm-status="playing"]').waitFor();
      await knob.press('Shift+ArrowUp');
      await page.locator('[data-rhythm-status="stopped"]').waitFor();
      assert.equal(Number(await knob.getAttribute('aria-valuenow')), bpm + 1);
      await play.click();
      await page.locator('[data-rhythm-step="1"][data-playhead="true"]').waitFor();
      await page.getByRole('button', { name: 'Stop', exact: true }).click();
    }
    const groupStarts = page.locator('[data-group-start="true"] [data-rhythm-step]');
    assert.deepEqual(await groupStarts.evaluateAll(nodes => nodes.map(node => node.dataset.rhythmStep)), ['1', '4', '7']);
    await page.getByRole('combobox', { name: 'Beat grouping' }).click();
    await page.getByRole('option', { name: '2 + 3 + 3', exact: true }).click();
    assert.deepEqual(await groupStarts.evaluateAll(nodes => nodes.map(node => node.dataset.rhythmStep)), ['1', '3', '6']);
    await selectMeter(page, '6/8');
    assert.deepEqual(await groupStarts.evaluateAll(nodes => nodes.map(node => node.dataset.rhythmStep)), ['1', '4']);
    assert.match(await tempoKnob(page).getAttribute('aria-label'), /Dotted quarter/);
    await selectMeter(page, '4/4');
    const bridge = page.getByRole('button', { name: 'Join steps 1 and 2', exact: true });
    if (await bridge.getAttribute('aria-pressed') === 'true') await bridge.press('Space');
    const second = accent(page, 2);
    await second.press('End');
    assert.equal(await second.getAttribute('aria-valuenow'), '3');
    await bridge.press('Space');
    assert.equal(await bridge.getAttribute('aria-pressed'), 'true');
    await page.locator('[data-rhythm-step="2"][data-continuation="true"]').waitFor();
    assert.equal(await page.locator('[data-duration="half"][data-units="2"][data-rest="false"]').count(), 1);
    await bridge.press('Space');
    assert.equal(await bridge.getAttribute('aria-pressed'), 'false');
    assert.equal(await second.getAttribute('aria-valuenow'), '3', 'Splitting restores the underlying accent');
    const rests = page.locator('[data-duration="quarter"][data-rest="true"]');
    const priorRests = await rests.count();
    await second.press('Home');
    assert.equal(await rests.count(), priorRests + 1);
  });

  await check('Compound grouping spells a tie and survives a mode change', 'compound-meter', async page => {
    const bridge = page.getByRole('button', { name: 'Join steps 3 and 4', exact: true });
    await bridge.press('Space');
    const tie = page.locator('[data-tie="true"][data-duration="dottedQuarter"]');
    await tie.waitFor();
    await page.getByRole('radio', { name: 'Metronome', exact: true }).click();
    assert(await bridge.isDisabled());
    await tie.waitFor({ state: 'detached' });
    await page.getByRole('radio', { name: 'Sequencer', exact: true }).click();
    assert.equal(await bridge.getAttribute('aria-pressed'), 'true');
    await tie.waitFor();
  });

  await check('Transport starts, moves and stops independently of keyboard editing', 'sequencer', async page => {
    const tempo = tempoKnob(page);
    const start = Number(await tempo.getAttribute('aria-valuenow'));
    await tempo.press('Shift+ArrowUp');
    assert.equal(Number(await tempo.getAttribute('aria-valuenow')), start + 1);
    const play = page.getByRole('button', { name: 'Play', exact: true });
    await play.click();
    const playhead = page.locator('[data-playhead="true"]');
    await playhead.waitFor({ state: 'attached' });
    assert.equal(await playhead.count(), 1);
    const origin = await playhead.getAttribute('data-rhythm-step');
    await page.waitForFunction(step => {
      const head = document.querySelector('[data-playhead="true"]');
      return head && head.getAttribute('data-rhythm-step') !== step;
    }, origin);
    const continuation = page.locator('[data-rhythm-step="2"][data-playhead="true"]');
    await continuation.waitFor();
    assert.equal(await continuation.getAttribute('data-attack'), 'false');
    await page.getByRole('button', { name: 'Stop', exact: true }).click();
    await playhead.waitFor({ state: 'detached' });
  });

  await check('Free keyboard and pointer taps preserve the example until measured practice starts', 'tap-along', async page => {
    const example = page.getByRole('region', { name: 'Timing example' });
    if (!await example.isVisible()) await page.getByRole('button', { name: 'Show timing example' }).click();
    await example.getByText('Sample taps and offsets').waitFor();
    for (const outcome of ['Early', 'Late', 'Missed', 'Extra']) {
      await example.getByRole('listitem').getByText(outcome, { exact: true }).waitFor();
    }
    const before = await example.innerText();
    assert.match(before, /[−-]\d+\s+ms/u);
    assert.match(before, /\+\d+\s+ms/u);
    const pad = page.getByRole('button', { name: /^Practice pad/ });
    await pad.click();
    await pad.press('Space');
    await page.getByText('Taps 2', { exact: true }).waitFor();
    assert.equal(await example.innerText(), before);
    await page.getByRole('button', { name: 'Play', exact: true }).click();
    await example.waitFor({ state: 'detached' });
    await page.locator('[data-rhythm-status="playing"]').waitFor();
    const tempo = tempoKnob(page);
    await tempo.press('Shift+ArrowUp');
    await page.locator('[data-playhead="true"]').waitFor({ state: 'detached' });
    assert.equal(await page.locator('[data-timing-provenance]').count(), 0);
  });

  await check('Narrow touch editing preserves target size and page width', 'additive-meter', async page => {
    await selectMeter(page, '8/8');
    const last = accent(page, 8);
    await last.scrollIntoViewIfNeeded();
    const box = await last.boundingBox();
    assert(box && box.width >= 44 && box.height >= 44, 'Accent fader is at least 44 CSS px in both dimensions');
    await last.tap({ position: { x: box.width / 2, y: 1 } });
    assert.equal(await last.getAttribute('aria-valuenow'), '3');
    await last.tap({ position: { x: box.width / 2, y: box.height - 1 } });
    assert.equal(await last.getAttribute('aria-valuenow'), '0');
    const width = await page.evaluate(() => [window.innerWidth, document.documentElement.scrollWidth]);
    assert.equal(width[0], 390);
    assert.equal(width[1], width[0], 'Only the instrument scrolls horizontally');
  }, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  await check('Disabling a range during capture ends the active edit', 'sequencer', async page => {
    const tempo = tempoKnob(page);
    const box = await tempo.boundingBox();
    assert(box, 'Tempo knob is visible');
    const start = Number(await tempo.getAttribute('aria-valuenow'));
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y - 24);
    const beforeDisable = Number(await tempo.getAttribute('aria-valuenow'));
    assert(beforeDisable > start, 'The enabled drag edits tempo');
    await tempo.evaluate(element => element.closest('nota-knob').setAttribute('disabled', ''));
    assert(await tempo.isDisabled());
    await page.mouse.move(x, y - 48);
    await page.mouse.up();
    assert.equal(Number(await tempo.getAttribute('aria-valuenow')), beforeDisable, 'Disabled drag retains the final enabled value');
    await tempo.evaluate(element => element.closest('nota-knob').removeAttribute('disabled'));
    await tempo.press('Shift+ArrowUp');
    assert.equal(Number(await tempo.getAttribute('aria-valuenow')), beforeDisable + 1);
    for (const reason of ['pointercancel', 'lostpointercapture', 'blur', 'unmount']) {
      await tempo.evaluate(element => element.addEventListener('pointerdown', event => {
        window.rangePointer = event.pointerId;
      }, { once: true }));
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x, y - 10);
      const last = Number(await tempo.getAttribute('aria-valuenow'));
      const restore = await tempo.evaluate((element, reason) => {
        const host = element.closest('nota-knob');
        if (reason === 'unmount') {
          window.rangePosition = [host, host.parentNode, host.nextSibling];
          host.remove();
          return Number(element.getAttribute('aria-valuenow'));
        }
        if (reason === 'blur') window.dispatchEvent(new Event('blur'));
        else element.dispatchEvent(new PointerEvent(reason, { pointerId: window.rangePointer, bubbles: true }));
        return Number(element.getAttribute('aria-valuenow'));
      }, reason);
      assert.equal(restore, last);
      if (reason === 'unmount') await page.evaluate(() => {
        const [range, parent, next] = window.rangePosition;
        parent.insertBefore(range, next);
      });
      await page.mouse.move(x, y - 50);
      await page.mouse.up();
      assert.equal(Number(await tempo.getAttribute('aria-valuenow')), last, reason);
    }
  });

  await check('Disabled controls expose disabled accessibility state', 'disabled', async page => {
    for (const control of [meter(page), tempoKnob(page), accent(page, 1)]) {
      assert(await control.isDisabled(), 'Editing control must expose disabled state');
    }
    assert(await page.getByRole('button', { name: 'Play', exact: true }).isDisabled());
  });

  await check('Light Russian story uses toolbar localization', 'light-russian', async page => {
    await page.locator('.nota-theme[lang="ru"][data-nota-theme="light"]').waitFor();
    const text = await page.locator('.nk-instrument-viewport').innerText();
    assert.match(text, /[А-Яа-яЁё]/u);
    assert.equal(await page.getByRole('combobox', { name: 'Time signature' }).count(), 0);
  });

  await check('Piano, Guitar, and Rhythm occupy the same workspace position', 'workspace-switching', async page => {
    const viewport = page.locator('.nk-instrument-viewport');
    const position = await viewport.evaluate(element => {
      const { x, y, width } = element.getBoundingClientRect();
      return { x, y, width };
    });
    for (const [instrument, selector] of [['Piano', 'nota-piano'], ['Guitar', 'nota-fretboard'], ['Rhythm', '[data-rhythm-step]']]) {
      const link = page.getByRole('link', { name: instrument, exact: true });
      await link.press('Enter');
      assert.equal(await link.getAttribute('aria-current'), 'page');
      assert(await link.evaluate(element => element === document.activeElement));
      await viewport.locator(selector).first().waitFor();
      assert.equal(await viewport.count(), 1);
      const current = await viewport.evaluate(element => {
        const { x, y, width } = element.getBoundingClientRect();
        return { x, y, width };
      });
      assert.deepEqual(current, position);
    }
  });
} finally {
  await browser.close();
}

if (failures) process.exitCode = 1;
