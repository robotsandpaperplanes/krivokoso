import { useLayoutEffect, useRef } from 'react';
import { createBrowserAudio, type AudioSettings } from '@nota/platform/audio';

/** A Storybook host can own the same audio service as the application. */
export function useScopedAudio({ muted, volume, feedback }: AudioSettings) {
  const settings = useRef({ muted, volume, feedback });
  const audio = useRef<ReturnType<typeof createBrowserAudio>>(null);

  useLayoutEffect(() => {
    settings.current = { muted, volume, feedback };
    audio.current?.configure(settings.current);
  }, [muted, volume, feedback]);

  useLayoutEffect(() => {
    const service = createBrowserAudio(settings.current);
    audio.current = service;
    return () => {
      audio.current = null;
      service.dispose();
    };
  }, []);

  return audio;
}
