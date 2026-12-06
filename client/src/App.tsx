import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  Globe2,
  History,
  Mic,
  Moon,
  Sun,
  Type,
  X,
} from 'lucide-react';
import { AudioInputPanel } from './components/AudioInputPanel';
import { HistoryDrawer } from './components/HistoryDrawer';
import { LanguageSelector } from './components/LanguageSelector';
import { OutputPanel } from './components/OutputPanel';
import { TextInputPanel } from './components/TextInputPanel';
import { LANGUAGES, SOURCE_LANGUAGES, getLanguageByCode } from './data/languages';
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis';
import { useTheme } from './hooks/useTheme';
import { useTranslationHistory } from './hooks/useTranslationHistory';
import {
  detectTextLanguage,
  fetchHealth,
  transcribeAudio,
  translateText,
} from './services/api';
import type {
  HealthResponse,
  InputMode,
  TranslationHistoryItem,
} from './types/translator';

export function App() {
  const { theme, toggleTheme } = useTheme();
  const { history, addHistoryItem, removeHistoryItem, clearHistory } = useTranslationHistory();

  const [mode, setMode] = useState<InputMode>('text');
  const [sourceLang, setSourceLang] = useState<string>('auto');
  const [targetLang, setTargetLang] = useState<string>('en');

  const [inputText, setInputText] = useState<string>('');
  const [liveDetectedName, setLiveDetectedName] = useState<string | null>(null);
  const [liveDetectedCode, setLiveDetectedCode] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [transcribedText, setTranscribedText] = useState<string>('');
  const [translatedText, setTranslatedText] = useState<string>('');
  const [resultSourceCode, setResultSourceCode] = useState<string | null>(null);
  const [resultSourceName, setResultSourceName] = useState<string | null>(null);
  const [provider, setProvider] = useState<string | null>(null);
  const [isFallback, setIsFallback] = useState<boolean>(false);
  const [transcriptionNote, setTranscriptionNote] = useState<string | null>(null);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const [health, setHealth] = useState<HealthResponse | null>(null);

  const { speak, stop, speakingKey } = useSpeechSynthesis((msg) => setErrorMessage(msg));

  useEffect(() => {
    fetchHealth()
      .then((res) => setHealth(res))
      .catch(() => setHealth(null));
  }, []);

  // Live automatic source language detection as the user types
  useEffect(() => {
    if (mode !== 'text' || sourceLang !== 'auto') {
      setLiveDetectedCode(null);
      setLiveDetectedName(null);
      return;
    }
    const trimmed = inputText.trim();
    if (!trimmed) {
      setLiveDetectedCode(null);
      setLiveDetectedName(null);
      return;
    }

    const timer = window.setTimeout(() => {
      detectTextLanguage(trimmed)
        .then((res) => {
          if (res.code && res.code !== 'auto') {
            setLiveDetectedCode(res.code);
            setLiveDetectedName(res.name);
          }
        })
        .catch(() => {
          // Ignore transient detection errors while typing
        });
    }, 320);

    return () => window.clearTimeout(timer);
  }, [inputText, mode, sourceLang]);

  const handleSwapLanguages = () => {
    if (sourceLang === 'auto') {
      if (liveDetectedCode && liveDetectedCode !== targetLang) {
        const nextTarget = liveDetectedCode;
        setSourceLang(targetLang);
        setTargetLang(nextTarget);
      } else if (resultSourceCode && resultSourceCode !== targetLang) {
        const nextTarget = resultSourceCode;
        setSourceLang(targetLang);
        setTargetLang(nextTarget);
      }
    } else {
      const prevSource = sourceLang;
      setSourceLang(targetLang);
      setTargetLang(prevSource);
    }

    if (translatedText && mode === 'text') {
      setInputText(translatedText);
      setTranslatedText(inputText);
    }
  };

  const handleTranslateText = async () => {
    const trimmed = inputText.trim();
    if (!trimmed) {
      setErrorMessage('Please enter some text to translate.');
      return;
    }

    setErrorMessage(null);
    setIsLoading(true);
    setTranscribedText('');
    setTranscriptionNote(null);
    stop();

    try {
      const res = await translateText(trimmed, sourceLang, targetLang);
      setTranslatedText(res.translatedText);
      setResultSourceCode(res.detectedSourceLang);
      setResultSourceName(res.detectedSourceName);
      setProvider(res.provider);
      setIsFallback(res.isFallback);

      addHistoryItem({
        mode: 'text',
        sourceLang,
        detectedSourceLang: res.detectedSourceLang,
        detectedSourceName: res.detectedSourceName,
        targetLang,
        targetName: res.targetName,
        sourceText: trimmed,
        translatedText: res.translatedText,
        provider: res.provider,
        isFallback: res.isFallback,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Translation failed. Please try again.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleProcessAudio = async (payload: {
    audioBlob: Blob;
    fileName: string;
    clientTranscript?: string;
  }) => {
    setErrorMessage(null);
    setIsLoading(true);
    stop();

    try {
      const stt = await transcribeAudio({
        audioBlob: payload.audioBlob,
        fileName: payload.fileName,
        sourceLang,
        clientTranscript: payload.clientTranscript,
      });

      setTranscribedText(stt.transcript);
      setTranscriptionNote(stt.note || null);

      const effectiveSource = sourceLang === 'auto' ? stt.detectedSourceLang : sourceLang;
      const tr = await translateText(stt.transcript, effectiveSource, targetLang);

      setTranslatedText(tr.translatedText);
      setResultSourceCode(stt.detectedSourceLang || tr.detectedSourceLang);
      setResultSourceName(stt.detectedSourceName || tr.detectedSourceName);
      setProvider(stt.provider === 'web-speech' ? 'web-speech' : tr.provider);
      setIsFallback(Boolean(stt.isFallback || tr.isFallback));

      addHistoryItem({
        mode: 'audio',
        sourceLang,
        detectedSourceLang: stt.detectedSourceLang || tr.detectedSourceLang,
        detectedSourceName: stt.detectedSourceName || tr.detectedSourceName,
        targetLang,
        targetName: tr.targetName,
        sourceText: stt.transcript,
        translatedText: tr.translatedText,
        provider: stt.provider === 'web-speech' ? 'web-speech' : tr.provider,
        isFallback: Boolean(stt.isFallback || tr.isFallback),
        audioFileName: payload.fileName,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Audio processing failed.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectHistory = (item: TranslationHistoryItem) => {
    setErrorMessage(null);
    stop();
    setMode(item.mode);
    setSourceLang(item.sourceLang);
    setTargetLang(item.targetLang);
    if (item.mode === 'text') {
      setInputText(item.sourceText);
      setTranscribedText('');
    } else {
      setTranscribedText(item.sourceText);
    }
    setTranslatedText(item.translatedText);
    setResultSourceCode(item.detectedSourceLang);
    setResultSourceName(item.detectedSourceName);
    setProvider(item.provider);
    setIsFallback(item.isFallback);
    setTranscriptionNote(item.audioFileName ? `From audio: ${item.audioFileName}` : null);
    setIsHistoryOpen(false);
  };

  const canSwap =
    sourceLang !== 'auto' || Boolean(liveDetectedCode && liveDetectedCode !== targetLang) || Boolean(resultSourceCode && resultSourceCode !== targetLang);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <Globe2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 truncate">
                LinguaBridge
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block">
                Multilingual Text &amp; Audio Translator
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {health && (
              <span
                title={
                  health.mode === 'api'
                    ? 'External AI translation API connected'
                    : health.mode === 'live'
                      ? 'Live online translation & Web Speech API ready'
                      : 'Running with Web Speech API & Offline Fallback'
                }
                className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    health.mode === 'fallback' ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                />
                {health.mode === 'api'
                  ? 'API Connected'
                  : health.mode === 'live'
                    ? 'Live Translation'
                    : 'Web Speech + Fallback'}
              </span>
            )}

            <button
              type="button"
              onClick={() => setIsHistoryOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <History className="w-4 h-4 text-indigo-500" />
              <span>History</span>
              {history.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-md text-[11px] font-semibold bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
                  {history.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Error Banner */}
        {errorMessage && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 px-4 py-3 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/60 dark:text-rose-200"
          >
            <div className="flex items-start gap-2.5 text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              aria-label="Dismiss error"
              className="p-1 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-900/50 transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Language Selector Bar */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
            <LanguageSelector
              id="source-lang-select"
              label="Source Language"
              value={sourceLang}
              options={SOURCE_LANGUAGES}
              onChange={(code) => setSourceLang(code)}
              detectedLabel={liveDetectedName || resultSourceName}
            />

            <div className="flex justify-center sm:pb-1">
              <button
                type="button"
                onClick={handleSwapLanguages}
                disabled={!canSwap}
                title="Swap source and target languages"
                aria-label="Swap source and target languages"
                className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ArrowLeftRight className="w-4 h-4" />
              </button>
            </div>

            <LanguageSelector
              id="target-lang-select"
              label="Target Language"
              value={targetLang}
              options={LANGUAGES}
              onChange={(code) => setTargetLang(code)}
            />
          </div>
        </section>

        {/* Split-Pane Workspace: Input (Left) & Output (Right) */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* Left Pane: Dual Input Modes */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col min-h-[420px]">
            {/* Mode Tabs */}
            <div
              role="tablist"
              aria-label="Input mode"
              className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 mb-4 self-start"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'text'}
                onClick={() => {
                  setMode('text');
                  setErrorMessage(null);
                }}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                  mode === 'text'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Type className="w-4 h-4" />
                Text
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'audio'}
                onClick={() => {
                  setMode('audio');
                  setErrorMessage(null);
                }}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                  mode === 'audio'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Mic className="w-4 h-4" />
                Audio
              </button>
            </div>

            <div className="flex-1 flex flex-col">
              {mode === 'text' ? (
                <TextInputPanel
                  text={inputText}
                  onChange={setInputText}
                  onClear={() => {
                    setInputText('');
                    setLiveDetectedCode(null);
                    setLiveDetectedName(null);
                    setErrorMessage(null);
                  }}
                  onTranslate={handleTranslateText}
                  isLoading={isLoading}
                  detectedSourceName={liveDetectedName}
                  sourceLang={sourceLang}
                />
              ) : (
                <AudioInputPanel
                  sourceLang={sourceLang}
                  isLoading={isLoading}
                  onProcessAudio={handleProcessAudio}
                  onError={(msg) => setErrorMessage(msg)}
                />
              )}
            </div>
          </div>

          {/* Right Pane: Output & Utility Panel */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col min-h-[420px]">
            <OutputPanel
              mode={mode}
              isLoading={isLoading}
              transcribedText={transcribedText}
              translatedText={translatedText}
              detectedSourceLang={resultSourceCode}
              detectedSourceName={
                resultSourceName || (sourceLang !== 'auto' ? getLanguageByCode(sourceLang).name : null)
              }
              targetLang={targetLang}
              provider={provider}
              isFallback={isFallback}
              transcriptionNote={transcriptionNote}
              isSpeaking={speakingKey === 'main'}
              onToggleSpeak={() => speak(translatedText, targetLang, 'main')}
            />
          </div>
        </section>
      </main>

      {/* Collapsible History Drawer */}
      <HistoryDrawer
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        items={history}
        onSelect={handleSelectHistory}
        onRemove={removeHistoryItem}
        onClearAll={clearHistory}
        speakingKey={speakingKey}
        onSpeakItem={(item) => speak(item.translatedText, item.targetLang, item.id)}
      />
    </div>
  );
}

export default App;
