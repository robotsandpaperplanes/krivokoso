import { loadPublications, type loadRelease } from '@nota/core/content';
import { pilotLearningPolicy, type LearningPolicy } from '@nota/core/learning';
import manifest from '../../../curriculum/content/release.json';
import catalog from '../../../curriculum/content/pilot.json';
import overlays from '../../../curriculum/content/locales.json';
import illustration from '../../../curriculum/content/assets/course-triads.webp';

interface Publication extends ReturnType<typeof loadRelease> {
  illustration?: { src: string };
  policy: LearningPolicy;
}

// Only the release loader can admit authored lessons to the learner workspace.
const [pilot] = loadPublications([{ manifest, course: catalog, locales: overlays,
  availableAssets: ['curriculum/content/assets/course-triads.webp'] }]);
export const pilotId = pilot.course.id;
export const publications: readonly Publication[] = [
  { ...pilot, illustration: { src: illustration }, policy: pilotLearningPolicy },
];
export const publishedLessons = publications.flatMap(({ course }) => course.lessons);
