import { KitAudio } from './kit-audio.js';
import type { RhythmRunConfig } from '@nota/core/rhythm';
import { createRhythmTransport, type RhythmRun } from './rhythm-transport.ts';
export type { RhythmRun, RhythmSnapshot, RhythmStatus } from './rhythm-transport.ts';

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
  startRhythm(config: RhythmRunConfig): RhythmRun;
  drum(): void;
  stopPreview(): void;
  stop(): void;
  dispose(): void;
}

export type AudioState = 'idle' | 'requested' | 'running' | 'interrupted' | 'failed';
export interface BrowserAudioService extends AudioService {
  getState(): AudioState;
  subscribe(listener: () => void): () => void;
  beat(accent: boolean, delaySeconds: number): void;
}

/** A host owns one service and calls stop when playback leaves its page. */
export function createBrowserAudio(initial: AudioSettings): BrowserAudioService {
  let engine: KitAudio | undefined;
  let settings = initial;
  let disposed = false;
  const lifecycle = new AbortController();
  let state: AudioState = 'idle';
  const listeners = new Set<() => void>();
  const pendingVoices = new Map<string, VoiceRequest>();
  let pendingPreview: PlaybackRequest | undefined;
  let pendingCue: AudioCue | undefined;
  let rhythm: ReturnType<typeof createRhythmTransport> | undefined;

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
      rhythm?.begin(engine);
    } else if (next === 'failed' || next === 'interrupted') {
      if (next === 'failed') rhythm?.unavailable();
      else rhythm?.interrupt();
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

  function stopPreview() {
    pendingPreview = undefined;
    engine?.stopPreviews();
  }

  function stop() {
    pendingPreview = undefined;
    rhythm?.handle.stop();
    rhythm = undefined;
    pendingVoices.clear();
    pendingCue = undefined;
    engine?.stopAll();
  }

  function schedule(audio: KitAudio, { notes, pattern, durationMs, spacingMs = durationMs, timbre = 'piano' }: PlaybackRequest) {
    if (!audio.context) return;
    const epoch = audio.context.currentTime;
    notes.forEach((midi, index) => {
      const delay = pattern === 'sequence' ? spacingMs * index : 0;
      audio.previewNote(midi, timbre, epoch + delay / 1000, durationMs, delay);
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
    startRhythm(config) {
      rhythm?.handle.stop();
      const next = createRhythmTransport(config);
      rhythm = next;
      const audio = document.hidden ? undefined : activate();
      if (audio?.ensure()) next.begin(audio);
      else if (!audio || state !== 'requested') next.unavailable();
      return next.handle;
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
