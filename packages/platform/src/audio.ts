import { KitAudio } from './kit-audio.js';

export type AudioCue = 'press' | 'switch' | 'detent';
export type Timbre = 'piano' | 'guitar';
export interface AudioSettings { muted: boolean; volume: number; feedback: boolean; }
export interface PlaybackRequest {
  notes: readonly number[];
  pattern: 'sequence' | 'together';
  durationMs: number;
  /** Time between attacks, independent of how long each note rings. */
  spacingMs?: number;
  timbre?: Timbre;
}
export interface VoiceRequest { midi: number; timbre: Timbre; voiceId: string; }

export interface AudioService {
  configure(settings: AudioSettings): void;
  /** Unlock the browser context from the gesture that starts a timed demonstration. */
  prepare(): boolean;
  cue(cue: AudioCue): void;
  noteOn(note: VoiceRequest): void;
  noteOff(voiceId: string): void;
  play(request: PlaybackRequest): void;
  stopPreview(): void;
  stop(): void;
  dispose(): void;
}

interface BrowserAudioService extends AudioService {
  beat(accent: boolean, delaySeconds: number): void;
  drum(): void;
}

/** A host owns one service and calls stop when playback leaves its page. */
export function createBrowserAudio(initial: AudioSettings): BrowserAudioService {
  let engine: KitAudio | undefined;
  let settings = initial;
  let disposed = false;
  const scheduled = new Set<ReturnType<typeof setTimeout>>();
  const lifecycle = new AbortController();

  function configure(next: AudioSettings) {
    if (disposed) return;
    const volume = Number.isFinite(next.volume) ? Math.min(100, Math.max(0, next.volume)) : 65;
    settings = { ...next, volume };
    if (settings.muted || volume === 0) clearSchedule();
    if (!engine) return;
    const mute = settings.muted || volume === 0;
    if (engine.muted !== mute) engine.setMuted(mute);
    if (engine.level !== volume / 100) engine.setLevel(volume);
    engine.feedback = settings.feedback;
  }

  function activate() {
    if (disposed || settings.muted || settings.volume <= 0) return;
    if (!engine?.context && navigator.userActivation?.isActive === false) return;
    if (!engine) {
      engine = new KitAudio();
      configure(settings);
    }
    return engine;
  }

  function clearSchedule() {
    scheduled.forEach(clearTimeout);
    scheduled.clear();
  }

  function stopPreview() {
    clearSchedule();
    engine?.stopPreviews();
  }

  function stop() {
    clearSchedule();
    engine?.stopAll();
  }

  configure(initial);
  window.addEventListener('blur', stop, { signal: lifecycle.signal });
  window.addEventListener('pagehide', stop, { signal: lifecycle.signal });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  }, { signal: lifecycle.signal });

  return {
    configure,
    prepare() { return activate()?.ensure() ?? false; },
    cue(cue) { if (settings.feedback) activate()?.effect(cue); },
    noteOn({ midi, timbre, voiceId }) { activate()?.startNote(midi, timbre, voiceId); },
    noteOff(voiceId) { engine?.endNote(voiceId); },
    stopPreview,
    play({ notes, pattern, durationMs, spacingMs = durationMs, timbre = 'piano' }) {
      stopPreview();
      const audio = activate();
      if (!audio?.ensure()) return;
      notes.forEach((midi, index) => {
        const delay = pattern === 'sequence' ? spacingMs * index : 0;
        if (delay === 0) audio.note(midi, timbre, durationMs);
        else {
          const timer = setTimeout(() => {
            scheduled.delete(timer);
            audio.note(midi, timbre, durationMs);
          }, delay);
          scheduled.add(timer);
        }
      });
    },
    beat(accent, delaySeconds) { if (engine?.context) engine.beat(accent, delaySeconds); },
    drum() { activate()?.drum(); },
    stop,
    dispose() {
      if (disposed) return;
      disposed = true;
      lifecycle.abort();
      clearSchedule();
      engine?.close();
      engine = undefined;
    },
  };
}
