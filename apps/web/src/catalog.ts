import { loadRelease } from '@nota/core/content';
import manifest from '../../../curriculum/content/release.json';
import catalog from '../../../curriculum/content/pilot.json';
import overlays from '../../../curriculum/content/locales.json';
import illustration from '../../../curriculum/content/assets/course-triads.webp';

const release = loadRelease(manifest, catalog, overlays, ['curriculum/content/assets/course-triads.webp']);
export const locales = release.locales;
export const alternateInstruments = new Set(release.manifest.lessons.filter(item => item.alternateInstrument).map(item => item.id));
export const course = { ...release.course, illustration: { src: illustration } };
