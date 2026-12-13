import { catalogLesson } from '../../../../ui/src/lesson-content.js';
import { pilotLessons } from '../../../../ui/src/pilot-content.js';
import type { LessonDefinition, NoteExercise } from '../../../../ui/src/learning-contracts.js';
import type { BlockType, LearningBlockDefinition } from './index';

const pilot = pilotLessons as unknown as readonly LessonDefinition[];

export function intervalDemo() {
  const demo = pilot.flatMap(item => item.blocks).find(item =>
    item.type === 'interactive-demonstration' && item.config.component === 'interval');
  if (!demo) throw new Error('Expected the Pilot interval demonstration');
  return demo;
}

const lesson = pilot.find(item => item.id === 'pilot-04-major-triad');
const block = lesson?.blocks.find(item => item.id === 'guided-chord');
const exercise = lesson?.exercises['guided-chord'];

if (block?.type !== 'guided-practice' || exercise?.type !== 'note-selection') {
  throw new Error('Expected the pilot C-major guided practice fixture');
}

export function buildGuidedPractice(language: 'en' | 'ru', instrument: 'piano' | 'fretboard', maxAttempts: number | null) {
  const example = block as Extract<LearningBlockDefinition, { type: 'guided-practice' }>;
  const practice = exercise as NoteExercise;
  const details = language === 'ru' ? {
    objective: 'Соберите до-мажорное трезвучие.',
    instructions: 'Выберите C как основной тон, E как большую терцию и G как чистую квинту.',
    hints: ['Выберите по одной ноте C, E и G. Октава и порядок могут быть любыми.'],
    feedback: {
      correct: 'C, E и G образуют до-мажорное трезвучие в любой октаве и любом обращении.',
      incorrect: 'От C до терции четыре полутона, а до квинты семь. Выберите эти три звука.',
    },
  } : {};

  return {
    block: language === 'ru' ? { ...example, title: 'Соберите аккорд с подсказкой' } : example,
    exercises: {
      [practice.id]: {
        ...practice,
        ...details,
        interaction: { ...practice.interaction, instrument },
        retry: { maxAttempts },
      },
    },
  };
}

const russianCopy: Record<BlockType, { title: string; text?: string }> = {
  introduction: { title: 'От C к E', text: 'Сыграйте C, а затем E над ней.' },
  explanation: { title: 'Большая терция', text: 'Посчитайте названия нот C, D и E. Получится три ступени. От C до E четыре полутона, поэтому это большая терция.' },
  definition: { title: 'Что такое большая терция', text: 'Большая терция охватывает четыре полутона. Пример — C4 → E4.' },
  'interactive-demonstration': { title: 'Две терции в D♭ мажоре', text: 'Послушайте ноты D♭, F и A♭ по очереди, затем вместе. Сравните четыре полутона от D♭ до F и три от F до A♭.' },
  'audio-example': { title: 'Послушайте терцию', text: 'Послушайте C4 и E4 по очереди.' },
  comparison: { title: 'Сравните интервалы', text: 'Сравните два расстояния от ноты C.' },
  'practice-instructions': { title: 'Ваш ход', text: 'Сыграйте C, а затем E над ней.' },
  'guided-practice': { title: 'Сыграйте с подсказкой' },
  'independent-practice': { title: 'Сыграйте самостоятельно' },
  'knowledge-check': { title: 'Узнайте интервал на слух' },
  hint: { title: 'Подсказка к интервалу', text: 'Оставьте одну белую клавишу D между C и E.' },
  feedback: { title: 'Попробуйте ещё раз', text: 'Оставьте одну белую клавишу D между C и E.' },
  summary: { title: 'От C до E', text: 'От C до E четыре полутона. Это большая терция.' },
  'lesson-completion': { title: 'Упражнение завершено', text: 'Вы сыграли C и E, большую терцию.' },
};

export function blockFixture(type: BlockType, language: 'en' | 'ru', feedbackTone: 'success' | 'retry') {
  const definition = catalogLesson(type) as unknown as LessonDefinition;
  // Story-only locale overlays keep the authored data, pitches and answer IDs unchanged.
  const block = structuredClone(definition.blocks[0]);
  const exercises = structuredClone(definition.exercises);
  if (block.type === 'feedback' && feedbackTone === 'success') {
    block.config.tone = feedbackTone;
    block.title = language === 'ru' ? 'Получилось' : 'Major third found';
    block.config.text = language === 'ru' ? 'C4 → E4: большая терция, четыре полутона.' : 'C4 → E4 spans four semitones: a major third.';
    return { block, exercises };
  }
  if (language === 'en') return { block, exercises };

  const copy = russianCopy[block.type];
  block.title = copy.title;
  if ('text' in block.config && copy.text) block.config.text = copy.text;

  if (block.type === 'explanation') {
    block.config.details = 'На клавиатуре сыграйте C4, пропустите белую клавишу D4 и сыграйте E4. Если считать все соседние клавиши, включая чёрные, получится четыре полутона. Ноты C, E и G составляют до-мажорное трезвучие. C — основной тон, E — большая терция, G — чистая квинта.';
  }
  if (block.type === 'definition') block.config.term = 'Большая терция';
  if (block.type === 'comparison') {
    const [second, third] = block.config.examples;
    second.label = 'Большая секунда';
    second.text = 'Два полутона: C4 → D4.';
    third.label = 'Большая терция';
    third.text = 'Четыре полутона: C4 → E4.';
  }

  if ('exerciseId' in block.config) {
    const example = exercises[block.config.exerciseId];
    example.objective = example.type === 'choice' ? 'Определите интервал на слух.' : 'Сыграйте большую терцию.';
    example.instructions = example.type === 'choice' ? 'Какой интервал вы услышали?' : 'Сначала сыграйте C4, затем E4.';
    example.feedback = {
      correct: 'От C4 до E4 четыре полутона. Это большая терция.',
      incorrect: 'Сравните расстояние от C4 до E4 с другими интервалами.',
    };
    if (example.hints.length) example.hints = ['Посчитайте четыре полутона от C4 до E4.'];
    if (example.type === 'choice') {
      const labels: Record<string, string> = { second: 'Большая секунда', third: 'Большая терция', fifth: 'Чистая квинта' };
      example.interaction.options = example.interaction.options.map(option => ({ ...option, label: labels[option.value] ?? option.label }));
    }
  }
  return { block, exercises };
}
