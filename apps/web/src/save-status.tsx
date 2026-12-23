import { useLayoutEffect, useSyncExternalStore } from 'react';
import { lessonVersionKey } from '@nota/core/content';
import type { LessonDefinition, LessonState } from '@nota/core/contracts';
import { Button } from '@nota/ui-kit/primitives';
import { publishedLessons } from './catalog';
import type { translator } from './i18n';
import type { LessonWrite, LessonWriter } from './lesson-writer';

type SaveProps = {
  writer: LessonWriter;
  text: ReturnType<typeof translator>;
  onSaved: (state: LessonState, revision: number, completedAt?: string) => void;
};

export function SaveNotice({ writer, text, onSaved, write, title }: SaveProps & { write: LessonWrite; title?: string }) {
  const { status, session, completedAt } = write;
  const name = title && <><span lang="en">{title}</span> · </>;
  if (status === 'saved') return <p className="save-state">{text('progressSaved')}</p>;
  if (status === 'pending') return <p className="save-state" role="status">{name}<span>{text('saving')}</span></p>;

  const messages = { quota: 'progressQuota', error: 'progressSaveError', conflict: 'progressConflict', unavailable: 'storageUnavailable' } as const;
  function retry() {
    void writer.retry(write).then(revision => onSaved(session, revision, completedAt), () => { /* Published by the writer. */ });
  }
  return <div className="save-state">
    <p role="alert">{name}{text(messages[status])} {text('unsavedWarning')}</p>
    {(status === 'error' || status === 'quota') && <Button label={text('tryAgain')} onActivate={retry} />}
  </div>;
}

/** F04: the open lesson renders its own notice below its controls to keep input targets stable. */
export function SaveStatus({ activeLesson, ...props }: SaveProps & { activeLesson?: LessonDefinition }) {
  const { writer } = props;
  const writes = useSyncExternalStore(writer.subscribe, writer.snapshot);
  const unsaved = [...writes.values()].filter(write => write.status !== 'saved');
  const dirty = unsaved.length > 0;
  useLayoutEffect(() => {
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  return publishedLessons.map(lesson => {
    const key = lessonVersionKey(lesson);
    const write = writes.get(key);
    if (!write || write.status === 'saved' || lesson === activeLesson) return null;
    return <SaveNotice {...props} key={key} write={write} title={lesson.title} />;
  });
}
