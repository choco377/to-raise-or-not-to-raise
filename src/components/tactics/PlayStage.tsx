import { useEffect } from 'react';
import type { Play } from '../../story/scenes/offside.plays';
import TacticsBoard, { type BoardOverlays, type Orientation } from './TacticsBoard';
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
}

/**
 * Plays one play on the tactics board. Give it a new `key` to play it again
 * from the start (Replay).
 */
export default function PlayStage({ play, orientation, reducedMotion, pauseAtPass, overlays, label, onPhase }: PlayStageProps) {
  const { t, phase } = usePlayback({ pauseAtPass, reducedMotion });
  useEffect(() => {
    onPhase?.(phase);
  }, [phase, onPhase]);
  return (
    <div className="play-stage" data-phase={phase}>
      <TacticsBoard play={play} t={t} orientation={orientation} overlays={overlays(phase, t)} label={label} />
    </div>
  );
}
