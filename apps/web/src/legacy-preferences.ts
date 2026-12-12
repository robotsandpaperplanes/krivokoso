/** The legacy localization bridge stays in memory. The app persists its own preferences. */
export const LEARNER_PREFERENCE_KEY = 'nota-v2-kit-preferences';

interface Preferences {
  language: 'en' | 'ru' | 'es';
  notation: 'letters' | 'solfege';
}

let current: Preferences = { language: 'en', notation: 'letters' };
export const getLearnerPreferences = () => ({ ...current });
export function setLearnerPreferences(patch: Partial<Preferences>) {
  current = { ...current, ...patch };
  return true;
}
