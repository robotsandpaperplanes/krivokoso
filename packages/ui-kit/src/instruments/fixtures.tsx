import { useScopedKitAudio } from '../sound/scopedAudio';
import type { InstrumentNoteOff, InstrumentNoteOn } from './Instrument';
import type { RhythmBeat } from './RhythmPad';

export function useStoryAudio(enabled: boolean) {
  const audio = useScopedKitAudio({ muted: !enabled, volume: 65, feedback: true });
  return {
    noteOn({ midi, timbre, voiceId }: InstrumentNoteOn) { audio.activate()?.startNote(midi, timbre, voiceId); },
    noteOff({ voiceId }: InstrumentNoteOff) { audio.active()?.endNote(voiceId); },
    unlock() { audio.activate()?.ensure(); },
    strike() { audio.activate()?.drum(); },
    beat({ accent, delay }: RhythmBeat) { audio.active()?.beat(accent, delay); },
  };
}

export const instrumentCopy = {
  en: {
    piano: 'Piano keyboard',
    guitar: 'Guitar fretboard',
    pianoOption: 'Piano',
    guitarOption: 'Guitar',
    selector: 'Instrument',
    switchHint: 'Switch instruments and play by touch, pointer or keyboard.',
    pianoHint: 'Focus a key. Move with the arrow keys and hold Space or Enter to sustain a note.',
    guitarHint: 'Move across frets or strings with arrow keys. Hold Space or Enter to play a focused note.',
    readOnlyHint: 'Read-only chord example. Highlighted pitches are labeled for assistive technology.',
  },
  ru: {
    piano: 'Клавиатура фортепиано',
    guitar: 'Гриф гитары',
    pianoOption: 'Фортепиано',
    guitarOption: 'Гитара',
    selector: 'Инструмент',
    switchHint: 'Переключайте инструменты и играйте касанием, мышью или с клавиатуры.',
    pianoHint: 'Выберите клавишу и перемещайтесь стрелками. Удерживайте пробел или Enter, чтобы продлить звук.',
    guitarHint: 'Перемещайтесь по ладам и струнам стрелками. Удерживайте пробел или Enter, чтобы сыграть выбранную ноту.',
    readOnlyHint: 'Пример аккорда без ввода. Выделенные ноты обозначены для программ чтения с экрана.',
  },
};

export function getInstrumentCopy(language: unknown) {
  return instrumentCopy[language === 'ru' ? 'ru' : 'en'];
}
