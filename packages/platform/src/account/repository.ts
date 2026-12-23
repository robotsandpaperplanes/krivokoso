import { lessonVersionKey } from '@nota/core/content';
import type { LessonDefinition, LessonState } from '@nota/core/contracts';
import { LearnerStorageError, type LearnerRepository, type Preferences } from '../learner.ts';
import {
  applyLearningOperation, emptyEvidence, guestImportOperations, learnerProjection,
  type AccountEvidence, type CloudOperation, type LearningOperation, type PendingOperation,
} from './contract.ts';

export interface AccountTransport {
  pull(sequence: number, signal: AbortSignal): Promise<CloudOperation[]>;
  append(operation: PendingOperation, signal: AbortSignal): Promise<void>;
}

type Cache = {
  version: 1;
  catalog: string;
  sequence: number;
  confirmed: AccountEvidence;
  pending: PendingOperation[];
  importDecided: boolean;
  rejected?: number;
};

export interface AccountSyncStatus {
  sync: 'syncing' | 'synced' | 'offline' | 'error';
  pending: boolean;
  importDecided: boolean;
}

export interface AccountLearnerRepository extends LearnerRepository {
  getStatus(): AccountSyncStatus;
  subscribe(listener: () => void): () => void;
  subscribeDocument(listener: () => void): () => void;
  chooseImport(importGuest: boolean, guest: LearnerRepository): Promise<void>;
  retry(): void;
}

const storeName = 'accounts';
const pollDelay = 12_000;
const maxRetryDelay = 30_000;

function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('nota-account-sync-v1', 1);
    let blocked = false;
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onsuccess = () => blocked ? request.result.close() : resolve(request.result);
    request.onerror = () => reject(new LearnerStorageError('Could not open account storage.', request.error));
    request.onblocked = () => {
      blocked = true;
      reject(new LearnerStorageError('Close other Nota windows before opening account storage.'));
    };
  });
}

export async function openAccountLearnerRepository(project: string, userId: string,
  definitions: readonly LessonDefinition[], transport: AccountTransport): Promise<AccountLearnerRepository> {
  const database = await openDatabase();
  const key = [project, userId];
  const lessons = new Map(definitions.map(lesson => [lessonVersionKey(lesson), lesson]));
  const catalog = JSON.stringify([...lessons.keys()].sort());
  const listeners = new Set<() => void>();
  const documentListeners = new Set<() => void>();
  const channel = new BroadcastChannel('nota-account-sync-v1:' + JSON.stringify(key));
  const lifetime = new AbortController();
  let status: AccountSyncStatus = { sync: 'syncing', pending: false, importDecided: false };
  let timer: ReturnType<typeof setTimeout>;
  let running = false;
  let wakeRequested = false;
  let retryDelay = 1000;

  function announce(sync: AccountSyncStatus['sync'], cache?: Cache) {
    if (lifetime.signal.aborted) return;
    const next: AccountSyncStatus = {
      sync, pending: cache ? cache.pending.length > 0 : status.pending,
      importDecided: cache?.importDecided ?? status.importDecided,
    };
    if (next.sync === status.sync && next.pending === status.pending && next.importDecided === status.importDecided) return;
    status = next;
    listeners.forEach(listener => listener());
  }

  function transact<T>(mode: IDBTransactionMode, update: (cache: Cache) => T): Promise<T> {
    return new Promise((resolve, reject) => {
      if (lifetime.signal.aborted) {
        reject(new LearnerStorageError('Account storage is closed.', new DOMException('Storage closed', 'InvalidStateError')));
        return;
      }
      const transaction = database.transaction(storeName, mode);
      const store = transaction.objectStore(storeName);
      const request = store.get(key);
      let result: T;
      let error: unknown;
      request.onsuccess = () => {
        try {
          const cache: Cache = request.result ?? {
            version: 1, catalog, sequence: 0, confirmed: emptyEvidence(), pending: [], importDecided: false,
          };
          if (cache.version !== 1) throw new LearnerStorageError('Unsupported account storage.');
          if (cache.catalog !== catalog) {
            // Revalidate downloaded evidence when the authored catalog changes.
            cache.catalog = catalog;
            cache.sequence = 0;
            cache.confirmed = emptyEvidence();
            cache.rejected = 0;
          }
          result = update(cache);
          if (mode === 'readwrite') store.put(cache, key);
        } catch (reason) {
          error = reason;
          transaction.abort();
        }
      };
      transaction.oncomplete = () => resolve(result);
      transaction.onabort = () => reject(error ?? new LearnerStorageError('Account transaction interrupted.', transaction.error));
    });
  }

  function projected(cache: Cache) {
    if (!cache.pending.length) return cache.confirmed;
    const evidence = structuredClone(cache.confirmed);
    for (const { payload } of cache.pending) applyLearningOperation(evidence, payload, lessons);
    return evidence;
  }

  function enqueue(cache: Cache, operations: LearningOperation[]) {
    const evidence = cache.pending.length ? projected(cache) : structuredClone(cache.confirmed);
    for (const payload of operations) {
      applyLearningOperation(evidence, payload, lessons);
      cache.pending.push({ id: crypto.randomUUID(), payload });
    }
    return evidence;
  }

  async function write<T>(update: (cache: Cache) => T) {
    const { result, cache } = await transact('readwrite', cache => ({ result: update(cache), cache }));
    if (!lifetime.signal.aborted) {
      announce(navigator.onLine ? 'syncing' : 'offline', cache);
      documentListeners.forEach(listener => listener());
      channel.postMessage(null);
      schedule(0);
    }
    return result;
  }

  async function pull() {
    const sequence = await transact('readonly', cache => cache.sequence);
    const page = await transport.pull(sequence, lifetime.signal);
    if (!page.length) return false;
    const cache = await transact('readwrite', cache => {
      const confirmed = cache.confirmed;
      const acknowledged = new Set<string>();
      for (const operation of page) {
        if (operation.sequence <= cache.sequence) continue;
        try { applyLearningOperation(confirmed, operation.payload, lessons); }
        catch {
          // A malformed operation must not hold later valid changes behind its cursor.
          cache.rejected = (cache.rejected ?? 0) + 1;
        }
        cache.sequence = operation.sequence;
        acknowledged.add(operation.id);
      }
      cache.pending = cache.pending.filter(operation => !acknowledged.has(operation.id));
      return cache;
    });
    announce('syncing', cache);
    if (!lifetime.signal.aborted) {
      documentListeners.forEach(listener => listener());
      channel.postMessage(null);
    }
    return true;
  }

  // Read before pushing so concurrent devices converge on the same operation order.
  async function synchronize() {
    let nextDelay = pollDelay;
    try {
      if (navigator.onLine === false) { announce('offline'); return; }
      for (;;) {
        if (await pull()) continue;
        const cache = await transact('readonly', item => item);
        const first = cache.pending[0];
        if (!first) {
          retryDelay = 1000;
          announce(cache.rejected ? 'error' : 'synced', cache);
          return;
        }
        announce('syncing', cache);
        await transport.append(first, lifetime.signal);
        // Only a successful pull can retire a journal entry. A lost acknowledgement is replayed by ID.
      }
    } catch {
      announce(navigator.onLine ? 'error' : 'offline');
      nextDelay = retryDelay;
      retryDelay = Math.min(maxRetryDelay, retryDelay * 2);
    } finally {
      running = false;
      const delay = wakeRequested ? 0 : nextDelay;
      wakeRequested = false;
      schedule(delay);
    }
  }

  function schedule(delay: number) {
    if (lifetime.signal.aborted) return;
    if (running) { wakeRequested = true; return; }
    clearTimeout(timer);
    timer = setTimeout(() => {
      running = true;
      void synchronize();
    }, delay);
  }

  function wake() { schedule(0); }
  function offline() { announce('offline'); }
  function visibility() { if (!document.hidden) wake(); }
  function dispose() {
    if (lifetime.signal.aborted) return;
    lifetime.abort();
    clearTimeout(timer);
    channel.close();
    database.close();
    window.removeEventListener('focus', wake);
    window.removeEventListener('online', wake);
    window.removeEventListener('offline', offline);
    document.removeEventListener('visibilitychange', visibility);
    listeners.clear();
    documentListeners.clear();
  }

  try {
    const cache = await transact('readonly', item => item);
    announce(navigator.onLine ? 'syncing' : 'offline', cache);
  } catch (error) {
    dispose();
    throw error;
  }

  database.onversionchange = dispose;
  window.addEventListener('focus', wake);
  window.addEventListener('online', wake);
  window.addEventListener('offline', offline);
  document.addEventListener('visibilitychange', visibility);
  channel.onmessage = () => {
    void transact('readonly', cache => cache).then(cache => {
      announce(status.sync, cache);
      documentListeners.forEach(listener => listener());
      wake();
    }, () => announce('error'));
  };
  wake();

  return {
    read: () => transact('readonly', cache => learnerProjection(projected(cache))),
    savePreferences: (patch: Partial<Preferences>) => write(cache => {
      enqueue(cache, [{ version: 1, kind: 'preferences', patch }]);
    }),
    saveLesson: (session: LessonState, _expectedRevision: number, completedAt?: string) => write(cache => {
      // Account snapshots are independently valid branches. Serializing their new
      // submission IDs preserves both histories even when their cursors diverge.
      const evidence = enqueue(cache, [{ version: 1, kind: 'lesson', session, completedAt }]);
      const key = lessonVersionKey({ id: session.lessonId, contentVersion: session.contentVersion });
      return evidence.revisions[key];
    }),
    async chooseImport(importGuest, guest) {
      const operations = importGuest ? guestImportOperations(await guest.read()) : [];
      await write(cache => {
        if (cache.importDecided) return;
        enqueue(cache, operations);
        cache.importDecided = true;
      });
    },
    subscribe(listener) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    subscribeDocument(listener) { documentListeners.add(listener); return () => { documentListeners.delete(listener); }; },
    getStatus: () => status,
    retry: wake,
    dispose,
  };
}
