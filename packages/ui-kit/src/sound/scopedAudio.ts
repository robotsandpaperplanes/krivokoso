import { useEffect, useLayoutEffect, useRef } from 'react';
import { KitAudio } from '../../../../ui/src/kit-audio.js';

interface AudioSettings {
  muted: boolean;
  volume: number;
  feedback: boolean;
}

function applySettings(audio: KitAudio, { muted, volume, feedback }: AudioSettings) {
  if (audio.muted !== muted) audio.setMuted(muted);
  if (audio.level !== volume / 100) audio.setLevel(volume);
  audio.feedback = feedback;
}

/** One lazy reference-engine instance per owning host. */
export function useScopedKitAudio(settings: AudioSettings) {
  const audio = useRef<KitAudio | null>(null);
  const { muted, volume, feedback } = settings;

  useLayoutEffect(() => {
    if (audio.current) applySettings(audio.current, { muted, volume, feedback });
  }, [muted, volume, feedback]);

  useEffect(() => {
    const stop = () => audio.current?.stopAll();
    const visibilityChanged = () => { if (document.hidden) stop(); };
    window.addEventListener('blur', stop);
    window.addEventListener('pagehide', stop);
    document.addEventListener('visibilitychange', visibilityChanged);
    return () => {
      window.removeEventListener('blur', stop);
      window.removeEventListener('pagehide', stop);
      document.removeEventListener('visibilitychange', visibilityChanged);
      const current = audio.current;
      audio.current = null;
      current?.stopAll();
      const context = current?.context as AudioContext | null | undefined;
      if (context && context.state !== 'closed') void context.close().catch(() => undefined);
    };
  }, []);

  return {
    active() { return audio.current; },
    activate() {
      if (muted) return null;
      if (!audio.current) {
        if (navigator.userActivation?.isActive === false) return null;
        audio.current = new KitAudio();
        applySettings(audio.current, { muted, volume, feedback });
      }
      return audio.current;
    },
  };
}
