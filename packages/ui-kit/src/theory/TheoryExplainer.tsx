import '../../../../ui/src/kit-explainer.js';
import { LegacyElement } from '../compat/LegacyElement';

export type ExplainerTopic = 'pitch' | 'semitone' | 'interval' | 'chord' | 'quality' | 'scale' | 'rhythm' | 'tempo';

export interface ExplainerFrame {
  at: number;
  duration: number;
  notes?: number[];
  beat?: number;
  accent?: boolean;
  percussion?: boolean;
  rest?: boolean;
}
type Explanation = { topic?: ExplainerTopic; intervals?: never } | {
  topic?: never;
  intervals: { root?: number; intervals: readonly number[]; labels?: readonly string[] };
};

export type TheoryExplainerProps = Explanation & {
  disabled?: boolean;
  showTopics?: boolean;
  completeLabel?: string;
  onStart?: () => void;
  onFrame?: (frame: ExplainerFrame) => void;
  onStop?: () => void;
  onComplete?: (topic: ExplainerTopic) => void;
};

/** The original interactive scene and timeline renderer. Hosts decide how to play its frames. */
export function TheoryExplainer({
  topic, intervals, disabled, showTopics, completeLabel, onStart, onFrame, onStop, onComplete,
}: TheoryExplainerProps) {
  return <LegacyElement
    key={showTopics ? 'catalog' : 'focused'}
    tag="nota-explainer"
    attributes={{
      topic, disabled, catalog: showTopics, 'complete-label': completeLabel,
      'interval-structure': intervals ? JSON.stringify(intervals) : undefined,
    }}
    events={{
      explainstart: () => onStart?.(),
      explainframe: (event) => onFrame?.((event as CustomEvent<ExplainerFrame>).detail),
      explainstop: () => onStop?.(),
      explaincomplete: (event) => onComplete?.((event as CustomEvent<{ topic: ExplainerTopic }>).detail.topic),
    }}
  />;
}
