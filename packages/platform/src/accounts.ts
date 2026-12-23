import { createClient, navigatorLock, type AuthError, type Session } from '@supabase/supabase-js';
import type { AccountTransport } from './account/repository.ts';
import type { CloudOperation } from './account/contract.ts';

export { openAccountLearnerRepository, type AccountLearnerRepository } from './account/repository.ts';

export interface AccountConfiguration { url: string; key: string }
export interface AuthState {
  phase: 'guest' | 'signed-in' | 'expired' | 'loading' | 'unavailable';
  email?: string;
  userId?: string;
}

function safeError(error: AuthError) {
  switch (error.code) {
    case 'invalid_credentials':
    case 'weak_password':
    case 'same_password':
      return new Error(error.code);
    case 'current_password_mismatch':
    case 'invalid_current_password':
    case 'email_not_confirmed':
      return new Error('invalid_credentials');
    case 'session_expired':
    case 'session_not_found':
      return new Error('session_expired');
  }
  if (error.status === 429) return new Error('rate_limit');
  if (error.status === 401 || error.name === 'AuthSessionMissingError') return new Error('session_expired');
  if (error.status === 0 || error.name === 'AuthRetryableFetchError') return new Error('network');
  return new Error('unknown');
}

function request(input: RequestInfo | URL, init: RequestInit = {}) {
  const timeout = AbortSignal.timeout(8000);
  return fetch(input, { ...init, signal: init.signal ? AbortSignal.any([init.signal, timeout]) : timeout });
}

export function createAccountAuth({ url, key }: AccountConfiguration) {
  const storageKey = 'nota-supabase-session-v2:' + encodeURIComponent(url);
  const markKey = storageKey + ':expired';
  const client = createClient(url, key, {
    auth: { storageKey, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, lock: navigatorLock },
    global: { fetch: request },
  });
  const listeners = new Set<() => void>();
  let snapshot: AuthState = { phase: 'loading' };
  let session: Session | null = null;
  let expiry: ReturnType<typeof setTimeout>;
  let disposed = false;

  function stored() {
    try { return localStorage.getItem(storageKey); }
    catch { return undefined; }
  }

  function expiryMark(value?: boolean) {
    try {
      if (value === undefined) return sessionStorage.getItem(markKey) === '1';
      if (value) sessionStorage.setItem(markKey, '1');
      else sessionStorage.removeItem(markKey);
    } catch { /* Ephemeral storage can be disabled. */ }
    return false;
  }

  const hadStoredSession = Boolean(stored());

  function publish(next: AuthState) {
    if (disposed || (next.phase === snapshot.phase && next.userId === snapshot.userId && next.email === snapshot.email)) return;
    snapshot = next;
    listeners.forEach(listener => listener());
  }

  function expire() {
    session = null;
    clearTimeout(expiry);
    expiryMark(true);
    publish({ phase: 'expired' });
  }

  function setSession(next: Session | null, expired = false) {
    if (disposed) return;
    clearTimeout(expiry);
    if (next && (next.expires_at ?? 0) * 1000 <= Date.now()) {
      expire();
      return;
    }
    if (!next && expired) {
      expire();
      return;
    }
    session = next;
    expiryMark(false);
    if (!next) {
      publish({ phase: 'guest' });
      return;
    }
    publish({ phase: 'signed-in', userId: next.user.id, email: next.user.email });
    expiry = setTimeout(expire, Math.min(2_147_483_647, Math.max(0, next.expires_at! * 1000 - Date.now())));
  }

  function isCurrent(next: Session | null) {
    const saved = stored();
    if (saved === undefined) return true;
    if (saved === null) return next === null;
    if (!next) return false;
    try { return JSON.parse(saved)?.access_token === next.access_token; }
    catch { return false; }
  }

  const { data: { subscription } } = client.auth.onAuthStateChange((event, next) => {
    // The listener must stay synchronous and must not call another SDK method.
    if (!isCurrent(next)) return;
    const expired = !next && (snapshot.phase === 'expired' ||
      (snapshot.phase === 'loading' && hadStoredSession) ||
      (event === 'INITIAL_SESSION' && expiryMark()) ||
      Boolean(session && (session.expires_at ?? 0) * 1000 <= Date.now()));
    setSession(next, expired);
  });

  function storageChanged(event: StorageEvent) {
    if (event.key !== storageKey) return;
    if (stored() === null) {
      setSession(null, snapshot.phase === 'expired' || Boolean(session && (session.expires_at ?? 0) * 1000 <= Date.now()));
      return;
    }
    // Hide the outgoing scope before asynchronous SDK restoration on another tab.
    if (session && !isCurrent(session)) {
      let sameUser = false;
      try { sameUser = JSON.parse(stored() ?? 'null')?.user?.id === session.user.id; } catch { /* Malformed SDK storage. */ }
      if (!sameUser) {
        session = null;
        clearTimeout(expiry);
        publish({ phase: 'loading' });
      }
    }
    void client.auth.getSession().then(({ data, error }) => {
      if (isCurrent(data.session)) setSession(data.session, Boolean(error));
    }, () => { if (!session) publish({ phase: 'unavailable' }); });
  }

  function restoreVisible() {
    if (session && (session.expires_at ?? 0) * 1000 <= Date.now()) expire();
  }

  function pageHidden(event: PageTransitionEvent) {
    if (event.persisted && session) document.body.hidden = true;
  }

  function pageRestored(event: PageTransitionEvent) {
    if (event.persisted && document.body.hidden) window.location.reload();
  }

  window.addEventListener('storage', storageChanged);
  window.addEventListener('pagehide', pageHidden);
  window.addEventListener('pageshow', pageRestored);
  document.addEventListener('visibilitychange', restoreVisible);
  void client.auth.getSession().then(({ data, error }) => {
    if (snapshot.phase !== 'loading') return;
    if (isCurrent(data.session)) setSession(data.session, Boolean(error) || hadStoredSession || expiryMark());
    else if (!data.session) expire();
  }, () => publish({ phase: 'unavailable' }));

  async function mutate<T>(action: () => Promise<T>) {
    if (disposed) throw new Error('unknown');
    return navigatorLock('nota-account-actions:' + storageKey, 10_000, action);
  }

  async function requireUser(userId: string) {
    if (session?.user.id !== userId) throw new Error('session_expired');
    const { data, error } = await client.auth.getSession();
    if (error) throw safeError(error);
    if (data.session?.user.id !== userId || !isCurrent(data.session)) throw new Error('session_expired');
    return data.session;
  }

  async function authorized(userId: string, path: string, signal: AbortSignal, body?: unknown) {
    const captured = session;
    if (!captured || captured.user.id !== userId || !isCurrent(captured) ||
      (captured.expires_at ?? 0) * 1000 <= Date.now()) throw new Error('session_expired');
    const response = await request(url + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { apikey: key, Authorization: 'Bearer ' + captured.access_token, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body), signal, redirect: 'error',
    });
    if (response.status === 401 && captured === session && isCurrent(captured)) {
      const refreshed = await client.auth.refreshSession();
      if (captured === session && !refreshed.data.session && refreshed.error?.name !== 'AuthRetryableFetchError') expire();
    }
    if (!response.ok) throw new Error('Learner synchronization failed');
    return response;
  }

  return {
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    getSnapshot: () => snapshot,
    async signIn(email: string, password: string) {
      await mutate(async () => {
        const { data: current } = await client.auth.getSession();
        if (current.session && isCurrent(current.session)) throw new Error('unknown');
        const { data, error } = await client.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw safeError(error);
        if (!data.session || !isCurrent(data.session)) throw new Error('unknown');
        setSession(data.session);
      });
    },
    async signOut(userId: string) {
      await mutate(async () => {
        await requireUser(userId);
        const { error } = await client.auth.signOut({ scope: 'local' });
        if (!error) { setSession(null); return; }
        if (safeError(error).message !== 'network') throw safeError(error);
        // A failed remote revocation still permits clearing this browser's session.
        // The SDK's storage lock serializes this fallback with its token refreshes.
        await navigatorLock('lock:' + storageKey, 10_000, async () => {
          const saved = stored();
          if (saved && JSON.parse(saved)?.user?.id !== userId) throw new Error('session_expired');
          try { localStorage.removeItem(storageKey); } catch { throw new Error('network'); }
          setSession(null);
        });
      });
    },
    async changePassword(userId: string, current: string, next: string) {
      await mutate(async () => {
        const existing = await requireUser(userId);
        if (!existing.user.email) throw new Error('unknown');
        const reauthenticated = await client.auth.signInWithPassword({ email: existing.user.email, password: current });
        if (reauthenticated.error) throw safeError(reauthenticated.error);
        if (reauthenticated.data.user?.id !== userId || !isCurrent(reauthenticated.data.session)) {
          throw new Error('session_expired');
        }
        const { error } = await client.auth.updateUser({ current_password: current, password: next });
        if (error) throw safeError(error);
      });
    },
    transport(userId: string): AccountTransport {
      return {
        async pull(sequence, signal) {
          const response = await authorized(userId,
            '/rest/v1/nota_learning_operations?select=sequence,operation_id,payload&order=sequence.asc&limit=20&sequence=gt.' + sequence,
            signal);
          const rows: { sequence: number; operation_id: string; payload: CloudOperation['payload'] }[] = await response.json();
          return rows.map(row => {
            if (!Number.isSafeInteger(row.sequence) || row.sequence <= sequence || typeof row.operation_id !== 'string') {
              throw new Error('Invalid learner operation sequence');
            }
            return { sequence: row.sequence, id: row.operation_id, payload: row.payload };
          });
        },
        async append(operation, signal) {
          await authorized(userId, '/rest/v1/rpc/nota_append_learning_operation', signal,
            { p_operation_id: operation.id, p_payload: operation.payload });
        },
      };
    },
    dispose() {
      disposed = true;
      session = null;
      clearTimeout(expiry);
      subscription.unsubscribe();
      client.auth.dispose();
      window.removeEventListener('storage', storageChanged);
      window.removeEventListener('pagehide', pageHidden);
      window.removeEventListener('pageshow', pageRestored);
      document.removeEventListener('visibilitychange', restoreVisible);
      listeners.clear();
    },
  };
}

export type AccountAuth = ReturnType<typeof createAccountAuth>;
