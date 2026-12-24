import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';
import { pilotCatalog } from '../curriculum/content/pilot.js';
import { testAuthenticatedRhythm } from './test-rhythm-engine.mjs';

function loopback(value, name) {
  let url;
  try { url = new URL(value); } catch { throw new Error(name + ' must be a loopback HTTP origin.'); }
  assert(['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) &&
    ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password &&
    url.pathname === '/' && !url.search && !url.hash, name + ' must be a loopback HTTP origin.');
  return url.origin;
}

const appOrigin = loopback(process.env.NOTA_TEST_APP_URL ?? 'http://127.0.0.1:5173', 'NOTA_TEST_APP_URL');
const supabaseOrigin = loopback(process.env.NOTA_TEST_SUPABASE_URL ?? 'http://127.0.0.1:54321', 'NOTA_TEST_SUPABASE_URL');
const publicKey = process.env.NOTA_TEST_SUPABASE_PUBLIC_KEY;
const serviceKey = process.env.NOTA_TEST_SUPABASE_SERVICE_KEY;
assert(publicKey && serviceKey && publicKey !== serviceKey, 'Supply separate local Supabase public and service keys.');
const sensitive = new Set([publicKey, serviceKey]);
const users = new Set();
const coursePath = '/courses/' + pilotCatalog.id;
const [baseline, distance] = pilotCatalog.lessons;
const lessonPath = lesson => coursePath + '/lessons/' + lesson.id;
const operationsPath = '/rest/v1/nota_learning_operations';
const readPath = operationsPath + '?select=sequence,user_id,operation_id,payload&order=sequence.asc';
const appendPath = '/rest/v1/rpc/nota_append_learning_operation';
const browserPath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ??
  (existsSync(chromium.executablePath()) ? undefined : '/usr/bin/chromium');

function testPassword() {
  const value = 'Nota-Test-' + randomUUID();
  sensitive.add(value);
  return value;
}

function credentials() {
  return { email: 'nota-test-' + randomUUID() + '@example.test', password: testPassword() };
}

async function request(path, { method = 'GET', key = publicKey, token, body } = {}) {
  const authorization = token ?? (key.startsWith('sb_') ? undefined : key);
  return fetch(supabaseOrigin + path, {
    method,
    redirect: 'error',
    signal: AbortSignal.timeout(10_000),
    headers: {
      apikey: key,
      ...(authorization && { Authorization: 'Bearer ' + authorization }),
      ...(body && { 'Content-Type': 'application/json' }),
    },
    body: body && JSON.stringify(body),
  });
}

async function provision() {
  const user = credentials();
  const response = await request('/auth/v1/admin/users', {
    method: 'POST', key: serviceKey, body: { ...user, email_confirm: true },
  });
  assert(response.ok, 'Local test user provisioning failed with HTTP ' + response.status);
  const { id } = await response.json();
  assert.equal(typeof id, 'string', 'Local Auth returned a provisioned user ID');
  users.add(id);
  return { ...user, id };
}

async function authResponse(user) {
  return request('/auth/v1/token?grant_type=password', {
    method: 'POST', body: { email: user.email, password: user.password },
  });
}

async function tokenFor(user) {
  const response = await authResponse(user);
  assert(response.ok, 'Local Auth sign-in failed with HTTP ' + response.status);
  const { access_token: token } = await response.json();
  assert.equal(typeof token, 'string');
  sensitive.add(token);
  return token;
}

async function cloudRecords(token, extra = '') {
  const response = await request(readPath + extra, { token });
  assert(response.ok, 'Read learner history failed with HTTP ' + response.status);
  return response.json();
}

async function append(token, id, payload) {
  return request(appendPath, { method: 'POST', token, body: { p_operation_id: id, p_payload: payload } });
}

async function until(check, label) {
  const end = Date.now() + 30_000;
  do {
    const result = await check();
    if (result) return result;
    await delay(200);
  } while (Date.now() < end);
  throw new Error(label + ' timed out');
}

async function contextFor(browser) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
  context.setDefaultTimeout(25_000);
  await context.route('**/*', route => {
    const { origin } = new URL(route.request().url());
    return [appOrigin, supabaseOrigin].includes(origin) ? route.continue() : route.abort();
  });
  return context;
}

const exact = name => ({ name, exact: true });
const button = (view, name) => view.getByRole('button', exact(name));
const visible = locator => locator.waitFor({ state: 'visible' });
const hidden = locator => locator.waitFor({ state: 'hidden' });
const heading = (page, name) => visible(page.getByRole('heading', exact(name)));
const saved = page => visible(page.getByText('Progress saved', { exact: true }));
const panel = page => page.getByRole('region', exact('Account'));
const message = (page, text) => visible(panel(page).getByText(text, { exact: true }));
const loggedIn = (page, user) => message(page, user.email);
const synced = page => visible(panel(page).getByRole('status').filter({ hasText: 'Progress synced.' }));
const pianoNote = (page, midi) => page.locator('nota-piano [data-midi="' + midi + '"]');

async function open(page, path) {
  const response = await page.goto(appOrigin + path, { waitUntil: 'domcontentloaded' });
  assert.equal(response?.status(), 200, path);
}

async function preferences(page) {
  await page.bringToFront();
  const dialog = page.getByRole('dialog', exact('Preferences'));
  const trigger = button(page, 'Preferences');
  await until(async () => {
    if (await dialog.isVisible()) return true;
    if (await trigger.isVisible()) {
      try { await trigger.click({ timeout: 750 }); }
      catch (error) { if (error?.name !== 'TimeoutError') throw error; }
    }
    return dialog.isVisible();
  }, 'Open Preferences after an identity change');
  return dialog;
}

async function account(page) {
  await preferences(page);
  await visible(panel(page));
  return panel(page);
}

async function selectPreference(page, title, option) {
  const dialog = await preferences(page);
  await dialog.getByRole('combobox', exact(title)).click();
  await dialog.getByRole('option', exact(option)).click();
}

async function closePreferences(page) {
  const dialog = page.getByRole('dialog', exact('Preferences'));
  if (await dialog.isVisible()) await button(dialog, 'Close').click();
  await hidden(dialog);
}

async function signIn(page, user, { invalid = false } = {}) {
  const view = await account(page);
  const email = view.getByLabel('Email', { exact: true });
  if (!await email.isVisible()) await button(view, 'Sign in').click();
  await email.fill(user.email);
  const password = view.getByLabel('Password', { exact: true });
  await password.fill(user.password);
  await password.press('Enter');
  if (invalid) {
    await message(page, 'Check your email and password and try again.');
    assert.equal(await password.inputValue(), '', 'The form clears rejected credentials');
  } else {
    await until(async () => {
      await account(page);
      return panel(page).getByText(user.email, { exact: true }).isVisible();
    }, 'Browser sign-in');
  }
}

async function guest(page, expired = false) {
  const text = expired ? 'Your session expired. Sign in again to sync your progress.' : 'You’re learning as a guest.';
  await until(async () => (await account(page)).getByText(text, { exact: true }).isVisible(),
    expired ? 'Expired session' : 'Guest session');
}

async function signOut(page) {
  await button(await account(page), 'Sign out').click();
  await guest(page);
}

async function readGuest(page) {
  return page.evaluate(async () => {
    const database = await new Promise((resolve, reject) => {
      const request = indexedDB.open('nota-v2');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise((resolve, reject) => {
        const request = database.transaction('learners').objectStore('learners').get(['guest', 'local-guest']);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    } finally { database.close(); }
  });
}

function attemptsFor(rows, lesson, block) {
  const attempts = rows.flatMap(({ payload }) => payload.kind === 'lesson' && payload.session.lessonId === lesson.id
    ? payload.session.attempts.filter(attempt => attempt.blockId === block) : []);
  return [...new Map(attempts.map(attempt => [attempt.attemptId, attempt])).values()];
}

async function submitNotes(page, notes) {
  for (const midi of notes) await pianoNote(page, midi).click();
  await button(page, 'Check answer').click();
  await saved(page);
}

async function completeBaseline(page) {
  await closePreferences(page);
  await open(page, lessonPath(baseline));
  for (const block of baseline.blocks.slice(1)) {
    await heading(page, block.title);
    if (block.type === 'interactive-demonstration') {
      await pianoNote(page, 60).click();
    } else if (block.type === 'comparison') {
      for (const example of block.config.examples) await button(page, 'Listen: ' + example.label).click();
    } else if (block.config.exerciseId) {
      const exercise = baseline.exercises[block.config.exerciseId];
      if (exercise.type === 'choice') {
        const option = exercise.interaction.options.find(item => item.value === exercise.answer);
        await page.getByRole('radio', exact(option.label)).click();
        await button(page, 'Check answer').click();
      } else {
        await submitNotes(page, exercise.answer);
      }
    }
    await button(page, block.type === 'lesson-completion' ? 'Finish lesson' : 'Next').click();
  }
  await heading(page, 'Lesson complete');
}

async function guestAndImport(browser, user, token) {
  const context = await contextFor(browser);
  const page = await context.newPage();
  await open(page, lessonPath(baseline));
  await heading(page, baseline.blocks[0].title);
  await button(page, 'Next').click();
  await saved(page);
  await selectPreference(page, 'Theme', 'Light');
  await until(async () => (await readGuest(page))?.preferences.theme === 'light', 'Guest preference save');
  const original = await readGuest(page);
  await page.reload();
  await heading(page, baseline.blocks[1].title);
  await visible(page.locator('.application[data-nota-theme="light"]'));
  await signIn(page, { ...user, password: testPassword() }, { invalid: true });
  await signIn(page, user);
  await visible(button(panel(page), 'Copy guest progress'));
  assert.deepEqual(await cloudRecords(token), [], 'Guest records require explicit consent');

  let lostAcknowledgement;
  await context.route(supabaseOrigin + appendPath, async route => {
    if (!lostAcknowledgement) {
      const response = await route.fetch({ maxRedirects: 0 });
      if (response.ok()) lostAcknowledgement = route.request().postDataJSON().p_operation_id;
      await response.dispose();
    }
    await route.abort('failed');
  });
  await button(panel(page), 'Copy guest progress').click();
  await until(() => lostAcknowledgement, 'Dropped acknowledgement after a real commit');
  await visible(panel(page).getByRole('status').filter({ hasText: 'Could not sync progress.' }));
  assert.deepEqual(await readGuest(page), original, 'The guest snapshot survives an interrupted import');
  await page.reload();
  await account(page);
  await loggedIn(page, user);
  await context.unroute(supabaseOrigin + appendPath);
  const retry = button(panel(page), 'Retry sync');
  if (await retry.isVisible()) {
    try { await retry.click({ timeout: 750 }); }
    catch (error) { if (error?.name !== 'TimeoutError') throw error; }
  }
  await synced(page);
  const rows = await cloudRecords(token);
  assert.equal(rows.filter(row => row.operation_id === lostAcknowledgement).length, 1, 'Committed replay keeps the original identified operation');
  assert.equal(rows.filter(({ payload }) => payload.kind === 'preferences' && payload.imported).length, 1, 'Import preference operation is durable and idempotent');
  assert.equal(rows.filter(({ payload }) => payload.kind === 'lesson' && payload.imported).length, 1, 'Import copies a single resume point');
  assert.deepEqual(await readGuest(page), original, 'Import leaves the guest record intact');
  await closePreferences(page);
  await open(page, lessonPath(baseline));
  await heading(page, baseline.blocks[1].title);
  console.log('Verified guest restoration, failed sign-in, explicit import, interrupted acknowledgement and replay.');
  return { context, page, original };
}

async function twoDevices(browser, first, user, token) {
  const second = await contextFor(browser);
  const other = await second.newPage();
  await open(other, lessonPath(baseline));
  await signIn(other, user);
  await synced(other);
  await closePreferences(other);
  await open(other, lessonPath(baseline));
  await heading(other, baseline.blocks[1].title);
  await visible(other.locator('.application[data-nota-theme="light"]'));
  await Promise.all([selectPreference(first, 'Theme', 'Dark'), selectPreference(other, 'Note names', 'Solfege')]);
  await until(async () => {
    const rows = await cloudRecords(token);
    const patches = rows.filter(({ payload }) => payload.kind === 'preferences' && !payload.imported).map(({ payload }) => payload.patch);
    return patches.some(patch => patch.theme === 'dark') && patches.some(patch => patch.notation === 'solfege');
  }, 'Concurrent preference edits');
  await Promise.all([
    visible(first.getByRole('combobox', exact('Note names')).filter({ hasText: 'Solfege' })),
    visible(other.getByRole('combobox', exact('Theme')).filter({ hasText: 'Dark' })),
  ]);
  await Promise.all([closePreferences(first), closePreferences(other)]);
  await open(first, lessonPath(distance));
  await button(first, 'Next').click();
  await saved(first);
  await until(async () => (await cloudRecords(token)).some(({ payload }) =>
    payload.kind === 'lesson' && payload.session.lessonId === distance.id && payload.session.index === 1), 'Shared lesson cursor');
  await open(other, lessonPath(distance));
  await heading(other, distance.blocks[1].title);
  await visible(other.locator('.application[data-nota-theme="dark"]'));
  await second.setOffline(true);
  await Promise.all([submitNotes(first, [60]), submitNotes(other, [64])]);
  await other.setViewportSize({ width: 390, height: 844 });
  await account(other);
  await visible(panel(other).getByRole('status').filter({ hasText: 'Sync is paused until you’re back online.' }));
  assert(await other.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    'Offline account status fits a narrow viewport');
  assert.equal(attemptsFor(await cloudRecords(token), distance, 'find-d').some(attempt => attempt.answer[0] === 64), false);
  await second.setOffline(false);
  await synced(other);
  await other.setViewportSize({ width: 1280, height: 900 });
  const branches = await until(async () => {
    const attempts = attemptsFor(await cloudRecords(token), distance, 'find-d');
    return attempts.length === 2 ? attempts : undefined;
  }, 'Divergent submissions from one cursor');
  assert.deepEqual(branches.map(attempt => attempt.answer[0]).sort(), [60, 64]);
  assert(branches.every(attempt => attempt.attempt === 1 && !attempt.correct));
  assert.equal(new Set(branches.map(attempt => attempt.runId)).size, 1);
  assert.equal(new Set(branches.map(attempt => attempt.attemptId)).size, 2);

  await closePreferences(other);
  await open(other, lessonPath(distance));
  await button(other, 'Clear answer').click();
  await submitNotes(other, [62]);
  await until(async () => attemptsFor(await cloudRecords(token), distance, 'find-d').some(attempt =>
    attempt.attempt === 2 && attempt.correct && attempt.answer[0] === 62), 'Successful retry');
  await completeBaseline(first);
  const credit = await until(async () => (await cloudRecords(token)).find(({ payload }) =>
    payload.kind === 'lesson' && payload.session.lessonId === baseline.id && payload.completedAt), 'Cloud completion');
  await open(other, coursePath);
  await visible(other.getByRole('progressbar', exact('Course progress')).and(other.locator('[value="1"]')));
  await button(first, 'Repeat lesson').click();
  await heading(first, baseline.blocks[0].title);
  await until(async () => (await cloudRecords(token)).some(row => row.sequence > credit.sequence &&
    row.payload.kind === 'lesson' && row.payload.session.lessonId === baseline.id &&
    row.payload.session.runId !== credit.payload.session.runId), 'Repeat after first credit');
  await other.reload();
  await visible(other.getByRole('progressbar', exact('Course progress')).and(other.locator('[value="1"]')));
  console.log('Verified two devices, independent preference edits, offline submissions, distinct first attempts, retry and course credit.');
  return second;
}

async function accountSwitch(first, user, otherUser, otherToken) {
  const { context, page, original } = first;
  const tab = await context.newPage();
  await open(tab, '/');
  await account(tab);
  await loggedIn(tab, user);
  await signOut(page);
  await guest(tab);
  await closePreferences(page);
  await open(page, lessonPath(baseline));
  await heading(page, baseline.blocks[1].title);
  assert.deepEqual(await readGuest(page), original, 'Signing out restores the original guest, including its cursor and untouched preferences');

  await signIn(page, otherUser);
  await button(panel(page), 'Continue without copying').click();
  await hidden(button(panel(page), 'Copy guest progress'));
  await synced(page);
  assert.deepEqual(await cloudRecords(otherToken), [], 'Rejected import and the first account send no data to the second account');
  await account(tab);
  await loggedIn(tab, otherUser);
  await closePreferences(page);
  await open(page, lessonPath(baseline));
  await heading(page, baseline.blocks[0].title);
  await visible(page.locator('.application[data-nota-theme="dark"]'));
  await button(page, 'Next').click();
  await saved(page);
  await until(async () => (await cloudRecords(otherToken)).some(({ payload }) =>
    payload.kind === 'lesson' && payload.session.lessonId === baseline.id && payload.session.index === 1), 'Second account’s own progress');
  await signOut(page);
  await guest(tab);
  await tab.close();
  assert.deepEqual(await readGuest(page), original);
  console.log('Verified cross-tab identity changes, sign-out, rejected import and isolated accounts in one browser profile.');
}

async function expireAndChangePassword(first, user, token) {
  const { page } = first;
  await signIn(page, user);
  await hidden(button(panel(page), 'Copy guest progress'));
  const revoked = await request('/auth/v1/logout?scope=global', { method: 'POST', token });
  assert(revoked.ok, 'Local Auth global sign-out failed with HTTP ' + revoked.status);
  // Jump the browser clock past access-token expiry. Auth still decides whether the refresh session is valid.
  await page.clock.setFixedTime(new Date(Date.now() + 48 * 60 * 60 * 1000));
  await page.reload();
  await guest(page, true);
  await page.clock.setFixedTime(new Date());
  await signIn(page, user);
  await button(panel(page), 'Change password').click();
  const current = panel(page).getByLabel('Current password', { exact: true });
  const next = panel(page).getByLabel('New password', { exact: true });
  const replacement = { ...user, password: testPassword() };
  await current.fill(testPassword());
  await next.fill(replacement.password);
  await button(panel(page), 'Save password').click();
  await message(page, 'Check your current password and try again.');
  await current.fill(user.password);
  await next.fill(replacement.password);
  await button(panel(page), 'Save password').click();
  await message(page, 'Password changed.');
  assert(!(await authResponse(user)).ok, 'Local Auth rejects the old password');
  await signOut(page);
  await signIn(page, replacement);
  console.log('Verified session expiration, reauthentication, current-password verification and changed credentials.');
  return tokenFor(replacement);
}

async function accessPolicies(user, token, otherUser, otherToken) {
  const anonymousRead = await request(readPath);
  assert(!anonymousRead.ok, 'Anonymous role cannot read learner operations');
  assert.deepEqual(await cloudRecords(token, '&user_id=eq.' + otherUser.id), []);
  assert.deepEqual(await cloudRecords(otherToken, '&user_id=eq.' + user.id), []);
  assert((await cloudRecords(token)).every(row => row.user_id === user.id));
  const id = randomUUID();
  const payload = { version: 1, kind: 'preferences', patch: { theme: 'light' } };
  assert(!(await append(undefined, id, payload)).ok, 'Anonymous role cannot append operations');
  const direct = await request(operationsPath, {
    method: 'POST', token, body: { user_id: user.id, operation_id: id, payload },
  });
  assert(!direct.ok, 'Authenticated table writes require the intended RPC');
  const initial = await append(token, id, payload);
  assert(initial.ok, 'Authenticated append succeeded');
  const [first, replay] = await Promise.all([append(token, id, payload), append(token, id, payload)]);
  assert(first.ok && replay.ok, 'Exact duplicate replay succeeds');
  const sequence = await initial.json();
  assert.equal(await first.json(), sequence);
  assert.equal(await replay.json(), sequence);
  assert(!(await append(token, id, { ...payload, patch: { theme: 'dark' } })).ok, 'Changing an existing operation is rejected');
  assert(!(await append(token, randomUUID(), { ...payload, version: 0 })).ok, 'Unsupported protocol version is rejected');
  assert.equal((await cloudRecords(token)).filter(row => row.operation_id === id).length, 1);
  assert.deepEqual(await cloudRecords(otherToken, '&operation_id=eq.' + id), []);
  const signup = await request('/auth/v1/signup', { method: 'POST', body: credentials() });
  if (signup.ok) {
    const account = await signup.json();
    if (account.user?.id || account.id) users.add(account.user?.id ?? account.id);
  }
  assert(!signup.ok, 'Public registration is disabled in local Auth');
  console.log('Verified real RLS, RPC privileges, rejected protocol writes, idempotent replay and disabled public signup.');
}

async function rhythmWithAccount({ page, original }, user, token, otherToken) {
  const guestBefore = await readGuest(page);
  const [learnerBefore, otherBefore] = await Promise.all([cloudRecords(token), cloudRecords(otherToken)]);
  assert.deepEqual(guestBefore, original);
  await testAuthenticatedRhythm(page, appOrigin, async () => {
    await account(page);
    await loggedIn(page, user);
    await synced(page);
    await closePreferences(page);
  });
  await account(page);
  await loggedIn(page, user);
  await synced(page);
  await closePreferences(page);
  assert.deepEqual(await readGuest(page), guestBefore, 'Rhythm leaves the guest learner snapshot intact');
  assert.deepEqual(await cloudRecords(token), learnerBefore, 'Rhythm makes no account learner writes');
  assert.deepEqual(await cloudRecords(otherToken), otherBefore, 'Rhythm leaves the other learner’s records intact');
  console.log('Verified authenticated Rhythm scheduling, timing results, navigation, responsive accessibility and learner isolation.');
}

function safeError(error) {
  let message = error instanceof Error ? error.stack ?? error.message : String(error);
  for (const secret of sensitive) message = message.replaceAll(secret, '[redacted]');
  return message;
}

let browser;
try {
  browser = await chromium.launch({ executablePath: browserPath });
  const [user, otherUser] = [await provision(), await provision()];
  const [token, otherToken] = [await tokenFor(user), await tokenFor(otherUser)];
  const first = await guestAndImport(browser, user, token);
  const second = await twoDevices(browser, first.page, user, token);
  await second.close();
  await rhythmWithAccount(first, user, token, otherToken);
  await accountSwitch(first, user, otherUser, otherToken);
  const updatedToken = await expireAndChangePassword(first, user, token);
  await first.context.close();
  await accessPolicies(user, updatedToken, otherUser, otherToken);
} catch (error) {
  console.error(safeError(error));
  process.exitCode = 1;
} finally {
  try { await browser?.close(); } catch (error) {
    console.error(safeError(error));
    process.exitCode = 1;
  }
  for (const id of users) {
    try {
      const response = await request('/auth/v1/admin/users/' + id, { method: 'DELETE', key: serviceKey });
      assert(response.ok, 'Local test user cleanup failed with HTTP ' + response.status);
    } catch (error) {
      console.error(safeError(error));
      process.exitCode = 1;
    }
  }
}
