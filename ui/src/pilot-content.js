// Compatibility entry for the original Pilot, course cards and Storybook.
import locales from '../../curriculum/content/locales.json' with { type: 'json' };
import authoredPilot from '../../curriculum/content/pilot.json' with { type: 'json' };

export const pilotCatalog = authoredPilot;
export const pilotLessons = pilotCatalog.lessons;
export const pilotRussian = locales.ru;
export const pilotIntroduction = locales.introduction;
