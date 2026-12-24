import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const path = '/student/playground/rhythm';
const axeSource = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const button = (page, name) => page.getByRole('button', { name, exact: true });
const tempo = page => page.getByRole('slider', { name: /^Tempo\b/ });
const pad = page => page.getByRole('button', { name: /^Practice pad/ });
const phase = (page, status) => page.locator(`[data-rhythm-status="${status}"]`);

async function select(page, label, name) {
  await page.getByRole('combobox', { name: label, exact: true }).click();
  await page.getByRole('option', { name, exact: true }).click();
}

async function openRhythm(page, origin) {
  const response = await page.goto(new URL(path, origin).href);
  assert(response?.ok());
  await page.getByRole('heading', { name: 'Rhythm Playground', exact: true }).waitFor();
}

async function visit(browser, origin, options, run) {
  const page = await browser.newPage({ baseURL: origin, viewport: { width: 1440, height: 900 }, ...options });
  try {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await openRhythm(page, origin);
    await run(page);
    assert.deepEqual(errors, [], 'Browser page errors');
  } finally {
    await page.close();
  }
}

export async function testAuthenticatedRhythm(page, origin, verifySession) {
  for (const check of [checkLoop, checkPractice]) {
    await openRhythm(page, origin);
    // Opening Preferences can activate audio through the control cue.
    await observeClock(page);
    await verifySession(page);
    await check(page);
  }
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  try {
    await checkLayout(page);
  } finally {
    await page.setViewportSize(viewport);
  }
}

async function observeClock(page) {
  await page.evaluate(() => {
    if (window.rhythmQa) return;
    const probe = window.rhythmQa = { contexts: [], starts: [], cancels: [] };
    const Audio = window.AudioContext;
    window.AudioContext = class extends Audio {
      constructor(...args) { super(...args); probe.contexts.push(this); }
    };
    const start = OscillatorNode.prototype.start;
    const stop = OscillatorNode.prototype.stop;
    OscillatorNode.prototype.start = function (at) {
      probe.starts.push({ at, queuedAt: this.context.currentTime, frequency: this.frequency.value });
      return start.call(this, at);
    };
    OscillatorNode.prototype.stop = function (...args) {
      if (!args.length) probe.cancels.push(this.context.currentTime);
      return stop.apply(this, args);
    };
  });
}

async function checkLoop(page) {
  await observeClock(page);
  await select(page, 'Time signature', '6/8');
  await select(page, 'Beat grouping', '2 + 2 + 2');
  await page.getByRole('switch', { name: 'Metronome guide' }).click();
  await tempo(page).press('End');
  assert.match(await tempo(page).getAttribute('aria-label'), /Dotted quarter/);
  await button(page, 'Play').click();
  await phase(page, 'playing').waitFor();
  const fader = page.getByRole('slider', { name: 'Accent for step 1', exact: true });
  await fader.focus();
  const report = await fader.evaluate(async element => {
    let mutations = 0;
    const observer = new MutationObserver(records => { mutations += records.length; });
    observer.observe(element, { attributes: true, childList: true, subtree: true, characterData: true });
    const start = performance.now();
    while (performance.now() - start < 550) { /* deliberate main-thread load */ }
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    mutations += observer.takeRecords().length;
    observer.disconnect();
    const { starts, contexts } = window.rhythmQa;
    return { starts, mutations, focused: element === document.activeElement, contexts: contexts.length };
  });
  assert.equal(report.contexts, 1);
  assert(report.focused);
  assert.equal(report.mutations, 0, 'Cursor changes must not rewrite a stable fader');
  assert(report.starts.length >= 10);
  const epoch = report.starts[0].at;
  report.starts.forEach(({ at, queuedAt }, index) => {
    assert(Math.abs(at - epoch - index * 0.1) < 1e-8, 'Every eighth shares one audio epoch');
    assert(at > queuedAt, 'The audio graph must receive future onsets');
  });
  await tempo(page).press('Shift+ArrowDown');
  await phase(page, 'stopped').waitFor();
  assert.equal(await tempo(page).getAttribute('aria-valuenow'), '199');
  assert.equal(await page.locator('[data-playhead="true"]').count(), 0);
  assert(await page.evaluate(() => window.rhythmQa.cancels.length > 0));
  await button(page, 'Play').click();
  await phase(page, 'playing').waitFor();
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await phase(page, 'stopped').waitFor();
  const count = await page.evaluate(() => window.rhythmQa.starts.length);
  await page.waitForTimeout(125);
  assert.equal(await page.evaluate(() => window.rhythmQa.starts.length), count);
  await button(page, 'Play').click();
  await phase(page, 'playing').waitFor();
  await page.locator('.nk-instrument-viewport').evaluate(element => { window.rhythmViewport = element; });
  const before = await page.evaluate(() => window.rhythmQa.cancels.length);
  await page.getByRole('link', { name: 'Guitar Fretboard', exact: true }).press('Enter');
  await page.locator('nota-fretboard').waitFor();
  assert(await page.locator('.nk-instrument-viewport').evaluate(element => element === window.rhythmViewport));
  assert(await page.evaluate(before => window.rhythmQa.cancels.length > before, before));
  await page.getByRole('link', { name: 'Rhythm', exact: true }).press('Enter');
  await phase(page, 'stopped').waitFor();
  assert.equal(await page.evaluate(() => window.rhythmQa.contexts.length), 1);
}

async function checkPractice(page) {
  await observeClock(page);
  await select(page, 'Time signature', '2/4');
  await tempo(page).press('End');
  await page.getByRole('radio', { name: 'Tap-along', exact: true }).click();
  await pad(page).press('Enter');
  await pad(page).press('Space');
  await pad(page).click();
  await page.getByText('Taps 3', { exact: true }).waitFor();
  await button(page, 'Play').click();
  await page.getByText(/Count-in/).waitFor();
  // Supply controlled DOM press timestamps against the real browser output
  // clock. The manual-input cases above use actual Playwright key/pointer events.
  await pad(page).evaluate(async element => {
    const { contexts, starts } = window.rhythmQa;
    const [context] = contexts;
    const countIn = starts.find(({ frequency }) => frequency === 1050).at;
    const origin = countIn + 0.6;
    const box = element.getBoundingClientRect();
    const eventOptions = { bubbles: true, pointerId: 7, pointerType: 'mouse', isPrimary: true,
      clientX: box.x + box.width / 2, clientY: box.y + box.height / 2 };
    const emit = at => {
      const sample = context.getOutputTimestamp();
      const event = new PointerEvent('pointerdown', eventOptions);
      Object.defineProperty(event, 'timeStamp', { value: sample.performanceTime + (at - sample.contextTime) * 1000 });
      element.dispatchEvent(event);
      element.dispatchEvent(new PointerEvent('pointerup', eventOptions));
    };
    const frames = [[0.10, [origin - 0.045, origin + 0.083]], [0.40, [origin + 0.3 + 0.061]]];
    for (const [wait, events] of frames) {
      await new Promise((resolve, reject) => {
        const deadline = performance.now() + 5000;
        function poll() {
          if (context.getOutputTimestamp().contextTime >= origin + wait) resolve();
          else if (performance.now() > deadline) reject(new Error('Audio output clock did not reach the practice target'));
          else requestAnimationFrame(poll);
        }
        poll();
      });
      events.forEach(emit);
    }
  });
  await phase(page, 'complete').waitFor();
  const result = page.locator('[data-timing-provenance="measured"]');
  await result.getByRole('heading', { name: 'Timing comparison' }).waitFor();
  assert.equal(await result.locator('li[data-outcome="missed"]').count(), 2);
  assert.equal(await result.locator('li[data-outcome="extra"]').count(), 1);
  assert.match(await result.locator('li[data-outcome="early"]').innerText(), /[−-]45 ms/u);
  assert.match(await result.locator('li[data-outcome="late"]').innerText(), /\+61 ms/u);
  assert.equal(await page.locator('[data-timing-provenance="fixture"]').count(), 0);
}

async function checkTouch(page) {
  await select(page, 'Time signature', '8/8');
  await page.getByRole('radio', { name: 'Tap-along', exact: true }).tap();
  const target = pad(page);
  await target.tap();
  await page.getByText('Taps 1', { exact: true }).waitFor();
  await target.scrollIntoViewIfNeeded();
  const bounds = await target.boundingBox();
  assert(bounds.width >= 44 && bounds.height >= 44);
  const x = Math.round(bounds.x + bounds.width / 2);
  const y = Math.round(bounds.y + bounds.height / 2);
  const cdp = await page.context().newCDPSession(page);
  for (const [type, touchPoints] of [
    ['touchStart', [{ x, y }]], ['touchMove', [{ x, y: y - 28 }]],
    ['touchMove', [{ x, y: y - 120 }]], ['touchEnd', []],
  ]) await cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  await page.getByText('Taps 1', { exact: true }).waitFor();
}

async function checkLayout(page) {
  await select(page, 'Time signature', '8/8');
  await page.getByRole('radio', { name: 'Tap-along', exact: true }).click();
  await page.addScriptTag({ path: axeSource });
  const { fits, violations } = await page.evaluate(async () => ({
    fits: document.documentElement.scrollWidth <= innerWidth + 1,
    violations: (await window.axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] })).violations.map(v => v.id),
  }));
  assert(fits);
  assert.deepEqual(violations, []);
}

export async function testRhythm(browser, origin) {
  await visit(browser, origin, {}, checkLoop);
  await visit(browser, origin, {}, checkPractice);
  await visit(browser, origin, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, checkTouch);
  for (const width of [320, 390, 834, 1440]) {
    await visit(browser, origin, { viewport: { width, height: 900 } }, checkLayout);
  }
  console.log('PASS Rhythm audio-clock load, grouped meter, F20, tempo, route/visibility stop, measured timing, keyboard/touch and axe');
}
