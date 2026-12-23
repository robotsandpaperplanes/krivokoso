import { assertWorkshopTravel } from './parity/workshop.mjs';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';

const { values } = parseArgs({ options: {
  url: { type: 'string' },
  screenshots: { type: 'boolean', default: false },
  all: { type: 'boolean', default: false },
} });
const root = resolve(import.meta.dirname, '..');
const staticDirectory = resolve(root, 'storybook-static');
const screenshotDirectory = resolve(root, 'docs/design-system/screenshots');
const axeScript = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const timeout = 8_000;
const desktop = { width: 1440, height: 900 };
const mobile = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };

const stories = {
  typography: 'foundations-typography--default',
  button: '02-primitives-button--default',
  buttonVariants: '02-primitives-button--variants',
  select: '02-primitives-select--default',
  segments: '02-primitives-segmented-control--default',
  knob: '03-musical-controls-rotary-knob--default',
  piano: '04-musical-instruments-piano-roll--default',
  pianoHighlights: '04-musical-instruments-piano-roll--highlighted',
  viewport: '04-musical-instruments-unified-instrument-viewport--switching',
  lesson: '06-learning-blocks-guided-practice--default',
  lessonRussian: '06-learning-blocks-guided-practice--russian',
  course: '07-composite-patterns-course-tile--states',
  catalog: '07-composite-patterns-course-catalog--six-courses',
  detail: '07-composite-patterns-student-workspace--details',
  navigation: '07-composite-patterns-student-workspace--compact',
  tools: '07-composite-patterns-playground--catalog',
  sound: '08-integration-examples-interaction-sound--workshop-comparison',
};

const mime = {
  '.css': 'text/css', '.html': 'text/html', '.js': 'text/javascript',
  '.json': 'application/json', '.mjs': 'text/javascript', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.webp': 'image/webp',
  '.woff': 'font/woff', '.woff2': 'font/woff2',
};

async function serveBuild() {
  assert(existsSync(resolve(staticDirectory, 'index.html')), 'Run npm run build:storybook first or pass --url.');
  const server = createServer(async (req, res) => {
    try {
      const { pathname } = new URL(req.url, 'http://127.0.0.1');
      const file = resolve(staticDirectory, `.${decodeURIComponent(pathname === '/' ? '/index.html' : pathname)}`);
      if (!file.startsWith(`${staticDirectory}${sep}`)) {
        res.writeHead(404).end();
        return;
      }
      const content = await readFile(file);
      res.setHeader('content-type', mime[extname(file)] ?? 'application/octet-stream');
      res.end(content);
    } catch {
      res.writeHead(404).end();
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return server;
}

const server = values.url ? undefined : await serveBuild();
const baseUrl = new URL(values.url ?? `http://127.0.0.1:${server.address().port}/`);
if (!baseUrl.pathname.endsWith('/')) baseUrl.pathname += '/';
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ??
  (existsSync(chromium.executablePath()) ? undefined : '/usr/bin/chromium');
const browser = await chromium.launch({ executablePath }).catch(error => {
  server?.close();
  throw error;
});

const failures = [];
const accessibilityReports = [];

async function check(name, run, options = {}) {
  const context = await browser.newContext({ viewport: desktop, reducedMotion: 'reduce', ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(timeout);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error' && /Error rendering story|Caught exception in play/i.test(message.text())) {
      errors.push(message.text());
    }
  });
  try {
    await run(page, context);
    assert.deepEqual(errors, [], 'Browser page errors');
    console.log(`PASS ${name}`);
  } catch (error) {
    failures.push({ name, error });
    console.error(`FAIL ${name}\n${error.stack}`);
  } finally {
    await context.close();
  }
}

async function open(page, id, { manager = false, globals, mode = 'story' } = {}) {
  const url = new URL(manager ? 'index.html' : 'iframe.html', baseUrl);
  if (manager) url.searchParams.set('path', `/${mode}/${id}`);
  else {
    url.searchParams.set('id', id);
    url.searchParams.set('viewMode', mode);
  }
  if (globals) url.searchParams.set('globals', globals);
  const response = await page.goto(url.href, { waitUntil: 'domcontentloaded' });
  assert.equal(response?.status(), 200, url.href);
  const canvas = manager ? page.frameLocator('#storybook-preview-iframe') : page;
  await canvas.locator('.nota-theme').first().waitFor({ timeout: manager ? 25_000 : timeout });
  return canvas;
}

async function screenshot(page, name) {
  if (!values.screenshots) return;
  await mkdir(screenshotDirectory, { recursive: true });
  await page.screenshot({ path: resolve(screenshotDirectory, `${name}.jpg`), fullPage: true, quality: 87 });
}

function brightness(color) {
  const channels = color.match(/\d+(?:\.\d+)?/g)?.slice(0, 3).map(Number);
  assert.equal(channels?.length, 3, `Expected RGB color but got ${color}`);
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

function contrast(foreground, background) {
  const relativeLuminance = rgb => {
    const linear = rgb.match(/\d+(?:\.\d+)?/g).slice(0, 3).map(value => {
      const channel = Number(value) / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
  };
  const luminance = [relativeLuminance(foreground), relativeLuminance(background)].sort((a, b) => b - a);
  return (luminance[0] + 0.05) / (luminance[1] + 0.05);
}

async function scan(page, id, globals) {
  await open(page, id, { globals });
  await page.addScriptTag({ path: axeScript });
  await scanPreview(page, id, globals);
}

async function scanPreview(page, id, globals = 'default dark') {
  const violations = await page.evaluate(async () => {
    await document.fonts.ready;
    const options = { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } };
    const deadline = Date.now() + 2000;
    for (;;) {
      try {
        const { violations } = await window.axe.run('.nota-theme', options);
        return violations.map(({ id, impact, nodes }) => ({ id, impact, targets: nodes.map(node => node.target.join(' ')) }));
      } catch (error) {
        // The addon also scans stories. Wait for the active scan before running an independent one.
        if (!/Axe is already running/.test(error.message) || Date.now() > deadline) throw error;
        await new Promise(resolve => setTimeout(resolve, 50));
      }
    }
  });
  accessibilityReports.push({ id, globals, violations });
}

async function inspectFonts(page, context) {
  await open(page, stories.typography);
  await page.evaluate(() => document.fonts.ready);
  const session = await context.newCDPSession(page);
  await session.send('DOM.enable');
  await session.send('CSS.enable');
  const { root: document } = await session.send('DOM.getDocument');
  const observed = {};
  for (const sample of ['latin-body', 'cyrillic-body', 'cyrillic-heading', 'music']) {
    const { nodeId } = await session.send('DOM.querySelector', { nodeId: document.nodeId, selector: `[data-font-sample="${sample}"]` });
    assert(nodeId, `Typography story has no ${sample} specimen`);
    const { fonts } = await session.send('CSS.getPlatformFontsForNode', { nodeId });
    observed[sample] = fonts.filter(font => font.glyphCount > 0);
    assert(observed[sample].length, `The ${sample} specimen had no rendered font glyphs`);
  }
  assert(observed['latin-body'].some(font => font.isCustomFont && /DM Sans/i.test(font.familyName)));
  assert(observed['cyrillic-heading'].some(font => font.isCustomFont && /Lora/i.test(font.familyName)));
  assert(observed['cyrillic-body'].some(font => !font.isCustomFont));
  assert(observed.music.some(font => font.isCustomFont && /Noto Music/i.test(font.familyName)));
  console.log('Rendered glyph fonts', Object.fromEntries(Object.entries(observed).map(([sample, fonts]) => [sample, fonts.map(font => font.familyName)])));
  await screenshot(page, 'typography');
}

async function verifyStoryIndex(_page, context) {
  const response = await context.request.get(new URL('index.json', baseUrl).href);
  assert(response.ok(), 'Could not load the Storybook index');
  const { entries } = await response.json();
  const ids = Object.values(entries).filter(entry => entry.type === 'story').map(entry => entry.id);
  assert(ids.length > 0, 'No stories found');

  await context.addInitScript(() => {
    let preview;
    Object.defineProperty(window, '__STORYBOOK_PREVIEW__', {
      configurable: true,
      get: () => preview,
      set(value) {
        preview = value;
        value.channel.on('storyFinished', result => {
          window.notaQaStoryResult = result;
        });
        value.channel.on('playFunctionThrewException', error => {
          window.notaQaStoryPlayError ??= error.message;
        });
      },
    });
  });
  const errors = [];
  const renderedTags = new Set();
  for (const id of ids) {
    const storyPage = await context.newPage();
    storyPage.setDefaultTimeout(timeout);
    const pageErrors = [];
    storyPage.on('pageerror', error => pageErrors.push(error.message));
    try {
      await open(storyPage, id);
      await storyPage.waitForFunction(storyId => window.notaQaStoryResult?.storyId === storyId, id);
      const result = await storyPage.evaluate(() => ({
        tags: [...new Set(Array.from(document.querySelectorAll('#storybook-root *'), node => node.localName)
          .filter(name => name.startsWith('nota-')))],
        status: window.notaQaStoryResult.status,
        reports: window.notaQaStoryResult.reporters.map(report => ({
          type: report.type,
          status: report.status,
          summary: report.result?.violations?.map(violation => violation.id),
        })),
        playError: window.notaQaStoryPlayError,
        description: document.querySelector('#error-message')?.textContent,
      }));
      result.tags.forEach(tag => renderedTags.add(tag));
      if (result.status !== 'success' || result.playError || pageErrors.length) {
        errors.push({ storyId: id, ...result, pageErrors });
      }
    } catch (error) {
      errors.push({ storyId: id, error: error.message.split('\n')[0] });
    } finally {
      await storyPage.close();
    }
  }
  assert.deepEqual(errors, [], 'Storybook index rendering and play results');
  // Preserve the old catalog coverage test against actual rendered specimens.
  const registrations = new Set();
  const elements = resolve(root, 'packages/ui-kit/src/elements');
  for (const file of await readdir(elements)) {
    if (!file.endsWith('.js')) continue;
    const source = await readFile(resolve(elements, file), 'utf8');
    for (const [, tag] of source.matchAll(/['"](nota-[\w-]+)['"]\s*[:,]\s*Nota/g)) {
      assert(!registrations.has(tag), 'Duplicate element ' + tag);
      registrations.add(tag);
      assert(renderedTags.has(tag), 'No rendered example of ' + tag);
    }
  }
  assert(registrations.size >= 12);
  console.log('Rendered ' + ids.length + ' stories and checked their play results.');
}

async function observeAudio(page) {
  await page.addInitScript(() => {
    const observations = { contexts: [], cues: [], gain: [], notes: [] };
    const connectedTo = new WeakMap();
    const gainParams = new WeakSet();
    const nativeAudioContext = window.AudioContext;
    window.AudioContext = class extends nativeAudioContext {
      constructor(...args) {
        super(...args);
        observations.contexts.push(this);
      }

      createGain() {
        const node = super.createGain();
        gainParams.add(node.gain);
        return node;
      }
    };

    const connect = window.AudioNode.prototype.connect;
    window.AudioNode.prototype.connect = function (target, ...args) {
      connectedTo.set(this, target);
      return connect.call(this, target, ...args);
    };

    const start = window.AudioBufferSourceNode.prototype.start;
    window.AudioBufferSourceNode.prototype.start = function (...args) {
      const filter = connectedTo.get(this);
      if (filter instanceof window.BiquadFilterNode && filter.type === 'bandpass') {
        observations.cues.push({ hertz: filter.frequency.value, time: this.context.currentTime });
      }
      return start.apply(this, args);
    };

    const setTargetAtTime = window.AudioParam.prototype.setTargetAtTime;
    window.AudioParam.prototype.setTargetAtTime = function (target, ...args) {
      if (gainParams.has(this)) observations.gain.push(target);
      return setTargetAtTime.call(this, target, ...args);
    };
    window.addEventListener('nota-audio-notes', ({ detail }) => observations.notes.push([...detail.notes]));
    window.notaQaSound = observations;
  });
}

try {
  if (values.all) {
    await check('all indexed stories render and pass their play functions', verifyStoryIndex);
  } else {
    await check('dark manager and canvas, light theme, Russian toolbar', async page => {
      const canvas = await open(page, stories.buttonVariants, { manager: true });
      await page.getByRole('navigation').first().waitFor();
      const managerBackground = await page.locator('body').evaluate(element => getComputedStyle(element).backgroundColor);
      assert(brightness(managerBackground) < 70, `Manager background was ${managerBackground}`);

      const dark = canvas.locator('.nota-theme[data-nota-theme=dark][lang=en]');
      await dark.waitFor();
      const [darkText, darkColor] = await dark.evaluate(element => {
        const css = getComputedStyle(element);
        return [css.color, css.backgroundColor];
      });
      assert(brightness(darkColor) < 70, `Dark preview surface was ${darkColor}`);
      assert(contrast(darkText, darkColor) >= 4.5, 'Dark theme text and canvas contrast');
      await screenshot(page, 'storybook-dark');

      await page.getByRole('button', { name: /^Nota preview theme/i }).click();
      await page.getByText('Nota light', { exact: true }).click();
      const light = canvas.locator('.nota-theme[data-nota-theme=light]');
      await light.waitFor();
      const [lightText, lightColor] = await light.evaluate(element => {
        const css = getComputedStyle(element);
        return [css.color, css.backgroundColor];
      });
      assert(brightness(lightColor) > 160, `Light preview surface was ${lightColor}`);
      assert(contrast(lightText, lightColor) >= 4.5, 'Light theme text and canvas contrast');
      await screenshot(page, 'storybook-light');

      await page.getByRole('button', { name: /^Nota preview language/i }).click();
      await page.getByText('Русский', { exact: true }).click();
      await canvas.locator('.nota-theme[lang=ru][data-nota-theme=light]').waitFor();
      await canvas.getByRole('button', { name: /[А-Яа-яЁё]/ }).first().waitFor();
    });

    await check('autogenerated docs keep examples on the dark surface', async page => {
      await open(page, '02-primitives-button--docs', { mode: 'docs' });
      await page.getByRole('heading', { name: 'Button', exact: true }).waitFor();
      await page.locator('.nota-theme[data-nota-theme=dark] nota-button button').first().waitFor();
    });

    await check('Chromium rendered Latin, Cyrillic and notation font faces', inspectFonts);

    await check('canonical CSS is isolated from unrelated preview markup', async page => {
      await open(page, stories.buttonVariants);
      const sample = page.locator('.nota-components .nk-button').first();
      await sample.waitFor();
      const styles = await sample.evaluate(element => {
        const read = target => {
          const css = getComputedStyle(target);
          return { minHeight: css.minHeight, backgroundImage: css.backgroundImage };
        };
        const outside = document.createElement('button');
        outside.className = 'nk-button';
        outside.textContent = 'Outside the Nota component boundary';
        document.body.append(outside);
        const result = { inside: read(element), outside: read(outside) };
        outside.remove();
        return result;
      });
      assert(parseFloat(styles.inside.minHeight) >= 44);
      assert.equal(styles.outside.backgroundImage, 'none');
      assert.notEqual(styles.outside.minHeight, styles.inside.minHeight);
    });

    await check('Storybook label control drives the actual Button', async page => {
      const canvas = await open(page, stories.button, { manager: true });
      const button = canvas.locator('.nota-components nota-button button').first();
      await button.waitFor();
      await page.getByRole('tab', { name: /controls/i }).click();
      const input = page.locator('#control-label');
      await input.fill('Test playback');
      await canvas.getByRole('button', { name: 'Test playback', exact: true }).waitFor();
    });

    await check('Select uses an accessible themed popup and restores focus', async page => {
      await open(page, stories.select);
      const trigger = page.getByRole('combobox', { name: 'How difficult was this lesson?' });
      await trigger.focus();
      await page.keyboard.press('ArrowDown');
      const choices = page.getByRole('listbox');
      await choices.waitFor();
      assert(await choices.evaluate(element => element.closest('.nota-theme')?.dataset.notaTheme === 'dark'));
      await page.keyboard.press('Escape');
      await choices.waitFor({ state: 'hidden' });
      assert(await trigger.evaluate(element => document.activeElement === element));
      await page.keyboard.press('Space');
      await choices.waitFor();
      await choices.getByRole('option', { name: '5 · Very hard', exact: true }).click();
      await choices.waitFor({ state: 'hidden' });
      await trigger.getByText('5 · Very hard', { exact: true }).waitFor();
    });

    await check('native modal closes on Escape and returns focus', async page => {
      await open(page, '02-primitives-native-fields-and-dialog--modal', { mode: 'story' });
      const opener = page.getByRole('button', { name: 'Open settings' });
      await opener.waitFor();
      await page.waitForFunction(() => document.activeElement?.textContent?.trim() === 'Open settings');
      await opener.click();
      const dialog = page.getByRole('dialog');
      await dialog.waitFor();
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      assert(await opener.evaluate(element => document.activeElement === element));
    });

    await check('Segments and rotary knob respond to keyboard with visible focus', async page => {
      await open(page, stories.segments);
      const first = page.getByRole('radio').first();
      await first.focus();
      await page.keyboard.press('ArrowRight');
      const second = page.getByRole('radio').nth(1);
      await second.and(page.locator('[aria-checked="true"]')).waitFor();
      assert(await second.evaluate(element => document.activeElement === element));

      await open(page, stories.knob);
      const knob = page.getByRole('slider');
      await knob.focus();
      const value = Number(await knob.getAttribute('aria-valuenow'));
      await page.keyboard.press('ArrowRight');
      await knob.and(page.locator(`[aria-valuenow="${value + 1}"]`)).waitFor();
      const focusStyle = await knob.evaluate(element => {
        const css = getComputedStyle(element);
        return { visible: element.matches(':focus-visible'), outline: css.outlineStyle };
      });
      assert.equal(focusStyle.visible, true);
      assert.notEqual(focusStyle.outline, 'none');
    });

    await check('unified instrument viewport, hold/release, audio activation and guitar', async page => {
      await page.addInitScript(() => {
        const contexts = [];
        const original = window.AudioContext;
        if (original) window.AudioContext = class extends original {
          constructor(...args) {
            super(...args);
            contexts.push(this);
          }
        };
        window.notaQaAudio = contexts;
        window.notaQaNotes = [];
        window.addEventListener('nota-audio-notes', ({ detail }) => window.notaQaNotes.push([...detail.notes]));
        window.notaQaInstrumentEvents = [];
        for (const type of ['noteon', 'noteoff']) {
          window.addEventListener(type, ({ detail }) => {
            window.notaQaInstrumentEvents.push({ type, midi: detail.midi, voiceId: detail.voiceId });
          });
        }
      });
      await open(page, stories.viewport);
      const viewport = page.locator('.nk-instrument-viewport');
      const c4 = page.locator('nota-piano [data-midi="60"]');
      await c4.waitFor();
      const before = await viewport.boundingBox();
      assert(before?.height > 0);
      assert.equal(await page.evaluate(() => window.notaQaAudio.length), 0);
      await c4.focus();
      await page.keyboard.down('Space');
      await page.locator('nota-piano [data-midi="60"].is-playing').waitFor();
      await page.waitForFunction(() => window.notaQaAudio.some(context => context.state === 'running') &&
        window.notaQaNotes.some(notes => notes.includes(60)));
      await page.keyboard.up('Space');
      await page.waitForFunction(() => window.notaQaNotes.at(-1)?.length === 0);
      const events = await page.evaluate(() => window.notaQaInstrumentEvents.slice(-2));
      assert.deepEqual(events.map(({ type, midi }) => [type, midi]), [['noteon', 60], ['noteoff', 60]]);
      assert.equal(events[0].voiceId, events[1].voiceId);

      await page.getByRole('radio', { name: 'Guitar', exact: true }).click();
      const guitarString = page.locator('nota-fretboard [data-string="0"][data-fret="0"]');
      await guitarString.waitFor();
      const after = await viewport.boundingBox();
      assert(after && Math.abs(after.width - before.width) < 1 && Math.abs(after.height - before.height) < 1,
        `The viewport changed dimensions from ${before.width} × ${before.height} to ${after?.width} × ${after?.height}`);
      assert.equal(await guitarString.getAttribute('data-midi'), '64');
      await guitarString.focus();
      await page.keyboard.press('ArrowRight');
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-midi')), '65');
      await page.keyboard.press('Space');
      assert.deepEqual(await page.evaluate(() => window.notaQaInstrumentEvents.slice(-2).map(event => [event.type, event.midi])),
        [['noteon', 65], ['noteoff', 65]]);
      await screenshot(page, 'unified-viewport-guitar');
    });

    await check('touch piano contains horizontal scroll within the viewport', async page => {
      await page.addInitScript(() => {
        window.notaQaTouchNotes = [];
        for (const type of ['noteon', 'noteoff']) {
          window.addEventListener(type, ({ detail }) => window.notaQaTouchNotes.push({ type, midi: detail.midi }));
        }
      });
      await open(page, stories.pianoHighlights, { globals: 'language:ru' });
      const key = page.locator('nota-piano [data-midi="60"]');
      assert.match(await key.getAttribute('aria-label'), /Играть/);
      await key.tap();
      assert.deepEqual(await page.evaluate(() => window.notaQaTouchNotes), [{ type: 'noteon', midi: 60 }, { type: 'noteoff', midi: 60 }]);
      const dimensions = await page.locator('nota-piano .nk-instrument-scroll').evaluate(scroller => ({
        pageWidth: document.documentElement.scrollWidth,
        viewportWidth: window.innerWidth,
        scrollWidth: scroller.scrollWidth,
        clientWidth: scroller.clientWidth,
      }));
      assert(dimensions.scrollWidth > dimensions.clientWidth);
      assert(dimensions.pageWidth <= dimensions.viewportWidth + 1);
      await screenshot(page, 'mobile-piano-russian');
    }, mobile);

    await check('Learning Block feedback, hint and retry enter the pure exercise rules', async page => {
      await open(page, stories.lesson);
      const block = page.locator('[data-block-id=guided-chord]');
      await block.waitFor();
      const note = midi => block.locator(`nota-piano [data-midi="${midi}"]`).click();
      const checkAnswer = block.getByRole('button', { name: 'Check answer', exact: true });
      await block.getByRole('button', { name: 'Hint', exact: true }).click();
      for (const midi of [60, 63, 67]) await note(midi);
      await checkAnswer.click();
      await block.locator('.block-result[data-tone=retry]').waitFor();
      assert.match(await block.locator('.block-result').innerText(), /\S/);
      await block.getByRole('button', { name: 'Clear answer', exact: true }).click();
      for (const midi of [67, 72, 76]) await note(midi);
      await checkAnswer.click();
      await block.locator('.block-result[data-tone=success]').waitFor();
      assert(await checkAnswer.isDisabled());
      await screenshot(page, 'learning-block-success');

      await open(page, stories.lessonRussian);
      const russian = page.locator('[data-block-id=guided-chord]');
      await russian.getByRole('heading', { name: 'Соберите аккорд с подсказкой' }).waitFor();
      await russian.getByRole('button', { name: 'Проверить ответ', exact: true }).waitFor();
      await screenshot(page, 'learning-block-russian');
    });

    await check('course tile states render accessible links and progress', async page => {
      await open(page, stories.course);
      const links = page.locator('.nota-theme').getByRole('link');
      assert((await links.count()) > 1, 'Expected examples of more than one course state');
      assert(await page.locator('.nota-theme').getByRole('progressbar').first().isVisible());
      await screenshot(page, 'course-tile-states');
    });

    await check('Workspace catalog reflows six courses without horizontal scrolling', async page => {
      await open(page, stories.catalog);
      const cards = page.locator('.course-catalog').getByRole('link');
      await cards.last().waitFor();
      assert.equal(await cards.count(), 6);
      for (const [width, columns] of [[1440, 3], [820, 2], [390, 1]]) {
        await page.setViewportSize({ width, height: 900 });
        const rows = await cards.evaluateAll(links => links.map(link => link.getBoundingClientRect().top));
        assert.equal(rows.filter(top => top === rows[0]).length, columns);
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      }
    });

    await check('rotary fine drag and fader pointer behavior match the workshop reference', async page => {
      await open(page, stories.sound);
      const read = async slider => Number(await slider.getAttribute('aria-valuenow'));
      const drag = async (slider, fine) => {
        await slider.scrollIntoViewIfNeeded();
        const bounds = await slider.boundingBox();
        assert(bounds);
        const x = bounds.x + bounds.width / 2;
        const y = bounds.y + bounds.height / 2;
        if (fine) await page.keyboard.down('Shift');
        try {
          await page.mouse.move(x, y);
          await page.mouse.down();
          await page.mouse.move(x, y - 48, { steps: 4 });
          await page.mouse.up();
          return await read(slider);
        } finally {
          if (fine) await page.keyboard.up('Shift');
        }
      };
      const results = [];
      for (const label of ['Prototype controls', 'Canonical controls']) {
        const group = page.getByRole('region', { name: label });
        const knob = group.getByRole('slider', { name: 'Tone' });
        const fader = group.getByRole('slider', { name: 'Level' });
        const initial = await read(knob);
        const moved = await drag(knob, false);
        const fine = await drag(knob, true);
        assert(moved > initial && fine > moved && fine - moved < moved - initial);

        const slot = fader.locator('.nk-fader-slot');
        await slot.scrollIntoViewIfNeeded();
        const bounds = await slot.boundingBox();
        assert(bounds);
        const levelX = bounds.x + bounds.width / 2;
        await page.mouse.click(levelX, bounds.y + 1);
        const upper = await read(fader);
        await page.mouse.click(levelX, bounds.y + bounds.height - 1);
        const lower = await read(fader);
        assert(upper >= 98 && lower <= 2 && Number.isInteger(upper) && Number.isInteger(lower));
        results.push({ initial, moved, fine, upper, lower });
      }
      assert.deepEqual(results[0], results[1]);
      await assertWorkshopTravel(results, page);
    });

    await check('workshop and canonical control cues share the user-activated sound behavior', async page => {
      await observeAudio(page);
      await open(page, stories.sound);
      const prototype = page.locator('[aria-label="Prototype controls"]');
      const canonical = page.locator('[aria-label="Canonical controls"]');
      const action = group => group.getByRole('button', { name: 'Action', exact: true });
      const cueCount = () => page.evaluate(() => window.notaQaSound.cues.length);
      const contextCount = () => page.evaluate(() => window.notaQaSound.contexts.length);
      const waitForCue = async (count, hertz) => {
        await page.waitForFunction(({ count, hertz }) => {
          const { cues } = window.notaQaSound;
          return cues.length === count && cues.at(-1)?.hertz === hertz;
        }, { count, hertz });
        // The workshop can coalesce rapid cues inside 35 ms. Wait on the real audio clock.
        await page.waitForFunction(() => window.notaQaSound.contexts.at(-1).currentTime - window.notaQaSound.cues.at(-1).time >= 0.04);
      };

      await action(canonical).hover();
      assert.equal(await contextCount(), 0);
      await action(canonical).click();
      assert.equal(await contextCount(), 0, 'A control gesture before sound opt-in must stay silent');
      await page.getByRole('button', { name: 'Enable sound', exact: true }).click();
      assert.equal(await contextCount(), 0, 'Sound opt-in alone should not play a cue');

      for (const [index, group] of [prototype, canonical].entries()) {
        await action(group).click();
        await waitForCue(index * 3 + 1, 1300);
        await group.getByRole('switch', { name: 'Note labels', exact: true }).click();
        await waitForCue(index * 3 + 2, 750);
        await group.getByRole('slider', { name: 'Tone', exact: true }).focus();
        await page.keyboard.press('End');
        await waitForCue(index * 3 + 3, 2300);
      }
      await page.waitForFunction(() => window.notaQaSound.contexts.some(context => context.state === 'running'));

      await page.getByRole('slider', { name: 'Volume', exact: true }).focus();
      await page.keyboard.press('End');
      await page.waitForFunction(() => window.notaQaSound.gain.some(gain => Math.abs(gain - 0.55) < 0.0001));

      await page.getByRole('switch', { name: 'Mute', exact: true }).click();
      await page.waitForFunction(() => window.notaQaSound.gain.at(-1) === 0);
      await action(canonical).click();
      assert.equal(await cueCount(), 6);
      const piano = page.locator('nota-piano [data-midi="60"]');
      await piano.focus();
      await page.keyboard.press('Space');
      assert.equal(await page.evaluate(() => window.notaQaSound.notes.some(notes => notes.includes(60))), false);

      await page.getByRole('switch', { name: 'Mute', exact: true }).click();
      await page.waitForFunction(() => Math.abs(window.notaQaSound.gain.at(-1) - 0.55) < 0.0001);
      await page.getByRole('switch', { name: 'Interface feedback', exact: true }).click();
      await action(canonical).click();
      assert.equal(await cueCount(), 6);
      await piano.focus();
      await page.keyboard.down('Space');
      await page.waitForFunction(() => window.notaQaSound.notes.at(-1)?.includes(60));
      await page.keyboard.up('Space');
      await page.waitForFunction(() => window.notaQaSound.notes.at(-1)?.length === 0);
      await page.getByRole('switch', { name: 'Interface feedback', exact: true }).click();
      await action(canonical).click();
      await waitForCue(7, 1300);
      await action(canonical).evaluate(button => {
        for (let press = 0; press < 5; press++) button.click();
      });
      await waitForCue(8, 1300);
      await page.mouse.move(2, 2);
      await screenshot(page, 'interaction-sound-comparison');
    });

    await check('F09 axe WCAG checks on representative previews and keyboard retry', async page => {
      await scan(page, stories.select);
      await scan(page, stories.select, 'theme:light');
      await scan(page, stories.course);
      await scan(page, stories.catalog);
      await scan(page, stories.detail, 'theme:light;language:ru');
      await scan(page, stories.navigation);
      await scan(page, stories.tools);
      await scan(page, stories.buttonVariants);
      await scan(page, stories.piano);
      await scan(page, stories.lesson);

      const checkAnswer = page.getByRole('button', { name: 'Check answer', exact: true });
      await checkAnswer.press('Enter');
      await page.locator('.block-result[data-tone=retry]').waitFor();
      const visibleFocus = await checkAnswer.evaluate(button =>
        button.matches(':focus-visible') && getComputedStyle(button).outlineStyle !== 'none');
      assert(visibleFocus, 'Check answer should retain visible keyboard focus after an incorrect submission');
      await scanPreview(page, stories.lesson, 'keyboard retry');

      const violations = accessibilityReports.filter(report => report.violations.length);
      assert.deepEqual(violations, [], 'F09 WCAG A/AA violations by story, rule and target');
    });
  }
} finally {
  for (const result of accessibilityReports) console.log(`AXE ${result.id} (${result.globals}) ${JSON.stringify(result.violations)}`);
  await browser.close();
  server?.close();
}

if (failures.length) {
  console.error(`${failures.length} Storybook browser checks failed.`);
  process.exitCode = 1;
}
