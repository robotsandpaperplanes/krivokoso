import { applyLearnerChanges, emptyLearnerDocument, learnerEqual } from './learner-merge.js';

export const LEARNER_PREFERENCE_KEY = 'nota-kit-preferences-v1';
export const LEARNER_LEGACY_KEY = 'nota-progress-v1';
const learnerExpansionPrefix = 'nota-experimental-courses-v1:';
export const LEARNER_EXPANSION_RESUME_KEY = 'nota-expansion-resume-v1';
const learnerAccountPrefix = 'nota-account-data-v1:';

const learnerDefaults = Object.freeze({
  language: 'en', notation: 'letters', instrument: 'piano', muted: false, labels: true,
  volume: 65, tone: 60, feedback: true, bpm: 80,
});

function learnerParse(raw) {
  try { return JSON.parse(raw); } catch { return null; }
}

function learnerRecordKey(key) {
  if (key === LEARNER_PREFERENCE_KEY) return 'preferences';
  if (key === LEARNER_LEGACY_KEY) return 'legacy';
  if (key === LEARNER_EXPANSION_RESUME_KEY) return 'expansion-resume';
  const id = typeof key === 'string' && key.startsWith(learnerExpansionPrefix) && key.slice(learnerExpansionPrefix.length);
  return id && /^exp-[a-z0-9-]{1,92}$/.test(id) ? 'expansion:' + id : null;
}

function learnerStorageKey(key) {
  if (key === 'preferences') return LEARNER_PREFERENCE_KEY;
  if (key === 'legacy') return LEARNER_LEGACY_KEY;
  if (key === 'expansion-resume') return LEARNER_EXPANSION_RESUME_KEY;
  return learnerExpansionPrefix + key.slice('expansion:'.length);
}

export function normalizeLearnerPreferences(value, legacyInstrument) {
  const prefs = { ...learnerDefaults };
  if (['en', 'ru', 'es'].includes(value?.language)) prefs.language = value.language;
  if (['letters', 'solfege'].includes(value?.notation)) prefs.notation = value.notation;
  const instrument = value?.instrument ?? legacyInstrument;
  if (['piano', 'guitar'].includes(instrument)) prefs.instrument = instrument;
  for (const key of ['muted', 'labels', 'feedback']) {
    if (typeof value?.[key] === 'boolean') prefs[key] = value[key];
  }
  for (const key of ['volume', 'tone']) {
    if (Number.isFinite(value?.[key]) && value[key] >= 0 && value[key] <= 100) prefs[key] = value[key];
  }
  if (Number.isInteger(value?.bpm) && value.bpm >= 40 && value.bpm <= 180) prefs.bpm = value.bpm;
  return prefs;
}

function learnerBrowserStorage() {
  try { return globalThis.localStorage; } catch { return null; }
}

function learnerUUID() {
  if (globalThis.crypto.randomUUID) return globalThis.crypto.randomUUID();
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

export class LearnerStorage {
  constructor(storage, { onChange = () => {}, onPending = () => {} } = {}) {
    this.backingStorage = storage;
    this.onChange = onChange;
    this.onPending = onPending;
    this.memory = new Map();
    this.scope = null;
    this.projection = null;
    this.lastTime = 0;
  }

  get storage() {
    return this.backingStorage === undefined ? learnerBrowserStorage() : this.backingStorage;
  }

  activate(project, userId) {
    this.scope = userId ? learnerAccountPrefix + encodeURIComponent(project) + ':' + userId + ':' : null;
    this.projection = null;
  }

  read(key) {
    if (this.memory.has(key)) return this.memory.get(key);
    try { return this.storage?.getItem(key) ?? null; } catch { return null; }
  }

  write(key, raw) {
    try {
      if (this.storage) {
        this.storage.setItem(key, raw);
        this.memory.delete(key);
        return true;
      }
    } catch { /* Preserve the change in this document's memory. */ }
    this.memory.set(key, raw);
    return false;
  }

  remove(key) {
    try {
      this.storage?.removeItem(key);
      this.memory.delete(key);
    } catch {
      this.memory.set(key, null);
    }
  }

  keys() {
    const keys = new Set(this.memory.keys());
    try {
      for (let index = 0; index < (this.storage?.length ?? 0); index++) keys.add(this.storage.key(index));
    } catch { /* In-memory operations remain available for retry. */ }
    return [...keys].filter(key => typeof key === 'string');
  }

  get snapshot() {
    const saved = this.scope && learnerParse(this.read(this.scope + 'snapshot'));
    return saved?.document?.version === 1 && saved.document.records && typeof saved.document.records === 'object'
      && !Array.isArray(saved.document.records) && Number.isSafeInteger(saved.revision) && saved.revision >= 0
      ? saved : { revision: 0, document: emptyLearnerDocument() };
  }

  get pending() {
    if (!this.scope) return [];
    const prefix = this.scope + 'pending:';
    return this.keys().filter(key => key.startsWith(prefix)).sort().flatMap(key => {
      const item = learnerParse(this.read(key));
      return Array.isArray(item) ? [{ key, operations: item }] : [];
    });
  }

  projected() {
    return this.projection ??= applyLearnerChanges(this.snapshot.document, this.pending.flatMap(item => item.operations));
  }

  getItem(key) {
    if (!this.scope) return this.read(key);
    const value = this.projected().records[learnerRecordKey(key)]?.value;
    return value == null ? null : JSON.stringify(value);
  }

  nextStamp() {
    const stamps = Object.values(this.projected().records)
      .map(record => Number(record?.stamp?.slice(0, 13))).filter(Number.isSafeInteger);
    this.lastTime = Math.max(Date.now(), this.lastTime + 1, ...stamps.map(time => time + 1));
    return String(this.lastTime).padStart(13, '0') + ':' + learnerUUID();
  }

  enqueue(operations) {
    const durable = this.write(this.scope + 'pending:' + operations[0].stamp, JSON.stringify(operations));
    this.projection = null;
    this.onPending(durable);
    return durable;
  }

  setItem(key, raw, { previous = this.getItem(key), preserveResume = false } = {}) {
    const value = learnerParse(raw);
    if (!this.scope) {
      // Legacy callers update completion on a previously stored record by writing a partial value.
      if (key === LEARNER_LEGACY_KEY) raw = JSON.stringify({ ...learnerParse(this.read(key)), ...value });
      if (preserveResume) {
        const saved = learnerParse(this.read(key));
        if (saved) {
          if (!value?.complete || saved.complete) return true;
          raw = JSON.stringify({ ...saved, complete: true });
        }
      }
      return this.write(key, raw);
    }
    const record = learnerRecordKey(key);
    if (!record || value === null) return false;
    if (raw === previous && !preserveResume) return true;
    return this.enqueue([{ key: record, value, previous: learnerParse(previous), preserveResume, stamp: this.nextStamp() }]);
  }

  notifyProjection(before) {
    const after = this.projected().records;
    const records = new Set([...Object.keys(before), ...Object.keys(after)]);
    const keys = [...records].filter(key => !learnerEqual(before[key]?.value, after[key]?.value));
    if (keys.length) this.onChange(keys.map(learnerStorageKey));
  }

  acknowledge(snapshot, entries) {
    const before = this.projected().records;
    let durable = true;
    if (snapshot.revision >= this.snapshot.revision) {
      durable = this.write(this.scope + 'snapshot', JSON.stringify(snapshot));
    }
    if (entries.some(entry => entry.operations.some(operation => operation.importGuest))) {
      durable = this.write(this.scope + 'import-choice', 'import') && durable;
    }
    for (const { key } of entries) this.remove(key);
    this.projection = null;
    this.notifyProjection(before);
    return durable;
  }

  handleStorageEvent(key) {
    if (!this.scope) {
      if (key === null) this.onChange([LEARNER_PREFERENCE_KEY, LEARNER_LEGACY_KEY, LEARNER_EXPANSION_RESUME_KEY]);
      else if (learnerRecordKey(key)) this.onChange([key]);
      return;
    }
    if (key === null || key.startsWith(this.scope)) {
      const before = this.projection?.records;
      this.projection = null;
      if (before) this.notifyProjection(before);
      this.onPending(true);
    }
  }

  guestProgress() {
    return this.keys().sort().flatMap(storageKey => {
      const key = learnerRecordKey(storageKey);
      if (!key || key === 'preferences') return [];
      const value = learnerParse(this.read(storageKey));
      if (!value || typeof value !== 'object' || Array.isArray(value)) return [];
      if (key === 'legacy' && !value.completed?.length && !value.activity?.length && !value.notesPlayed && !value.resume) return [];
      return [{ key, value }];
    });
  }

  get guestImportAvailable() {
    return Boolean(this.scope && !this.read(this.scope + 'import-choice') && this.guestProgress().length
      && !this.pending.some(entry => entry.operations.some(operation => operation.importGuest)));
  }

  recordGuestImport(shouldImport) {
    if (!this.scope || !this.guestImportAvailable) return true;
    if (!shouldImport) return this.write(this.scope + 'import-choice', 'skip');
    const before = this.projected().records;
    const operations = this.guestProgress().map(record => ({ ...record, stamp: this.nextStamp(), importGuest: true }));
    if (!operations.length) return true;
    const durable = this.enqueue(operations);
    this.notifyProjection(before);
    return durable;
  }
}

function learnerEvent(type, detail) {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(type, { detail }));
}

export const learnerStorage = new LearnerStorage(undefined, {
  onChange: keys => learnerEvent('nota-learner-storage', { keys }),
  onPending: durable => learnerEvent('nota-learner-pending', { durable }),
});

if (typeof window !== 'undefined') {
  window.addEventListener('storage', event => learnerStorage.handleStorageEvent(event.key));
}

export function getLearnerPreferences() {
  const saved = learnerParse(learnerStorage.getItem(LEARNER_PREFERENCE_KEY));
  const legacy = learnerStorage.scope ? null : learnerParse(learnerStorage.getItem(LEARNER_LEGACY_KEY));
  return normalizeLearnerPreferences(saved, legacy?.instrument);
}

export function setLearnerPreferences(patch) {
  const previous = getLearnerPreferences();
  const next = normalizeLearnerPreferences({ ...previous, ...patch });
  const changed = Object.fromEntries(Object.entries(next).filter(([key, value]) => previous[key] !== value));
  if (!Object.keys(changed).length) return true;
  if (!learnerStorage.scope) {
    const saved = learnerParse(learnerStorage.getItem(LEARNER_PREFERENCE_KEY));
    return learnerStorage.setItem(LEARNER_PREFERENCE_KEY, JSON.stringify({ ...saved, ...changed }));
  }
  return learnerStorage.setItem(LEARNER_PREFERENCE_KEY, JSON.stringify(changed), { previous: JSON.stringify(previous) });
}
