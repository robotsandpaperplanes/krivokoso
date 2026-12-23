import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { lessonVersionKey } from '@nota/core/content';
import { LessonEngine, type LessonAction, type LessonState } from '@nota/core/lesson';
import type { LessonDefinition } from '@nota/core/contracts';
import type { AudioService } from '@nota/platform/audio';
import type { LearnerDocument, Preferences } from '@nota/platform/learner';
import { Button, ProgressIndicator } from '@nota/ui-kit/primitives';
import { LearningBlock } from '@nota/ui-kit/learning';
import { blockTranslator, type translator } from './i18n';
import { SaveNotice } from './save-status';
import type { LessonWrite, LessonWriter } from './lesson-writer';

export interface LessonPageProps {
  lesson: LessonDefinition;
  courseUrl: string;
  document: LearnerDocument;
  writer: LessonWriter;
  instrument?: Preferences['instrument'];
  audio: AudioService;
  text: ReturnType<typeof translator>;
  language: Preferences['language'];
  account?: boolean;
  onSaved: (state: LessonState, revision: number, completedAt?: string) => void;
}

export function LessonPage(props: LessonPageProps) {
  const key = lessonVersionKey(props.lesson);
  const write = useSyncExternalStore(props.writer.subscribe, props.writer.snapshot).get(key);
  const saved = write && write.status !== 'saved' ? write.session : props.document.sessions[key] ?? write?.session;
  const newSubmissionId = props.account ? () => crypto.randomUUID() : undefined;
  const touched = useRef(false);
  const [restored, setRestored] = useState(() => {
    try { return new LessonEngine(props.lesson, saved ? { saved, newSubmissionId } : { runId: crypto.randomUUID(), newSubmissionId }); }
    catch (error) {
      if (saved === undefined) throw error;
      return null;
    }
  });

  useLayoutEffect(() => {
    if (!props.account || touched.current || !saved ||
      JSON.stringify(restored?.serialize()) === JSON.stringify(saved)) return;
    try { setRestored(new LessonEngine(props.lesson, { saved, newSubmissionId })); }
    catch { setRestored(null); }
  }, [props.account, props.lesson, saved]);

  function restart() {
    touched.current = true;
    props.audio.stop();
    const engine = new LessonEngine(props.lesson, { runId: crypto.randomUUID(), newSubmissionId });
    const state = engine.serialize();
    // Persist the new cursor immediately, even when the learner exits before the first action.
    void props.writer.save(state, props.document.revisions[key] ?? 0)
      .then(revision => props.onSaved(state, revision), () => { /* Published by the writer. */ });
    setRestored(engine);
  }

  if (props.document.invalidLessonKeys.includes(key)) return <>
    <h1 lang="en" tabIndex={-1}>{props.lesson.title}</h1>
    <p role="alert">{props.text('damagedLesson')}</p>
  </>;

  if (!restored) return <>
    <h1 tabIndex={-1}>{props.lesson.title}</h1>
    <p role="alert">{props.text('sessionRestoreError')}</p>
    <Button label={props.text('restartSession')} onActivate={restart} />
  </>;

  return <LessonJourney key={restored.runId} {...props} restart={restart} engine={restored} initialRevision={props.document.revisions[key] ?? 0}
    startEditing={() => { touched.current = true; }}
    hasCredit={Boolean(props.document.completions[key])} write={write} />;
}

function LessonJourney({ courseUrl, engine, restart, initialRevision, hasCredit, write, writer, instrument, audio, language, text, onSaved, startEditing }: LessonPageProps & {
  engine: LessonEngine; restart: () => void; startEditing: () => void; initialRevision: number; hasCredit: boolean; write?: LessonWrite;
}) {
  const [, redraw] = useState(0);
  // First credit survives repeats, but this run must commit its own Finish.
  const finished = engine.progress.complete && hasCredit && (!write || write.status === 'saved');
  const locked = Boolean(write?.completedAt) || write?.status === 'conflict' || write?.status === 'unavailable';
  const heading = useRef<HTMLDivElement>(null);
  const initialBlock = useRef(true);
  const { currentBlockIndex, completedBlockIds } = engine.progress;
  const { block, lesson } = engine;
  const last = currentBlockIndex === lesson.blocks.length - 1;
  const canFinish = lesson.completion.requiredBlockIds.every(id => completedBlockIds.includes(id) || (id === block.id && block.completion === 'acknowledge'));

  useLayoutEffect(() => () => { audio.stop(); }, [audio]);

  useLayoutEffect(() => {
    if (initialBlock.current) { initialBlock.current = false; return; }
    heading.current?.focus();
  }, [block.id, finished]);

  function save(completion?: string) {
    startEditing();
    const state = engine.serialize();
    void writer.save(state, initialRevision, completion)
      .then(revision => onSaved(state, revision, completion), () => { /* Published by the writer. */ });
  }

  function dispatch(action: LessonAction) {
    if (locked) return;
    if (action.type === 'next' || action.type === 'previous') audio.stop();
    engine.act(action);
    redraw(value => value + 1);
    save();
  }

  function next() {
    if (locked) return;
    if (block.completion === 'acknowledge') engine.act({ type: 'acknowledge' });
    if (!last) { dispatch({ type: 'next' }); return; }
    if (!engine.progress.complete) return;
    audio.stop();
    save(new Date().toISOString());
  }

  return <>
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
        <Button label={text('previous')} tone="dark" disabled={currentBlockIndex === 0 || locked} onActivate={() => dispatch({ type: 'previous' })} />
        <Button label={text(last ? 'finishLesson' : 'next')} tone="amber"
          disabled={locked || (last ? !canFinish : block.completion !== 'acknowledge' && !engine.canAdvance)} onActivate={next} />
      </nav>
    </>}
    {write && <SaveNotice writer={writer} text={text} onSaved={onSaved} write={write} />}
  </>;
}
