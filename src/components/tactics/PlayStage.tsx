import { useEffect } from 'react';
import type { Play } from '../../story/scenes/offside.plays';
import TacticsBoard, { type BoardOverlays, type Orientation } from './TacticsBoard';
import { frameFromPlay } from './frames';
import { usePlayback, type PlaybackPhase } from './playback';

interface PlayStageProps {
  play: Play;
  orientation: Orientation;
  reducedMotion: boolean;
  /** Hold at the moment of the pass (ms); 0 = play straight through. */
  pauseAtPass: number;
  /** Overlays for each moment of the play. */
  overlays: (phase: PlaybackPhase, t: number) => BoardOverlays;
  label: string;
  onPhase?: (phase: PlaybackPhase) => void;
  /** Called with true once the ball has been played. */
  onPassed?: (passed: boolean) => void;
}

/**
 * Plays one play on the tactics board. Give it a new `key` to play it again
 * from the start (Replay).
 */
export default function PlayStage({ play, orientation, reducedMotion, pauseAtPass, overlays, label, onPhase, onPassed }: PlayStageProps) {
  const { t, phase, passed } = usePlayback({ pauseAtPass, reducedMotion });
  useEffect(() => {
    onPhase?.(phase);
  }, [phase, onPhase]);
  useEffect(() => {
    onPassed?.(passed);
  }, [passed, onPassed]);
  return (
    <div className="play-stage" data-phase={phase} data-passed={passed || undefined}>
      <TacticsBoard frame={frameFromPlay(play, t)} orientation={orientation} overlays={overlays(phase, t)} label={label} />
    </div>
  );
}
