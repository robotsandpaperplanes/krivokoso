/** Storybook-only storage ports for localized controls and legacy lesson fixtures. */
type Preferences = {
  language: 'en' | 'ru' | 'es';
  notation: 'letters' | 'solfege';
};

export const LEARNER_PREFERENCE_KEY = 'nota-storybook-preferences';
export const LEARNER_LEGACY_KEY = 'nota-storybook-legacy-progress';
export const learnerStorage = { getItem: (_key: string) => null };
let preferences: Preferences = { language: 'en', notation: 'letters' };

export function getLearnerPreferences(): Preferences {
  return { ...preferences };
}

export function setLearnerPreferences(patch: Partial<Preferences>): boolean {
  preferences = { ...preferences, ...patch };
  return true;
}
