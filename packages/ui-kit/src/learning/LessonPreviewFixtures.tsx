import { useMemo, useReducer, useRef } from 'react';
import type { LessonAction, LessonEngine } from '@nota/core/lesson';
import { useNotaLocale } from '../locale';
import { Button } from '../primitives';
import { InteractionSoundScope, type InteractionSound } from '../sound';
import { useScopedAudio } from '../sound/scopedAudio';
import type { RhythmAudio } from '../instruments/rhythm';
import { LearningBlock } from './LearningBlock';

export function LessonPreview({ engine, contentLanguage, onRestart, localized = false }: {
  engine: LessonEngine;
  contentLanguage: 'en' | 'ru';
  onRestart: () => void;
  localized?: boolean;
}) {
  const [, redraw] = useReducer(value => value + 1, 0);
  const audio = useScopedAudio({ muted: false, volume: 65, feedback: true });
  const locale = useNotaLocale();
  const heading = useRef<HTMLDivElement>(null);
  const rhythmAudio = useMemo<RhythmAudio>(() => ({
    startRhythm: config => audio.current!.startRhythm(config),
    drum: () => audio.current?.drum(),
  }), [audio]);
  const sound = useMemo<InteractionSound>(() => ({
    play: cue => audio.current?.cue(cue),
    noteOn: note => audio.current?.noteOn(note),
    noteOff: ({ voiceId }) => audio.current?.noteOff(voiceId),
  }), [audio]);
  const { block, progress, lesson } = engine;
  const last = progress.currentBlockIndex === lesson.blocks.length - 1;
  const acknowledge = block.completion === 'acknowledge';
  const ru = localized && locale.language === 'ru';

  function dispatch(action: LessonAction) {
    if (action.type === 'previous' || action.type === 'next') audio.current?.stop();
    engine.act(action);
    redraw();
  }

  function move(action: 'next' | 'previous') {
    dispatch({ type: action });
    if (localized) heading.current?.focus();
  }

  return <InteractionSoundScope sound={sound}><div style={{ minWidth: 0 }}>
    <div tabIndex={localized ? -1 : undefined} ref={heading}>
      <p role="status" lang={contentLanguage}>{lesson.title} · {ru ? 'Шаг' : 'Block'} {progress.currentBlockIndex + 1} {ru ? 'из' : 'of'} {lesson.blocks.length}
        {progress.complete && (ru ? ' · Урок завершён' : ' · Complete')}</p>
    </div>
    <LearningBlock key={JSON.stringify([engine.runId, block.id])}
      block={block} exercises={lesson.exercises} contentLanguage={contentLanguage} inLesson={localized}
      interaction={{ state: engine.blockState, dispatch }}
      onPlay={request => audio.current?.play(request)} rhythmAudio={rhythmAudio}
      onStartPlayback={() => audio.current?.prepare()} onStopPlayback={() => audio.current?.stop()}
      onNoteOn={sound.noteOn} onNoteOff={sound.noteOff} />
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--nota-space-3)' }}>
      <Button label={ru ? 'Назад' : 'Previous'} disabled={progress.currentBlockIndex === 0} onActivate={() => move('previous')} />
      {(!last || acknowledge) && <Button label={last ? (ru ? 'Завершить' : 'Finish') : (ru ? 'Далее' : 'Next')} tone="amber"
        disabled={(!acknowledge && !engine.canAdvance) || (last && progress.completedBlockIds.includes(block.id))}
        onActivate={() => {
          if (acknowledge) dispatch({ type: 'acknowledge' });
          if (!last) move('next');
        }} />}
      <Button label={ru ? 'Начать заново' : 'Restart preview'} tone="dark" onActivate={() => { audio.current?.stop(); onRestart(); }} />
    </div>
    <details>
      <summary>{ru ? 'Прогресс и попытки' : 'Progress and attempts'}</summary>
      <pre style={{ overflow: 'auto' }}>{JSON.stringify(progress, null, 2)}</pre>
    </details>
  </div></InteractionSoundScope>;
}
