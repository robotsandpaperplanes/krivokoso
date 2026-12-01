import './account-startup.js';
import { NOTE_NAMES, noteName, octave, SHORTCUTS, STRINGS, lessons, scoreTaps, LEGACY_PROGRESS_KEY, readLegacyProgress } from './music.js';
import { accountEntryLabel, accountSyncNotice, mountAccountUI } from './account-ui.js';
import { getAccountState } from './account-runtime.js';
import { learnerStorage, getLearnerPreferences, setLearnerPreferences } from './learner-storage.js';
import { musicAudio } from './audio.js';
import { getKitPreferences, KIT_PREFERENCE_KEY, kitText, refreshKitPreferences, setKitPreferences } from './kit-i18n.js';

const paths = {
  sprout: '<path d="M12 21v-8M12 16C5 16 3 12 3 7c6 0 9 3 9 9ZM12 12c0-6 3-9 9-9 0 6-3 9-9 9Z"/>',
  learn: '<path d="m3 8 9-5 9 5-9 5-9-5Z"/><path d="M6 10v7c4 3 8 3 12 0v-7M21 8v8"/>',
  practice: '<path d="M5 4v16M19 4v16M12 8v8M2 8v8M22 9v6M8 6v12M16 6v12"/>',
  progress: '<path d="M4 19V11M10 19V5M16 19V9M22 19H2"/>',
  arrow: '<path d="M5 12h14m-5-5 5 5-5 5"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  play: '<path d="m9 5 11 7-11 7V5Z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  note: '<path d="M9 17V5l11-2v12M9 8l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="16" rx="3" ry="2.5"/>',
  rhythm: '<path d="m5 19 5-15h4l5 15H5ZM12 16l5-9M9 22h6"/>',
  interval: '<path d="M5 18V9m14 6V3M5 9h7M12 3h7M4 21h3m10-3h4M9 13l3-3 3 3M12 10v9"/>',
  chord: '<path d="M7 20V5M12 17V3M17 20V5"/><circle cx="7" cy="13" r="3"/><circle cx="12" cy="8" r="3"/><circle cx="17" cy="13" r="3"/>',
  piano: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M8 5v14M13 5v14M18 5v14"/><path d="M8 5v7M13 5v7M18 5v7" stroke-width="3"/>',
  guitar: '<path d="m14 9 5-5 2 2-5 5m-2-2c-3-3-5-1-5 1-5-1-7 3-5 6l4 4c3 2 7 0 6-5 2 0 4-2 1-5Z"/><circle cx="10" cy="14" r="2"/><path d="m17 3 4 4"/>',
  volume: '<path d="M11 4 6 8H2v8h4l5 4V4Zm5 4a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  muted: '<path d="M11 4 6 8H2v8h4l5 4V4Zm5 5 6 6m0-6-6 6"/>',
  flame: '<path d="M13 2c1 5 6 7 6 12a7 7 0 0 1-14 0c0-3 2-5 4-7 0 3 1 4 2 4 2-3 2-6 2-9Z"/>',
  sparkle: '<path d="m12 3 2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4L12 3ZM20 2v4m-2-2h4"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  hint: '<path d="M9 18h6m-5 3h4M8 14a7 7 0 1 1 8 0c-1 1-1 2-1 2H9s0-1-1-2Z"/>',
  headphones: '<path d="M4 14v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="12" width="4" height="8" rx="2"/><rect x="17" y="12" width="4" height="8" rx="2"/>',
  reset: '<path d="M3 9a9 9 0 1 1 0 6M3 3v6h6"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  heart: '<path d="M20 5c-3-3-6-1-8 1-2-2-5-4-8-1s-2 6 0 8l8 7 8-7c2-2 3-5 0-8Z"/>',
};
const icon = (name, cls = '') => `<svg class="icon ${cls}" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.note}</svg>`;
const saved = readLegacyProgress();
const initialPreferences = getLearnerPreferences();
musicAudio.muted = initialPreferences.muted;
const state = {
  view: 'learn', instrument: initialPreferences.instrument, labels: initialPreferences.labels,
  completed: Array.isArray(saved.completed) ? saved.completed.filter(id => lessons.some(l => l.id === id)) : [],
  activity: Array.isArray(saved.activity) ? saved.activity.filter(d => typeof d === 'string') : [],
  sound: !initialPreferences.muted, bpm: initialPreferences.bpm, metronome: false,
  notesPlayed: Number.isFinite(saved.notesPlayed) ? saved.notesPlayed : 0, resume: legacyResume(saved.resume),
};
let currentLesson = null;
let lessonStep = 0;
let answer = [];
let selectedChord = [];
let selectedFrets = [];
let stepDone = false;
let demoPlaying = false;
let noteTimers = new Map();
let timers = [];
let metroTimer = null;
let toastTimer;
let returnFocus;
let rhythm = { running: false, targets: [], taps: [], start: 0, interval: 750, phase: 'ready', score: null };
const app = document.querySelector('#app');
const dialogRoot = document.querySelector('#dialog-root');
const hostedHomepage = Boolean(document.querySelector('script[src="/src/app.js"]'));
const homeLanguages = [['en', 'English'], ['ru', 'Русский'], ['es', 'Español']];
const courseLabels = { en: 'Courses', ru: 'Курсы', es: 'Cursos' };
const dateKey = () => new Date().toLocaleDateString('en-CA');
function persist(patch = {}, previous) {
  learnerStorage.setItem(LEGACY_PROGRESS_KEY, JSON.stringify({
    completed: state.completed, activity: state.activity, notesPlayed: state.notesPlayed, ...patch,
  }), previous ? { previous: JSON.stringify(previous) } : undefined);
}

function legacyResume(value) {
  const lesson = lessons.find(item => item.id === value?.lessonId);
  if (!lesson || !Number.isInteger(value.step) || value.step < 0 || value.step >= Math.max(1, lesson.steps.length)) return null;
  const resume = { lessonId: lesson.id, step: value.step, complete: value.complete === true };
  if (lesson.id === 'chords') {
    if (Array.isArray(value.chord) && value.chord.length <= 3 && value.chord.every(note => Number.isInteger(note) && note >= 0 && note <= 127)) resume.chord = value.chord;
    if (Array.isArray(value.frets) && value.frets.length <= 3 && value.frets.every(fret => typeof fret === 'string' && /^[0-5]-[0-8]$/.test(fret))) resume.frets = value.frets;
  }
  return resume;
}

function persistLessonPosition(complete = false) {
  const resume = { lessonId: currentLesson.id, step: lessonStep, complete };
  if (currentLesson.id === 'chords' && lessonStep > 0) {
    resume.chord = [...selectedChord];
    resume.frets = [...selectedFrets];
  }
  const previous = { resume: state.resume, rhythmResult: state.rhythmResult };
  state.resume = resume;
  const result = complete && currentLesson.id === 'rhythm' && rhythm.score;
  if (result) state.rhythmResult = result;
  persist({ resume, ...(result ? { rhythmResult: result } : {}) }, previous);
}

function refreshLegacyLearner() {
  const stored = readLegacyProgress();
  if (Array.isArray(stored.completed)) {
    state.completed = lessons.filter(lesson => state.completed.includes(lesson.id) || stored.completed.includes(lesson.id)).map(lesson => lesson.id);
  }
  if (Array.isArray(stored.activity)) {
    state.activity = [...new Set([...state.activity, ...stored.activity.filter(day => typeof day === 'string')])];
  }
  if (Number.isFinite(stored.notesPlayed)) state.notesPlayed = Math.max(state.notesPlayed, stored.notesPlayed);
  if (currentLesson) return;
  state.resume = legacyResume(stored.resume);
  state.rhythmResult = stored.rhythmResult;
  const preferences = getLearnerPreferences();
  state.instrument = preferences.instrument;
  state.labels = preferences.labels;
  state.sound = !preferences.muted;
  musicAudio.muted = preferences.muted;
  state.bpm = preferences.bpm;
}
function trackActivity() {
  if (!state.activity.includes(dateKey())) state.activity.push(dateKey());
  persist();
}
function toast(message) {
  const el = document.querySelector('#toast');
  el.textContent = message;
  el.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('visible'), 3200);
}
function instrumentToggle() {
  return `<div class="segmented" aria-label="Choose your instrument">${['piano', 'guitar'].map(type => `<button class="${state.instrument === type ? 'selected' : ''}" data-action="instrument" data-instrument="${type}" aria-pressed="${state.instrument === type}">${icon(type)}<span>${type === 'piano' ? 'Piano' : 'Guitar'}</span></button>`).join('')}</div>`;
}
function piano(compact = false) {
  const white = [], black = [];
  let position = 0;
  for (let midi = 60; midi <= (compact ? 72 : 84); midi++) {
    if ([1, 3, 6, 8, 10].includes(midi % 12)) black.push({ midi, position });
    else { white.push({ midi, position }); position++; }
  }
  const shortcut = (midi) => Object.entries(SHORTCUTS).find(([, note]) => note === midi)?.[0] || '';
  return `<div class="piano-viewport"><div class="piano ${compact ? 'compact' : ''}" style="--white-count:${white.length}" aria-label="Playable piano"><div class="white-keys">${white.map(({ midi }) => `<button class="piano-key white-key ${selectedChord.includes(midi) && currentLesson?.id === 'chords' ? 'held' : ''}" data-note="${midi}" aria-label="Play ${noteName(midi)}${octave(midi)}"><span class="key-note ${midi % 12 === 0 ? 'root-note' : ''}">${state.labels ? noteName(midi) : ''}</span><span class="key-shortcut">${shortcut(midi).toUpperCase()}</span></button>`).join('')}</div>${black.map(({ midi, position }) => `<button class="piano-key black-key" style="left:calc(${position} * 100% / ${white.length} - 100% / ${white.length} * .31)" data-note="${midi}" aria-label="Play ${noteName(midi)}${octave(midi)}"><span class="black-label">${state.labels ? noteName(midi) : ''}</span></button>`).join('')}</div></div>`;
}
function guitar() {
  return `<div class="fretboard-scroll"><div class="guitar-neck" aria-label="Playable guitar fretboard, standard tuning"><div class="fret-numbers"><span>OPEN</span>${Array.from({ length: 8 }, (_, i) => `<span>${i + 1}</span>`).join('')}</div><div class="fretboard"><div class="fret-markers">${Array.from({ length: 9 }, (_, i) => `<span>${[3, 5, 7].includes(i) ? '<i></i>' : ''}</span>`).join('')}</div>${STRINGS.map((open, row) => `<div class="guitar-string" style="--thickness:${1 + row * .35}px"><div class="string-line"></div>${Array.from({ length: 9 }, (_, fret) => { const midi = open + fret; return `<button class="fret ${fret === 0 ? 'open-string' : ''} ${selectedFrets.includes(`${row}-${fret}`) && currentLesson?.id === 'chords' ? 'held' : ''}" data-note="${midi}" data-position="${row}-${fret}" aria-label="Play ${noteName(midi)}${octave(midi)}, ${row === 0 ? 'high E' : row === 5 ? 'low E' : noteName(open)} string, ${fret === 0 ? 'open' : `fret ${fret}`}"><span>${state.labels || fret === 0 ? noteName(midi) : ''}</span></button>`; }).join('')}</div>`).join('')}</div></div></div>`;
}
function instrument() {
  return `<div class="nk-instrument-viewport legacy-instrument-viewport">${state.instrument === 'piano' ? piano() : guitar()}</div>`;
}
function soundButton() { return `<button class="icon-button sound-button" data-action="sound" aria-label="${state.sound ? 'Mute sound' : 'Enable sound'}" title="${state.sound ? 'Mute sound' : 'Enable sound'}">${icon(state.sound ? 'volume' : 'muted')}</button>`; }
function reserveCopy(active, variants, activeId) {
  return `<span class="legacy-copy-slot"><span${activeId ? ` id="${activeId}"` : ''}>${active}</span>${[...new Set(variants)].filter(copy => copy !== active).map(copy => `<span aria-hidden="true">${copy}</span>`).join('')}</span>`;
}
function reserveInstrumentCopy(pianoCopy, guitarCopy) {
  return reserveCopy(state.instrument === 'piano' ? pianoCopy : guitarCopy, [pianoCopy, guitarCopy]);
}
function instrumentFooter() {
  const pianoHint = 'Use your keyboard <kbd>A</kbd> – <kbd>K</kbd>, or tap a key';
  const guitarHint = 'Tap a string at any fret to play';
  return `<div class="instrument-footer"><span class="keyboard-hint">${icon(state.instrument)}${reserveInstrumentCopy(pianoHint, guitarHint)}</span><button class="labels-toggle" data-action="labels" aria-pressed="${state.labels}"><span class="switch ${state.labels ? 'on' : ''}"></span>Note names</button></div>`;
}
const aboutLink = '<a class="about-link" href="/about" aria-label="About Nota">About</a>';

function updateHomeLanguage() {
  const { language } = getKitPreferences();
  const picker = document.querySelector('#home-language');
  const courses = document.querySelector('[data-home-courses]');
  const account = document.querySelector('[data-account-open]');
  if (account) account.textContent = accountEntryLabel();
  if (picker) {
    picker.lang = language;
    picker.value = language;
    picker.setAttribute('aria-label', kitText('Interface language'));
  }
  if (courses) {
    courses.lang = language;
    courses.setAttribute('aria-label', courseLabels[language]);
    courses.querySelector('span').textContent = courseLabels[language];
  }
}

function homeLanguagePicker() {
  if (!hostedHomepage || state.view !== 'learn') return '';
  return `<select id="home-language" class="home-language">${homeLanguages.map(([code, name]) => `<option value="${code}" lang="${code}">${name}</option>`).join('')}</select>`;
}

function sideBar() {
  const courseLink = hostedHomepage
    ? `<a class="nav-item" href="/courses" data-home-courses>${icon('sprout')}<span>Courses</span></a>`
    : '';
  return `<aside class="sidebar"><a class="brand" href="#learn" data-action="nav" data-view="learn" aria-label="Nota home"><span class="brand-symbol">n<span>·</span></span><span>nota<span class="brand-period">.</span></span></a><div class="workspace-label">YOUR MUSICAL JOURNEY</div><nav class="main-nav" aria-label="Main navigation">${[['learn', 'Learn'], ['practice', 'Practice studio'], ['progress', 'Your progress']].map(([view, label]) => `<button class="nav-item ${state.view === view ? 'active' : ''}" data-action="nav" data-view="${view}" aria-label="${label}" ${state.view === view ? 'aria-current="page"' : ''}>${icon(view)}<span>${label}</span>${state.view === view ? '<span class="nav-dot"></span>' : ''}</button>`).join('')}${courseLink}</nav><div class="sidebar-path"><span class="workspace-label">YOUR PATH</span><div class="path-name"><span class="path-icon">${icon('sprout')}</span><div>Starting from zero<span>Small steps. Real music.</span></div></div><div class="sidebar-progress"><span style="width:${state.completed.length / 4 * 100}%"></span></div><p>${state.completed.length} of 4 lessons completed</p></div><div class="sidebar-bottom"><div class="small-note">${icon('headphones')}<p>A little practice.<br>A little magic.</p><span>There’s a musician in you.</span></div><div class="profile"><span class="avatar">Y</span><div>Your own tempo<span>Beginner · Exploring</span></div><span class="profile-dot"></span></div>${aboutLink}</div></aside>`;
}
function header() {
  const accountEntry = hostedHomepage && state.view === 'learn'
    ? `<button class="account-entry" data-account-open aria-haspopup="dialog">${accountEntryLabel()}</button>`
    : '<button class="avatar top-avatar" data-action="nav" data-view="progress" aria-label="View your progress">Y</button>';
  return `<header class="topbar"><div class="breadcrumb"><span>My workspace</span>${icon('chevron')}<strong>${state.view === 'learn' ? 'Learn' : state.view === 'practice' ? 'Practice studio' : 'Your progress'}</strong></div><div class="topbar-right"><span class="prototype-badge"><span></span>PLAYABLE PROTOTYPE</span><span class="top-stat">${icon('flame')}<b>${state.activity.length || 0}</b><span>${state.activity.length === 1 ? 'day played' : 'days played'}</span></span><span class="xp">${icon('sparkle')} ${state.completed.length * 30} XP</span>${homeLanguagePicker()}${accountEntry}</div></header>`;
}
function lessonCard(lesson) {
  const completed = state.completed.includes(lesson.id);
  return `<button class="lesson-card ${lesson.color}" data-action="lesson" data-lesson="${lesson.id}"><div class="lesson-card-top"><span class="lesson-number">${lesson.number}</span><span class="lesson-card-status">${completed ? `${icon('check')} Completed` : `${icon('clock')} ${lesson.time}`}</span></div><div class="lesson-art art-${lesson.id}" aria-hidden="true">${lesson.id === 'rhythm' ? '<span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span>' : lesson.id === 'intervals' ? '<span class="interval-note low">C</span><i></i><span class="interval-note high">G</span><small>the space between</small>' : '<span>C</span><span>E</span><span>G</span>'}</div><div class="lesson-card-bottom"><div><h3>${lesson.title}</h3><p>${lesson.subtitle}</p></div><span class="card-arrow">${icon('arrow')}</span></div></button>`;
}
function renderLearn() {
  const resume = state.resume && !state.resume.complete;
  const primaryLesson = resume ? state.resume.lessonId : 'notes';
  const startLabel = resume ? (getKitPreferences().language === 'ru' ? 'Продолжить урок' : 'Continue lesson')
    : state.completed.includes('notes') ? 'Play it again' : 'Start lesson';
  return `<section class="page-heading"><div><div class="eyebrow"><span class="tiny-star">✳</span> YOUR NEXT CHAPTER STARTS HERE</div><h1>Let’s make some music<span>.</span></h1><p>No experience needed. Just a little curiosity.</p></div><div class="level-tag"><span class="level-dots"><i></i><i></i><i></i></span>Made for beginners</div></section>
+  <section class="dashboard-grid"><div class="studio-card"><div class="studio-top"><span class="eyebrow">${icon('sparkle')} YOUR FIRST NOTES</span>${instrumentToggle()}</div><div class="studio-intro"><div><h2>It all starts with a note.</h2><p>${reserveInstrumentCopy('Meet the keys. Find your sound. <br>Go on, the piano is yours.', 'Six strings. So many possibilities. <br>Find your sound on the fretboard.')}</p></div><button class="primary-button" data-action="lesson" data-lesson="${primaryLesson}"${resume ? ' data-resume="true"' : ''}>${startLabel} ${icon('arrow')}</button></div><div class="instrument-status"><div><span class="live-dot"></span><span id="played-note">${state.instrument === 'piano' ? 'Your piano is ready' : 'Your guitar is ready'}</span></div>${soundButton()}</div>${instrument()}${instrumentFooter()}</div>
+  <aside class="rhythm-card"><div class="rhythm-card-top"><span class="eyebrow">A LITTLE DAILY PRACTICE</span><span class="time-pill">2 MIN</span></div><div class="metronome-art" aria-hidden="true"><div class="orbit orbit-one"></div><div class="orbit orbit-two"></div><div class="orbit orbit-three"></div><div class="metronome-body"><div class="metronome-line"></div><div class="metronome-pendulum"><span></span></div><div class="metronome-foot"></div></div><span class="art-spark spark-one">✧</span><span class="art-spark spark-two">✦</span></div><div class="rhythm-card-copy"><span class="mini-label">LESS THINKING. MORE FEELING.</span><h2>Find your groove.</h2><p>A steady beat is where it all begins.<br>Listen, tap, and get into the rhythm.</p><button class="secondary-button" data-action="lesson" data-lesson="rhythm">Let’s tap ${icon('arrow')}</button></div></aside></section>
+  <section class="learning-section"><div class="section-heading"><div><h2>Little lessons. Big discoveries.</h2><p>A few minutes today. A new way to hear the world.</p></div><span class="chapter-tag">CHAPTER 01 <span>•</span> THE FOUNDATIONS</span></div><div class="lesson-grid">${lessons.slice(1).map(lessonCard).join('')}</div></section><footer class="page-footer"><span>${icon('heart')} Progress sounds different for everyone. Find your own tempo.</span><span>MADE FOR YOUR FIRST NOTE</span></footer>` .replace(/^\+/gm, '');
}
function playedNoteCopy(note, instrument) {
  return `${note} · ${instrument === 'piano' ? 'A little sound, a little possibility' : 'Find the same note on another string'}`;
}
function renderPractice() {
  const readout = reserveCopy('What will you play?', [
    playedNoteCopy('C♯5', 'piano'), playedNoteCopy('C♯5', 'guitar')
  ], 'played-note');
  return `<section class="page-heading"><div><div class="eyebrow">YOUR SPACE TO EXPLORE</div><h1>Make a little noise<span>.</span></h1><p>No right answers here. Just you and your instrument.</p></div>${instrumentToggle()}</section><section class="studio-card practice-card"><div class="studio-top"><span class="eyebrow">${icon('practice')} THE PRACTICE STUDIO</span>${soundButton()}</div><div class="practice-intro"><h2>${readout}</h2><p>${reserveInstrumentCopy('Try C, E, and G together. Then change E to E♭ (the D♯ key) and hear the mood shift.', 'Explore the fretboard. Each fret raises the pitch by one semitone.')}</p></div>${instrument()}${instrumentFooter()}<div class="practice-controls"><div><span class="control-label">METRONOME</span><button class="metro-button ${state.metronome ? 'running' : ''}" data-action="metronome">${icon(state.metronome ? 'pause' : 'play')} ${state.metronome ? 'Stop' : 'Start'}</button></div><label class="tempo-control">Tempo <input type="range" id="tempo" min="50" max="140" step="5" value="${state.bpm}"/><span id="tempo-value">${state.bpm} <small>BPM</small></span></label><span class="beat-lights" aria-label="Four beats">${[0, 1, 2, 3].map(i => `<i data-metro-beat="${i}"></i>`).join('')}</span></div></section><div class="explore-grid"><section class="explore-card"><span class="lesson-icon mint">${icon('chord')}</span><h3>A change of mood</h3><p>A single note can change the whole feeling. Listen to C major and C minor.</p><div class="button-row"><button class="outline-button" data-action="chord-demo" data-chord="major">${icon('play')} C major</button><button class="outline-button" data-action="chord-demo" data-chord="minor">${icon('play')} C minor</button></div></section><section class="explore-card"><span class="lesson-icon lilac">${icon('interval')}</span><h3>Follow your curiosity</h3><p>Find out why some notes feel close and others feel a world apart.</p><button class="text-button" data-action="lesson" data-lesson="intervals">Explore intervals ${icon('arrow')}</button></section></div>`;
}
function renderProgress() {
  return `<section class="page-heading"><div><div class="eyebrow">EVERY SMALL STEP COUNTS</div><h1>Look how far you’ve come<span>.</span></h1><p>Your journey is yours. There’s no need to rush.</p></div><span class="level-tag">${icon('sparkle')} Beginner, becoming</span></section><section class="progress-stats"><div><span>LESSONS COMPLETE</span><strong>${state.completed.length}<small> / 4</small></strong><p>New things you can do</p></div><div><span>EXPERIENCE EARNED</span><strong>${state.completed.length * 30}<small> XP</small></strong><p>A little reward for showing up</p></div><div><span>NOTES PLAYED</span><strong>${state.notesPlayed}</strong><p>Every one was a small discovery</p></div></section><section class="journey-card"><div class="section-heading"><div><h2>Your first chapter</h2><p>The foundations of making music.</p></div><span class="progress-percent">${Math.round(state.completed.length / 4 * 100)}%</span></div><div class="journey-bar"><span style="width:${state.completed.length / 4 * 100}%"></span></div><div class="journey-lessons">${lessons.map(l => `<button data-action="lesson" data-lesson="${l.id}" class="journey-lesson"><span class="lesson-icon ${l.color}">${icon(state.completed.includes(l.id) ? 'check' : l.icon)}</span><div><h3>${l.title}</h3><p>${state.completed.includes(l.id) ? 'Completed · Ready to revisit' : `${l.time} · Ready when you are`}</p></div><span>${state.completed.includes(l.id) ? 'Play again' : 'Let’s try'} ${icon('arrow')}</span></button>`).join('')}</div></section><p class="storage-note">${icon('hint')} ${hostedHomepage && getAccountState().email ? 'Your account syncs progress across devices.' : 'This prototype remembers your progress in this browser.'}</p>`;
}
function render() {
  const notice = hostedHomepage ? `<p class="account-sync-notice" data-account-sync-notice role="status">${accountSyncNotice()}</p>` : '';
  app.innerHTML = `${sideBar()}<div class="app-main">${header()}${notice}<main id="main-content">${state.view === 'learn' ? renderLearn() : state.view === 'practice' ? renderPractice() : renderProgress()}</main><footer class="app-secondary-footer">${aboutLink}</footer></div>`;
  if (hostedHomepage) updateHomeLanguage();
}
function highlightNote(midi, duration = 500) {
  const scope = currentLesson ? dialogRoot : app;
  scope.querySelectorAll(`[data-note="${midi}"]`).forEach(el => el.classList.add('sounding'));
  clearTimeout(noteTimers.get(midi));
  noteTimers.set(midi, setTimeout(() => {
    document.querySelectorAll(`[data-note="${midi}"]`).forEach(el => el.classList.remove('sounding'));
    noteTimers.delete(midi);
  }, duration));
}
async function playNote(midi, isDemo = false, position = null) {
  if (!isDemo) {
    state.notesPlayed++;
    trackActivity();
  }
  highlightNote(midi);
  const display = document.querySelector('#played-note');
  if (display) display.textContent = playedNoteCopy(`${noteName(midi)}${octave(midi)}`, state.instrument);
  try { await musicAudio.note(midi, state.instrument); } catch { toast('Audio is unavailable in this browser. You can still explore the lessons.'); }
  if (!isDemo && currentLesson && currentLesson.id !== 'rhythm') checkAnswer(midi, position);
}
function stopTimers() {
  timers.forEach(clearTimeout);
  timers = [];
  demoPlaying = false;
  musicAudio.stop();
}
function stopMetronome() {
  clearInterval(metroTimer);
  state.metronome = false;
  document.querySelectorAll('[data-metro-beat]').forEach(el => el.classList.remove('lit'));
}
function startMetronome() {
  stopMetronome();
  state.metronome = true;
  let beat = 0;
  const tick = () => {
    musicAudio.click(beat % 4 === 0).catch(() => {});
    document.querySelectorAll('[data-metro-beat]').forEach((el, index) => el.classList.toggle('lit', index === beat % 4));
    beat++;
  };
  tick();
  metroTimer = setInterval(tick, 60000 / state.bpm);
}
function clearLessonState() {
  stopTimers();
  rhythm.running = false;
  currentLesson = null;
  selectedChord = []; selectedFrets = [];
  answer = [];
}
function replaceLegacyLessonLink(id) {
  const url = new URL(location.href);
  if (!url.searchParams.has('lesson')) return;
  if (id) url.searchParams.set('lesson', id);
  else url.searchParams.delete('lesson');
  if (url.href !== location.href) history.replaceState(history.state, '', url);
}
function closeLesson() {
  const focus = returnFocus;
  clearLessonState();
  document.querySelector('#lesson-dialog')?.close();
  replaceLegacyLessonLink(null);
  refreshLegacyLearner();
  render();
  // Rendering refreshes progress. Restore focus to the equivalent launch control.
  const selector = focus?.dataset.lesson ? `[data-action="lesson"][data-lesson="${focus.dataset.lesson}"]` : '[data-action="nav"][aria-current="page"]';
  document.querySelector(selector)?.focus();
}
function openLesson(id, launchControl = document.activeElement, resume = false, record = true) {
  returnFocus = launchControl;
  stopMetronome();
  stopTimers();
  currentLesson = lessons.find(l => l.id === id);
  if (!currentLesson) return;
  replaceLegacyLessonLink(currentLesson.id);
  if (currentLesson.id === 'rhythm') state.bpm = Math.min(120, state.bpm);
  const checkpoint = resume && state.resume?.lessonId === id && !state.resume.complete ? state.resume : null;
  lessonStep = checkpoint?.step ?? 0;
  answer = [];
  selectedChord = [...(checkpoint?.chord ?? [])];
  selectedFrets = [...(checkpoint?.frets ?? [])];
  stepDone = false;
  rhythm = { running: false, targets: [], taps: [], start: 0, interval: 60000 / state.bpm, phase: 'ready', score: null };
  dialogRoot.innerHTML = '<dialog id="lesson-dialog" class="lesson-dialog" aria-labelledby="lesson-title"></dialog>';
  const dialog = document.querySelector('#lesson-dialog');
  dialog.addEventListener('cancel', event => { event.preventDefault(); closeLesson(); });
  renderLesson();
  dialog.showModal();
  if (record) persistLessonPosition();
}
function renderLesson() {
  const dialog = document.querySelector('#lesson-dialog');
  if (!dialog || !currentLesson) return;
  const l = currentLesson;
  dialog.innerHTML = `<div class="lesson-modal-header"><a class="modal-brand" href="#" data-action="close-lesson">nota<span>.</span></a><span>${l.category}</span><button class="icon-button" data-action="close-lesson" aria-label="Close lesson">${icon('close')}</button></div>${l.id === 'rhythm' ? rhythmContent() : lessonContent()}`;
}
const lessonFeedbackCopy = {
  initial: () => `${icon('headphones')} Take your time. Listen as you play.`,
  correct: () => `${icon('check')} That’s it. You’ve got it!`,
  chord: () => `${icon('check')} That’s C major! Three notes, one beautiful chord.`,
  wrong: (played, expected) => `${icon('hint')} That’s ${played}. Try ${expected} — you’re exploring, and that’s how you learn.`,
  distance: (note, distance) => `${icon('hint')} Right note name! Try the ${note} ${distance} semitones above your C.`,
  lower: () => `${icon('hint')} Try a lower C so there’s room to play the next note above it.`,
  next: note => `${icon('check')} Nice. Now play ${note} above it.`,
  hint: text => `${icon('hint')} ${text}`,
};
function correctLessonFeedback() {
  return currentLesson.id === 'chords' && lessonStep === 2 ? lessonFeedbackCopy.chord() : lessonFeedbackCopy.correct();
}
function lessonFeedback(steps) {
  const copy = lessonFeedbackCopy;
  // Include retry and hint states so clearing an attempt does not move the dialog.
  const samples = [
    copy.initial(), copy.correct(), copy.chord(), copy.lower(),
    ...NOTE_NAMES.map(note => copy.wrong(note, note)),
    ...steps.flatMap(step => [copy.hint(step.hint), copy.hint(step.guitar), ...step.notes.map(note => copy.next(NOTE_NAMES[note]))]),
    ...steps.filter(step => step.distance).flatMap(step => step.notes.map(note => copy.distance(NOTE_NAMES[note], step.distance))),
  ];
  return `<div class="legacy-feedback-slot">
    <div class="lesson-feedback ${stepDone ? 'correct' : ''}" id="lesson-feedback" role="status">${stepDone ? correctLessonFeedback() : copy.initial()}</div>
    ${[...new Set(samples)].map(sample => `<div class="lesson-feedback" aria-hidden="true">${sample}</div>`).join('')}
  </div>`;
}
function lessonContent() {
  const l = currentLesson;
  const step = l.steps[lessonStep];
  // Chord practice returns to step one on an instrument switch.
  const possibleSteps = l.id === 'chords' ? l.steps : [step];
  const title = reserveCopy(step.title, possibleSteps.map(item => item.title));
  const instructions = reserveCopy(state.instrument === 'guitar' ? step.guitar : step.body, possibleSteps.flatMap(item => [item.body, item.guitar]));
  const task = reserveCopy(step.task, possibleSteps.map(item => item.task));
  const nextLabel = lessonStep === l.steps.length - 1 ? 'Finish lesson' : 'Continue';
  return `<div class="lesson-progress">${l.steps.map((_, i) => `<span class="${i < lessonStep ? 'complete' : i === lessonStep ? 'current' : ''}"></span>`).join('')}</div>
    <div class="lesson-content">
      <div class="step-counter">${l.title.toUpperCase()} <span>STEP ${lessonStep + 1} OF ${l.steps.length}</span></div>
      <h2 id="lesson-title">${title}</h2>
      <p class="lesson-explanation">${instructions}</p>
      <div class="lesson-task"><span class="task-icon">${icon('note')}</span><div><span>YOUR TURN</span><strong>${task}</strong></div><button class="listen-button" data-action="listen">${icon('volume')} Hear it</button></div>
      <div class="lesson-instrument-bar">${instrumentToggle()}<div>${soundButton()}<button class="hint-button" data-action="hint">${icon('hint')} Hint</button></div></div>
      <div class="lesson-instrument">${instrument()}${instrumentFooter()}</div>
      ${lessonFeedback(possibleSteps)}
    </div>
    <div class="lesson-modal-footer"><span>${icon('sparkle')} Small steps sound good on you.</span><button class="primary-button" data-action="next-step" ${!stepDone ? 'disabled' : ''}>${reserveCopy(nextLabel, l.id === 'chords' ? ['Continue', 'Finish lesson'] : [])} ${icon('arrow')}</button></div>`;
}
function checkAnswer(midi, position) {
  if (stepDone || demoPlaying) return;
  const step = currentLesson.steps[lessonStep];
  const feedback = document.querySelector('#lesson-feedback');
  const expected = step.notes[answer.length];
  if (midi % 12 !== expected) {
    feedback.className = 'lesson-feedback try-again';
    feedback.innerHTML = lessonFeedbackCopy.wrong(noteName(midi), NOTE_NAMES[expected]);
    return;
  }
  if (step.distance && answer.length && midi - answer[0] !== step.distance) {
    feedback.className = 'lesson-feedback try-again';
    feedback.innerHTML = lessonFeedbackCopy.distance(noteName(midi), step.distance);
    return;
  }
  if (step.distance && !answer.length) {
    const available = state.instrument === 'piano' ? Array.from({ length: 25 }, (_, i) => 60 + i) : STRINGS.flatMap(open => Array.from({ length: 9 }, (_, fret) => open + fret));
    if (!available.includes(midi + step.distance)) {
      feedback.className = 'lesson-feedback try-again';
      feedback.innerHTML = lessonFeedbackCopy.lower();
      return;
    }
  }
  answer.push(midi);
  if (currentLesson.id === 'chords') {
    selectedChord.push(midi);
    if (position) selectedFrets.push(position);
    dialogRoot.querySelectorAll(position ? `[data-position="${position}"]` : `[data-note="${midi}"]`).forEach(el => el.classList.add('held'));
  }
  if (answer.length === step.notes.length) {
    stepDone = true;
    feedback.className = 'lesson-feedback correct';
    feedback.innerHTML = correctLessonFeedback();
    document.querySelector('[data-action="next-step"]').disabled = false;
    if (currentLesson.id === 'chords' && lessonStep === 2) selectedChord.forEach(note => musicAudio.note(note, state.instrument, 2, 0.25).catch(() => {}));
  } else {
    feedback.className = 'lesson-feedback';
    feedback.innerHTML = lessonFeedbackCopy.next(NOTE_NAMES[step.notes[answer.length]]);
  }
}
function demoNotes(notes, chord = false) {
  if (demoPlaying) return;
  demoPlaying = true;
  notes.forEach((midi, index) => {
    timers.push(setTimeout(() => playNote(midi, true), chord ? index * 35 : index * 650));
  });
  timers.push(setTimeout(() => { demoPlaying = false; }, chord ? 500 : notes.length * 650));
}
function completeLesson() {
  stopTimers();
  const firstTime = !state.completed.includes(currentLesson.id);
  if (firstTime) state.completed.push(currentLesson.id);
  trackActivity();
  persistLessonPosition(true);
  const next = lessons[lessons.indexOf(currentLesson) + 1];
  document.querySelector('#lesson-dialog').innerHTML = `<div class="lesson-modal-header"><a class="modal-brand" href="#" data-action="close-lesson">nota<span>.</span></a><span>A SMALL WIN. A REAL ONE.</span><button class="icon-button" data-action="close-lesson" aria-label="Close lesson">${icon('close')}</button></div><div class="completion"><div class="completion-art">${icon('sparkle')}</div><span class="eyebrow">LESSON COMPLETE</span><h2 id="lesson-title">That sounded like progress.</h2><p>${currentLesson.id === 'notes' ? 'C, D, E. Three notes you know now.<br>That’s three more than you started with.' : currentLesson.id === 'intervals' ? 'A second, a third, a fifth.<br>You’re starting to hear the space between notes.' : currentLesson.id === 'chords' ? 'C + E + G = your first major chord.<br>Three small notes. One big feeling.' : 'You showed up and found the beat.<br>That’s how a sense of rhythm grows.'}</p><div class="completion-reward">${icon('sparkle')} ${firstTime ? '+30 XP' : 'Practice makes progress'}<span> ${state.completed.length} / 4 lessons complete</span></div><button class="primary-button" data-action="${next ? 'next-lesson' : 'close-lesson'}" ${next ? `data-lesson="${next.id}"` : ''}>${next ? `Up next: ${next.title}` : 'Back to your journey'} ${icon('arrow')}</button><button class="text-button" data-action="close-lesson">Back to learning</button></div>`;
  document.querySelector('.completion .primary-button')?.focus();
}
function rhythmContent() {
  return `<div class="lesson-content rhythm-lesson"><div class="step-counter">FIND YOUR RHYTHM <span>LISTEN. FEEL. TAP.</span></div><h2 id="lesson-title">You’ve already got rhythm.</h2><p class="lesson-explanation">A beat is a steady pulse, like footsteps. Listen to four count-in clicks, then tap along for eight beats. Press <kbd>Space</kbd> or tap the pad.</p><div class="rhythm-tempo"><label for="rhythm-tempo">Your tempo</label><input type="range" id="rhythm-tempo" min="50" max="120" step="5" value="${state.bpm}" ${rhythm.running ? 'disabled' : ''}><strong id="rhythm-tempo-value">${state.bpm} <small>BPM</small></strong></div><div class="rhythm-beats">${[0, 1, 2, 3].map(i => `<span data-rhythm-beat="${i}">${i + 1}</span>`).join('')}</div><button class="tap-pad" data-action="tap" aria-label="Tap the beat" ${!rhythm.running ? 'disabled' : ''}><span id="tap-pad-label">${rhythm.score ? `${rhythm.score.accuracy}%` : 'feel the beat'}</span><small id="tap-pad-subtitle">${rhythm.score ? 'TIMING ACCURACY' : 'SPACE TO TAP'}</small></button><div id="rhythm-feedback" class="rhythm-message" role="status">${rhythm.score ? `${rhythm.score.hits} of ${rhythm.score.total} beats caught. ${rhythm.score.taps === 0 ? 'Give the pad a tap after the count-in and try again.' : rhythm.score.accuracy >= 55 ? 'You’re finding your groove!' : 'It takes practice. Try listening for the next click.'}` : 'Start when you’re ready. We’ll count you in.'}</div><div class="rhythm-actions"><button class="${rhythm.score ? 'outline-button' : 'primary-button'}" data-action="start-rhythm">${icon('play')} ${rhythm.score ? 'Try again' : 'Start the beat'}</button>${rhythm.score?.hits > 0 ? `<button class="primary-button" data-action="finish-rhythm">Finish practice ${icon('check')}</button>` : ''}</div></div>`;
}
async function startRhythm() {
  if (rhythm.running) return;
  rhythm.running = true;
  stopTimers();
  try { await musicAudio.unlock(); } catch { toast('Audio is unavailable. Follow the visual beat.'); }
  if (currentLesson?.id !== 'rhythm') return;
  const interval = 60000 / state.bpm;
  const start = performance.now() + 300;
  rhythm = { running: true, taps: [], targets: Array.from({ length: 8 }, (_, i) => start + (i + 4) * interval), start, interval, phase: 'count-in', score: null };
  renderLesson();
  document.querySelector('[data-action="start-rhythm"]').disabled = true;
  for (let i = 0; i < 12; i++) {
    musicAudio.click(i % 4 === 0, 0.3 + i * interval / 1000).catch(() => {});
    timers.push(setTimeout(() => {
      if (!rhythm.running) return;
      rhythm.phase = i < 4 ? 'count-in' : 'tap';
      document.querySelectorAll('[data-rhythm-beat]').forEach((el, j) => el.classList.toggle('lit', j === i % 4));
      document.querySelector('#tap-pad-label').textContent = i < 4 ? `${4 - i}` : 'tap';
      document.querySelector('#tap-pad-subtitle').textContent = i < 4 ? 'LISTEN FIRST' : `BEAT ${i - 3} OF 8`;
      if (i === 0) document.querySelector('#rhythm-feedback').textContent = 'Listen to four clicks. Your turn is coming…';
      if (i === 4) document.querySelector('#rhythm-feedback').textContent = 'Your turn! Tap with each click.';
    }, 300 + i * interval));
  }
  timers.push(setTimeout(() => {
    rhythm.running = false;
    rhythm.phase = 'finished';
    rhythm.score = { ...scoreTaps(rhythm.taps, rhythm.targets, interval), taps: rhythm.taps.length };
    trackActivity();
    renderLesson();
    document.querySelector('[data-action="finish-rhythm"]')?.focus();
  }, 300 + 11.6 * interval));
}
function tapBeat() {
  if (!rhythm.running) return;
  const now = performance.now();
  if (now < rhythm.targets[0] - rhythm.interval * 0.4) {
    document.querySelector('#rhythm-feedback').textContent = 'Listen first — then join in after the count-in.';
    return;
  }
  rhythm.taps.push(now);
  const target = rhythm.targets.reduce((best, t) => Math.abs(t - now) < Math.abs(best - now) ? t : best);
  const error = now - target;
  const pad = document.querySelector('.tap-pad');
  pad.classList.remove('tapped');
  void pad.offsetWidth;
  pad.classList.add('tapped');
  document.querySelector('#rhythm-feedback').textContent = Math.abs(error) < rhythm.interval * 0.15 ? 'Right in the pocket. Keep going!' : error < 0 ? 'A little early. Wait for the click.' : 'A little late. Catch the next one.';
}

document.addEventListener('click', event => {
  const note = event.target.closest('[data-note]');
  if (note) { playNote(Number(note.dataset.note), false, note.dataset.position); return; }
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const action = button.dataset.action;
  if (button.tagName === 'A') event.preventDefault();
  if (action === 'nav') {
    stopMetronome(); stopTimers();
    state.view = button.dataset.view;
    render(); window.scrollTo({ top: 0, behavior: 'instant' });
  } else if (action === 'instrument') {
    if (state.instrument === button.dataset.instrument) return;
    stopTimers();
    state.instrument = button.dataset.instrument;
    selectedChord = []; selectedFrets = []; answer = []; stepDone = false;
    if (currentLesson?.id === 'chords') lessonStep = 0;
    setLearnerPreferences({ instrument: state.instrument });
    if (currentLesson) persistLessonPosition();
    if (currentLesson) renderLesson(); else render();
    document.querySelector(`${currentLesson ? '#lesson-dialog' : '#app'} [data-action="instrument"][data-instrument="${state.instrument}"]`)?.focus({ preventScroll: true });
  } else if (action === 'sound') {
    state.sound = !state.sound; musicAudio.muted = !state.sound;
    setLearnerPreferences({ muted: !state.sound });
    if (!state.sound) musicAudio.stop();
    document.querySelectorAll('.sound-button').forEach(el => { el.innerHTML = icon(state.sound ? 'volume' : 'muted'); el.setAttribute('aria-label', state.sound ? 'Mute sound' : 'Enable sound'); el.title = state.sound ? 'Mute sound' : 'Enable sound'; });
  } else if (action === 'labels') {
    state.labels = !state.labels;
    setLearnerPreferences({ labels: state.labels });
    if (currentLesson) renderLesson(); else render();
  } else if (action === 'lesson') openLesson(button.dataset.lesson, button, button.dataset.resume === 'true');
  else if (action === 'close-lesson') closeLesson();
  else if (action === 'listen') {
    if (!state.sound) toast('Sound is muted. Use the speaker button to hear the example.');
    demoNotes(currentLesson.steps[lessonStep].demo, currentLesson.id === 'chords');
  } else if (action === 'hint') {
    const feedback = document.querySelector('#lesson-feedback');
    const step = currentLesson.steps[lessonStep];
    feedback.innerHTML = lessonFeedbackCopy.hint(state.instrument === 'guitar' ? step.guitar : step.hint);
  } else if (action === 'next-step' && stepDone) {
    if (lessonStep === currentLesson.steps.length - 1) { completeLesson(); return; }
    stopTimers(); lessonStep++; answer = []; stepDone = false; persistLessonPosition(); renderLesson();
    document.querySelector('#lesson-title').setAttribute('tabindex', '-1');
    document.querySelector('#lesson-title').focus();
  } else if (action === 'next-lesson') {
    currentLesson = lessons.find(l => l.id === button.dataset.lesson);
    replaceLegacyLessonLink(currentLesson.id);
    if (currentLesson.id === 'rhythm') state.bpm = Math.min(120, state.bpm);
    lessonStep = 0; answer = []; selectedChord = []; selectedFrets = []; stepDone = false;
    rhythm.score = null; persistLessonPosition(); renderLesson();
  } else if (action === 'start-rhythm') startRhythm();
  else if (action === 'tap') tapBeat();
  else if (action === 'finish-rhythm') completeLesson();
  else if (action === 'metronome') {
    if (state.metronome) stopMetronome(); else startMetronome();
    button.innerHTML = `${icon(state.metronome ? 'pause' : 'play')} ${state.metronome ? 'Stop' : 'Start'}`;
    button.classList.toggle('running', state.metronome);
  } else if (action === 'chord-demo') demoNotes(button.dataset.chord === 'major' ? [60, 64, 67] : [60, 63, 67], true);
});
document.addEventListener('input', event => {
  if (event.target.id === 'tempo' || event.target.id === 'rhythm-tempo') {
    state.bpm = Number(event.target.value);
    const output = document.querySelector(event.target.id === 'tempo' ? '#tempo-value' : '#rhythm-tempo-value');
    output.innerHTML = `${state.bpm} <small>BPM</small>`;
    if (state.metronome) startMetronome();
  }
});
document.addEventListener('change', event => {
  if (event.target.id === 'tempo' || event.target.id === 'rhythm-tempo') setLearnerPreferences({ bpm: state.bpm });
});
document.addEventListener('keydown', event => {
  if (document.querySelector('.account-dialog[open]') || event.repeat || event.ctrlKey || event.metaKey || event.altKey || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
  if (event.code === 'Space' && currentLesson?.id === 'rhythm' && rhythm.running) { event.preventDefault(); tapBeat(); return; }
  if (currentLesson?.id === 'rhythm' || (currentLesson && !document.querySelector('.lesson-instrument'))) return;
  const note = SHORTCUTS[event.key.toLowerCase()];
  if (note !== undefined && state.instrument === 'piano' && (currentLesson || state.view !== 'progress')) { event.preventDefault(); playNote(note); }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopMetronome(); stopTimers();
    if (rhythm.running) { rhythm.running = false; rhythm.phase = 'ready'; rhythm.score = null; renderLesson(); }
    if (!currentLesson && !document.querySelector('.account-dialog[open]')) render();
  }
});
window.addEventListener('pagehide', () => { stopMetronome(); stopTimers(); });
window.addEventListener('nota-learner-storage', event => {
  if (!event.detail.keys.includes(KIT_PREFERENCE_KEY) && !event.detail.keys.includes(LEGACY_PROGRESS_KEY)) return;
  refreshLegacyLearner();
  if (!currentLesson) render();
  else if (hostedHomepage) updateHomeLanguage();
});
if (hostedHomepage) {
  app.addEventListener('change', event => {
    if (event.target.id !== 'home-language') return;
    setKitPreferences({ language: event.target.value });
    updateHomeLanguage();
  });
  window.addEventListener('nota-preferences', updateHomeLanguage);
  window.addEventListener('pageshow', event => {
    if (event.persisted) {
      refreshKitPreferences();
      updateHomeLanguage();
    }
  });
}
refreshLegacyLearner();
render();
const linkedLegacyLesson = lessons.find(lesson => lesson.id === new URLSearchParams(location.search).get('lesson'));
if (linkedLegacyLesson) {
  const launchControl = document.querySelector(`[data-action="lesson"][data-lesson="${linkedLegacyLesson.id}"]`);
  const recordAccess = performance.getEntriesByType('navigation')[0]?.type === 'navigate'
    && state.resume?.lessonId !== linkedLegacyLesson.id;
  openLesson(linkedLegacyLesson.id, launchControl, true, recordAccess);
}
if (hostedHomepage) mountAccountUI();
