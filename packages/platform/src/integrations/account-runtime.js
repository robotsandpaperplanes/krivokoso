// Deferred Supabase integration. Never imported by the learner application.
import { LearnerStorage } from './learner-storage.js';
import { applyLearnerChanges } from './learner-merge.js';

export const learnerStorage = new LearnerStorage(undefined, {
  onChange: keys => window.dispatchEvent(new CustomEvent('nota-learner-storage', { detail: { keys } })),
  onPending: durable => window.dispatchEvent(new CustomEvent('nota-learner-pending', { detail: { durable } })),
});
let createClient;

const expiredFlag = 'nota-account-expired';
const connectionLimit = 8000;
const pollInterval = 18000;
let client;
let publicKey;
let project;
let providerStorageKey;
let session;
let initialized = false;
let changingIdentity = false;
let intentionalSignOut = false;
let expiryTimer;
let retryTimer;
let inFlight;
let retryDelay = 1000;
let cacheIssue = false;
let syncRequested = false;
let accountStatus = 'unavailable';

function sessionFlag(key, value) {
  try {
    if (value === undefined) return sessionStorage.getItem(key);
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, value);
  } catch { /* The account can still be used with in-memory browser state. */ }
}

export function getAccountState() {
  return {
    configured: Boolean(client),
    email: session?.user.email ?? null,
    status: accountStatus,
    pending: learnerStorage.pending.length > 0,
    guestImport: Boolean(session && learnerStorage.guestImportAvailable),
  };
}

function accountEvent(status = accountStatus) {
  accountStatus = status;
  window.dispatchEvent(new CustomEvent('nota-account', { detail: getAccountState() }));
}

function accountError(code) {
  return Object.assign(new Error(code), { code });
}

function providerError(error) {
  const code = error?.code;
  if (['invalid_credentials', 'weak_password', 'same_password', 'reauthentication_needed', 'session_expired'].includes(code)) {
    return accountError(code);
  }
  if (['invalid_current_password', 'current_password_mismatch', 'current_password_required', 'user_banned', 'email_not_confirmed'].includes(code)) return accountError('invalid_credentials');
  if (error?.status === 429) return accountError('rate_limit');
  if (error?.status === 401 || code === 'session_not_found' || error?.name === 'AuthSessionMissingError') {
    return accountError('session_expired');
  }
  if (isConnectionError(error)) return accountError('network');
  return accountError('unknown');
}

function isConnectionError(error) {
  return navigator.onLine === false || error instanceof TypeError || error?.name === 'AuthRetryableFetchError'
    || error?.name === 'AbortError' || error?.name === 'TimeoutError' || error?.status === 0;
}

function timeLimit(promise, delay) {
  let timer;
  return Promise.race([promise, new Promise(resolve => { timer = setTimeout(resolve, delay); })])
    .finally(() => clearTimeout(timer));
}

function switchIdentity(expired = false) {
  if (changingIdentity) return;
  changingIdentity = true;
  clearTimeout(expiryTimer);
  clearTimeout(retryTimer);
  sessionFlag(expiredFlag, expired ? '1' : null);
  session = null;
  learnerStorage.activate(null, null);
  // Current lesson controllers and the browser back/forward cache can contain account data.
  document.body.hidden = true;
  window.location.reload();
}

function usableSession(candidate) {
  return candidate?.user?.id && candidate.expires_at * 1000 > Date.now() ? candidate : null;
}

function takeSession(candidate) {
  const usable = usableSession(candidate);
  if (!usable) return;
  session = usable;
  clearTimeout(expiryTimer);
  expiryTimer = setTimeout(async () => {
    const current = session;
    if (!current || changingIdentity) return;
    try {
      const result = await timeLimit(client.auth.getSession(), 2800);
      if (changingIdentity || current !== session) return;
      const renewed = usableSession(result?.data?.session);
      if (renewed?.user.id === current.user.id) takeSession(renewed);
      else switchIdentity(true);
    } catch { if (!changingIdentity && current === session) switchIdentity(true); }
  }, Math.min(2147483647, Math.max(50, usable.expires_at * 1000 - Date.now() + 50)));
}

function accountFetch(input, init = {}) {
  const timeout = AbortSignal.timeout(connectionLimit);
  const signal = init.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
  return fetch(input, { ...init, signal });
}

export async function initializeAccount({ url, key } = {}) {
  if (!url || !key || initialized) return;
  try {
    createClient = (await timeLimit(import('@supabase/supabase-js'), 2800))?.createClient;
    if (!createClient) return;
    project = new URL(url).origin;
    publicKey = key;
    providerStorageKey = 'nota-supabase-session-v1:' + encodeURIComponent(project);
    let hadSavedSession = false;
    try { hadSavedSession = localStorage.getItem(providerStorageKey) !== null; } catch { /* Storage can be blocked. */ }
    client = createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: providerStorageKey },
      global: { fetch: accountFetch },
    });
    client.auth.onAuthStateChange((event, candidate) => {
      // Defer work that calls the SDK until after its auth callback has returned.
      setTimeout(() => {
        if (!initialized || changingIdentity || intentionalSignOut) return;
        const next = usableSession(candidate);
        if (next?.user.id !== session?.user.id) {
          if (next || session) switchIdentity(Boolean(session && !next && Date.now() >= session.expires_at * 1000));
          return;
        }
        if (next) takeSession(next);
      }, 0);
    });
    const restore = client.auth.getSession();
    const result = await timeLimit(restore, 2600);
    takeSession(result?.data?.session);
    initialized = true;
    if (!result) {
      void restore.then(late => {
        if (!session && !changingIdentity && usableSession(late?.data?.session)) switchIdentity();
      }, () => {});
    }
    const expired = sessionFlag(expiredFlag);
    if (!session) {
      accountEvent(expired || hadSavedSession || result?.error ? 'expired' : 'guest');
    } else {
      sessionFlag(expiredFlag, null);
      learnerStorage.activate(project, session.user.id);
      accountEvent('connecting');
      await timeLimit(retryAccountSync(), 1000);
    }
    window.addEventListener('storage', event => {
      learnerStorage.handleStorageEvent(event.key);
      if (event.key !== providerStorageKey || changingIdentity || intentionalSignOut) return;
      if (event.newValue === null && session) {
        switchIdentity(Date.now() >= session.expires_at * 1000);
        return;
      }
      void client.auth.getSession().then(result => {
        if (changingIdentity || intentionalSignOut) return;
        const restored = usableSession(result.data?.session);
        if (restored && restored.user.id !== session?.user.id) switchIdentity();
      }, () => {});
    });
    window.addEventListener('nota-learner-pending', event => {
      if (event.detail.durable === false) cacheIssue = true;
      if (session) {
        accountEvent();
        scheduleSync(350);
      }
    });
    window.addEventListener('online', () => scheduleSync(0));
    window.addEventListener('pagehide', event => {
      if (event.persisted && session) document.body.hidden = true;
    });
    window.addEventListener('pageshow', event => {
      // A frozen account page must re-evaluate the provider session before showing private data.
      if (event.persisted && session) switchIdentity();
    });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) scheduleSync(0); });
    window.addEventListener('focus', () => scheduleSync(0));
    window.addEventListener('offline', () => { if (session && !changingIdentity) accountEvent('offline'); });
  } catch {
    accountEvent(client ? 'attention' : 'unavailable');
  }
}

function scheduleSync(delay) {
  if (!session || changingIdentity || intentionalSignOut) return;
  clearTimeout(retryTimer);
  retryTimer = setTimeout(() => { void retryAccountSync(); }, delay);
}

async function accountRPC(name, args, current) {
  // Pin this request to the SDK session whose cache supplied the changes, even if another tab changes users.
  const response = await client.rpc(name, args).setHeader('Authorization', 'Bearer ' + current.access_token);
  if (response.error) throw Object.assign(new Error('Learner state request failed'), {
    code: response.error.code,
    status: response.status,
  });
  return response.data;
}

function checkedSnapshot(value) {
  if (!Number.isSafeInteger(value?.revision) || value.revision < 0
      || value.document?.version !== 1 || !value.document?.records || Array.isArray(value.document.records)) {
    throw accountError('unknown');
  }
  return value;
}

async function syncLearner(current) {
  if (changingIdentity || intentionalSignOut || session?.user.id !== current.user.id) return;
  const stillActive = () => !changingIdentity && !intentionalSignOut && session?.user.id === current.user.id;
  const emptySnapshot = learnerStorage.snapshot.revision === 0;
  if (learnerStorage.pending.length || emptySnapshot) accountEvent('syncing');
  let delay = pollInterval;
  try {
    if (!usableSession(current)) throw accountError('session_expired');
    for (let attempt = 0; attempt < 4; attempt++) {
      const remote = checkedSnapshot(await accountRPC('get_nota_learner_state', {}, current));
      if (!stillActive()) return;
      const entries = learnerStorage.pending;
      const expected = applyLearnerChanges(remote.document, entries.flatMap(entry => entry.operations));
      let saved = remote;
      if (expected !== remote.document) {
        const updated = await accountRPC('save_nota_learner_state', {
          expected_revision: remote.revision,
          next_document: expected,
        }, current);
        if (!stillActive()) return;
        if (!updated) continue;
        saved = checkedSnapshot(updated);
      }
      const cached = learnerStorage.acknowledge(saved, entries);
      cacheIssue = !cached || (cacheIssue && learnerStorage.pending.length > 0);
      accountEvent(cacheIssue ? 'attention' : learnerStorage.pending.length ? 'syncing' : 'saved');
      retryDelay = 1000;
      delay = learnerStorage.pending.length ? 0 : pollInterval;
      return;
    }
    accountEvent('syncing');
    delay = 700;
  } catch (error) {
    if (!stillActive()) return;
    if (error.code === 'session_expired' || error.code === 'PGRST301' || error.status === 401) {
      if (!usableSession(session)) {
        switchIdentity(true);
        return;
      }
      // A newer refresh event may already have replaced this request's access token.
      if (session.access_token !== current.access_token) {
        delay = 0;
        return;
      }
      try {
        const renewed = usableSession((await client.auth.refreshSession()).data?.session);
        if (!stillActive()) return;
        if (renewed?.user.id === current.user.id) {
          takeSession(renewed);
          delay = 0;
          return;
        }
      } catch { /* Fall through to the signed-out scope. */ }
      if (stillActive()) switchIdentity(true);
      return;
    }
    const offline = isConnectionError(error) || error.status >= 500;
    accountEvent(offline && !cacheIssue ? 'offline' : 'attention');
    delay = retryDelay;
    retryDelay = Math.min(60000, retryDelay * 2);
  } finally {
    if (stillActive()) scheduleSync(delay);
  }
}

export function retryAccountSync() {
  clearTimeout(retryTimer);
  if (!session || changingIdentity || intentionalSignOut) return Promise.resolve();
  if (inFlight) {
    syncRequested = true;
    return inFlight;
  }
  const current = session;
  const lockName = learnerStorage.scope + 'sync';
  inFlight = (navigator.locks?.request
    ? navigator.locks.request(lockName, () => syncLearner(current))
    : syncLearner(current)).finally(() => {
    inFlight = null;
    if (syncRequested) {
      syncRequested = false;
      scheduleSync(150);
    }
  });
  return inFlight;
}

function withAccountSessionLock(action) {
  // All tabs use the same SDK session slot for a project.
  return navigator.locks?.request
    ? navigator.locks.request(providerStorageKey + ':account-action', action)
    : action();
}

export async function signIn(email, password) {
  if (!client) throw accountError('not_configured');
  return withAccountSessionLock(async () => {
    if (changingIdentity) return;
    const { data, error } = await client.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw providerError(error);
    if (!usableSession(data.session)) throw accountError('session_expired');
    switchIdentity();
  });
}

export async function signOut() {
  if (!client || !session) throw accountError('session_expired');
  const { id } = session.user;
  return withAccountSessionLock(async () => {
    if (changingIdentity) return;
    intentionalSignOut = true;
    let error;
    try {
      const restored = await client.auth.getSession();
      if (!restored.error && restored.data.session?.user.id !== id) {
        switchIdentity();
        return;
      }
      error = restored.error ?? (await client.auth.signOut({ scope: 'local' })).error;
    } catch (failure) {
      error = failure;
    }
    if (error) {
      if (!isConnectionError(error)) {
        intentionalSignOut = false;
        scheduleSync(0);
        throw providerError(error);
      }
      // Supabase leaves its saved session intact when the logout request cannot reach the server.
      try { localStorage.removeItem(providerStorageKey); } catch { /* The SDK session may already be in memory only. */ }
    }
    switchIdentity();
  });
}

export async function changePassword(current, password) {
  if (!client || !session) throw accountError('session_expired');
  const { email, id } = session.user;
  return withAccountSessionLock(async () => {
    if (changingIdentity) throw accountError('session_expired');
    const restored = await client.auth.getSession();
    if (restored.error) throw providerError(restored.error);
    if (restored.data.session?.user.id !== id) throw accountError('session_expired');
    const verification = await client.auth.signInWithPassword({ email, password: current });
    if (verification.error) throw providerError(verification.error);
    const recent = usableSession(verification.data.session);
    if (!recent || recent.user.id !== id || changingIdentity || intentionalSignOut) throw accountError('session_expired');
    takeSession(recent);
    // Keep the password update tied to the reauthenticated session.
    const passwordClient = createClient(project, publicKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: providerStorageKey + ':password' },
      global: { fetch: accountFetch },
    });
    const result = await passwordClient.auth.setSession({ access_token: recent.access_token, refresh_token: recent.refresh_token });
    if (result.error) throw providerError(result.error);
    if (changingIdentity || intentionalSignOut || result.data.session?.user.id !== id) throw accountError('session_expired');
    const { error } = await passwordClient.auth.updateUser({ password, current_password: current });
    if (error) throw providerError(error);
  });
}

export async function resolveGuestImport(shouldImport) {
  if (!session || changingIdentity || intentionalSignOut) throw accountError('session_expired');
  const saved = learnerStorage.recordGuestImport(Boolean(shouldImport));
  if (!saved) cacheIssue = true;
  accountEvent(saved ? accountStatus : 'attention');
  await timeLimit(retryAccountSync(), 1200);
}
