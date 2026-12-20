import assert from 'node:assert/strict';

const instruments = [
  { path: '/student/playground/piano-roll', selector: 'nota-piano [data-midi="60"]', partials: 4 },
  { path: '/student/playground/guitar-fretboard', selector: 'nota-fretboard [data-midi="64"]', partials: 5 },
];

async function probe(browser, baseURL, instrument, input) {
  const page = await browser.newPage({ baseURL, hasTouch: input === 'touch', viewport: { width: 1280, height: 720 } });
  page.setDefaultTimeout(10000);
  try {
    // Capture passively. An evaluation before the first strike can itself grant activation.
    const position = input === 'touch' && page.waitForEvent('console', message => message.text().startsWith('Audio target '));
    await page.addInitScript(selector => {
      function measure() {
        const key = document.querySelector(selector);
        if (!key) return requestAnimationFrame(measure);
        void document.fonts.ready.then(() => {
          key.scrollIntoView({ block: 'center' });
          const box = key.getBoundingClientRect();
          console.log('Audio target ' + JSON.stringify([box.x + box.width / 2, box.y + box.height * 0.8]));
        });
      }
      if (selector) requestAnimationFrame(measure);
      const probe = window.audioProbe = { events: [], contexts: [], starts: 0 };
      for (const type of ['noteon', 'noteoff']) {
        window.addEventListener(type, () => probe.events.push({
          type, active: navigator.userActivation?.isActive, contexts: probe.contexts.length, starts: probe.starts,
          prompt: !!document.querySelector('[data-audio-state] button'),
        }), true);
      }
      window.AudioContext = class extends window.AudioContext {
        constructor(...args) { super(...args); probe.contexts.push(this); }
      };
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (...args) { probe.starts++; return start.apply(this, args); };
    }, input === 'touch' && instrument.selector);
    if (input === 'lesson') {
      // Persist an instrument cursor and disable feedback, then open a fresh document.
      await page.goto('/courses/major-minor-triads-pilot/lessons/pilot-04-major-triad');
      const button = name => page.getByRole('button', { name, exact: true });
      await button('Preferences').click();
      await page.getByRole('switch', { name: 'Interface sounds' }).click();
      await button('Close').click();
      await button('Next').click();
      await button('Next').click();
      await page.locator(instrument.selector).first().waitFor();
      await page.getByText('Progress saved', { exact: true }).waitFor();
      await page.reload();
    } else await page.goto(instrument.path);
    const key = page.locator(instrument.selector).first();

    if (input === 'touch') {
      const target = JSON.parse((await position).text().slice('Audio target '.length));
      await page.touchscreen.tap(...target);
      const first = await page.evaluate(() => window.audioProbe.events);
      assert.deepEqual(first.map(event => event.type), ['noteon', 'noteoff']);
      assert.equal(first[0].contexts, 0);
      if (first[0].active === false) {
        assert(first[0].prompt, 'F02 direct touch needs an explicit enable action when pointer-down lacks activation');
        await page.waitForFunction(() => window.audioProbe.contexts[0]?.state === 'running');
        assert.equal(await page.evaluate(() => window.audioProbe.starts), 0, 'F02 never replay a released touch');
      }
      await key.tap();
    } else {
      if (input === 'mouse') {
        await key.hover();
        await page.mouse.down();
      } else {
        await key.focus();
        await page.keyboard.down('Space');
      }
      await page.waitForFunction(() => window.audioProbe.starts > 0);
      if (input === 'mouse') await page.mouse.up();
      else await page.keyboard.up('Space');
    }
    const result = await page.evaluate(() => ({
      events: window.audioProbe.events, starts: window.audioProbe.starts,
      states: window.audioProbe.contexts.map(context => context.state),
    }));
    assert.deepEqual(result.states, ['running']);
    assert.deepEqual(result.events.slice(-2).map(event => event.type), ['noteon', 'noteoff']);
    assert.equal(result.starts - result.events.at(-2).starts, instrument.partials, JSON.stringify(result));
    assert.equal(result.events.at(-1).starts, result.starts, 'F02 attack precedes release');
  } finally {
    await page.close();
  }
}

async function retryAudio(browser, baseURL) {
  const page = await browser.newPage({ baseURL, hasTouch: true });
  page.setDefaultTimeout(10000);
  try {
    await page.addInitScript(() => {
      window.resumeCount = 0;
      window.AudioContext = class extends window.AudioContext {
        get state() { return window.resumeCount < 2 ? 'suspended' : super.state; }
        resume() {
          if (++window.resumeCount === 1) {
            return new Promise((_, reject) => {
              window.rejectResume = () => reject(new DOMException('Denied', 'NotAllowedError'));
            });
          }
          return super.resume();
        }
      };
    });
    await page.goto(instruments[0].path);
    const button = name => page.getByRole('button', { name, exact: true });
    await button('Enable audio').tap();
    await button('Starting audio…').waitFor();
    await page.evaluate(() => window.rejectResume());
    await button('Retry audio').press('Enter');
    await page.locator('[data-audio-state="running"]').waitFor({ state: 'attached' });
    assert.equal(await button('Retry audio').count(), 0);
    assert.equal(await page.evaluate(() => window.resumeCount), 2);
  } finally {
    await page.close();
  }
}

export async function testAudio(browser, baseURL) {
  for (const instrument of instruments) {
    for (const input of ['touch', 'mouse', 'keyboard']) await probe(browser, baseURL, instrument, input);
  }
  await probe(browser, baseURL, instruments[0], 'lesson');
  await retryAudio(browser, baseURL);
  console.log('PASS F02/F05 enable and retry, direct instrument activation, emulated touch, mouse, keyboard and restored lesson without feedback');
}
