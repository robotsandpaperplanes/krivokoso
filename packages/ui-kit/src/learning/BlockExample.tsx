import { useScopedAudio } from '../sound/scopedAudio';
import { LearningBlock, type LearningBlockProps } from './LearningBlock';

type BlockExampleProps = Pick<LearningBlockProps, 'block' | 'exercises' | 'onAttempt' | 'onComplete'> & {
  language: 'en' | 'ru';
  compact?: boolean;
};

/** Story-local playback and cleanup use the same service as the application. */
export function BlockExample({ language, compact, ...props }: BlockExampleProps) {
  const audio = useScopedAudio({ muted: false, volume: 65, feedback: true });

  return (
    <div style={compact ? { maxInlineSize: '24rem' } : undefined}>
      <LearningBlock
        {...props}
        contentLanguage={language}
        onPlay={request => audio.current?.play(request)}
        onStartPlayback={() => audio.current?.prepare()}
        onStopPlayback={() => audio.current?.stop()}
        onNoteOn={note => audio.current?.noteOn(note)}
        onNoteOff={({ voiceId }) => audio.current?.noteOff(voiceId)}
      />
    </div>
  );
}
