import { useCallback, useEffect, useRef } from 'react';
import { KitAudio } from '../../../../ui/src/kit-audio.js';
import { LearningBlock, type BlockAudioRequest, type LearningBlockProps, type LearningBlockText } from './LearningBlock';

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

/** Story-only audio adapter. Creation and playback use the existing KitAudio service. */
export function BlockExample({ language, compact, ...props }: BlockExampleProps) {
  const engine = useRef<KitAudio>(null);
  const timers = useRef(new Set<number>());
  const audio = () => engine.current ??= new KitAudio();
  const stop = useCallback(() => {
    timers.current.forEach(timer => window.clearTimeout(timer));
    timers.current.clear();
    engine.current?.stopAll();
  }, []);

  useEffect(() => {
    const lifecycle = new AbortController();
    window.addEventListener('blur', stop, { signal: lifecycle.signal });
    window.addEventListener('pagehide', stop, { signal: lifecycle.signal });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
    }, { signal: lifecycle.signal });
    return () => {
      lifecycle.abort();
      stop();
      const context = engine.current?.context as AudioContext | null | undefined;
      if (context && context.state !== 'closed') void context.close().catch(() => undefined);
      engine.current = null;
    };
  }, [stop]);

  function play({ notes, pattern, durationMs }: BlockAudioRequest) {
    stop();
    const service = audio();
    if (!service.ensure()) return;
    notes.forEach((note, index) => {
      const delay = pattern === 'sequence' ? index * durationMs : 0;
      if (delay === 0) {
        service.note(note, 'piano', durationMs);
        return;
      }
      const timer = window.setTimeout(() => {
        timers.current.delete(timer);
        service.note(note, 'piano', durationMs);
      }, delay);
      timers.current.add(timer);
    });
  }

  return (
    <div lang={language} style={compact ? { maxInlineSize: '24rem' } : undefined}>
      <LearningBlock
        {...props}
        text={language === 'ru' ? russianBlockText : undefined}
        onPlay={play}
        onStartPlayback={() => audio().ensure()}
        onStopPlayback={stop}
        onNoteOn={({ midi, timbre, voiceId }) => audio().startNote(midi, timbre, voiceId)}
        onNoteOff={({ voiceId }) => engine.current?.endNote(voiceId)}
      />
    </div>
  );
}
