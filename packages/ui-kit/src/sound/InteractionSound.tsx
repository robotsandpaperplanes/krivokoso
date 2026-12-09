import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import { useScopedKitAudio } from './scopedAudio';

export type InteractionCue = 'press' | 'switch' | 'detent';

interface InteractionSound {
  /** Request a cue from a successful user interaction. */
  play(cue: InteractionCue): void;
  noteOn(note: { midi: number; timbre: 'piano' | 'guitar'; voiceId: string }): void;
  noteOff(note: { voiceId: string }): void;
}

export interface InteractionSoundProviderProps {
  children: ReactNode;
  /** A host sets this after its user opts in to audio. */
  enabled?: boolean;
  muted?: boolean;
  /** Nota output level from 0 to 100. */
  volume?: number;
  /** Interface feedback can be switched independently of mute. */
  feedback?: boolean;
}

const SoundContext = createContext<InteractionSound>({ play() {}, noteOn() {}, noteOff() {} });

/** Hosts own sound preferences. Controls make optional sound requests. */
export function InteractionSoundProvider({
  children,
  enabled = false,
  muted = false,
  volume = 65,
  feedback = true,
}: InteractionSoundProviderProps) {
  const audio = useScopedKitAudio({ muted: muted || !enabled, volume, feedback });
  const sound: InteractionSound = {
    play(cue) {
      if (feedback && volume > 0) audio.activate()?.effect(cue);
    },
    noteOn({ midi, timbre, voiceId }) {
      if (volume > 0) audio.activate()?.startNote(midi, timbre, voiceId);
    },
    noteOff({ voiceId }) {
      audio.active()?.endNote(voiceId);
    },
  };
  return <SoundContext.Provider value={sound}>{children}</SoundContext.Provider>;
}

export function useInteractionSound() {
  return useContext(SoundContext);
}
