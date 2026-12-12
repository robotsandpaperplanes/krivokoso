import { useLayoutEffect, useRef, useState } from 'react';
import { lessonVersionKey } from '@nota/core/content';
import { LessonEngine, type LessonAction, type LessonState } from '@nota/core/lesson';
import type { LessonDefinition } from '@nota/core/contracts';
import type { AudioService } from '@nota/platform/audio';
import { LessonWriteConflict, type LearnerDocument, type Preferences } from '@nota/platform/learner';
import { Button, ProgressIndicator } from '@nota/ui-kit/primitives';
import { LearningBlock } from '@nota/ui-kit/learning';
import { blockTranslator, type translator } from './i18n';
import { courseUrl } from './routes';
import type { LessonWriter } from './lesson-writer';

export interface LessonPageProps {
  lesson: LessonDefinition;
  document: LearnerDocument;
  writer: LessonWriter;
  instrument?: Preferences['instrument'];
  audio: AudioService;
  text: ReturnType<typeof translator>;
  language: Preferences['language'];
  onSaved: (state: LessonState, revision: number, completedAt?: string) => void;
}

export function LessonPage(props: LessonPageProps) {
  const key = lessonVersionKey(props.lesson);
  const channel = props.writer.current(props.lesson);
  const saved = channel?.session ?? props.document.sessions[key];
  const [restored, setRestored] = useState(() => {
    try { return new LessonEngine(props.lesson, saved ? { saved } : { runId: crypto.randomUUID() }); }
    catch (error) {
      if (saved === undefined) throw error;
      return null;
    }
  });
  function restart() {
    props.audio.stop();
    const engine = new LessonEngine(props.lesson, { runId: crypto.randomUUID() });
    const state = engine.serialize();
    // Persist the new cursor immediately, even when the learner exits before the first action.
    void props.writer.save(state, props.document.revisions[key] ?? 0)
      .then(revision => props.onSaved(state, revision), () => { /* LessonJourney observes this pending write. */ });
    setRestored(engine);
  }

  if (!restored) return <>
    <h1 tabIndex={-1}>{props.lesson.title}</h1>
    <p role="alert">{props.text('sessionRestoreError')}</p>
    <Button label={props.text('restartSession')} onActivate={restart} />
  </>;

  return <LessonJourney key={restored.runId} {...props} restart={restart} engine={restored} initialRevision={props.document.revisions[key] ?? 0}
    completedAt={props.document.completions[key]?.completedAt} resumeCompletion={channel?.completedAt} pendingWrite={channel?.pending} initialFailure={channel?.failure} />;
}

function LessonJourney({ engine, restart, initialRevision, completedAt, resumeCompletion, pendingWrite, initialFailure, writer, instrument, audio, language, text, onSaved }: LessonPageProps & {
  engine: LessonEngine; restart: () => void; initialRevision: number; completedAt?: string; resumeCompletion?: string; pendingWrite?: Promise<number>; initialFailure?: unknown;
}) {
  const [, redraw] = useState(0);
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error' | 'conflict'>(() => initialFailure instanceof LessonWriteConflict ? 'conflict' : initialFailure ? 'error' : pendingWrite ? 'saving' : 'idle');
  const [finished, setFinished] = useState(() => engine.progress.complete && Boolean(completedAt));
  const pendingCompletion = useRef(resumeCompletion);
  const generation = useRef(0);
  const heading = useRef<HTMLDivElement>(null);
  const initialBlock = useRef(true);
  const mounted = useRef(false);
  const { currentBlockIndex, completedBlockIds } = engine.progress;
  const { block, lesson } = engine;
  const last = currentBlockIndex === lesson.blocks.length - 1;
  const canFinish = lesson.completion.requiredBlockIds.every(id => completedBlockIds.includes(id) || (id === block.id && block.completion === 'acknowledge'));

  useLayoutEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; audio.stop(); };
  }, [audio]);

  useLayoutEffect(() => {
    if (completedAt && engine.progress.complete) setFinished(true);
  }, [completedAt, engine]);

  useLayoutEffect(() => {
    if (initialBlock.current) { initialBlock.current = false; return; }
    heading.current?.focus();
  }, [block.id, finished]);

  useLayoutEffect(() => {
    if (!pendingWrite) return;
    const request = generation.current;
    let observing = true;
    void pendingWrite.then(() => {
      if (observing && generation.current === request) setStatus('saved');
    }, error => {
      if (observing && generation.current === request) {
        setStatus(error instanceof LessonWriteConflict ? 'conflict' : 'error');
      }
    });
    return () => { observing = false; };
  }, [pendingWrite]);

  function save(retry = false) {
    const state = engine.serialize();
    const completion = pendingCompletion.current;
    setStatus('saving');
    const request = ++generation.current;
    void writer.save(state, initialRevision, completion, retry).then(revision => {
      onSaved(state, revision, completion);
      if (mounted.current && generation.current === request) {
        setStatus('saved');
        if (completion) setFinished(true);
      }
    }, error => {
      if (mounted.current && generation.current === request) {
        setStatus(error instanceof LessonWriteConflict ? 'conflict' : 'error');
      }
    });
  }

  function dispatch(action: LessonAction) {
    if (pendingCompletion.current || status === 'conflict') return;
    if (action.type === 'next' || action.type === 'previous') audio.stop();
    engine.act(action);
    redraw(value => value + 1);
    save();
  }

  function next() {
    if (pendingCompletion.current || status === 'conflict') return;
    if (block.completion === 'acknowledge') engine.act({ type: 'acknowledge' });
    if (!last) { dispatch({ type: 'next' }); return; }
    if (!engine.progress.complete) return;
    audio.stop();
    pendingCompletion.current ??= new Date().toISOString();
    save();
  }

  return <>
    <a className="back-link" href={courseUrl}>← {text('backToCourse')}</a>
    <h1 lang="en" tabIndex={-1}>{lesson.title}</h1>
    {finished ? <section className="completion" ref={heading} tabIndex={-1} aria-labelledby="completed-heading">
      <h2 id="completed-heading">{text('lessonComplete')}</h2>
      <p lang="en">{lesson.description}</p>
      <div className="lesson-actions">
        <a className="back-link" href={courseUrl}>{text('returnToCourse')} →</a>
        <Button label={text('repeatLesson')} tone="dark" onActivate={restart} />
      </div>
    </section> : <>
      <div className="lesson-progress">
        <p>{text('lessonStep', { current: currentBlockIndex + 1, total: lesson.blocks.length })}</p>
        <ProgressIndicator label={text('lessonProgress')} value={completedBlockIds.length} max={lesson.blocks.length} />
      </div>
      <div className="block-focus" ref={heading} tabIndex={-1} aria-label={block.title}>
        <LearningBlock key={block.id} block={block} exercises={lesson.exercises} inLesson text={blockTranslator(language)} contentLanguage="en" instrumentPreference={instrument}
          interaction={{ state: engine.blockState, dispatch }}
          onPlay={audio.play} onStartPlayback={audio.prepare} onStopPlayback={audio.stop} onNoteOn={audio.noteOn} onNoteOff={({ voiceId }) => audio.noteOff(voiceId)} />
      </div>
      <nav className="lesson-actions" aria-label={text('lessonNavigation')}>
        <Button label={text('previous')} tone="dark" disabled={currentBlockIndex === 0 || Boolean(pendingCompletion.current) || status === 'conflict'} onActivate={() => dispatch({ type: 'previous' })} />
        <Button label={text(last ? 'finishLesson' : 'next')} tone="amber"
          disabled={status === 'conflict' || (last ? !canFinish || Boolean(pendingCompletion.current) : block.completion !== 'acknowledge' && !engine.canAdvance)} onActivate={next} />
      </nav>
    </>}
    {status === 'saving' && <p className="save-state">{text('saving')}</p>}
    {status === 'saved' && <p className="save-state">{text('progressSaved')}</p>}
    {status === 'error' && <div className="save-state"><p role="alert">{text('progressSaveError')}</p>
      <Button label={text('tryAgain')} onActivate={() => save(true)} /></div>}
    {status === 'conflict' && <p className="save-state" role="alert">{text('progressConflict')}</p>}
  </>;
}
