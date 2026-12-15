import { useReducer, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fireEvent } from 'storybook/test';
import { loadLesson } from '@nota/core/content';
import { LessonEngine, type LessonAction } from '@nota/core/lesson';
import { lessonTemplates, validationLessons } from '../../../../curriculum/unpublished/lesson-content.js';
import { Button, Select, TextField } from '../primitives';
import { useScopedAudio } from '../sound/scopedAudio';
import { LearningBlock } from './LearningBlock';

const fixtures = [...lessonTemplates, ...validationLessons].map(item => loadLesson(item));
const options = fixtures.map(({ id, title }) => ({ label: title, value: id }));
const actions = { display: 'flex', flexWrap: 'wrap', gap: 'var(--nota-space-3)' } as const;

function download(text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'lesson.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** This draft never enters a learner repository or the published course catalog. */
function Authoring() {
  const [draft, setDraft] = useState(() => JSON.stringify(fixtures[0], null, 2));
  const [error, setError] = useState('');
  const [engine, setEngine] = useState(() => new LessonEngine(fixtures[0], { runId: 'draft-1' }));
  const [, redraw] = useReducer(value => value + 1, 0);
  const audio = useScopedAudio({ muted: false, volume: 65, feedback: true });
  const { block, progress, lesson } = engine;
  const last = progress.currentBlockIndex === lesson.blocks.length - 1;
  const acknowledge = block.completion === 'acknowledge';

  function dispatch(action: LessonAction) {
    if (action.type === 'previous' || action.type === 'next') audio.current?.stop();
    engine.act(action);
    redraw();
  }

  function preview(source: string) {
    try {
      const definition = loadLesson(JSON.parse(source));
      audio.current?.stop();
      setEngine(new LessonEngine(definition, { runId: crypto.randomUUID() }));
      setError('');
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    }
  }

  function replace(source: string) {
    setDraft(source);
    preview(source);
  }

  return <section lang="en" aria-label="Lesson authoring" style={{
    display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 25rem), 1fr))',
    gap: 'var(--nota-space-5)', padding: 'var(--nota-space-4)', alignItems: 'start',
  }}>
    <div style={{ display: 'grid', gap: 'var(--nota-space-3)', minWidth: 0 }}>
      <h1>Lesson Playground</h1>
      <Select label="Replace draft with an example" options={options} value={null} placeholder="Choose a template or prototype"
        onValueChange={id => {
          const selected = fixtures.find(item => item.id === id);
          if (selected) replace(JSON.stringify(selected, null, 2));
        }} />
      <TextField label="Open local JSON" type="file" accept=".json,application/json"
        onChange={async event => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (!file) return;
          try { replace(await file.text()); }
          catch { setError('The selected file could not be read.'); }
        }} />
      <TextField label="Lesson JSON" multiline rows={12} spellCheck={false} value={draft}
        error={error} hint="Changes stay in this tab. Download your draft before leaving."
        style={{ fontFamily: 'var(--nota-font-mono)', whiteSpace: 'pre', fontSize: '0.875rem' }}
        onChange={event => setDraft(event.currentTarget.value)} />
      <div style={actions}>
        <Button label="Validate & preview" tone="amber" onActivate={() => preview(draft)} />
        <Button label="Download JSON" onActivate={() => download(draft)} />
      </div>
    </div>
    <div style={{ minWidth: 0 }}>
      <p role="status">{lesson.title} · Block {progress.currentBlockIndex + 1} of {lesson.blocks.length}
        {progress.complete && ' · Complete'}</p>
      <LearningBlock key={JSON.stringify([engine.runId, block.id])}
        block={block} exercises={lesson.exercises} contentLanguage="en"
        interaction={{ state: engine.blockState, dispatch }}
        onPlay={request => audio.current?.play(request)}
        onStartPlayback={() => audio.current?.prepare()}
        onStopPlayback={() => audio.current?.stop()}
        onNoteOn={note => audio.current?.noteOn(note)}
        onNoteOff={({ voiceId }) => audio.current?.noteOff(voiceId)} />
      <div style={actions}>
        <Button label="Previous" disabled={progress.currentBlockIndex === 0} onActivate={() => dispatch({ type: 'previous' })} />
        {(!last || acknowledge) && <Button label={last ? 'Finish' : 'Next'} tone="amber"
          disabled={(!acknowledge && !engine.canAdvance) || (last && progress.completedBlockIds.includes(block.id))}
          onActivate={() => {
            if (acknowledge) dispatch({ type: 'acknowledge' });
            if (!last) dispatch({ type: 'next' });
          }} />}
        <Button label="Restart preview" tone="dark" onActivate={() => preview(JSON.stringify(lesson))} />
      </div>
      <details>
        <summary>Progress and attempts</summary>
        <pre style={{ overflow: 'auto' }}>{JSON.stringify(progress, null, 2)}</pre>
      </details>
    </div>
  </section>;
}

const meta = { title: '06 Learning Blocks/Lesson Playground', component: Authoring } satisfies Meta<typeof Authoring>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Editor: Story = {};

export const ValidateDraft: Story = {
  globals: { language: 'en' },
  async play({ canvas, userEvent }) {
    const editor = canvas.getByLabelText('Lesson JSON');
    const validate = canvas.getByRole('button', { name: 'Validate & preview' });
    const first = fixtures[0];
    await fireEvent.change(editor, { target: { value: '{}' } });
    await userEvent.click(validate);
    await expect(canvas.getByRole('alert')).toHaveTextContent('schemaVersion');
    await expect(canvas.getByText(first.blocks[0].title, { selector: 'h2' })).toBeVisible();
    await fireEvent.change(editor, { target: { value: JSON.stringify(fixtures[1]) } });
    await userEvent.click(validate);
    await expect(canvas.queryByRole('alert')).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
    await expect(canvas.getByRole('button', { name: 'Check answer' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Restart preview' }));
    await expect(canvas.getByRole('button', { name: 'Previous' })).toBeDisabled();
  },
};
