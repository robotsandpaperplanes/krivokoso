import assert from 'node:assert/strict';

async function observe(page, tool) {
  await page.goto('/student/playground/' + tool);
  const instrument = page.locator('nota-piano, nota-fretboard');
  await instrument.evaluate(node => {
    window.notes = [];
    // Listen directly so releases during disconnection remain observable.
    for (const type of ['noteon', 'noteoff']) {
      node.addEventListener(type, ({ detail }) => window.notes.push({ type, ...detail }));
    }
    node.addEventListener('pointerdown', event => { window.lastPointer = event.pointerId; });
  });
  return instrument;
}

async function pair(page, midi, source) {
  const events = await page.evaluate(() => window.notes.splice(0));
  assert.deepEqual(events.map(event => [event.type, event.midi]), [['noteon', midi], ['noteoff', midi]],
    `Expected a single ${source} activation at MIDI ${midi}`);
  assert.equal(events[0].source, source);
  assert(events[0].voiceId);
  assert.equal(events[0].voiceId, events[1].voiceId);
}

async function checkActivation(page, tool, midi) {
  const instrument = await observe(page, tool);
  const keys = instrument.locator('button[data-midi]');
  const first = keys.first();
  // F03 · Programmatic button activation emulates the click-only event path.
  const attacks = await first.evaluate(button => {
    button.click();
    return window.notes.length;
  });
  assert.equal(attacks, 1, 'F03 ' + tool + ' click must select once');
  await page.waitForFunction(() => window.notes.length >= 2);
  await pair(page, midi, 'click');

  await first.focus();
  for (const key of ['Enter', 'Space']) {
    await page.keyboard.down(key);
    await page.keyboard.down(key);
    assert(await first.evaluate(el => el.classList.contains('is-playing')));
    await page.keyboard.up(key);
    await pair(page, midi, 'keyboard');
  }
  await first.click();
  await pair(page, midi, 'pointer');
  await first.tap();
  await pair(page, midi, 'pointer');

  // Gliding switches notes. A cancelled capture and the later physical up
  // must not synthesize another selection or release.
  const second = keys.nth(1);
  const point = async key => {
    const { x, y, width, height } = await key.boundingBox();
    await page.mouse.move(x + width / 2, y + height - 6);
  };
  await point(first);
  await page.mouse.down();
  await point(second);
  await instrument.evaluate(node => node.dispatchEvent(new PointerEvent('pointercancel', {
    pointerId: window.lastPointer, pointerType: 'mouse',
  })));
  await page.mouse.up();
  const next = Number(await second.getAttribute('data-midi'));
  const glide = await page.evaluate(() => window.notes.splice(0));
  assert.deepEqual(glide.map(event => [event.type, event.midi]),
    [['noteon', midi], ['noteoff', midi], ['noteon', next], ['noteoff', next]]);
  assert.equal(glide[0].voiceId, glide[1].voiceId);
  assert.equal(glide[2].voiceId, glide[3].voiceId);

  // Independent owners on the same note must not release one another.
  await point(first);
  await page.mouse.down();
  await first.evaluate(button => { button.click(); button.click(); });
  await page.waitForFunction(() => window.notes.length >= 5);
  assert(await first.evaluate(el => el.classList.contains('is-playing')));
  await page.mouse.up();
  const overlap = await page.evaluate(() => window.notes.splice(0));
  assert.deepEqual(overlap.map(event => event.type), ['noteon', 'noteon', 'noteon', 'noteoff', 'noteoff', 'noteoff']);
  assert.equal(new Set(overlap.map(event => event.voiceId)).size, 3);
  assert.equal(overlap[0].voiceId, overlap[5].voiceId);
  assert.deepEqual(overlap.slice(1, 3).map(e => e.voiceId), overlap.slice(3, 5).map(e => e.voiceId));

  await instrument.evaluate(node => {
    node.disabled = true;
    const button = node.querySelector('[data-midi]');
    button.click();
    button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    node.disabled = false;
  });
  assert.equal(await page.evaluate(() => window.notes.length), 0);
  await first.evaluate(button => {
    button.click();
    button.closest('nota-fretboard, nota-piano').remove();
  });
  await pair(page, midi, 'click');
}

async function checkShortcuts(page) {
  const piano = await observe(page, 'piano-roll');
  const first = piano.locator('[data-midi="60"]');
  await first.focus();
  for (const [key, midi] of [['Semicolon', 76], ['Quote', 77], ['a', 60]]) {
    await page.keyboard.down(key);
    await page.keyboard.down('Shift');
    await page.keyboard.down(key);
    await page.keyboard.up(key);
    await page.keyboard.up('Shift');
    assert.equal(await piano.locator('.is-playing').count(), 0, 'F06 release ' + key + ' with Shift held');
    await pair(page, midi, 'keyboard');
    await page.keyboard.press(key);
    await pair(page, midi, 'keyboard');
  }
  // An input device may report only the logical key, with no physical code.
  await first.dispatchEvent('keydown', { key: ';' });
  await first.dispatchEvent('keyup', { key: ':', shiftKey: true });
  await pair(page, 76, 'keyboard');
  await page.keyboard.down('a');
  await first.blur();
  await pair(page, 60, 'keyboard');
  await page.keyboard.up('a');
  await first.focus();
  await page.keyboard.press('a');
  await pair(page, 60, 'keyboard');
}

// F03 · The sequence exercise preserves duplicates, so it detects extra
// selections even when a pitch-class set would silently coalesce them.
async function checkLessonSelection(page) {
  await page.goto('/courses/major-minor-triads-pilot/lessons/pilot-01-baseline');
  const next = page.getByRole('button', { name: 'Next', exact: true });
  const clickOnly = midi => page.locator(`nota-piano [data-midi="${midi}"]`).evaluate(button => button.click());
  const check = page.getByRole('button', { name: 'Check answer', exact: true });
  await next.click();
  await clickOnly(60);
  await next.click();
  await clickOnly(60);
  await check.click();
  await next.click();
  await clickOnly(60);
  await page.locator('.block-answer').filter({ hasText: /1\/2/ }).waitFor();
  await clickOnly(64);
  await check.click();
  await page.getByText('C4 to E4 is a major third of four semitones.').waitFor();
}

export async function testInput(browser, baseURL) {
  const page = await browser.newPage({ baseURL, hasTouch: true, viewport: { width: 1440, height: 1050 } });
  page.setDefaultTimeout(5000);
  try {
    await checkActivation(page, 'piano-roll', 60);
    await checkActivation(page, 'guitar-fretboard', 64);
    await checkShortcuts(page);
    await checkLessonSelection(page);
  } finally {
    await page.close();
  }
}
