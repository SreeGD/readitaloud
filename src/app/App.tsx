import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReadingDocument } from '../domain/model/types';
import { createSpeechEngine } from '../engine/speech/create-engine';
import { resolveVoice } from '../engine/voices/voices';
import { TextSource } from '../sources/text-source';
import { PdfSource } from '../sources/pdf-source';
import { LoadError } from '../sources/source';
import { usePreferences } from '../ui/hooks/usePreferences';
import { useVoices } from '../ui/hooks/useVoices';
import { useReadingSession } from '../ui/hooks/useReadingSession';
import { MessageBanner, type BannerMessage } from '../ui/components/MessageBanner';
import { SourcePicker } from '../ui/components/SourcePicker';
import { Reader } from '../ui/components/Reader';
import { PlaybackBar } from '../ui/components/PlaybackBar';
import { VoicePicker } from '../ui/components/VoicePicker';
import type { SpeechEngine } from '../engine/speech/speech-engine';
import { buildDocument } from './build-document';

interface AppProps {
  /** Test seam: inject a SpeechEngine (e.g. FakeSpeechEngine). Defaults to the real one. */
  engineOverride?: SpeechEngine | null;
}

export function App({ engineOverride }: AppProps = {}) {
  const engine = useMemo(
    () => (engineOverride !== undefined ? engineOverride : createSpeechEngine()),
    [engineOverride],
  );
  const voices = useVoices(engine);
  const [prefs, updatePrefs] = usePreferences();
  const session = useReadingSession(engine, prefs);

  const [doc, setDoc] = useState<ReadingDocument | null>(null);
  const [message, setMessage] = useState<BannerMessage | null>(null);
  const [busy, setBusy] = useState(false);

  const audioAvailable = engine !== null && voices.length > 0;

  // Reconcile the persisted voice against what the device actually offers (FR-019).
  useEffect(() => {
    if (voices.length === 0) return;
    const valid = voices.some((v) => v.id === prefs.voiceId);
    if (!prefs.voiceId || !valid) {
      const resolved = resolveVoice(voices, prefs.voiceId || undefined, prefs.language);
      if (resolved && resolved.id !== prefs.voiceId) updatePrefs({ voiceId: resolved.id });
    }
  }, [voices, prefs.voiceId, prefs.language, updatePrefs]);

  // Load a document into the session whenever it changes.
  useEffect(() => {
    if (doc) session.load(doc);
  }, [doc, session.load]); // eslint-disable-line react-hooks/exhaustive-deps

  // Surface speech errors from the session.
  useEffect(() => {
    if (session.error && session.error.type !== 'interrupted') {
      const text =
        session.error.type === 'not-allowed'
          ? 'The browser blocked audio. Press Play again to start speech.'
          : session.error.type === 'no-voice'
            ? 'No usable voice was found for reading.'
            : 'Speech synthesis failed. Try a different voice.';
      setMessage({ tone: 'error', text });
    }
  }, [session.error]);

  const showLoadError = useCallback((err: unknown) => {
    const text =
      err instanceof LoadError
        ? err.message
        : 'Something went wrong loading that source. Please try again.';
    setMessage({ tone: 'error', text });
  }, []);

  const handleLoadText = useCallback(
    async (text: string) => {
      setBusy(true);
      setMessage(null);
      try {
        const result = await new TextSource().load(text);
        setDoc(buildDocument(result, prefs.scriptureMode));
      } catch (err) {
        showLoadError(err);
      } finally {
        setBusy(false);
      }
    },
    [prefs.scriptureMode, showLoadError],
  );

  const handleLoadPdf = useCallback(
    async (file: File) => {
      setBusy(true);
      setMessage({ tone: 'info', text: `Reading “${file.name}”…` });
      try {
        const loader = new PdfSource(undefined, (p) =>
          setMessage({ tone: 'info', text: `Extracting page ${p.page} of ${p.pages}…` }),
        );
        const result = await loader.load(file);
        setDoc(buildDocument(result, prefs.scriptureMode));
        setMessage(null);
      } catch (err) {
        showLoadError(err);
      } finally {
        setBusy(false);
      }
    },
    [prefs.scriptureMode, showLoadError],
  );

  const segments = doc?.segments ?? [];

  return (
    <div className="app">
      <header className="app__header">
        <h1 className="app__title">Read It Aloud</h1>
        <p className="app__tagline">
          A private, on-device reader for your text and PDFs. Nothing leaves your device.
        </p>
      </header>

      <MessageBanner message={message} onDismiss={() => setMessage(null)} />

      {!audioAvailable && (
        <p className="notice" role="note">
          {engine === null
            ? 'Your browser does not support speech synthesis, so reading aloud is unavailable. You can still load and read text on screen.'
            : 'No speech voices are available in this browser, so reading aloud is unavailable. You can still load and read text on screen.'}
        </p>
      )}

      <main className="app__main">
        <SourcePicker onLoadText={handleLoadText} onLoadPdf={handleLoadPdf} busy={busy} />

        <div className="controls">
          <PlaybackBar
            status={session.status}
            canPlay={audioAvailable && segments.length > 0}
            rate={prefs.rate}
            pitch={prefs.pitch}
            volume={prefs.volume}
            onPlay={session.play}
            onPause={session.pause}
            onResume={session.resume}
            onStop={session.stop}
            onRate={(rate) => updatePrefs({ rate })}
            onPitch={(pitch) => updatePrefs({ pitch })}
            onVolume={(volume) => updatePrefs({ volume })}
          />
          <VoicePicker
            voices={voices}
            voiceId={prefs.voiceId}
            onSelect={(voiceId) => updatePrefs({ voiceId })}
          />
        </div>

        <Reader segments={segments} activeIndex={session.activeIndex} onSeek={session.seek} />
      </main>

      <footer className="app__footer">
        <span>Client-side only · your documents never leave this device.</span>
      </footer>
    </div>
  );
}
