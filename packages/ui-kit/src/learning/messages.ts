import { kitSemitones, type NotaLocale } from '../locale';

const messages = {
  exploreFurther: ['Explore further', 'Подробнее', 'Más información'],
  checkAnswer: ['Check answer', 'Проверить ответ', 'Comprobar respuesta'],
  clearAnswer: ['Clear answer', 'Очистить ответ', 'Borrar respuesta'],
  hint: ['Hint', 'Подсказка', 'Pista'],
  listen: ['Listen', 'Послушать', 'Escuchar'],
  listenToRoot: ['Listen to root', 'Послушать основной тон', 'Escuchar la fundamental'],
  listenToClip: ['Listen: {label}', 'Послушать: {label}', 'Escuchar: {label}'],
  selectedChoice: ['Selected: {choice}', 'Выбрано: {choice}', 'Selección: {choice}'],
  selectedNotes: ['Selected ({count}/{total}): {notes}', 'Выбрано ({count}/{total}): {notes}', 'Selección ({count}/{total}): {notes}'],
  exhaustedLesson: ['Attempt limit reached. Restart the lesson to try again.', 'Попытки закончились. Начните урок заново.', 'Se agotaron los intentos. Reinicia la lección para volver a intentarlo.'],
  exhaustedPreview: ['Attempt limit reached. Restart the preview to try again.', 'Попытки закончились. Начните пример заново.', 'Se agotaron los intentos. Reinicia la vista previa para volver a intentarlo.'],
  semitones: ['semitones', 'пт', 'semitonos'],
  piano: ['Piano', 'Клавиши', 'Piano'],
  guitar: ['Guitar', 'Гитара', 'Guitarra'],
} as const;

type Language = NotaLocale['language'];
export type LearningBlockText = (id: keyof typeof messages | 'semitoneCount', values?: Readonly<Record<string, string | number>>) => string;

export function learningBlockText(language: Language): LearningBlockText {
  const index = language === 'ru' ? 1 : language === 'es' ? 2 : 0;
  return (id, values = {}) => id === 'semitoneCount'
    ? kitSemitones(Number(values.count), language)
    : messages[id][index].replace(/\{(\w+)\}/g, (match, key: string) => String(values[key] ?? match));
}
