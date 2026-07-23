import type { RepeatState } from '../../domain/model/types';

interface Props {
  scriptureMode: boolean;
  onToggle: (on: boolean) => void;
  betweenVersePauseMs: number;
  onPauseChange: (ms: number) => void;
  repeat: RepeatState;
  onRepeatChange: (repeat: RepeatState) => void;
  verseCount: number;
  onPrev: () => void;
  onNext: () => void;
  onBookmark: () => void;
  canNavigate: boolean;
}

/** Scripture reading controls (FR-012–FR-016). */
export function ScripturePanel({
  scriptureMode,
  onToggle,
  betweenVersePauseMs,
  onPauseChange,
  repeat,
  onRepeatChange,
  verseCount,
  onPrev,
  onNext,
  onBookmark,
  canNavigate,
}: Props) {
  const clampVerse = (n: number) => Math.max(1, Math.min(n, Math.max(verseCount, 1)));

  return (
    <section className="scripture" aria-label="Scripture reading">
      <label className="scripture__toggle">
        <input
          type="checkbox"
          checked={scriptureMode}
          onChange={(e) => onToggle(e.target.checked)}
        />
        <span>Scripture mode (read by verse)</span>
      </label>

      {scriptureMode && (
        <div className="scripture__controls">
          <div className="scripture__row" role="group" aria-label="Verse navigation">
            <button type="button" className="btn" onClick={onPrev} disabled={!canNavigate}>
              ◀ Previous verse
            </button>
            <button type="button" className="btn" onClick={onNext} disabled={!canNavigate}>
              Next verse ▶
            </button>
            <button type="button" className="btn" onClick={onBookmark} disabled={!canNavigate}>
              ★ Bookmark
            </button>
          </div>

          <label className="scripture__field">
            <span>Repeat</span>
            <select
              value={repeat.mode}
              onChange={(e) =>
                onRepeatChange(
                  e.target.value === 'range'
                    ? { mode: 'range', from: repeat.from ?? 0, to: repeat.to ?? 0 }
                    : { mode: e.target.value as RepeatState['mode'] },
                )
              }
              aria-label="Repeat mode"
            >
              <option value="off">Off</option>
              <option value="segment">Current verse</option>
              <option value="range">Verse range</option>
            </select>
          </label>

          {repeat.mode === 'range' && (
            <div className="scripture__field" role="group" aria-label="Repeat range">
              <label>
                <span className="visually-hidden">Range start verse</span>
                <input
                  type="number"
                  min={1}
                  max={verseCount}
                  value={(repeat.from ?? 0) + 1}
                  onChange={(e) =>
                    onRepeatChange({ ...repeat, mode: 'range', from: clampVerse(+e.target.value) - 1 })
                  }
                  aria-label="Range start verse"
                />
              </label>
              <span aria-hidden="true">–</span>
              <label>
                <span className="visually-hidden">Range end verse</span>
                <input
                  type="number"
                  min={1}
                  max={verseCount}
                  value={(repeat.to ?? 0) + 1}
                  onChange={(e) =>
                    onRepeatChange({ ...repeat, mode: 'range', to: clampVerse(+e.target.value) - 1 })
                  }
                  aria-label="Range end verse"
                />
              </label>
            </div>
          )}

          <label className="scripture__field">
            <span>Pause between verses: {(betweenVersePauseMs / 1000).toFixed(1)}s</span>
            <input
              type="range"
              min={0}
              max={5000}
              step={250}
              value={betweenVersePauseMs}
              onChange={(e) => onPauseChange(Number(e.target.value))}
              aria-label="Pause between verses in milliseconds"
            />
          </label>
        </div>
      )}
    </section>
  );
}
