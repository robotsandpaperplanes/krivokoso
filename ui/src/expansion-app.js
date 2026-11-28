import { expansionCourses } from './expansion-content.js';
import { ExpansionProgress } from './expansion-progress.js';
import { LessonRenderer } from './lesson-renderer.js';
import { node, kitButton } from './learning-blocks.js';

const coursePicker = document.querySelector('#course-picker');
const courseLessons = document.querySelector('#course-lessons');
const courseOverview = document.querySelector('#course-overview');
const courseLesson = document.querySelector('#course-lesson');
const courseLessonActions = document.querySelector('#course-lesson-actions');
const courseStatus = document.querySelector('#course-status');
const coursesById = new Map(expansionCourses.map(course => [course.id, course]));
const lessonsById = new Map(expansionCourses.flatMap(course => course.lessons.map(lesson => [lesson.id, { course, lesson }])));
let openCourse, courseRenderer, muted = false;
let lessonDetails = new Map();
let browserStorage;
try {
  browserStorage = window.localStorage;
} catch {
  // The preview is usable for this visit when browser storage is unavailable.
}
const courseProgress = new ExpansionProgress(browserStorage, () => updateCourseProgress());

function courseLink(label, id, className) {
  const link = node('a', label, className);
  link.href = '#' + id;
  return link;
}

function updateCourseProgress() {
  for (const [id, detail] of lessonDetails) {
    const lesson = lessonsById.get(id).lesson;
    detail.textContent = [`${lesson.estimatedDurationMinutes} min`, courseProgress.completed(id) ? 'Completed' : ''].filter(Boolean).join(' · ');
  }
  if (openCourse) {
    for (const option of coursePicker.options) {
      const course = coursesById.get(option.value);
      const completed = course.lessons.filter(lesson => courseProgress.completed(lesson.id)).length;
      option.textContent = `${course.title} (${completed}/${course.lessons.length})`;
    }
    const completion = courseOverview.querySelector('.course-meta');
    const done = openCourse.lessons.filter(lesson => courseProgress.completed(lesson.id)).length;
    completion.textContent = `${openCourse.estimatedDurationMinutes} min total · ${done} of ${openCourse.lessons.length} lessons completed`;
  }
  if (courseProgress.storageFailed) courseStatus.textContent = 'Progress is available during this visit. Browser storage is unavailable.';
}

function renderCourseOverview(course) {
  const heading = node('h2', course.title);
  heading.tabIndex = -1;
  const objectives = node('ul');
  for (const objective of course.objectives) objectives.append(node('li', objective));

  const prerequisites = node('p', 'Recommended preparation. ');
  if (course.prerequisites.length) {
    course.prerequisites.forEach((id, index) => {
      if (index) prerequisites.append(', ');
      prerequisites.append(courseLink(coursesById.get(id).title, id));
    });
  } else {
    prerequisites.append('Open to beginners.');
  }
  const coverage = node('dl', undefined, 'course-coverage');
  for (const [term, text] of [['Theory', course.coverage.theory], ['Practice', course.coverage.practice]]) {
    const entry = node('div');
    entry.append(node('dt', term), node('dd', text));
    coverage.append(entry);
  }
  courseOverview.replaceChildren(heading, node('p', course.description), node('p', undefined, 'course-meta'),
    prerequisites, node('h3', 'What you’ll learn'), objectives, coverage);
}

function renderCourseOutline(course, currentId) {
  const outline = node('ol', undefined, 'course-outline');
  lessonDetails = new Map();
  for (const lesson of course.lessons) {
    const item = node('li');
    const link = courseLink(lesson.title, lesson.id, 'course-lesson-link');
    if (lesson.id === currentId) link.setAttribute('aria-current', 'step');
    const detail = node('span', undefined, 'course-lesson-detail');
    lessonDetails.set(lesson.id, detail);
    item.append(link, detail);
    outline.append(item);
  }
  courseLessons.replaceChildren(node('h2', 'Lessons'), outline);
}

function mountCourseLesson(lesson, session, focus) {
  courseLesson.hidden = false;
  courseOverview.hidden = true;
  courseLessonActions.hidden = false;
  courseLessonActions.replaceChildren(courseLink('Course overview', openCourse.id));
  function offerNewSet() {
    if (!lesson.blocks.some(block => block.type === 'generated-practice' && !block.config.fixed)) return;
    if (courseLessonActions.querySelector('nota-button')) return;
    const fresh = kitButton('Try a new practice set', () => {
      const nextSession = courseProgress.newSet(lesson);
      if (nextSession === courseRenderer.session) {
        courseStatus.textContent = 'No different practice set is available for this lesson.';
        return;
      }
      muted = courseRenderer.audio.muted;
      courseRenderer.destroy();
      if (!courseProgress.storageFailed) courseStatus.textContent = '';
      mountCourseLesson(lesson, nextSession, true);
    }, 'dark');
    courseLessonActions.append(fresh);
  }
  courseRenderer = new LessonRenderer(courseLesson, session.lesson, {
    session, learner: true, muted,
    onRestart: () => {
      courseLessonActions.querySelector('nota-button')?.remove();
      if (!courseProgress.storageFailed) courseStatus.textContent = '';
      return courseProgress.restart(lesson);
    },
    onFinish: () => {
      offerNewSet();
      if (!courseProgress.storageFailed) courseStatus.textContent = 'Lesson complete.';
      (courseLessonActions.querySelector('button') ?? courseLessonActions.querySelector('a'))?.focus();
    },
  });
  const snapshot = session.snapshot();
  if (snapshot.complete && snapshot.currentBlockIndex === session.lesson.blocks.length - 1) offerNewSet();
  if (focus) courseLesson.querySelector('h2')?.focus();
}

function showCourseLocation(focus) {
  const id = location.hash.slice(1);
  const target = lessonsById.get(id);
  openCourse = target?.course ?? coursesById.get(id) ?? expansionCourses[0];
  const openLesson = target?.lesson;
  if (courseRenderer) {
    muted = courseRenderer.audio.muted;
    courseRenderer.destroy();
    courseRenderer = null;
  }
  courseStatus.textContent = '';
  coursePicker.value = openCourse.id;
  renderCourseOutline(openCourse, openLesson?.id);
  renderCourseOverview(openCourse);
  courseLesson.hidden = true;
  courseLessonActions.hidden = true;
  courseOverview.hidden = false;
  try {
    if (openLesson) {
      mountCourseLesson(openLesson, courseProgress.open(openLesson), focus);
      if (!courseProgress.storageFailed && courseProgress.hadResumeIssue(openLesson.id)) {
        courseStatus.textContent = 'Your saved step could not be restored. This lesson starts at the beginning.';
      }
    } else if (focus) {
      courseOverview.querySelector('h2')?.focus();
    }
    updateCourseProgress();
  } catch (error) {
    courseStatus.textContent = `This lesson could not be opened. ${error.message}`;
  }
}

for (const course of expansionCourses) {
  const option = node('option', course.title);
  option.value = course.id;
  coursePicker.append(option);
}
coursePicker.addEventListener('change', () => { location.hash = coursePicker.value; });
document.querySelector('.skip-link').addEventListener('click', event => {
  event.preventDefault();
  document.querySelector('#course-selection').focus();
});
window.addEventListener('hashchange', () => showCourseLocation(true));
showCourseLocation(Boolean(location.hash));
