import assert from 'node:assert/strict';

// Archival evidence from archive/nota-v1-final, Chromium at 1440 × 900.
// Values are independent of today's Web Components and their React bindings.
const travel = { initial: 60, moved: 80, fine: 82, upper: 99, lower: 1 };
const transitions = {
  '.nk-button': { filter: '0.14s', 'box-shadow': '0.14s', transform: '0.08s' },
  '.nk-switch-arm': { left: '0.13s' },
  '.nk-knob': { transform: '0.08s' },
};

export async function assertWorkshopTravel(results, page) {
  // 48 px up, another 48 px with Shift, then 1 px inside each end of the fader.
  assert.deepEqual(results, [travel, travel]);
  for (const reducedMotion of ['no-preference', 'reduce']) {
    await page.emulateMedia({ reducedMotion });
    for (const name of ['Prototype controls', 'Canonical controls']) {
      const panel = page.getByRole('region', { name });
      for (const [selector, expected] of Object.entries(transitions)) {
        const observed = await panel.locator(selector).evaluate(node => {
          const style = getComputedStyle(node);
          const times = style.transitionDuration.split(', ');
          const properties = style.transitionProperty.split(', ');
          return Object.fromEntries(properties.map((property, i) => [property, times[i % times.length]]));
        });
        if (reducedMotion === 'reduce') {
          assert(Object.values(observed).every(duration => parseFloat(duration) === 0), selector);
        } else {
          for (const [property, time] of Object.entries(expected)) assert.equal(observed[property], time, selector);
        }
      }
      for (const [selector, size] of [
        ['.nk-knob', [126, 126]],
        ['.nk-switch-arm', [19, 19]],
        ['.nk-fader-slot', [7, 126]],
      ]) {
        assert.deepEqual(await panel.locator(selector).evaluate(node => [node.offsetWidth, node.offsetHeight]), size, selector);
      }
    }
  }
}
