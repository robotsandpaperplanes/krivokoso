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
  /** Request activation during a gesture. True only when the context is already running. */
  prepare(): boolean;
  cue(cue: AudioCue): void;
  noteOn(note: VoiceRequest): void;
  noteOff(voiceId: string): void;
  play(request: PlaybackRequest): void;
  stopPreview(): void;
  stop(): void;
  dispose(): void;
}

export type AudioState = 'idle' | 'requested' | 'running' | 'interrupted' | 'failed';
export interface BrowserAudioService extends AudioService {
  getState(): AudioState;
  subscribe(listener: () => void): () => void;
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
  let state: AudioState = 'idle';
  const listeners = new Set<() => void>();
  const pendingVoices = new Map<string, VoiceRequest>();
  let pendingPreview: PlaybackRequest | undefined;
  let pendingCue: AudioCue | undefined;

  function onState(next: AudioState) {
    if (state === next || disposed) return;
    state = next;
    if (next === 'running' && engine) {
      if (pendingCue && settings.feedback) engine.effect(pendingCue);
      pendingCue = undefined;
      for (const { midi, timbre, voiceId } of pendingVoices.values()) engine.startNote(midi, timbre, voiceId);
      pendingVoices.clear();
      if (pendingPreview) schedule(engine, pendingPreview);
      pendingPreview = undefined;
    } else if (next === 'failed' || next === 'interrupted') {
      stop();
    }
    listeners.forEach(listener => listener());
  }

  function configure(next: AudioSettings) {
    if (disposed) return;
    const volume = Number.isFinite(next.volume) ? Math.min(100, Math.max(0, next.volume)) : 65;
    settings = { ...next, volume };
    if (settings.muted || volume === 0) stop();
    if (!settings.feedback) pendingCue = undefined;
    if (!engine) return;
    const mute = settings.muted || volume === 0;
    if (engine.muted !== mute) engine.setMuted(mute);
    if (engine.level !== volume / 100) engine.setLevel(volume);
    engine.feedback = settings.feedback;
  }

  function activate() {
    if (disposed || settings.muted || settings.volume <= 0) return;
    if (state !== 'running' && state !== 'requested' && navigator.userActivation?.isActive === false) return;
    if (!engine) {
      engine = new KitAudio(onState);
      configure(settings);
    }
    return engine;
  }

  function clearSchedule() {
    pendingPreview = undefined;
    scheduled.forEach(clearTimeout);
    scheduled.clear();
  }

  function stopPreview() {
    clearSchedule();
    engine?.stopPreviews();
  }

  function stop() {
    clearSchedule();
    pendingVoices.clear();
    pendingCue = undefined;
    engine?.stopAll();
  }

  function schedule(audio: KitAudio, { notes, pattern, durationMs, spacingMs = durationMs, timbre = 'piano' }: PlaybackRequest) {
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
  }

  configure(initial);
  window.addEventListener('blur', stop, { signal: lifecycle.signal });
  window.addEventListener('pagehide', stop, { signal: lifecycle.signal });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  }, { signal: lifecycle.signal });

  return {
    configure,
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    prepare() { return activate()?.ensure() ?? false; },
    cue(cue) {
      if (!settings.feedback) return;
      const audio = activate();
      if (audio?.ensure()) audio.effect(cue);
      else if (audio && state === 'requested') pendingCue = cue;
    },
    noteOn(note) {
      const audio = activate();
      if (audio?.ensure()) audio.startNote(note.midi, note.timbre, note.voiceId);
      else if (!disposed && !settings.muted && settings.volume > 0 && (state === 'requested' || !audio)) {
        pendingVoices.set(note.voiceId, note);
      }
    },
    noteOff(voiceId) {
      // F02 Touch release can be the first eligible gesture. Remove the voice before preparing.
      if (pendingVoices.delete(voiceId) && state !== 'requested') activate()?.ensure();
      engine?.endNote(voiceId);
    },
    stopPreview,
    play(request) {
      stopPreview();
      const audio = activate();
      if (audio?.ensure()) schedule(audio, request);
      else if (audio && state === 'requested') pendingPreview = request;
    },
    beat(accent, delaySeconds) { if (engine?.context) engine.beat(accent, delaySeconds); },
    drum() { activate()?.drum(); },
    stop,
    dispose() {
      if (disposed) return;
      disposed = true;
      lifecycle.abort();
      listeners.clear();
      stop();
      engine?.close();
      engine = undefined;
    },
  };
}
