import { useEffect, useRef } from 'react';
import type { Segment } from '../../domain/model/types';

interface Props {
  segments: Segment[];
  activeIndex: number | null;
  onSeek: (index: number) => void;
  /** BCP-47 reading language, set on the text so AT pronounces it correctly. */
  language?: string;
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

/** Renders the document and follows along (FR-009, FR-010, FR-023). */
export function Reader({ segments, activeIndex, onSeek, language }: Props) {
  const activeRef = useRef<HTMLButtonElement | null>(null);

  // Keep the active segment in view (respecting reduced-motion preference).
  useEffect(() => {
    activeRef.current?.scrollIntoView({
      block: 'nearest',
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  }, [activeIndex]);

  if (segments.length === 0) {
    return (
      <div className="reader reader--empty" aria-label="Reader">
        <p className="reader__placeholder">Loaded text will appear here.</p>
      </div>
    );
  }

  const activeSeg = activeIndex !== null ? segments[activeIndex] : undefined;

  return (
    <div className="reader" aria-label="Reader">
      {/* Screen-reader announcement of the current position. */}
      <p className="visually-hidden" aria-live="polite">
        {activeSeg ? `Reading: ${activeSeg.displayText}` : ''}
      </p>
      <div className="reader__body" lang={language}>
        {segments.map((seg) => {
          const isActive = seg.index === activeIndex;
          return (
            <button
              key={seg.index}
              ref={isActive ? activeRef : undefined}
              type="button"
              className={`segment${isActive ? ' segment--active' : ''}`}
              aria-current={isActive ? 'true' : undefined}
              onClick={() => onSeek(seg.index)}
              title="Read from here"
            >
              {seg.verseLabel?.verse != null && (
                <sup className="segment__verse">{seg.verseLabel.verse}</sup>
              )}
              {seg.displayText}{' '}
            </button>
          );
        })}
      </div>
    </div>
  );
}
