import { Component, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type MouseEvent, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { lessonVersionKey } from '@nota/core/content';
import { pilotLearningPolicy } from '@nota/core/learning';
import { createBrowserAudio, type BrowserAudioService } from '@nota/platform/audio';
import {
  defaultPreferences, localGuest, openBrowserLearnerRepository,
  type LearnerDocument, type LearnerRepository, type Preferences,
} from '@nota/platform/learner';
import { Button, Dialog, Select, SteppedFader, Switch } from '@nota/ui-kit/primitives';
import { CourseDetails, CourseTile } from '@nota/ui-kit/patterns';
import { InteractionSoundScope } from '@nota/ui-kit/sound';
import { alternateInstruments, course, locales } from './catalog';
import { initializeLocale, translator } from './i18n';
import { createLessonWriter } from './lesson-writer';
import { SaveStatus } from './save-status';
import { LessonPage, type LessonPageProps } from './lesson-page';
import { coursesUrl, courseUrl, followLink, lessonUrl, normalizeEntry, useRoute } from './routes';
import { NotaLocaleProvider } from '@nota/ui-kit/locale';
import { Playground, playgroundTitle } from './playground';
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
        repository = await openBrowserLearnerRepository(await localGuest.current(), course.lessons);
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
  const courseTitle = preferences.language === 'ru' ? locales.ru.title : course.title;
  const { audio, repository } = services;

  useLayoutEffect(() => {
    const title = route.page === 'playground' ? playgroundTitle(tool, preferences.language)
      : route.page === 'about' ? 'About Nota' : lesson?.title ?? (route.page === 'course' ? courseTitle : translator(preferences.language)('courses'));
    document.title = `${title} · Nota`;
  }, [route.page, tool, lesson, preferences.language, courseTitle]);

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    if (!initialRoute.current) main.current?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
    initialRoute.current = false;
    return () => audio.stop();
  }, [route.page, tool, lessonId, audio]);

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
    if (href.startsWith(courseUrl + '/lessons/') || href === '/student/playground/piano-roll' ||
      href === '/student/playground/guitar-fretboard') audio.prepare();
    followLink(href);
  }

  const lessons = course.lessons.map(item => ({
    id: item.id,
    title: { en: item.title, ru: locales.ru.lessons[item.id] },
    state: pilotLearningPolicy.lessonStatus(item, learner),
    href: lessonUrl(item.id),
  }));
  const resume = lessons.find(item => item.state === 'in-progress');
  const courseModel = {
    ...course,
    title: { en: course.title, ru: locales.ru.title },
    description: { en: course.description, ru: locales.ru.description },
    introduction: locales.introduction,
    lessons,
    completed: lessons.filter(item => item.state === 'completed').length,
    total: lessons.length,
  };

  return <NotaLocaleProvider value={{ language: preferences.language, notation: preferences.notation }}>
    <InteractionSoundScope sound={{ play: audio.cue, noteOn: audio.noteOn, noteOff: ({ voiceId }) => audio.noteOff(voiceId) }}>
      <div className="nota-theme nota-components application" data-nota-theme={preferences.theme} lang={preferences.language} onClick={navigate}>
        <a className="skip-link" href="#main">{text('skipToContent')}</a>
        <header className="app-header">
          <div className="app-header-inner">
            <a className="wordmark" href={coursesUrl} aria-label={`Nota · ${text('courses')}`}>Nota<span aria-hidden="true">.</span></a>
            <AudioStatus audio={audio} preferences={preferences}
              playable={!!lesson || tool === 'piano-roll' || tool === 'guitar-fretboard'} />
            <Button label={text('preferences')} tone="dark" onActivate={() => openPreferences(true)} />
          </div>
        </header>
        <main className="workspace" id="main" tabIndex={-1} ref={main}>
          <SaveStatus activeLesson={lesson} writer={writer} text={text} onSaved={onSaved} />
          <PageBoundary key={`${route.page}:${lessonId ?? tool ?? ''}`} text={text}>
            {route.page === 'courses' && <><h1 tabIndex={-1}>{text('courses')}</h1>
              <div className="course-grid"><CourseTile contentLanguage="en" course={courseModel} locale={preferences.language} href={courseUrl} /></div>
              <nav className="workspace-links">
                <a className="back-link" href="/student/playground">{playgroundTitle(undefined, preferences.language)}</a>
                <a className="back-link" href="/about">{text('about')}</a>
                <a className="back-link" href="/research.html" target="_self">{text('exportStudy')}</a>
              </nav>
            </>}
            {route.page === 'playground' && <Playground key={tool} id={tool} preferences={preferences} audio={audio}
              onLabelsChange={labels => updatePreferences({ labels })} />}
            {route.page === 'about' && <section className="about" lang="en">
              <h1 tabIndex={-1}>About Nota</h1>
              <p>I kept explaining the same bits of music theory, so I made a place to put those explanations. Now I can send a link, and you can come back to a lesson whenever you need it.</p>
              <p>Nota is a non-profit project. There are no ads, and I don’t sell your data.</p>
              <p>I built it for fun. If it saves you a headache the next time you’re trying to work out an interval or build a chord, that’s plenty.</p>
            </section>}
            {route.page === 'course' && <>
              <div className="lesson-actions">
                <a className="back-link" href={coursesUrl}>← {text('backToCourses')}</a>
                {resume && <a className="back-link" href={resume.href}>
                  <span>{text('resumeLesson')} · {preferences.language === 'ru' && resume.title.ru
                    ? resume.title.ru : <span lang="en">{resume.title.en}</span>} →</span>
                </a>}
              </div>
              <CourseDetails embedded contentLanguage="en" course={courseModel} locale={preferences.language} />
            </>}
            {lesson && <LessonPage key={lesson.id} lesson={lesson} document={learner} writer={writer} instrument={alternateInstruments.has(lesson.id) ? preferences.instrument : undefined} audio={audio} language={preferences.language} text={text} onSaved={onSaved} />}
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
