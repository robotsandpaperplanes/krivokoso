import './kit-elements.js';
import { chordQualityDefinitions } from './curriculum-music.js';
import { KitAudio } from './kit-audio.js';
import { kitInterval, kitNote, kitText, KIT_PREFERENCE_KEY } from './kit-i18n.js';
import { hitSize } from './kit-model.js';
import { getLearnerPreferences, setLearnerPreferences } from './learner-storage.js';

export const workspaceInstruments = [
  {
    id: 'piano-roll',
    title: { en: 'Piano Roll', ru: 'Пианоролл', es: 'Teclado de piano' },
    description: {
      en: 'Play the keys and hear how notes, intervals, and chords fit together.',
      ru: 'Играйте на клавишах и слушайте, как звучат ноты, интервалы и аккорды.',
      es: 'Toca las teclas y escucha cómo se combinan las notas, los intervalos y los acordes.',
    },
  },
  {
    id: 'guitar-fretboard',
    title: { en: 'Guitar Fretboard', ru: 'Гриф гитары', es: 'Diapasón de guitarra' },
    description: {
      en: 'Play across six strings and see where scales and chord tones fall.',
      ru: 'Играйте на шести струнах и находите ноты гамм и аккордов на грифе.',
      es: 'Toca las seis cuerdas y localiza las notas de las escalas y los acordes.',
    },
  },
  {
    id: 'rhythm',
    title: { en: 'Rhythm', ru: 'Ритм', es: 'Ritmo' },
    description: {
      en: 'A preview of tools for pulse, tempo, and rhythmic patterns.',
      ru: 'Знакомство с будущими инструментами для изучения пульса, темпа и ритмических рисунков.',
      es: 'Un adelanto de las herramientas para explorar el pulso, el tempo y los patrones rítmicos.',
    },
  },
];

const copy = {
  en: {
    structure: 'Musical structure', free: 'Free play', scale: 'Scale', chord: 'Chord', interval: 'Interval',
    root: 'Root note', scaleType: 'Scale type', chordType: 'Chord type', major: 'Major', minor: 'Minor',
    naturalMinor: 'Natural minor', diminished: 'Diminished', augmented: 'Augmented',
    listen: 'Listen', reset: 'Reset',
    rhythmStatus: 'Rhythm tools are in development.',
    rhythmPlans: 'Planned tools include a metronome, beat subdivisions, and percussion pads.',
  },
  ru: {
    structure: 'Музыкальная структура', free: 'Свободно', scale: 'Гамма', chord: 'Аккорд', interval: 'Интервал',
    root: 'Основной тон', scaleType: 'Вид гаммы', chordType: 'Вид аккорда', major: 'Мажор', minor: 'Минор',
    naturalMinor: 'Натуральный минор', diminished: 'Уменьш.', augmented: 'Увелич.',
    listen: 'Слушать', reset: 'Сбросить',
    rhythmStatus: 'Инструменты для работы с ритмом в разработке.',
    rhythmPlans: 'Планируем добавить метроном, деление долей и ударные пэды.',
  },
  es: {
    structure: 'Estructura musical', free: 'Libre', scale: 'Escala', chord: 'Acorde', interval: 'Intervalo',
    root: 'Nota fundamental', scaleType: 'Tipo de escala', chordType: 'Tipo de acorde', major: 'Mayor', minor: 'Menor',
    naturalMinor: 'Menor natural', diminished: 'Disminuido', augmented: 'Aumentado',
    listen: 'Escuchar', reset: 'Restablecer',
    rhythmStatus: 'Las herramientas de ritmo están en desarrollo.',
    rhythmPlans: 'Se prevén un metrónomo, subdivisiones del pulso y pads de percusión.',
  },
};

const scales = {
  major: [0, 2, 4, 5, 7, 9, 11, 12],
  naturalMinor: [0, 2, 3, 5, 7, 8, 10, 12],
};
const audio = new KitAudio();

function element(tag, className, attributes = {}) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  return node;
}

function segments(label, labels, values, className) {
  return element('nota-segments', className, {
    label,
    options: JSON.stringify(values.map(value => ({ value, label: labels[value] }))),
  });
}

function dial(label, attributes) {
  const group = element('div', 'workspace-instrument-dial');
  const caption = element('span', 'workspace-instrument-caption');
  caption.textContent = label;
  caption.setAttribute('aria-hidden', 'true');
  const control = element('nota-knob', '', { label, ...attributes });
  group.append(caption, control);
  return { group, control };
}

function mountRhythm(host, labels) {
  const stage = element('div', 'workspace-instrument-stage specimen');
  const viewport = element('div', 'workspace-rhythm-placeholder nk-instrument-viewport');
  const content = element('div', 'workspace-rhythm-message');
  const heading = element('h2');
  heading.textContent = labels.rhythmStatus;
  const description = element('p');
  description.textContent = labels.rhythmPlans;
  content.append(heading, description);
  viewport.append(content);
  stage.append(viewport);
  host.replaceChildren(stage);
}

export function mountWorkspaceInstrument(host, id, locale = 'en') {
  const destination = workspaceInstruments.find(item => item.id === id);
  if (!destination) return;
  const labels = copy[locale] ?? copy.en;
  if (id === 'rhythm') {
    mountRhythm(host, labels);
    return;
  }

  const piano = id === 'piano-roll';
  const timbre = piano ? 'piano' : 'guitar';
  const baseNote = piano ? 60 : 48;
  const controller = new AbortController();
  const { signal } = controller;
  const previewTimers = new Set();
  const coarse = matchMedia('(pointer: coarse)');

  const panel = element('div', 'workspace-instrument-controls specimen', {
    role: 'group', 'aria-label': kitText('Instrument controls', {}, locale),
  });
  const toolbar = element('div', 'workspace-instrument-toolbar');
  const mode = segments(labels.structure, labels, ['free', 'scale', 'chord', 'interval'], 'workspace-instrument-mode');
  const noteLabels = element('nota-toggle', '', { label: 'Note labels', checked: '' });
  const reset = element('nota-button', '', { label: labels.reset, icon: 'reset', tone: 'dark' });
  toolbar.append(mode, noteLabels, reset);

  const pattern = element('div', 'workspace-instrument-pattern');
  const root = dial(labels.root, { min: 0, max: 11, positions: 12, format: 'note', 'base-note': baseNote });
  const interval = dial(labels.interval, { min: 0, max: 12, positions: 13, value: 7, unit: '' });
  const scale = segments(labels.scaleType, labels, Object.keys(scales));
  const chord = segments(labels.chordType, labels, ['major', 'minor', 'diminished', 'augmented']);
  const details = element('div', 'workspace-instrument-pattern-details');
  const summary = element('p', 'workspace-instrument-summary', { role: 'status' });
  const listen = element('nota-button', '', { label: labels.listen, icon: 'play', tone: 'amber' });
  details.append(scale, chord, summary, listen);
  pattern.append(root.group, interval.group, details);

  const audioStatus = element('p', 'workspace-instrument-summary', { role: 'status' });
  panel.append(toolbar, pattern, audioStatus);
  const stage = element('div', 'workspace-instrument-stage specimen');
  const viewport = element('div', 'nk-instrument-viewport', {
    role: 'group', 'aria-label': destination.title[locale] ?? destination.title.en,
  });
  const instrument = element(piano ? 'nota-piano' : 'nota-fretboard', '', { labels: '' });
  if (piano) instrument.setAttribute('shortcut-scope', 'focused');
  viewport.append(instrument);
  stage.append(viewport);
  host.replaceChildren(panel, stage);

  function sizeControls() {
    panel.style.setProperty('--nk-hit', `${hitSize(coarse.matches ? 'touch' : 'pc')}px`);
  }

  function getPattern() {
    const start = baseNote + root.control.value;
    switch (mode.value) {
      case 'scale': return scales[scale.value].map(offset => start + offset);
      case 'chord': return chordQualityDefinitions[chord.value].intervals.map(({ semitones }) => start + semitones);
      case 'interval': return [start, start + interval.control.value];
      default: return [];
    }
  }

  function stopPreview() {
    for (const timer of previewTimers) clearTimeout(timer);
    previewTimers.clear();
    audio.stopPreviews();
  }

  function stopPlayback() {
    stopPreview();
    audio.stopAll();
    instrument.allNotesOff();
  }

  function syncInstrumentPreferences() {
    const { labels: showNoteLabels, muted, volume, tone, feedback } = getLearnerPreferences();
    noteLabels.checked = showNoteLabels;
    instrument.labels = showNoteLabels;
    audio.setLevel(volume);
    audio.setTone(tone);
    audio.feedback = feedback;
    if (audio.muted !== muted) {
      if (muted) stopPlayback();
      audio.setMuted(muted);
    }
  }

  function sync() {
    const selected = mode.value;
    const notes = getPattern();
    pattern.hidden = selected === 'free';
    interval.group.hidden = selected !== 'interval';
    chord.hidden = selected !== 'chord';
    scale.hidden = selected !== 'scale';
    const noteNames = notes.map(note => kitNote(note)).join(' · ');
    summary.textContent = selected === 'interval' ? `${kitInterval(interval.control.value)} · ${noteNames}` : noteNames;
    instrument.setHighlightedPitches(notes, { matchPitchClass: selected !== 'interval' });
  }

  function playPattern() {
    stopPreview();
    const notes = getPattern();
    if (!notes.length || !audio.ensure()) return;
    if (mode.value === 'chord') {
      for (const note of notes) audio.note(note, timbre, 850);
      return;
    }

    audio.note(notes[0], timbre, 330);
    notes.slice(1).forEach((note, index) => {
      const timer = setTimeout(() => {
        previewTimers.delete(timer);
        audio.note(note, timbre, 330);
      }, (index + 1) * 380);
      previewTimers.add(timer);
    });
  }

  for (const control of [mode, scale, chord, root.control, interval.control]) {
    control.addEventListener('input', () => { stopPreview(); sync(); }, { signal });
  }
  noteLabels.addEventListener('change', event => {
    instrument.labels = event.detail.value;
    setLearnerPreferences({ labels: event.detail.value });
  }, { signal });
  listen.addEventListener('activate', playPattern, { signal });
  reset.addEventListener('activate', () => {
    stopPlayback();
    mode.value = 'free';
    root.control.value = 0;
    scale.value = 'major';
    chord.value = 'major';
    interval.control.value = 7;
    noteLabels.checked = true;
    instrument.labels = true;
    setLearnerPreferences({ labels: true });
    sync();
  }, { signal });

  instrument.addEventListener('noteon', ({ detail }) => audio.startNote(detail.midi, timbre, detail.voiceId), { signal });
  instrument.addEventListener('noteoff', ({ detail }) => audio.endNote(detail.voiceId), { signal });
  window.addEventListener('blur', stopPlayback, { signal });
  window.addEventListener('pagehide', stopPlayback, { signal });
  window.addEventListener('nota-learner-storage', event => {
    if (event.detail.keys.includes(KIT_PREFERENCE_KEY)) syncInstrumentPreferences();
  }, { signal });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopPlayback(); }, { signal });
  window.addEventListener('nota-audio-error', () => {
    audioStatus.textContent = kitText('Audio is unavailable in this browser. The visual controls still work.', {}, locale);
  }, { signal });
  coarse.addEventListener('change', sizeControls, { signal });
  sizeControls();
  syncInstrumentPreferences();
  sync();

  return () => {
    stopPlayback();
    controller.abort();
  };
}
