import { Component, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type MouseEvent, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { lessonVersionKey } from '@nota/core/content';
import { createBrowserAudio, type BrowserAudioService } from '@nota/platform/audio';
import {
  defaultPreferences, localGuest, openBrowserLearnerRepository,
  type LearnerDocument, type LearnerRepository, type Preferences,
} from '@nota/platform/learner';
import { Button, Dialog, Select, SteppedFader, Switch } from '@nota/ui-kit/primitives';
import { CourseCatalog, CourseDetails, WorkspaceNavigation } from '@nota/ui-kit/patterns';
import { InteractionSoundScope } from '@nota/ui-kit/sound';
import { publications, publishedLessons } from './catalog';
import { courseAction, courseModel } from './course-model';
import { initializeLocale, translator } from './i18n';
import { createLessonWriter } from './lesson-writer';
import { SaveStatus } from './save-status';
import { LessonPage, type LessonPageProps } from './lesson-page';
import { coursesUrl, courseUrl, followLink, normalizeEntry, useRoute } from './routes';
import { NotaLocaleProvider } from '@nota/ui-kit/locale';
import { Playground, playgroundBackLabel, playgroundTitle, playgroundUrl } from './playground';
import '@nota/ui-kit/theme.css';
import './shell.css';

const initialText = translator(defaultPreferences.language);

class PageBoundary extends Component<{ children: ReactNode; text: typeof initialText }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    const { children, text } = this.props;
    if (!this.state.failed) return children;
    return <><h1 tabIndex={-1}>{text('pageUnavailable')}</h1><p role="alert">{text('pageLoadError')}</p>
      <a className="back-link" href={coursesUrl}>{text('backToCourses')}</a></>;
  }
}

interface Services { repository: LearnerRepository; audio: BrowserAudioService; document: LearnerDocument; }

function audioSettings(preferences: Preferences) {
  return { muted: !preferences.sound, volume: preferences.volume, feedback: preferences.feedback };
}

function Bootstrap() {
  const [services, setServices] = useState<Services>();
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let disposed = false;
    let repository: LearnerRepository | undefined;
    let audio: BrowserAudioService | undefined;
    async function initialize() {
      try {
        repository = await openBrowserLearnerRepository(await localGuest.current(), publishedLessons);
        if (disposed) { repository.dispose(); return; }
        const document = await repository.read();
        if (disposed) return;
        initializeLocale(document.preferences);
        audio = createBrowserAudio(audioSettings(document.preferences));
        setServices({ repository, audio, document });
      } catch (error) {
        repository?.dispose();
        if (!disposed) { console.error(error); setFailed(true); }
      }
    }
    void initialize();
    return () => { disposed = true; audio?.dispose(); repository?.dispose(); };
  }, [retry]);

  if (services) return <Workspace services={services} />;
  return <div className="nota-theme nota-components application" data-nota-theme="dark"><main className="workspace">
    {failed ? <><h1>{initialText('pageUnavailable')}</h1>
      <p role="alert">{initialText('pageLoadError')}</p>
      <Button label={initialText('tryAgain')} onActivate={() => { setFailed(false); setRetry(current => current + 1); }} />
    </> : <p role="status">{initialText('loadingNota')}</p>}
  </main></div>;
}

// F02/F05 Keep the unlock action in the header so readiness never moves a held key.
function AudioStatus({ audio, preferences, playable }: Pick<Services, 'audio'> & { preferences: Preferences; playable: boolean }) {
  const state = useSyncExternalStore(audio.subscribe, audio.getState);
  const text = translator(preferences.language);
  const retry = state === 'failed' || state === 'interrupted';
  if (!preferences.sound || !preferences.volume || (!playable && !retry)) return null;
  return <div data-audio-state={state} role="status">
    {state !== 'running' && <Button
      label={text(retry ? 'retryAudio' : state === 'requested' ? 'startingAudio' : 'enableAudio')}
      onActivate={() => {
        // With feedback enabled the button's press cue already requests activation.
        if (!preferences.feedback) audio.prepare();
      }} />}
  </div>;
}

function Workspace({ services }: { services: Services }) {
  const [learner, setLearner] = useState(services.document);
  const [writer] = useState(() => createLessonWriter(services.repository));
  const [preferencesOpen, openPreferences] = useState(false);
  const [preferencesError, setPreferencesError] = useState(false);
  const route = useRoute();
  const main = useRef<HTMLElement>(null);
  const initialRoute = useRef(true);
  const { preferences } = learner;
  const text = translator(preferences.language);
  const lesson = route.page === 'lesson' ? route.lesson : undefined;
  const lessonId = lesson?.id;
  const tool = route.page === 'playground' ? route.id : undefined;
  const publication = route.page === 'course' || route.page === 'lesson' ? route.publication : undefined;
  const detail = route.page === 'course' ? courseModel(route.publication, learner) : undefined;
  const courseTitle = preferences.language === 'ru' ? detail?.title.ru : detail?.title.en;
  const playable = tool === 'piano-roll' || tool === 'guitar-fretboard';
  // Keep the same control tree and focus when only the instrument changes.
  const destination = playable ? 'instrument' : lessonId ?? tool;
  const backLabel = lesson ? text('backToCourse') : detail ? text('backToCourses')
    : tool ? playgroundBackLabel(preferences.language) : undefined;
  const currentId = route.page === 'playground' ? 'playground'
    : route.page === 'courses' || publication ? 'courses' : undefined;
  const links = [
    { id: 'courses', label: text('courses'),
      href: lesson && publication ? courseUrl(publication.course.id) : coursesUrl },
    { id: 'playground', label: playgroundTitle(undefined, preferences.language), href: playgroundUrl },
  ];
  const { audio, repository } = services;

  useLayoutEffect(() => {
    const title = route.page === 'playground' ? playgroundTitle(tool, preferences.language)
      : route.page === 'about' ? 'About Nota' : route.page === 'missing' ? text('pageUnavailable') : lesson?.title ?? courseTitle ?? text('courses');
    document.title = `${title} · Nota`;
  }, [route.page, tool, lesson, preferences.language, courseTitle]);

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    if (!initialRoute.current) main.current?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
    initialRoute.current = false;
  }, [route.page, destination, publication]);

  useLayoutEffect(() => () => audio.stop(), [route.page, tool, lessonId, audio]);

  function updatePreferences(patch: Partial<Preferences>, persist = true) {
    const next = { ...preferences, ...patch };
    if ('language' in patch || 'notation' in patch) initializeLocale(next);
    audio.configure(audioSettings(next));
    setLearner(current => ({ ...current, preferences: { ...current.preferences, ...patch } }));
    if (persist) {
      setPreferencesError(false);
      void repository.savePreferences(patch).catch(() => setPreferencesError(true));
    }
  }

  const onSaved: LessonPageProps['onSaved'] = (session, revision, completedAt) => {
    const key = lessonVersionKey({ id: session.lessonId, contentVersion: session.contentVersion });
    setLearner(current => ({
      ...current,
      sessions: { ...current.sessions, [key]: session },
      attempts: { ...current.attempts, ...Object.fromEntries(session.attempts.map(attempt => [attempt.attemptId, {
        ...attempt, lessonId: session.lessonId, contentVersion: session.contentVersion,
      }])) },
      revisions: { ...current.revisions, [key]: revision },
      completions: completedAt && !current.completions[key] ? {
        ...current.completions,
        [key]: { lessonId: session.lessonId, contentVersion: session.contentVersion, runId: session.runId, completedAt },
      } : current.completions,
    }));
  };

  function navigate(event: MouseEvent) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element).closest('a[href]');
    const href = link?.getAttribute('href');
    if (!href?.startsWith('/') || href.startsWith('//') || link?.hasAttribute('target') || link?.hasAttribute('download')) return;
    event.preventDefault();
    if ((href.startsWith(coursesUrl + '/') && href.includes('/lessons/')) ||
      href === playgroundUrl + '/piano-roll' || href === playgroundUrl + '/guitar-fretboard') audio.prepare();
    followLink(href);
  }

  return <NotaLocaleProvider value={{ language: preferences.language, notation: preferences.notation }}>
    <InteractionSoundScope sound={{ play: audio.cue, noteOn: audio.noteOn, noteOff: ({ voiceId }) => audio.noteOff(voiceId) }}>
      <div className="nota-theme nota-components application" data-nota-theme={preferences.theme} lang={preferences.language} onClick={navigate}>
        <a className="skip-link" href="#main">{text('skipToContent')}</a>
        <WorkspaceNavigation label={text('workspace')} homeHref={coursesUrl} links={links}
          currentId={currentId} backLabel={backLabel} actions={<>
            <AudioStatus audio={audio} preferences={preferences} playable={!!lesson || playable} />
            <Button label={text('preferences')} tone="dark" onActivate={() => openPreferences(true)} />
          </>} />
        <main className="workspace" data-page={route.page} id="main" tabIndex={-1} ref={main}>
          <SaveStatus activeLesson={lesson} writer={writer} text={text} onSaved={onSaved} />
          <PageBoundary key={`${route.page}:${destination ?? publication?.course.id ?? ''}`} text={text}>
            {route.page === 'courses' && <>
              <h1 className="workspace-heading" tabIndex={-1}>{text('courses')}</h1>
              <CourseCatalog contentLanguage="en" courses={publications.map(entry => courseModel(entry, learner))} />
              <footer className="workspace-links">
                <a className="back-link" href="/about">{text('about')}</a>
                <a className="back-link" href="/research.html" target="_self">{text('exportStudy')}</a>
              </footer>
            </>}
            {route.page === 'playground' && <Playground id={tool} preferences={preferences} audio={audio}
              onLabelsChange={labels => updatePreferences({ labels })} />}
            {route.page === 'about' && <section className="about" lang="en">
              <h1 tabIndex={-1}>About Nota</h1>
              <p>I kept explaining the same bits of music theory, so I made a place to put those explanations. Now I can send a link, and you can come back to a lesson whenever you need it.</p>
              <p>Nota is a non-profit project. There are no ads, and I don’t sell your data.</p>
              <p>I built it for fun. If it saves you a headache the next time you’re trying to work out an interval or build a chord, that’s plenty.</p>
            </section>}
            {detail && <CourseDetails embedded contentLanguage="en" course={detail} action={courseAction(detail, text)} />}
            {lesson && publication && <LessonPage key={lesson.id} lesson={lesson} courseUrl={courseUrl(publication.course.id)}
              document={learner} writer={writer} audio={audio} language={preferences.language} text={text} onSaved={onSaved}
              instrument={publication.manifest.lessons.find(item => item.id === lesson.id)?.alternateInstrument
                ? preferences.instrument : undefined} />}
            {route.page === 'missing' && <><h1 tabIndex={-1}>{text('pageUnavailable')}</h1><a className="back-link" href={coursesUrl}>{text('backToCourses')}</a></>}
          </PageBoundary>
        </main>
        <Dialog open={preferencesOpen} title={text('preferences')} onOpenChange={openPreferences}>
          <div className="preferences-fields">
            <Select label={text('theme')} value={preferences.theme} options={[{ value: 'dark', label: text('dark') }, { value: 'light', label: text('light') }]}
              onValueChange={value => { if (value === 'dark' || value === 'light') updatePreferences({ theme: value }); }} />
            <Select label={text('language')} value={preferences.language} options={[{ value: 'en', label: 'English' }, { value: 'ru', label: 'Русский' }, { value: 'es', label: 'Español' }]}
              onValueChange={value => { if (value === 'en' || value === 'ru' || value === 'es') updatePreferences({ language: value }); }} />
            <Select label={text('noteNames')} value={preferences.notation} options={[{ value: 'letters', label: text('letters') }, { value: 'solfege', label: text('solfege') }]}
              onValueChange={value => { if (value === 'letters' || value === 'solfege') updatePreferences({ notation: value }); }} />
            <Select label={text('instrument')} value={preferences.instrument ?? 'piano'} options={[{ value: 'piano', label: text('piano') }, { value: 'fretboard', label: text('guitar') }]}
              onValueChange={value => { if (value === 'piano' || value === 'fretboard') { audio.stop(); updatePreferences({ instrument: value }); } }} />
            <div className="preferences-audio">
              <div className="preferences-switches">
                <Switch label={text('sound')} checked={preferences.sound} onCheckedChange={sound => updatePreferences({ sound })} />
                <Switch label={text('interfaceSounds')} checked={preferences.feedback} onCheckedChange={feedback => updatePreferences({ feedback })} />
              </div>
              <SteppedFader label={text('outputLevel')} min={0} max={100} step={1} value={preferences.volume}
                onValueInput={({ value }) => updatePreferences({ volume: value }, false)} onValueChange={({ value }) => updatePreferences({ volume: value })} />
            </div>
            {preferencesError && <p role="alert">{text('preferencesSaveError')}</p>}
            <Button label={text('close')} tone="dark" onActivate={() => openPreferences(false)} />
          </div>
        </Dialog>
      </div>
    </InteractionSoundScope>
  </NotaLocaleProvider>;
}

normalizeEntry();
createRoot(document.getElementById('root')!).render(<Bootstrap />);
