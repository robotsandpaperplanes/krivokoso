import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import type { AudioCue, VoiceRequest } from '@nota/platform/audio';
import { useScopedAudio } from './scopedAudio';

export type InteractionCue = AudioCue;

export interface InteractionSound {
  /** Request a cue from a successful user interaction. */
  play(cue: InteractionCue): void;
  noteOn(note: VoiceRequest): void;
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

export function InteractionSoundScope({ sound, children }: { sound: InteractionSound; children: ReactNode }) {
  return <SoundContext.Provider value={sound}>{children}</SoundContext.Provider>;
}

/** Hosts own sound preferences. Controls make optional sound requests. */
export function InteractionSoundProvider({
  children,
  enabled = false,
  muted = false,
  volume = 65,
  feedback = true,
}: InteractionSoundProviderProps) {
  const audio = useScopedAudio({ muted: muted || !enabled, volume, feedback });
  const sound: InteractionSound = {
    play(cue) { audio.current?.cue(cue); },
    noteOn(note) { audio.current?.noteOn(note); },
    noteOff({ voiceId }) { audio.current?.noteOff(voiceId); },
  };
  return <InteractionSoundScope sound={sound}>{children}</InteractionSoundScope>;
}

export function useInteractionSound() {
  return useContext(SoundContext);
}
