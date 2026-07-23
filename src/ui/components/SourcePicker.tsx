import { useRef, useState } from 'react';

type Tab = 'text' | 'pdf';

interface Props {
  onLoadText: (text: string) => void;
  onLoadPdf: (file: File) => void;
  busy: boolean;
}

/** Choose a content source. MVP: paste text + open PDF (FR-001, FR-002). */
export function SourcePicker({ onLoadText, onLoadPdf, busy }: Props) {
  const [tab, setTab] = useState<Tab>('text');
  const [draft, setDraft] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  return (
    <section className="source-picker" aria-label="Content source">
      <div className="tabs" role="tablist" aria-label="Source type">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'text'}
          className={`tab${tab === 'text' ? ' tab--active' : ''}`}
          onClick={() => setTab('text')}
        >
          Paste text
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'pdf'}
          className={`tab${tab === 'pdf' ? ' tab--active' : ''}`}
          onClick={() => setTab('pdf')}
        >
          Open PDF
        </button>
      </div>

      {tab === 'text' ? (
        <div className="source-panel" role="tabpanel">
          <label htmlFor="paste-area" className="visually-hidden">
            Text to read aloud
          </label>
          <textarea
            id="paste-area"
            className="paste-area"
            placeholder="Paste or type the text you want read aloud…"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={6}
          />
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => onLoadText(draft)}
            disabled={busy || draft.trim().length === 0}
          >
            Load text
          </button>
        </div>
      ) : (
        <div className="source-panel" role="tabpanel">
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf,.pdf"
            aria-label="Choose a PDF file"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onLoadPdf(file);
              // Allow re-selecting the same file later.
              e.target.value = '';
            }}
            disabled={busy}
          />
          <p className="source-panel__hint">
            Choose a text-based PDF. Scanned image-only PDFs have no readable text.
          </p>
        </div>
      )}
    </section>
  );
}
