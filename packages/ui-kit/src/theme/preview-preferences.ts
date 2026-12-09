/** Storage port for kit-i18n in Storybook. Its lifetime is that of the iframe. */
type Preferences = {
  language: 'en' | 'ru' | 'es';
  notation: 'letters' | 'solfege';
};

export const LEARNER_PREFERENCE_KEY = 'nota-kit-preferences-v1';
let preferences: Preferences = { language: 'en', notation: 'letters' };

export function getLearnerPreferences(): Preferences {
  return { ...preferences };
}

export function setLearnerPreferences(patch: Partial<Preferences>): boolean {
  preferences = { ...preferences, ...patch };
  return true;
}
