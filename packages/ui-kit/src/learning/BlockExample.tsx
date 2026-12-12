import { useScopedAudio } from '../sound/scopedAudio';
import { LearningBlock, type LearningBlockProps, type LearningBlockText } from './LearningBlock';

const russian: Readonly<Record<string, string>> = {
  'introduction': 'введение',
  'explanation': 'объяснение',
  'definition': 'определение',
  'interactive demonstration': 'интерактивная демонстрация',
  'audio example': 'пример со звуком',
  'comparison': 'сравнение',
  'practice instructions': 'инструкция к упражнению',
  'guided practice': 'упражнение с подсказкой',
  'independent practice': 'самостоятельное упражнение',
  'knowledge check': 'проверка знаний',
  'hint': 'подсказка',
  'feedback': 'обратная связь',
  'summary': 'итоги',
  'lesson completion': 'завершение урока',
  'Explore further': 'Подробнее',
  'Check answer': 'Проверить ответ',
  'Clear answer': 'Очистить ответ',
  'Hint': 'Подсказка',
  'Listen': 'Послушать',
  'Listen: {label}': 'Послушать: {label}',
  'Listen to root': 'Послушать основной тон',
  'Selected: {choice}': 'Выбрано: {choice}',
  'Selected ({count}/{total}): {notes}': 'Выбрано ({count}/{total}): {notes}',
  'Attempt limit reached. Restart the {view} to try again.': 'Попытки закончились. Начните {view} заново.',
  'lesson': 'урок',
  'preview': 'пример',
  'semitones': 'пт',
  '{count} semitones': 'Полутоны: {count}',
};

const russianBlockText: LearningBlockText = (source, values = {}) =>
  (russian[source] ?? source).replace(/\{(\w+)\}/g, (match, key: string) => String(values[key] ?? match));

type BlockExampleProps = Pick<LearningBlockProps, 'block' | 'exercises' | 'onAttempt' | 'onComplete'> & {
  language: 'en' | 'ru';
  compact?: boolean;
};

/** Story-local playback and cleanup use the same service as the application. */
export function BlockExample({ language, compact, ...props }: BlockExampleProps) {
  const audio = useScopedAudio({ muted: false, volume: 65, feedback: true });

  return (
    <div lang={language} style={compact ? { maxInlineSize: '24rem' } : undefined}>
      <LearningBlock
        {...props}
        text={language === 'ru' ? russianBlockText : undefined}
        onPlay={request => audio.current?.play(request)}
        onStartPlayback={() => audio.current?.prepare()}
        onStopPlayback={() => audio.current?.stop()}
        onNoteOn={note => audio.current?.noteOn(note)}
        onNoteOff={({ voiceId }) => audio.current?.noteOff(voiceId)}
      />
    </div>
  );
}
