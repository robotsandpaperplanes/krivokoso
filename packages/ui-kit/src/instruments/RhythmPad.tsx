import { useNotaLocale } from '../locale';
import { createElement, useLayoutEffect, useRef } from 'react';
import '../elements/kit-learning.js';

export interface RhythmBeat {
  accent: boolean;
  /** Look-ahead relative to the AudioContext clock, in seconds. */
  delay: number;
}

export interface RhythmPadProps {
  /** The existing pad clamps valid tempo input to 40–200 BPM. */
  tempo?: number;
  disabled?: boolean;
  onAudioUnlock?: () => void;
  onPadStrike?: () => void;
  onRhythmBeat?: (beat: RhythmBeat) => void;
}

/** Free tapping and the existing four-beat count-in/eight-beat practice. */
export function RhythmPad({
  tempo = 90,
  disabled = false,
  onAudioUnlock,
  onPadStrike,
  onRhythmBeat,
}: RhythmPadProps) {
  const locale = useNotaLocale();
  const element = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const node = element.current;
    if (!node) return;
    const events = new AbortController();
    const options = { signal: events.signal };
    if (onAudioUnlock) node.addEventListener('audio-unlock', onAudioUnlock, options);
    if (onPadStrike) node.addEventListener('padstrike', onPadStrike, options);
    if (onRhythmBeat) {
      node.addEventListener('rhythmbeat', (event) => onRhythmBeat((event as CustomEvent<RhythmBeat>).detail), options);
    }
    return () => events.abort();
  }, [onAudioUnlock, onPadStrike, onRhythmBeat]);

  useLayoutEffect(() => {
    element.current?.setAttribute('tempo', String(tempo));
  }, [tempo]);

  return createElement('nota-rhythm-pad', { ref: element, disabled, notaLocale: locale });
}
