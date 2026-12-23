import assert from 'node:assert/strict';
import { pilotCatalog, pilotRussian } from '../curriculum/content/pilot.js';

const { lessons } = pilotCatalog;
const coursePath = '/courses/' + pilotCatalog.id;
const path = lesson => coursePath + '/lessons/' + lesson.id;
const key = lesson => JSON.stringify([lesson.id, lesson.contentVersion]);
// Start out of order to catch accidental gating. Exercise each interaction family
// before running the baseline, chord construction, repair and transfer checks.
const groups = [[2, 3], [5, 8, 7], [1, 4, 6], [9, 10]];

async function hear(page, control, { pattern, notes }) {
  const start = await page.evaluate(() => window.notaQa.notes.length);
  await control.click();
  // Observe the actual transport events emitted after this request. A click
  // alone earns participation but would also succeed with broken audio.
  await page.waitForFunction(({ start, notes, pattern }) => {
    const events = window.notaQa.notes.slice(start).filter(event => event.length);
    return pattern === 'together'
      ? events.some(event => JSON.stringify(event) === JSON.stringify(notes))
      : notes.every((midi, i) => events[i]?.at(-1) === midi);
  }, { start, notes, pattern });
}

async function fits(page, name) {
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), name);
}

async function courseRun(page, russian, { open, readLearner, shot }) {
  const label = (en, ru) => russian ? ru : en;
  const button = (en, ru) => page.getByRole('button', { name: label(en, ru), exact: true });
  const next = button('Next', 'Далее');
  const check = button('Check answer', 'Проверить ответ');
  const hint = button('Hint', 'Подсказка');
  const saved = () => page.getByText(label('Progress saved', 'Прогресс сохранён'), { exact: true }).waitFor();
  const link = lesson => page.locator(`ol a[href="${path(lesson)}"]`);
  const heading = title => page.getByRole('heading', { name: title, exact: true }).waitFor();
  const capture = name => shot(page, name + label('-desktop', '-mobile-ru'));
  const play = async midi => {
    const note = page.locator(`nota-piano [data-midi="${midi}"]`);
    await (russian ? note.tap() : note.click());
  };

  const completed = new Set();
  const started = new Set();
  async function overview() {
    await heading(label(pilotCatalog.title, pilotRussian.title));
    const progress = page.getByRole('progressbar', { name: label('Course progress', 'Прогресс по курсу') });
    assert.equal(await progress.getAttribute('value'), String(completed.size));
    assert.equal(await progress.getAttribute('max'), String(lessons.length));
    const rows = await page.locator('ol li').evaluateAll(items => items.map(item =>
      [item.querySelector('a')?.pathname, item.dataset.status]));
    assert.deepEqual(rows, lessons.map(lesson => [path(lesson),
      completed.has(lesson) ? 'completed' : started.has(lesson) ? 'in-progress' : 'available']));
    assert.deepEqual(await page.locator('.course-path-title').allTextContents(),
      lessons.map(lesson => label(lesson.title, pilotRussian.lessons[lesson.id])));
    await fits(page, 'Course overview');
  }

  // Leave two lessons at different blocks, one with an unsuccessful attempt
  // and a hint, one after hearing only the first of a pair of clips.
  const [, distance, thirds] = lessons;
  const findD = distance.exercises[distance.blocks[1].config.exerciseId];
  await open(page, path(distance));
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await play(60);
  await page.getByRole('button', { name: 'Check answer', exact: true }).click();
  await page.getByRole('button', { name: 'Hint', exact: true }).click();
  await page.getByText(findD.hints[0], { exact: true }).waitFor();
  await page.getByText('Progress saved', { exact: true }).waitFor();
  const initial = await readLearner(page);
  await page.getByRole('button', { name: 'Preferences' }).click();
  await page.getByRole('combobox', { name: 'Language' }).click();
  await page.getByRole('option', { name: 'Español' }).click();
  await page.getByRole('button', { name: 'Cerrar' }).click();
  await page.getByRole('button', { name: 'Comprobar respuesta' }).waitFor();
  await page.getByRole('button', { name: 'Preferencias' }).click();
  await page.getByRole('combobox', { name: 'Idioma' }).click();
  await page.getByRole('option', { name: label('English', 'Русский') }).click();
  await button('Close', 'Закрыть').click();
  assert.equal(new URL(page.url()).pathname, path(distance));
  await page.locator('nota-piano [data-midi="60"][data-nk-highlighted]').waitFor();
  await page.getByRole('link', { name: label(/Back to course/, /К курсу/) }).click();
  started.add(distance);
  await overview();
  await link(thirds).click();
  await next.click();
  const pair = thirds.blocks[1].config.examples;
  const clip = example => button('Listen: ' + example.label, 'Послушать: ' + example.label);
  await hear(page, clip(pair[0]), pair[0]);
  assert(await next.isDisabled());
  await saved();
  await page.goBack();
  started.add(thirds);
  await overview();
  await page.goForward();
  await heading(thirds.blocks[1].title);
  await page.goBack();
  await page.reload();
  await overview();
  await capture('14-independent-sessions');
  const paused = await readLearner(page);
  assert.deepEqual(paused.sessions[key(distance)], initial.sessions[key(distance)]);
  assert.notEqual(paused.sessions[key(distance)].runId, paused.sessions[key(thirds)].runId);

  async function interact(lesson, block) {
    const { type, config } = block;
    await heading(block.title);
    const view = page.locator(`[data-block-id="${block.id}"][data-block-type="${type}"]`);
    await view.waitFor();
    await fits(page, lesson.id + '/' + block.id);
    if (block.completion === 'acknowledge') {
      if (type === 'hint') await view.locator('summary').click();
      await view.getByText(config.text, { exact: true }).waitFor();
      return;
    }
    assert.equal(await next.isDisabled(), lesson.completion.requiredBlockIds.includes(block.id));
    if (type === 'comparison') {
      const [a, b] = config.examples;
      if (lesson !== thirds) await hear(page, clip(a), a);
      assert(await next.isDisabled(), 'One clip cannot complete a comparison');
      await hear(page, clip(b), b);
      if (lesson === thirds) await capture('15-comparison');
    } else if (type === 'audio-example') {
      if (block.optional) return; // Finish without requesting the optional replay.
      await hear(page, button('Listen', 'Послушать'), config);
    } else if (type === 'interactive-demonstration') {
      if (config.component === 'interval') {
        const dial = view.getByRole('slider');
        assert.equal(await dial.getAttribute('aria-valuenow'), String(config.value));
        await dial.press('ArrowDown');
        assert.equal(await dial.getAttribute('aria-valuenow'), String(config.value - 1));
        await hear(page, button('Listen', 'Послушать'), {
          pattern: 'sequence', notes: [config.rootMidi, config.rootMidi + config.value - 1],
        });
        await capture('16-interval');
      } else {
        await play(60);
      }
    } else {
      const exercise = lesson.exercises[config.exerciseId];
      await view.getByText(exercise.instructions, { exact: true }).waitFor();
      if (type === 'independent-practice') assert.equal(await hint.count(), 0);
      if (lesson === distance && block === distance.blocks[1]) {
        await view.getByText(exercise.hints[0], { exact: true }).waitFor();
        await view.getByText(exercise.feedback.incorrect, { exact: true }).waitFor();
        await button('Clear answer', 'Очистить ответ').click();
      }
      if (exercise.type === 'choice') {
        const chosen = exercise.interaction.options.find(option => option.value === exercise.answer);
        await view.getByRole('radio', { name: chosen.label, exact: true }).click();
      } else {
        for (const midi of exercise.answer) await play(midi);
      }
      await check.click();
      await view.getByText(exercise.feedback.correct, { exact: true }).waitFor();
      assert(await check.isDisabled());
      await fits(page, 'Feedback ' + lesson.id + '/' + block.id);
    }
  }

  for (const group of groups) {
    for (const number of group) {
      const lesson = lessons[number - 1];
      if (started.has(lesson)) {
        const resumeLink = page.getByRole('link', { name: label(/Resume lesson/, /Продолжить урок/) });
        assert.equal(await resumeLink.getAttribute('href'), path(lesson));
        await resumeLink.click();
      } else {
        await link(lesson).click();
      }
      await heading(lesson.title);
      const resume = paused.sessions[key(lesson)]?.index ?? 0;
      for (const block of lesson.blocks.slice(resume)) {
        await interact(lesson, block);
        if (block !== lesson.blocks.at(-1)) await next.click();
      }
      await button('Finish lesson', 'Завершить урок').click();
      await heading(label('Lesson complete', 'Урок завершён'));
      await page.getByRole('link', { name: label(/Return to course/, /Вернуться к курсу/) }).click();
      completed.add(lesson);
      await overview();
    }
    await page.reload();
    await overview();
    console.log('  Verified ' + label('English desktop', 'Russian mobile') + ' lessons ' + group.join(', '));
  }

  assert.equal(completed.size, 10);
  const review = page.getByRole('link', { name: label('Review course', 'Повторить курс'), exact: true });
  assert.equal(await review.getAttribute('href'), path(lessons[0]));
  await capture('17-complete-pilot');
  await page.getByRole('link', { name: label('Back to courses', 'К списку курсов'), exact: true }).click();
  await heading(label('Courses', 'Курсы'));
  assert.equal(await page.getByRole('progressbar').getAttribute('value'), '10');
  await page.goBack();
  await overview();
  const record = await readLearner(page);
  for (const lesson of lessons) {
    const session = record.sessions[key(lesson)];
    assert.equal(session.runId, record.completions[key(lesson)].runId);
    for (const id of lesson.completion.requiredBlockIds) assert(session.completedBlockIds.includes(id));
    const attempts = session.attemptIds.map(id => record.attempts[id]);
    assert.deepEqual(attempts.filter(a => a.correct).map(a => a.answer),
      lesson.blocks.filter(b => b.config.exerciseId).map(b => lesson.exercises[b.config.exerciseId].answer));
  }
  const submissions = record.sessions[key(distance)].attemptIds.map(id => record.attempts[id]);
  assert.deepEqual(submissions.slice(0, 2).map(a => [a.answer, a.correct, a.hintsUsed]),
    [[[60], false, 0], [[62], true, 1]]);

  await link(distance).click();
  await button('Repeat lesson', 'Повторить урок').click();
  await next.click();
  await play(62);
  await check.click();
  await page.getByText(findD.feedback.correct, { exact: true }).waitFor();
  await saved();
  await page.reload();
  await heading(distance.blocks[1].title);
  assert(await check.isDisabled());
  const repeated = await readLearner(page);
  assert.notEqual(repeated.sessions[key(distance)].runId, record.sessions[key(distance)].runId);
  assert.deepEqual(repeated.completions, record.completions);
  for (const [id, attempt] of Object.entries(record.attempts)) assert.deepEqual(repeated.attempts[id], attempt);
  await page.getByRole('link', { name: label(/Back to course/, /К курсу/) }).click();
  await overview();
}

export async function checkPilot(helpers) {
  await helpers.run('Complete Pilot in English on desktop', page => courseRun(page, false, helpers));
  await helpers.run('Complete Pilot in Russian with mobile touch', page => courseRun(page, true, helpers), {
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
  });
}
