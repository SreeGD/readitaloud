export type BannerTone = 'info' | 'error';

export interface BannerMessage {
  tone: BannerTone;
  text: string;
}

interface Props {
  message: BannerMessage | null;
  onDismiss: () => void;
}

/** Single place for user-facing messages (FR-022, SC-007). Announced to AT. */
export function MessageBanner({ message, onDismiss }: Props) {
  return (
    <div aria-live="polite" role="status" className="banner-region">
      {message && (
        <div className={`banner banner--${message.tone}`}>
          <span className="banner__text">{message.text}</span>
          <button
            type="button"
            className="banner__dismiss"
            onClick={onDismiss}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}
