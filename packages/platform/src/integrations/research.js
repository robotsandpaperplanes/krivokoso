// The closed Pilot study has a separate, origin-local dataset. No learner repository import.
export const PILOT_PROGRESS_KEY = 'nota-pilot-course-v1';

const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);

/**
 * Read only the original study key, even if learner preferences or account data are present.
 * Unsupported data must remain recoverable without presenting it as a valid study export.
 * @param {Pick<Storage, 'getItem'>} storage
 */
export function recoverPilot(storage) {
  const raw = storage.getItem(PILOT_PROGRESS_KEY);
  if (raw === null) return null;
  let saved;
  try {
    saved = JSON.parse(raw);
  } catch {
    return { kind: 'raw', text: raw };
  }
  if (saved?.version !== 1 || saved.catalogVersion !== 1 || !record(saved.lessons)
      || !Object.values(saved.lessons).every(record) || !record(saved.feedback)
      || !Array.isArray(saved.learningSessions) || !saved.learningSessions.every(record)) {
    return { kind: 'raw', text: raw };
  }

  // Match the original load and export steps. Never invent end times or write changes back.
  for (const session of saved.learningSessions) {
    if (session.endedAt === null) session.interrupted = true;
  }
  for (const lesson of Object.values(saved.lessons)) {
    delete lesson.lastSessionAttempts;
    delete lesson.lastSessionHintUsage;
  }
  const data = { ...saved, exportVersion: 1, exportedAt: new Date().toISOString() };
  return { kind: 'export', text: JSON.stringify(data, null, 2) };
}
