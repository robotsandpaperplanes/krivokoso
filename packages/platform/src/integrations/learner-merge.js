const learnerUuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const learnerStamp = /^\d{13}:[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const learnerId = /^[a-z0-9][a-z0-9-]{0,95}$/;
const learnerVersion = /^[a-zA-Z0-9][a-zA-Z0-9.+-]{0,63}$/;
const learnerDate = /^\d{4}-\d{2}-\d{2}$/;
const learnerLegacyIds = new Set(['notes', 'rhythm', 'intervals', 'chords']);
const learnerRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const learnerInteger = value => Number.isSafeInteger(value) && value >= 0;
const learnerBoolean = value => typeof value === 'boolean';
const learnerRange = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;
const learnerCompare = (left, right) => left > right ? 1 : left < right ? -1 : 0;

const learnerPreferenceRules = {
  language: value => ['en', 'ru', 'es'].includes(value),
  notation: value => ['letters', 'solfege'].includes(value),
  instrument: value => ['piano', 'guitar'].includes(value),
  muted: learnerBoolean,
  labels: learnerBoolean,
  feedback: learnerBoolean,
  volume: value => learnerRange(value, 0, 100),
  tone: value => learnerRange(value, 0, 100),
  bpm: value => Number.isInteger(value) && learnerRange(value, 40, 180),
};

export function learnerEqual(left, right) {
  if (left === right) return true;
  if (Array.isArray(left) && Array.isArray(right)) {
    return left.length === right.length && left.every((value, index) => learnerEqual(value, right[index]));
  }
  if (!learnerRecord(left) || !learnerRecord(right)) return false;
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length && keys.every(key => Object.hasOwn(right, key) && learnerEqual(left[key], right[key]));
}

function learnerUnion(left = [], right = []) {
  return [...new Set([...left, ...right])].sort();
}

function mergeLearnerPreferences(current, operation) {
  const value = { ...current?.value };
  const fields = { ...current?.fields };
  for (const [field, valid] of Object.entries(learnerPreferenceRules)) {
    const incoming = operation.value[field];
    if (!valid(incoming) || learnerEqual(incoming, operation.previous?.[field])) continue;
    if (fields[field] && fields[field] >= operation.stamp) continue;
    value[field] = incoming;
    fields[field] = operation.stamp;
  }
  if (!Object.keys(fields).length) return current;
  return { value, stamp: Object.values(fields).sort().at(-1), fields };
}

function learnerLegacyResume(value) {
  if (value === null) return true;
  if (!learnerRecord(value) || !learnerLegacyIds.has(value.lessonId) ||
      !learnerInteger(value.step) || value.step > (value.lessonId === 'rhythm' ? 0 : 2) ||
      !learnerBoolean(value.complete)) return false;
  const chordValid = value.chord === undefined || (value.lessonId === 'chords' && Array.isArray(value.chord) &&
    value.chord.length <= 3 && value.chord.every(note => learnerInteger(note) && note <= 127));
  const fretsValid = value.frets === undefined || (value.lessonId === 'chords' && Array.isArray(value.frets) &&
    value.frets.length <= 3 && value.frets.every(fret => typeof fret === 'string' && /^[0-5]-[0-8]$/.test(fret)));
  return chordValid && fretsValid;
}

function learnerRhythmResult(value) {
  return learnerRecord(value) && ['accuracy', 'hits', 'total', 'taps'].every(key => learnerInteger(value[key])) &&
    value.accuracy <= 100 && value.hits <= value.total && value.hits <= value.taps;
}

function mergeLearnerLegacy(current, operation) {
  const value = { ...current?.value };
  const fields = { ...current?.fields };
  const incoming = operation.value;
  if (Array.isArray(incoming.completed)) value.completed = learnerUnion(value.completed, incoming.completed.filter(id => learnerLegacyIds.has(id)));
  if (Array.isArray(incoming.activity)) value.activity = learnerUnion(value.activity, incoming.activity.filter(date => typeof date === 'string' && learnerDate.test(date)));
  if (learnerInteger(incoming.notesPlayed)) value.notesPlayed = Math.max(value.notesPlayed ?? 0, incoming.notesPlayed);
  for (const [field, valid] of [['resume', learnerLegacyResume], ['rhythmResult', learnerRhythmResult]]) {
    if (!valid(incoming[field]) || learnerEqual(incoming[field], operation.previous?.[field])) continue;
    if (fields[field] && (operation.importGuest || fields[field] >= operation.stamp)) continue;
    if (field === 'resume' && Object.hasOwn(value, field) && !learnerEqual(value[field], operation.previous?.[field])) continue;
    if (field === 'resume' && incoming.resume !== null) {
      const { lessonId, step, complete, chord, frets } = incoming.resume;
      value.resume = { lessonId, step, complete, ...(chord && { chord }), ...(frets && { frets }) };
    } else if (field === 'rhythmResult') {
      const { accuracy, hits, total, taps } = incoming.rhythmResult;
      value.rhythmResult = { accuracy, hits, total, taps };
    } else {
      value[field] = incoming[field];
    }
    fields[field] = operation.stamp;
  }
  if (learnerEqual(value, current?.value) && learnerEqual(fields, current?.fields)) return current;
  return { value, stamp: current?.stamp > operation.stamp ? current.stamp : operation.stamp, fields };
}

function learnerValidAssessment(value) {
  return learnerRecord(value) && learnerInteger(value.correct) && learnerInteger(value.total) &&
    value.total > 0 && value.correct <= value.total && learnerRange(value.percent, 0, 100) && learnerBoolean(value.passed);
}

function learnerValidAttempt(value) {
  if (!learnerRecord(value) || typeof value.blockId !== 'string' || typeof value.exerciseId !== 'string') return false;
  if (!learnerId.test(value.blockId) || !learnerId.test(value.exerciseId)) return false;
  if (!learnerInteger(value.attempt) || value.attempt < 1 || !learnerInteger(value.hintsUsed) || !learnerBoolean(value.correct)) return false;
  return value.answer === null || (typeof value.answer === 'string' && value.answer.length <= 256) ||
    (Array.isArray(value.answer) && value.answer.every(note => learnerInteger(note) && note <= 127));
}

function learnerExpansionEntry(value, lessonId) {
  if (!learnerRecord(value) || !learnerInteger(value.seed) || !learnerBoolean(value.complete)) return null;
  const entry = { seed: value.seed, complete: value.complete };
  const state = value.state;
  if (!learnerRecord(state) || state.stateVersion !== 1 || state.lessonId !== lessonId ||
      typeof state.contentVersion !== 'string' || !learnerVersion.test(state.contentVersion) || !learnerInteger(state.index) ||
      !Array.isArray(state.completedBlockIds) || !state.completedBlockIds.every(id => typeof id === 'string' && learnerId.test(id)) ||
      !Array.isArray(state.states) || !Array.isArray(state.attempts) || !state.attempts.every(learnerValidAttempt)) return entry;
  entry.state = state;
  if (typeof value.runId === 'string' && learnerUuid.test(value.runId)) {
    entry.runId = value.runId;
    if (learnerInteger(value.runStartedAt)) entry.runStartedAt = value.runStartedAt;
  }
  if (Array.isArray(value.attemptIds)) {
    entry.attemptIds = state.attempts.map((_, index) => {
      const id = value.attemptIds[index];
      return typeof id === 'string' && learnerUuid.test(id) ? id : null;
    });
  }
  if (learnerValidAssessment(value.assessment)) entry.assessment = value.assessment;
  return entry;
}

function learnerVersionOrder(left, right) {
  const baseVersion = /^(\d+)\.(\d+)\.(\d+)$/;
  const first = left.match(baseVersion), second = right.match(baseVersion);
  if (first && second) {
    for (let part = 1; part <= 3; part++) {
      const order = learnerCompare(Number(first[part]), Number(second[part]));
      if (order) return order;
    }
  }
  return learnerCompare(left, right);
}

function learnerExpansionSetOrder(left, right) {
  return learnerVersionOrder(left.state.contentVersion, right.state.contentVersion) ||
    learnerCompare(left.seed, right.seed);
}

function learnerResumeMatches(left, right) {
  return left?.seed === right.seed && left?.runId === right.runId && learnerEqual(left?.state, right.state);
}

function takeLearnerExpansionResume(current, incoming, operation) {
  if (!current) return true;
  if (!incoming.state || operation.preserveResume) return false;
  if (!current.value.state) return true;
  if (operation.importGuest) return false;
  const setOrder = learnerExpansionSetOrder(incoming, current.value);
  if (setOrder !== 0) return setOrder > 0;
  const runOrder = learnerCompare(incoming.runStartedAt ?? 0, current.value.runStartedAt ?? 0) ||
    learnerCompare(incoming.runId ?? '', current.value.runId ?? '');
  return runOrder >= 0 && operation.stamp > current.stamp && learnerResumeMatches(operation.previous, current.value) &&
    !learnerResumeMatches(incoming, current.value);
}

function learnerLegacyAttemptId(entry, attempt, index) {
  // Old snapshots have no event ID. A fixed fingerprint deduplicates replayed copies of the same event.
  const tuple = [attempt.blockId, attempt.exerciseId, attempt.attempt, attempt.correct, attempt.answer, attempt.hintsUsed];
  let fingerprint = 0xcbf29ce484222325n;
  for (const character of JSON.stringify(tuple)) {
    fingerprint ^= BigInt(character.codePointAt(0));
    fingerprint = BigInt.asUintN(64, fingerprint * 0x100000001b3n);
  }
  return `legacy:${entry.seed}:${entry.state.contentVersion}:${index}:${fingerprint.toString(16).padStart(16, '0')}`;
}

function learnerSaveAttemptHistory(history, entry, stamp) {
  if (!entry.state) return;
  const details = { seed: entry.seed, contentVersion: entry.state.contentVersion };
  if (entry.runId) details.runId = entry.runId;
  for (const [index, attempt] of entry.state.attempts.entries()) {
    const id = entry.attemptIds?.[index] ?? learnerLegacyAttemptId(entry, attempt, index);
    if (history[id] && history[id].stamp <= stamp) continue;
    history[id] = { stamp, ...details, attempt };
  }
}

function learnerBestAssessment(first, second) {
  if (!first || !second) return first ?? second;
  const order = learnerCompare(first.percent, second.percent) || learnerCompare(first.correct, second.correct) ||
    learnerCompare(first.total, second.total) || learnerCompare(first.passed, second.passed);
  return order >= 0 ? first : second;
}

function learnerSaveOutcome(outcomes, entry) {
  if (!entry.state || (!entry.state.completedBlockIds.length && !entry.assessment)) return;
  const { seed, runId, state: { contentVersion, completedBlockIds } } = entry;
  const key = `run:${seed}:${contentVersion}:${runId ?? 'legacy'}`;
  const outcome = { seed, contentVersion, completedBlockIds: learnerUnion(outcomes[key]?.completedBlockIds, completedBlockIds) };
  if (runId) outcome.runId = runId;
  const assessment = learnerBestAssessment(outcomes[key]?.assessment, entry.assessment);
  if (assessment) outcome.assessment = assessment;
  outcomes[key] = outcome;
}

function mergeLearnerExpansion(current, operation, lessonId) {
  const incoming = learnerExpansionEntry(operation.value, lessonId);
  if (!incoming) return current;
  const history = { ...current?.history };
  learnerSaveAttemptHistory(history, incoming, operation.stamp);
  const outcomes = { ...current?.outcomes };
  learnerSaveOutcome(outcomes, incoming);
  const acceptResume = takeLearnerExpansionResume(current, incoming, operation);
  const active = acceptResume ? incoming : current.value;
  const value = { ...active, complete: incoming.complete || Boolean(current?.value.complete) };
  const stamp = acceptResume ? operation.stamp : current.stamp;
  const imported = acceptResume ? operation.importGuest : current.imported;
  return imported ? { value, stamp, history, outcomes, imported: true } : { value, stamp, history, outcomes };
}

function mergeLearnerLastLesson(current, operation) {
  const { lessonId } = operation.value;
  if (typeof lessonId !== 'string' || !learnerId.test(lessonId)) return current;
  if (current && (operation.importGuest || operation.stamp <= current.stamp)) return current;
  if (operation.previous?.lessonId === lessonId) return current;
  return { value: { lessonId }, stamp: operation.stamp };
}

export function emptyLearnerDocument() {
  return { version: 1, records: {} };
}

/** Reapply client changes against the latest committed document after a revision conflict. */
export function applyLearnerChanges(document, operations) {
  if (document?.version !== 1 || !learnerRecord(document.records)) throw new TypeError('Unsupported learner document');
  const records = { ...document.records };
  let changed = false;
  const changes = operations.filter(operation => typeof operation?.stamp === 'string' && learnerStamp.test(operation.stamp) && learnerRecord(operation.value));
  changes.sort((first, second) => learnerCompare(first.stamp, second.stamp));
  for (const operation of changes) {
    const { key } = operation;
    const current = Object.hasOwn(records, key) ? records[key] : undefined;
    let updated;
    if (key === 'preferences' && !operation.importGuest) updated = mergeLearnerPreferences(current, operation);
    else if (key === 'legacy') updated = mergeLearnerLegacy(current, operation);
    else if (key === 'expansion-resume') updated = mergeLearnerLastLesson(current, operation);
    else if (typeof key === 'string' && key.startsWith('expansion:')) {
      const lessonId = key.slice('expansion:'.length);
      if (learnerId.test(lessonId)) updated = mergeLearnerExpansion(current, operation, lessonId);
    }
    if (updated && !learnerEqual(current, updated)) {
      records[key] = updated;
      changed = true;
    }
  }
  return changed ? { version: 1, records } : document;
}
