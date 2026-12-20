import { useNotaLocale } from '../locale';
import { createElement, useCallback, useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import '../elements/kit-elements.js';

export interface InstrumentNoteOff {
  midi: number;
  voiceId: string;
}

export interface InstrumentNoteOn extends InstrumentNoteOff {
  timbre: 'piano' | 'guitar';
  source: 'pointer' | 'keyboard' | 'click';
}

export interface InstrumentProps {
  labels?: boolean;
  disabled?: boolean;
  highlightedPitches?: readonly number[];
  matchPitchClass?: boolean;
  feedback?: { state: 'success' | 'retry'; message?: string };
  onNoteOn?: (note: InstrumentNoteOn) => void;
  onNoteOff?: (note: InstrumentNoteOff) => void;
}

export interface PianoRollProps extends InstrumentProps {
  shortcutScope?: 'focused' | 'page';
}

type Tag = 'nota-piano' | 'nota-fretboard';
type InstrumentElement = HTMLElement & {
  allNotesOff(): void;
  setHighlightedPitches(pitches: readonly number[], options: { matchPitchClass: boolean }): void;
};

const NO_HIGHLIGHTS: readonly number[] = [];

function Instrument({
  tag,
  labels = true,
  disabled = false,
  highlightedPitches = NO_HIGHLIGHTS,
  matchPitchClass = false,
  feedback,
  shortcutScope,
  onNoteOn,
  onNoteOff,
}: PianoRollProps & { tag: Tag }) {
  const locale = useNotaLocale();
  const element = useRef<InstrumentElement | null>(null);
  const callbacks = useRef({ onNoteOn, onNoteOff });
  useLayoutEffect(() => {
    callbacks.current = { onNoteOn, onNoteOff };
  }, [onNoteOn, onNoteOff]);

  const connect = useCallback((node: InstrumentElement | null) => {
    if (!node) return;
    element.current = node;
    const noteOn = (event: Event) => callbacks.current.onNoteOn?.((event as CustomEvent<InstrumentNoteOn>).detail);
    const noteOff = (event: Event) => {
      const { midi, voiceId } = (event as CustomEvent<InstrumentNoteOff>).detail;
      callbacks.current.onNoteOff?.({ midi, voiceId });
    };

    node.addEventListener('noteon', noteOn);
    node.addEventListener('noteoff', noteOff);
    return () => {
      node.allNotesOff();
      node.removeEventListener('noteon', noteOn);
      node.removeEventListener('noteoff', noteOff);
      element.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    element.current?.setHighlightedPitches(highlightedPitches, { matchPitchClass });
  }, [highlightedPitches, matchPitchClass]);

  return createElement(tag, {
    ref: connect,
    notaLocale: locale,
    labels,
    disabled,
    'shortcut-scope': shortcutScope,
    feedback: feedback?.state,
    'feedback-message': feedback?.message,
  });
}

/** MIDI 60–84. A host maps note events to audio or exercise commands. */
export function PianoRoll({ shortcutScope = 'focused', ...props }: PianoRollProps) {
  return <Instrument {...props} tag="nota-piano" shortcutScope={shortcutScope} />;
}

/** Six standard-tuned strings and frets 0–12. */
export function GuitarFretboard(props: InstrumentProps) {
  return <Instrument {...props} tag="nota-fretboard" />;
}

/** Place one visible PianoRoll or GuitarFretboard directly inside the viewport. */
export function InstrumentViewport({ label, children }: { label: string; children: ReactNode }) {
  return <div className="nk-instrument-viewport" role="group" aria-label={label}>{children}</div>;
}
