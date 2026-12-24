import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import intervalsEn from '../curriculum/unpublished/candidates/intervals.en.json' with { type: 'json' };
import intervalsRu from '../curriculum/unpublished/candidates/intervals.ru.json' with { type: 'json' };
import rhythmEn from '../curriculum/unpublished/candidates/rhythm.en.json' with { type: 'json' };
import rhythmRu from '../curriculum/unpublished/candidates/rhythm.ru.json' with { type: 'json' };

const base = new URL(process.argv[2] ?? 'http://127.0.0.1:6006/');
const axe = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ??
  (existsSync(chromium.executablePath()) ? undefined : '/usr/bin/chromium');
const browser = await chromium.launch({ executablePath });
const cases = {
  en: { course: 'Course', lesson: 'Lesson', next: 'Next', check: 'Check answer', finish: 'Finish', complete: 'Complete', title: 'Rhythm & Time', play: 'Play', listen: 'Listen', intervals: intervalsEn, rhythm: rhythmEn },
  ru: { course: 'Курс', lesson: 'Урок', next: 'Далее', check: 'Проверить ответ', finish: 'Завершить', complete: 'Урок завершён', title: 'Ритм и время', play: 'Пуск', listen: 'Послушать', intervals: intervalsRu, rhythm: rhythmRu },
};

function story(id, globals) {
  const url = new URL('iframe.html', base);
  url.searchParams.set('id', id);
  url.searchParams.set('viewMode', 'story');
  url.searchParams.set('globals', globals);
  return url.href;
}

const exact = name => ({ name, exact: true });
const button = (view, name) => view.getByRole('button', exact(name));
async function select(page, label, name) {
  await page.getByRole('combobox', exact(label)).click();
  await page.getByRole('option', exact(name)).click();
}

async function runLesson(page, lesson, text) {
  let wrongTried = false;
  for (const [index, block] of lesson.blocks.entries()) {
    const view = page.locator(`[data-block-id="${block.id}"]`);
    await view.getByRole('heading', exact(block.title)).waitFor();
    switch (block.type) {
      case 'interactive-demonstration': {
        switch (block.config.component) {
          case 'interval': await button(view, text.listen).press('Enter'); break;
          case 'explainer': await view.locator('nota-explainer [data-action="listen"]').press('Enter'); break;
          case 'rhythm': {
            if (block.config.meter === '6/8') await accessible(page, 320);
            await button(view, text.play).press('Enter');
            await view.locator('[data-rhythm-status="playing"]').waitFor();
            if (block.config.mode === 'practice') {
              const transport = view.locator('[data-rhythm-status="playing"]');
              await page.waitForFunction(() => /^(Playing|Идёт)$/.test(document.querySelector('[data-rhythm-status="playing"]')?.textContent?.trim() ?? ''));
              await view.getByRole('button', { name: /Practice pad|Пэд/iu }).press('Space');
              await view.locator('[data-timing-provenance="measured"]').waitFor();
              assert.equal(await transport.count(), 0);
            }
            break;
          }
          default: await view.locator('[data-midi]').first().press('Enter');
        }
        break;
      }
      case 'comparison':
        for (const example of block.config.examples) await button(view, text.listen + ': ' + example.label).press('Enter');
        break;
      case 'audio-example': await button(view, text.listen).press('Enter'); break;
      default:
        if ('exerciseId' in block.config) {
          const exercise = lesson.exercises[block.config.exerciseId];
          if (exercise.type === 'choice') {
            if (!wrongTried) {
              const wrong = exercise.interaction.options.find(option => option.value !== exercise.answer);
              await view.getByRole('radio', exact(wrong.label)).press('Space');
              await button(view, text.check).press('Enter');
              await view.getByText(exercise.feedback.incorrect, { exact: true }).waitFor();
              assert(await button(page, text.next).isDisabled());
              wrongTried = true;
            }
            if (exercise.audio) await button(view, text.listen).press('Enter');
            const right = exercise.interaction.options.find(option => option.value === exercise.answer);
            await view.getByRole('radio', exact(right.label)).press('Space');
          } else {
            for (const midi of exercise.answer) await view.locator(`[data-midi="${midi}"]`).first().press('Space');
          }
          await button(view, text.check).press('Enter');
          await view.getByText(exercise.feedback.correct, { exact: true }).waitFor();
          if (exercise.type === 'note-selection' && lesson.id === 'exp-intervals-semitone-steps') {
            const viewport = page.viewportSize();
            await accessible(page, 320);
            await view.locator('nota-piano[disabled] .nk-instrument-scroll[tabindex="0"]').waitFor();
            await page.setViewportSize(viewport);
          }
        }
    }
    const next = index === lesson.blocks.length - 1 ? text.finish : text.next;
    await button(page, next).and(page.locator('button:not(:disabled)')).press('Enter');
  }
  await page.getByRole('status').filter({ hasText: ' · ' + text.complete }).waitFor();
}

async function accessible(page, width) {
  await page.setViewportSize({ width, height: 900 });
  if (!await page.evaluate(() => Boolean(window.axe))) await page.addScriptTag({ path: axe });
  const result = await page.evaluate(async () => ({
    violations: (await window.axe.run(document.querySelector('main'), { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] })).violations.map(item => item.id),
    fits: document.documentElement.scrollWidth <= innerWidth + 1,
  }));
  assert.deepEqual(result, { violations: [], fits: true });
}

try {
  for (const [lang, text] of Object.entries(cases)) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(18_000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(story('06-learning-blocks-curriculum-review--candidates', 'language:' + lang));
    const first = text.intervals[0];
    assert.equal(await page.locator('main').getAttribute('lang'), lang);
    for (const lesson of text.intervals) {
      await select(page, text.lesson, lesson.title);
      await runLesson(page, lesson, text);
    }
    await select(page, text.course, text.title);
    await page.getByRole('heading', exact(text.rhythm[0].blocks[0].title)).waitFor();
    assert.equal(await page.getByRole('status').filter({ hasText: ' · ' + text.complete }).count(), 0);
    await accessible(page, 390);
    for (const lesson of text.rhythm) {
      await select(page, text.lesson, lesson.title);
      await runLesson(page, lesson, text);
    }
    await select(page, text.course, lang === 'ru' ? 'Интервалы' : 'Intervals');
    await select(page, text.lesson, first.title);
    await page.getByRole('status').filter({ hasText: first.title + ' · ' }).filter({ hasText: ' · ' + text.complete }).waitFor();
    assert.deepEqual(errors, []);
    console.log(`PASS ${lang} twelve completed lessons, audio playback, isolated course progress and narrow axe`);
    await page.close();
  }
  for (const lang of ['en', 'ru', 'es']) for (const notation of ['letters', 'solfege']) {
    const page = await browser.newPage();
    await page.goto(story('05-music-theory-visualizations-interactive-explainer--scene-catalog', `language:${lang};notation:${notation}`));
    await page.locator('nota-explainer [data-topic="quality"]').click();
    const drawing = page.locator('nota-explainer svg.nx-pitch-diagram');
    await drawing.waitFor();
    const { spans, width, endpoints } = await drawing.evaluate(svg => {
      const pairs = ['major', 'minor'].map(group => Array.from(svg.querySelectorAll(`[data-group="${group}"] circle.nx-node`), dot => Number(dot.getAttribute('cx'))));
      return { spans: pairs.map(points => points.at(-1) - points[0]), width: svg.viewBox.baseVal.width, endpoints: pairs.flat() };
    });
    assert.equal(spans[0], spans[1]);
    assert(spans[0] > 0 && endpoints.every(x => x > 0 && x < width));
    await page.close();
  }
  console.log('PASS equal fifth geometry in all three locales and both notation modes');
} finally { await browser.close(); }
