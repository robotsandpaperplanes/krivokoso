import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { loadLesson } from '@nota/core/content';
import { LessonEngine } from '@nota/core/lesson';
import intervalsEn from '../../../../curriculum/unpublished/candidates/intervals.en.json';
import intervalsRu from '../../../../curriculum/unpublished/candidates/intervals.ru.json';
import rhythmEn from '../../../../curriculum/unpublished/candidates/rhythm.en.json';
import rhythmRu from '../../../../curriculum/unpublished/candidates/rhythm.ru.json';
import { NotaLocaleProvider, useNotaLocale } from '../locale';
import { Select } from '../primitives';
import { LessonPreview } from './LessonPreviewFixtures';

const courses = [
  { id: 'intervals', title: { en: 'Intervals', ru: 'Интервалы' }, en: intervalsEn, ru: intervalsRu },
  { id: 'rhythm-time', title: { en: 'Rhythm & Time', ru: 'Ритм и время' }, en: rhythmEn, ru: rhythmRu },
];
const ids = courses.flatMap(course => course.en.map(lesson => lesson.id));

function Review() {
  const { language, notation } = useNotaLocale();
  const lang = language === 'ru' ? 'ru' : 'en';
  const [course, setCourse] = useState(courses[0]);
  const [selection, setSelection] = useState<Partial<Record<string, string>>>({});
  const [runs, setRuns] = useState<Partial<Record<string, LessonEngine>>>({});
  const lessons = course[lang];
  const selected = lessons.find(lesson => lesson.id === selection[course.id]) ?? lessons[0];
  const lesson = loadLesson(selected, ids);
  const key = JSON.stringify([lang, lesson.id, lesson.contentVersion]);
  const engine = runs[key] ?? new LessonEngine(lesson, { runId: crypto.randomUUID() });
  // Capture a run when it first appears. Navigation among lessons retains the session for this story.
  if (!runs[key]) setRuns({ ...runs, [key]: engine });

  return <NotaLocaleProvider value={{ language: lang, notation }}><main lang={lang}
    style={{ maxWidth: '78rem', marginInline: 'auto', padding: 'var(--nota-space-4)', minWidth: 0 }}>
    <h1>{lang === 'ru' ? 'Курсы для рецензирования' : 'Curriculum review'}</h1>
    <p>{lang === 'ru' ? 'Черновики курсов. Прогресс хранится только до закрытия страницы.' : 'Unpublished course candidates. Progress lasts for this preview session.'}</p>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--nota-space-3)', marginBlockEnd: 'var(--nota-space-4)' }}>
      <Select label={lang === 'ru' ? 'Курс' : 'Course'} value={course.id}
        options={courses.map(option => ({ value: option.id, label: option.title[lang] }))}
        onValueChange={id => setCourse(courses.find(option => option.id === id) ?? courses[0])} />
      <Select label={lang === 'ru' ? 'Урок' : 'Lesson'} value={lesson.id}
        options={lessons.map(item => ({ value: item.id, label: item.title }))}
        onValueChange={id => { if (id) setSelection(previous => ({ ...previous, [course.id]: id })); }} />
    </div>
    <LessonPreview key={key} engine={engine} contentLanguage={lang} localized
      onRestart={() => setRuns(previous => ({ ...previous, [key]: new LessonEngine(lesson, { runId: crypto.randomUUID() }) }))} />
  </main></NotaLocaleProvider>;
}

const meta = { title: '06 Learning Blocks/Curriculum Review', component: Review } satisfies Meta<typeof Review>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Candidates: Story = {};
