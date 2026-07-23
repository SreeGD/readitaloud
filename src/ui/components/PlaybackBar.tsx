import type { SessionStatus } from '../../domain/model/types';
import { PITCH_RANGE, RATE_RANGE, VOLUME_RANGE } from '../../persistence/preferences';

interface Props {
  status: SessionStatus;
  canPlay: boolean;
  rate: number;
  pitch: number;
  volume: number;
  onPlay: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onRate: (v: number) => void;
  onPitch: (v: number) => void;
  onVolume: (v: number) => void;
}

/** Transport + speed/pitch/volume (FR-006, FR-007, FR-011). Keyboard-operable. */
export function PlaybackBar({
  status,
  canPlay,
  rate,
  pitch,
  volume,
  onPlay,
  onPause,
  onResume,
  onStop,
  onRate,
  onPitch,
  onVolume,
}: Props) {
  const isPlaying = status === 'playing';
  const isPaused = status === 'paused';

  return (
    <div className="playbar" role="group" aria-label="Playback controls">
      <div className="playbar__transport">
        {!isPlaying ? (
          <button
            type="button"
            className="btn btn--primary"
            onClick={isPaused ? onResume : onPlay}
            disabled={!canPlay}
          >
            {isPaused ? '▶ Resume' : '▶ Play'}
          </button>
        ) : (
          <button type="button" className="btn" onClick={onPause}>
            ⏸ Pause
          </button>
        )}
        <button
          type="button"
          className="btn"
          onClick={onStop}
          disabled={status === 'idle' || status === 'ended'}
        >
          ⏹ Stop
        </button>
      </div>

      <div className="playbar__sliders">
        <label className="slider">
          <span className="slider__label">Speed {rate.toFixed(2)}×</span>
          <input
            type="range"
            min={RATE_RANGE.min}
            max={RATE_RANGE.max}
            step={0.05}
            value={rate}
            onChange={(e) => onRate(Number(e.target.value))}
            aria-label="Reading speed"
          />
        </label>
        <label className="slider">
          <span className="slider__label">Pitch {pitch.toFixed(1)}</span>
          <input
            type="range"
            min={PITCH_RANGE.min}
            max={PITCH_RANGE.max}
            step={0.1}
            value={pitch}
            onChange={(e) => onPitch(Number(e.target.value))}
            aria-label="Voice pitch"
          />
        </label>
        <label className="slider">
          <span className="slider__label">Volume {Math.round(volume * 100)}%</span>
          <input
            type="range"
            min={VOLUME_RANGE.min}
            max={VOLUME_RANGE.max}
            step={0.05}
            value={volume}
            onChange={(e) => onVolume(Number(e.target.value))}
            aria-label="Volume"
          />
        </label>
      </div>
    </div>
  );
}
