import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReadingDocument } from '../domain/model/types';
import { createSpeechEngine } from '../engine/speech/create-engine';
import {
  hasVoiceForLanguage,
  languageLabel,
  primaryLang,
  resolveVoice,
} from '../engine/voices/voices';
import { TextSource } from '../sources/text-source';
import { PdfSource } from '../sources/pdf-source';
import { UrlSource } from '../sources/url-source';
import { LoadError, type LoadResult } from '../sources/source';
import {
  addBookmark,
  getLastPosition,
  getRecentDocument,
  saveLastPosition,
  saveRecentDocument,
} from '../persistence/library';
import { usePreferences } from '../ui/hooks/usePreferences';
import { useVoices } from '../ui/hooks/useVoices';
import { useReadingSession } from '../ui/hooks/useReadingSession';
import { MessageBanner, type BannerMessage } from '../ui/components/MessageBanner';
import { SourcePicker } from '../ui/components/SourcePicker';
import { Reader } from '../ui/components/Reader';
import { PlaybackBar } from '../ui/components/PlaybackBar';
import { VoicePicker } from '../ui/components/VoicePicker';
import { LanguageSelector } from '../ui/components/LanguageSelector';
import { ScripturePanel } from '../ui/components/ScripturePanel';
import type { SpeechEngine } from '../engine/speech/speech-engine';
import { buildDocument } from './build-document';

interface AppProps {
  /** Test seam: inject a SpeechEngine (e.g. FakeSpeechEngine). Defaults to the real one. */
  engineOverride?: SpeechEngine | null;
}

interface ResumeCandidate {
  document: ReadingDocument;
  index: number;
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
  const [lastLoad, setLastLoad] = useState<LoadResult | null>(null);
  const [message, setMessage] = useState<BannerMessage | null>(null);
  const [busy, setBusy] = useState(false);
  const [resume, setResume] = useState<ResumeCandidate | null>(null);
  const [showUrlFallback, setShowUrlFallback] = useState(false);
  const startIndexRef = useRef(0);
  const notifiedLangRef = useRef<string | null>(null);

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

  // Tell the user (once per language) when their chosen language has no voice, and
  // that a fallback is being used (FR-019). Fires on load and on explicit change.
  useEffect(() => {
    if (voices.length === 0) return;
    if (hasVoiceForLanguage(voices, prefs.language)) {
      notifiedLangRef.current = null;
      return;
    }
    if (notifiedLangRef.current !== prefs.language) {
      const fallback = resolveVoice(voices, prefs.voiceId || undefined, prefs.language);
      setMessage({
        tone: 'info',
        text: `No voice is installed for ${languageLabel(prefs.language)}. Using ${
          fallback?.name ?? 'a fallback voice'
        } instead.`,
      });
      notifiedLangRef.current = prefs.language;
    }
  }, [voices, prefs.language, prefs.voiceId]);

  // Offer to resume the most recently read document (FR-016, SC-006).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const entry = await getRecentDocument();
      if (cancelled || !entry) return;
      const index = (await getLastPosition(entry.documentId)) ?? 0;
      setResume({ document: entry.document, index });
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Load a document into the session whenever it changes (honoring a resume index).
  useEffect(() => {
    if (doc) session.load(doc, { startIndex: startIndexRef.current });
  }, [doc, session.load]); // eslint-disable-line react-hooks/exhaustive-deps

  // Persist the document and reading position for a later resume.
  useEffect(() => {
    if (doc) void saveRecentDocument(doc);
  }, [doc]);
  useEffect(() => {
    if (doc && session.activeIndex != null) void saveLastPosition(doc.id, session.activeIndex);
  }, [doc, session.activeIndex]);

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

  const loadFrom = useCallback(
    (result: LoadResult) => {
      setLastLoad(result);
      startIndexRef.current = 0;
      setResume(null);
      setDoc(buildDocument(result, prefs.scriptureMode));
    },
    [prefs.scriptureMode],
  );

  const handleLoadText = useCallback(
    async (text: string) => {
      setBusy(true);
      setMessage(null);
      try {
        loadFrom(await new TextSource().load(text));
      } catch (err) {
        showLoadError(err);
      } finally {
        setBusy(false);
      }
    },
    [loadFrom, showLoadError],
  );

  const handleLoadPdf = useCallback(
    async (file: File) => {
      setBusy(true);
      setMessage({ tone: 'info', text: `Reading “${file.name}”…` });
      try {
        const loader = new PdfSource(undefined, (p) =>
          setMessage({ tone: 'info', text: `Extracting page ${p.page} of ${p.pages}…` }),
        );
        loadFrom(await loader.load(file));
        setMessage(null);
      } catch (err) {
        showLoadError(err);
      } finally {
        setBusy(false);
      }
    },
    [loadFrom, showLoadError],
  );

  const handleLoadUrl = useCallback(
    async (url: string) => {
      setBusy(true);
      setMessage({ tone: 'info', text: `Fetching ${url}…` });
      try {
        loadFrom(await new UrlSource().load({ url }));
        setShowUrlFallback(false);
        setMessage(null);
      } catch (err) {
        showLoadError(err);
        // On a blocked fetch, guide the user to the paste-the-page fallback.
        if (err instanceof LoadError && err.type === 'fetch-blocked') setShowUrlFallback(true);
      } finally {
        setBusy(false);
      }
    },
    [loadFrom, showLoadError],
  );

  const handleLoadPastedPage = useCallback(
    async (html: string) => {
      setBusy(true);
      setMessage(null);
      try {
        loadFrom(await new UrlSource().load({ pastedHtml: html }));
        setShowUrlFallback(false);
      } catch (err) {
        showLoadError(err);
      } finally {
        setBusy(false);
      }
    },
    [loadFrom, showLoadError],
  );

  // Selecting a language picks a matching voice (or a fallback) (FR-018/FR-019).
  const handleLanguageChange = useCallback(
    (language: string) => {
      const resolved = resolveVoice(voices, undefined, language);
      updatePrefs({ language, voiceId: resolved?.id ?? '' });
    },
    [voices, updatePrefs],
  );

  // Picking a voice keeps the language consistent with that voice.
  const handleVoiceSelect = useCallback(
    (voiceId: string) => {
      const voice = voices.find((v) => v.id === voiceId);
      updatePrefs(voice ? { voiceId, language: primaryLang(voice.lang) } : { voiceId });
    },
    [voices, updatePrefs],
  );

  const handleScriptureToggle = useCallback(
    (on: boolean) => {
      updatePrefs({ scriptureMode: on });
      if (lastLoad) {
        startIndexRef.current = 0;
        setDoc(buildDocument(lastLoad, on));
      }
    },
    [lastLoad, updatePrefs],
  );

  const handleBookmark = useCallback(async () => {
    if (!doc || session.activeIndex == null) return;
    const seg = doc.segments[session.activeIndex];
    const label =
      seg?.verseLabel?.verse != null
        ? `Verse ${seg.verseLabel.chapter ? `${seg.verseLabel.chapter}:` : ''}${seg.verseLabel.verse}`
        : `Segment ${session.activeIndex + 1}`;
    await addBookmark({
      id: `bm-${doc.id}-${session.activeIndex}`,
      documentId: doc.id,
      segmentIndex: session.activeIndex,
      label,
      createdAt: Date.now(),
      isLastPosition: false,
    });
    setMessage({ tone: 'info', text: `Bookmarked ${label}.` });
  }, [doc, session.activeIndex]);

  const handleResume = useCallback(() => {
    if (!resume) return;
    startIndexRef.current = resume.index;
    setLastLoad(null);
    setDoc(resume.document);
    setResume(null);
  }, [resume]);

  const segments = doc?.segments ?? [];
  const canNavigate = audioAvailable && segments.length > 0;

  return (
    <div className="app">
      <header className="app__header">
        <h1 className="app__title">Read It Aloud</h1>
        <p className="app__tagline">
          A private, on-device reader for your text, PDFs, and scriptures. Nothing leaves your
          device.
        </p>
      </header>

      <MessageBanner message={message} onDismiss={() => setMessage(null)} />

      {resume && !doc && (
        <div className="resume" role="note">
          <span>You have an unfinished reading: “{resume.document.source.name}”.</span>
          <button type="button" className="btn btn--primary" onClick={handleResume}>
            Resume where you left off
          </button>
        </div>
      )}

      {!audioAvailable && (
        <p className="notice" role="note">
          {engine === null
            ? 'Your browser does not support speech synthesis, so reading aloud is unavailable. You can still load and read text on screen.'
            : 'No speech voices are available in this browser, so reading aloud is unavailable. You can still load and read text on screen.'}
        </p>
      )}

      <main className="app__main">
        <SourcePicker
          onLoadText={handleLoadText}
          onLoadPdf={handleLoadPdf}
          onLoadUrl={handleLoadUrl}
          onLoadPastedPage={handleLoadPastedPage}
          busy={busy}
          showUrlFallback={showUrlFallback}
        />

        <div className="playbar-dock">
          <PlaybackBar
            status={session.status}
            canPlay={canNavigate}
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
        </div>

        <div className="settings-row">
          <LanguageSelector
            voices={voices}
            language={prefs.language}
            onSelect={handleLanguageChange}
          />
          <VoicePicker
            voices={voices}
            voiceId={prefs.voiceId}
            language={prefs.language}
            onSelect={handleVoiceSelect}
          />
        </div>

        <ScripturePanel
          scriptureMode={prefs.scriptureMode}
          onToggle={handleScriptureToggle}
          betweenVersePauseMs={prefs.betweenVersePauseMs}
          onPauseChange={(ms) => updatePrefs({ betweenVersePauseMs: ms })}
          repeat={session.repeat}
          onRepeatChange={session.setRepeat}
          verseCount={segments.length}
          onPrev={session.prev}
          onNext={session.next}
          onBookmark={handleBookmark}
          canNavigate={canNavigate}
        />

        <Reader
          segments={segments}
          activeIndex={session.activeIndex}
          onSeek={session.seek}
          language={prefs.language}
        />
      </main>

      <footer className="app__footer">
        <span>Client-side only · your documents never leave this device.</span>
      </footer>
    </div>
  );
}
