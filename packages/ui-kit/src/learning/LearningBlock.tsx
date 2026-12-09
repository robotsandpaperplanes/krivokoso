import { useLayoutEffect, useRef } from 'react';
import { renderLearningBlock } from '../../../../ui/src/learning-blocks.js';
import type { Attempt, Exercise, LearningBlock as BlockDefinition } from '../../../../ui/src/learning-contracts.js';
import styles from './LearningBlock.module.css';

export type LearningBlockText = (source: string, values?: Readonly<Record<string, string | number>>) => string;

export interface BlockAudioRequest {
  notes: readonly number[];
  pattern: 'sequence' | 'together';
  durationMs: number;
}

interface BlockNoteOff {
  midi: number;
  voiceId: string;
}

interface BlockNoteOn extends BlockNoteOff {
  timbre: 'piano' | 'guitar';
  source: 'pointer' | 'keyboard';
}

interface ExplainerFrame {
  notes?: number[];
  duration: number;
}

export interface LearningBlockProps {
  block: BlockDefinition;
  exercises?: Readonly<Record<string, Exercise>>;
  inLesson?: boolean;
  text?: LearningBlockText;
  onComplete?: (blockId: string) => void;
  onAttempt?: (attempt: Attempt) => void;
  onPlay?: (request: BlockAudioRequest) => void;
  onStartPlayback?: () => void;
  onStopPlayback?: () => void;
  onNoteOn?: (note: BlockNoteOn) => void;
  onNoteOff?: (note: BlockNoteOff) => void;
}

const emptyExercises: Readonly<Record<string, Exercise>> = {};

function LearningBlockMount({ block, exercises = emptyExercises, inLesson = false, text, ...callbacks }: LearningBlockProps) {
  const host = useRef<HTMLDivElement>(null);
  const interaction = useRef<Record<string, unknown>>({});
  const currentCallbacks = useRef(callbacks);

  useLayoutEffect(() => {
    currentCallbacks.current = callbacks;
  });

  useLayoutEffect(() => {
    const element = host.current;
    if (!element) return;
    const exerciseId = 'exerciseId' in block.config ? block.config.exerciseId : undefined;
    if (exerciseId !== undefined && !Object.hasOwn(exercises, exerciseId)) {
      throw new Error(`Missing exercise "${exerciseId}" for learning block "${block.id}"`);
    }

    const lifecycle = new AbortController();
    const options = { signal: lifecycle.signal };
    const complete = () => currentCallbacks.current.onComplete?.(block.id);
    const stopPlayback = () => currentCallbacks.current.onStopPlayback?.();
    const play = ({ notes, pattern, durationMs }: BlockAudioRequest) => {
      currentCallbacks.current.onPlay?.({ notes: [...notes], pattern, durationMs });
    };

    element.addEventListener('noteon', event => currentCallbacks.current.onNoteOn?.((event as CustomEvent<BlockNoteOn>).detail), options);
    element.addEventListener('noteoff', event => currentCallbacks.current.onNoteOff?.((event as CustomEvent<BlockNoteOff>).detail), options);
    element.addEventListener('explainstart', () => {
      stopPlayback();
      currentCallbacks.current.onStartPlayback?.();
    }, options);
    element.addEventListener('explainstop', stopPlayback, options);
    element.addEventListener('explainframe', event => {
      const { notes, duration } = (event as CustomEvent<ExplainerFrame>).detail;
      if (notes?.length) play({ notes, pattern: 'together', durationMs: duration });
    }, options);

    const rendered = renderLearningBlock(block, {
      state: interaction.current,
      exercises,
      learner: inLesson,
      text,
      shortcutScope: 'focused',
      play,
      complete,
      attempt: (attempt: Omit<Attempt, 'blockId'>) => {
        currentCallbacks.current.onAttempt?.({ ...attempt, blockId: block.id });
        if (attempt.correct) complete();
      },
      onPreferences: (update: EventListener) => window.addEventListener('nota-preferences', update, options),
    });
    element.replaceChildren(rendered);

    return () => {
      // Disconnecting the existing controls releases held voices and cancels diagram timers.
      element.replaceChildren();
      lifecycle.abort();
      stopPlayback();
    };
  }, [block, exercises, inLesson, text]);

  return <div ref={host} className={styles.host} />;
}

/** Renders a published, validated block with isolated interaction state. */
export function LearningBlock(props: LearningBlockProps) {
  const { block } = props;
  const exerciseId = 'exerciseId' in block.config ? block.config.exerciseId : '';
  return <LearningBlockMount key={JSON.stringify([block.type, block.id, exerciseId])} {...props} />;
}
