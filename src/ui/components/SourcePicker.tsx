import { useRef, useState } from 'react';

type Tab = 'text' | 'pdf' | 'url';

interface Props {
  onLoadText: (text: string) => void;
  onLoadPdf: (file: File) => void;
  onLoadUrl: (url: string) => void;
  onLoadPastedPage: (html: string) => void;
  busy: boolean;
  /** When a direct URL fetch was blocked, expand the paste-the-page fallback. */
  showUrlFallback: boolean;
}

/** Choose a content source: paste text, open PDF, or load a URL (FR-001–FR-003). */
export function SourcePicker({
  onLoadText,
  onLoadPdf,
  onLoadUrl,
  onLoadPastedPage,
  busy,
  showUrlFallback,
}: Props) {
  const [tab, setTab] = useState<Tab>('text');
  const [draft, setDraft] = useState('');
  const [url, setUrl] = useState('');
  const [pastedPage, setPastedPage] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const tabButton = (id: Tab, label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === id}
      className={`tab${tab === id ? ' tab--active' : ''}`}
      onClick={() => setTab(id)}
    >
      {label}
    </button>
  );

  return (
    <section className="source-picker" aria-label="Content source">
      <div className="tabs" role="tablist" aria-label="Source type">
        {tabButton('text', 'Paste text')}
        {tabButton('pdf', 'Open PDF')}
        {tabButton('url', 'From URL')}
      </div>

      {tab === 'text' && (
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
      )}

      {tab === 'pdf' && (
        <div className="source-panel" role="tabpanel">
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf,.pdf"
            aria-label="Choose a PDF file"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onLoadPdf(file);
              e.target.value = '';
            }}
            disabled={busy}
          />
          <p className="source-panel__hint">
            Choose a text-based PDF. Scanned image-only PDFs have no readable text.
          </p>
        </div>
      )}

      {tab === 'url' && (
        <div className="source-panel" role="tabpanel">
          <div className="url-row">
            <label htmlFor="url-input" className="visually-hidden">
              Web page address
            </label>
            <input
              id="url-input"
              type="url"
              className="url-input"
              placeholder="https://example.com/article"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => onLoadUrl(url)}
              disabled={busy || url.trim().length === 0}
            >
              Load from URL
            </button>
          </div>
          <p className="source-panel__hint">
            Runs entirely on your device. Many sites block direct fetching from a browser — if so,
            paste the page’s text below instead.
          </p>

          <details className="url-fallback" open={showUrlFallback}>
            <summary>Or paste the page’s text / HTML</summary>
            <label htmlFor="paste-page" className="visually-hidden">
              Pasted page text or HTML
            </label>
            <textarea
              id="paste-page"
              className="paste-area"
              placeholder="Paste the article’s text or its HTML here…"
              value={pastedPage}
              onChange={(e) => setPastedPage(e.target.value)}
              rows={6}
            />
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => onLoadPastedPage(pastedPage)}
              disabled={busy || pastedPage.trim().length === 0}
            >
              Load pasted page
            </button>
          </details>
        </div>
      )}
    </section>
  );
}
