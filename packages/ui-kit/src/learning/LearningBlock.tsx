import { useLayoutEffect, useRef, useState } from 'react';
import { applyExerciseAction, canSubmit, createExerciseState } from '@nota/core/lesson';
import type { Attempt, BlockAction, BlockState, CopyConfig, Exercise, LearningBlock as BlockDefinition } from '@nota/core/contracts';
import { useNotaLocale } from '../locale';
import { GuitarFretboard, InstrumentViewport, PianoRoll, type InstrumentNoteOn, type InstrumentNoteOff } from '../instruments';
import { RhythmPlayground, type RhythmAudio } from '../instruments/rhythm';
import { defaultPattern, RHYTHM_METERS } from '@nota/core/rhythm';
import { Button, RotaryKnob, SegmentedControl } from '../primitives';
import { TheoryExplainer } from '../theory';
import { learningBlockText, type LearningBlockText } from './messages';
import styles from './LearningBlock.module.css';

export type { LearningBlockText } from './messages';

export type LearningInstrument = 'piano' | 'fretboard';
export interface BlockAudioRequest { notes: readonly number[]; pattern: 'sequence' | 'together'; durationMs: number; }

export interface LearningBlockProps {
  block: BlockDefinition;
  exercises?: Readonly<Record<string, Exercise>>;
  inLesson?: boolean;
  text?: LearningBlockText;
  /** Language of the authored copy, independent of the localized controls. */
  contentLanguage?: string;
  /** A host may enable this for compatible pitch-class exercises. */
  instrumentPreference?: LearningInstrument;
  /** App hosts supply current state and dispatch. Stories may use local exercise state. */
  interaction?: { state: BlockState; dispatch(action: BlockAction): void };
  onComplete?: (blockId: string) => void;
  onAttempt?: (attempt: Attempt) => void;
  onPlay?: (request: BlockAudioRequest) => void;
  onStartPlayback?: () => void;
  onStopPlayback?: () => void;
  rhythmAudio?: RhythmAudio;
  onNoteOn?: (note: InstrumentNoteOn) => void;
  onNoteOff?: (note: InstrumentNoteOff) => void;
}

function Copy({ config, text, lang }: { config: CopyConfig; text: LearningBlockText; lang?: string }) {
  return <>
    <p lang={lang}>{config.text}</p>
    {config.details && <details><summary>{text('exploreFurther')}</summary><p lang={lang}>{config.details}</p></details>}
  </>;
}

function BlockContent({
  block, exercises, interaction, inLesson, text, contentLanguage, instrumentPreference,
  onPlay, onStartPlayback, onStopPlayback, rhythmAudio, onNoteOn, onNoteOff, onAttempt, onComplete,
}: LearningBlockProps & { text: LearningBlockText }) {
  const { note } = useNotaLocale();
  const [local, setLocal] = useState<BlockState>({});
  const stop = useRef(onStopPlayback);
  useLayoutEffect(() => { stop.current = onStopPlayback; }, [onStopPlayback]);
  useLayoutEffect(() => () => stop.current?.(), []);
  const { config } = block;
  const state = interaction?.state ?? local;
  const exercise = 'exerciseId' in config ? exercises?.[config.exerciseId] : undefined;
  if ('exerciseId' in config && !exercise) throw new Error(`Missing exercise ${config.exerciseId}`);

  function dispatch(action: BlockAction) {
    if (interaction) return interaction.dispatch(action);
    if (exercise) {
      const next = structuredClone(state.exercise ?? createExerciseState(exercise));
      const attempt = applyExerciseAction(exercise, next, action, block.type !== 'independent-practice');
      setLocal({ exercise: next });
      if (attempt) onAttempt?.({ ...attempt, blockId: block.id });
      if (attempt?.correct) onComplete?.(block.id);
    } else if (action.type === 'interact') {
      const seen = action.example === undefined ? undefined : [...new Set([...(state.seen ?? []), action.example])];
      if (seen || action.value !== undefined) setLocal({ seen, value: action.value });
      if (!seen || seen.length === 2) onComplete?.(block.id);
    }
  }

  function instrument(kind: LearningInstrument, disabled = false, highlightedPitches?: readonly number[], matchPitchClass = false) {
    const Control = kind === 'piano' ? PianoRoll : GuitarFretboard;
    return <InstrumentViewport label={text(kind === 'piano' ? 'piano' : 'guitar')}>
      <Control disabled={disabled} highlightedPitches={highlightedPitches} matchPitchClass={matchPitchClass}
        onNoteOff={onNoteOff} onNoteOn={note => {
        onNoteOn?.(note);
        dispatch(exercise ? { type: 'note', midi: note.midi } : { type: 'interact' });
      }} />
    </InstrumentViewport>;
  }

  if (exercise) {
    const current = state.exercise ?? createExerciseState(exercise);
    const locked = !canSubmit(exercise, current);
    const choice = exercise.type === 'choice';
    const selected = choice
      ? text('selectedChoice', { choice: exercise.interaction.options.find(option => option.value === current.answer)?.label ?? '—' })
      : text('selectedNotes', {
        count: Array.isArray(current.answer) ? current.answer.length : 0,
        total: exercise.interaction.count,
        notes: Array.isArray(current.answer) && current.answer.length ? current.answer.map(midi => note(midi)).join(' · ') : '—',
      });
    const exhausted = locked && !current.correct;
    let response;
    if (choice) {
      response = <div lang={contentLanguage}>
        <SegmentedControl options={exercise.interaction.options} label={exercise.instructions}
          value={typeof current.answer === 'string' ? current.answer : ''} disabled={locked}
          onValueChange={value => dispatch({ type: 'choice', value })} />
      </div>;
    } else {
      // Both canonical instruments cover every pitch class. Ordered MIDI tasks
      // retain the authored instrument and its available octaves.
      const pitchClassAnswer = exercise.interaction.mode === 'pitch-class-set';
      const kind = pitchClassAnswer && instrumentPreference ? instrumentPreference : exercise.interaction.instrument;
      const notes = Array.isArray(current.answer) ? current.answer : undefined;
      response = instrument(kind, locked, notes, pitchClassAnswer);
    }
    return <>
      <p className="block-objective" lang={contentLanguage}>{exercise.objective}</p>
      <p lang={contentLanguage}>{exercise.instructions}</p>
      {choice && (exercise.referenceAudio || exercise.audio) && <div className="block-actions">
        {exercise.referenceAudio && <Listen text={text('listenToRoot')} request={exercise.referenceAudio} onPlay={onPlay} />}
        {exercise.audio && <Listen text={text('listen')} request={exercise.audio} onPlay={onPlay} />}
      </div>}
      {response}
      <p className="block-answer" aria-live="polite">{selected}</p>
      <div className="block-actions">
        <Button label={text('checkAnswer')} tone="amber" disabled={locked} onActivate={() => dispatch({ type: 'submit' })} />
        <Button label={text('clearAnswer')} tone="dark" disabled={locked} onActivate={() => dispatch({ type: 'clear' })} />
        {block.type !== 'independent-practice' && exercise.hints.length > 0 &&
          <Button label={text('hint')} disabled={locked || current.hintsUsed >= exercise.hints.length} onActivate={() => dispatch({ type: 'hint' })} />}
      </div>
      <p className="block-hint" lang={contentLanguage} aria-live="polite">{exercise.hints.slice(0, current.hintsUsed).join(' ')}</p>
      <p role="status" className="block-result" data-tone={current.correct ? 'success' : 'retry'}>
        {current.checked && <>
          <span aria-hidden="true">{current.correct ? '✓ ' : '↺ '}</span>
          <span lang={contentLanguage}>{current.correct ? exercise.feedback.correct : exercise.feedback.incorrect}</span>
          {exhausted && ` ${text(inLesson ? 'exhaustedLesson' : 'exhaustedPreview')}`}
        </>}
      </p>
    </>;
  }

  switch (block.type) {
    case 'definition': return <><strong lang={contentLanguage}>{block.config.term}</strong><Copy config={block.config} text={text} lang={contentLanguage} /></>;
    case 'hint': return <details lang={contentLanguage}><summary>{block.title}</summary><p>{block.config.text}</p></details>;
    case 'audio-example': return <><Copy config={block.config} text={text} lang={contentLanguage} /><div className="block-actions">
      <Listen text={text('listen')} request={block.config} onPlay={onPlay} onInteraction={() => dispatch({ type: 'interact' })} />
    </div></>;
    case 'comparison': return <><Copy config={block.config} text={text} lang={contentLanguage} />{block.config.examples.map((example, index) =>
      <section key={index} className="block-comparison"><h3 lang={contentLanguage}>{example.label}</h3><Copy config={example} text={text} lang={contentLanguage} />
        <div className="block-actions"><Listen text={text('listenToClip', { label: example.label })} request={example} onPlay={onPlay}
          onInteraction={() => dispatch({ type: 'interact', example: index })} /></div>
      </section>)}</>;
    case 'interactive-demonstration': {
      const demo = block.config;
      if (demo.component === 'rhythm') {
        const defaults = defaultPattern(RHYTHM_METERS[demo.meter]);
        return <><Copy config={demo} text={text} lang={contentLanguage} />
          {rhythmAudio && <RhythmPlayground audio={rhythmAudio} initialMeter={demo.meter} initialBpm={demo.bpm}
            initialMode={demo.mode} initialGuide={demo.guide}
            initialPattern={{ accents: demo.accents ?? defaults.accents, bridges: demo.bridges ?? defaults.bridges }}
            onPlayRequested={() => dispatch({ type: 'interact' })} />}
        </>;
      }
      const value = state.value ?? (demo.component === 'interval' ? demo.value ?? 0 : 0);
      return <><Copy config={demo} text={text} lang={contentLanguage} />
        {demo.component === 'interval' ? <>
          <div className={styles.intervalDial}>
            <RotaryKnob min={0} max={12} positions={13} label={block.title} value={value} unit={` ${text('semitones')}`}
              onValueInput={({ value }) => dispatch({ type: 'interact', value })} />
          </div>
          <p>{text('semitoneCount', { count: value })}</p>
          <div className="block-actions"><Listen text={text('listen')} request={{ notes: [demo.rootMidi, demo.rootMidi + value], pattern: 'sequence', durationMs: 500 }}
            onPlay={onPlay} onInteraction={() => dispatch({ type: 'interact' })} /></div>
        </> : demo.component === 'explainer' ? <TheoryExplainer intervals={demo.intervalStructure}
          onStart={() => { onStopPlayback?.(); onStartPlayback?.(); dispatch({ type: 'interact' }); }}
          onFrame={({ notes, duration }) => { if (notes?.length) onPlay?.({ notes, pattern: 'together', durationMs: duration }); }}
          onStop={onStopPlayback} /> : instrument(demo.component)}
      </>;
    }
    default: return 'text' in config ? <Copy config={config} text={text} lang={contentLanguage} /> : null;
  }
}

function Listen({ text, request, onPlay, onInteraction }: { text: string; request: BlockAudioRequest; onPlay?: LearningBlockProps['onPlay']; onInteraction?: () => void }) {
  return <Button label={text} tone="amber" onActivate={() => {
    onPlay?.({ notes: [...request.notes], pattern: request.pattern, durationMs: request.durationMs });
    onInteraction?.();
  }} />;
}

/** Storybook and application render the same presentation and instrument controls. */
export function LearningBlock({ inLesson = false, ...props }: LearningBlockProps) {
  const locale = useNotaLocale();
  const { block, text = learningBlockText(locale.language), contentLanguage } = props;
  return <div className={styles.host}>
    <section className="learning-block" data-block-id={block.id} data-block-type={block.type} data-tone={block.type === 'feedback' ? block.config.tone : undefined}>
      {!inLesson && <p className="kit-eyebrow">{locale.text(block.type.replaceAll('-', ' '))}</p>}
      <h2 lang={contentLanguage}>{block.title}</h2>
      <BlockContent key={JSON.stringify([block.id, block.type])} {...props} text={text} inLesson={inLesson} />
    </section>
  </div>;
}
