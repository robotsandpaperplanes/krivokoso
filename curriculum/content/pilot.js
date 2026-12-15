// Named views for tests, research recovery and Storybook fixtures.
import locales from './locales.json' with { type: 'json' };
import authoredPilot from './pilot.json' with { type: 'json' };

export const pilotCatalog = authoredPilot;
export const pilotLessons = pilotCatalog.lessons;
export const pilotRussian = locales.ru;
export const pilotIntroduction = locales.introduction;
