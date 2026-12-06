import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { getLanguageByCode } from '../data/languages';
import type { InputMode } from '../types/translator';

interface OutputPanelProps {
  mode: InputMode;
  isLoading: boolean;
  transcribedText: string;
  translatedText: string;
  detectedSourceLang: string | null;
  detectedSourceName: string | null;
  targetLang: string;
  provider: string | null;
  isFallback: boolean;
  transcriptionNote?: string | null;
  isSpeaking: boolean;
  onToggleSpeak: () => void;
}

function formatProviderLabel(provider: string | null, isFallback: boolean): string {
  if (!provider) return 'Ready';
  if (provider === 'gemini') return 'Gemini API';
  if (provider === 'openai') return 'OpenAI API';
  if (provider === 'google-translate') return 'Google Translate';
  if (provider === 'live-translate') return 'Live Translate';
  if (provider === 'mymemory') return 'MyMemory Translate';
  if (provider === 'web-speech') return 'Web Speech API';
  if (isFallback || provider === 'fallback') return 'Offline Fallback';
  return provider;
}

export function OutputPanel({
  mode,
  isLoading,
  transcribedText,
  translatedText,
  detectedSourceLang,
  detectedSourceName,
  targetLang,
  provider,
  isFallback,
  transcriptionNote,
  isSpeaking,
  onToggleSpeak,
}: OutputPanelProps) {
  const [copiedOutput, setCopiedOutput] = useState(false);
  const [copiedTranscript, setCopiedTranscript] = useState(false);

  const targetMeta = getLanguageByCode(targetLang);

  const handleCopy = async (content: string, which: 'output' | 'transcript') => {
    if (!content) return;
    try {
      await navigator.clipboard.writeText(content);
      if (which === 'output') {
        setCopiedOutput(true);
        window.setTimeout(() => setCopiedOutput(false), 1800);
      } else {
        setCopiedTranscript(true);
        window.setTimeout(() => setCopiedTranscript(false), 1800);
      }
    } catch {
      // Clipboard API fallback
      const el = document.createElement('textarea');
      el.value = content;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
  };

  const handleDownloadTxt = () => {
    if (!translatedText) return;
    const lines = [
      'LinguaBridge Translation Export',
      `Date: ${new Date().toLocaleString()}`,
      `Source Language: ${detectedSourceName || detectedSourceLang || 'Auto-Detect'}`,
      `Target Language: ${targetMeta.name} (${targetMeta.code})`,
      '',
    ];
    if (transcribedText) {
      lines.push('--- Source / Transcribed Text ---', transcribedText, '');
    }
    lines.push('--- Translated Output ---', translatedText, '');

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `translation-${targetMeta.code}-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col h-full gap-4" aria-busy="true" aria-label="Loading translation">
        {mode === 'audio' && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-2.5 animate-pulse">
            <div className="h-3.5 w-36 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-full rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
          </div>
        )}
        <div className="flex-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-3 animate-pulse">
          <div className="flex items-center justify-between">
            <div className="h-4 w-32 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-5 w-24 rounded-full bg-slate-200 dark:bg-slate-800" />
          </div>
          <div className="space-y-2.5 pt-2">
            <div className="h-4 w-full rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-11/12 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-4/5 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full gap-4">
      {/* Transcribed Source Text Card (shown when audio mode produces a transcript) */}
      {(mode === 'audio' || transcribedText) && transcribedText && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 min-w-0">
              <FileText className="w-4 h-4 text-indigo-500 shrink-0" />
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Transcribed Source
              </span>
              {detectedSourceName && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                  {detectedSourceName}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => handleCopy(transcribedText, 'transcript')}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors"
            >
              {copiedTranscript ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy
                </>
              )}
            </button>
          </div>
          <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
            {transcribedText}
          </p>
          {transcriptionNote && (
            <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
              {transcriptionNote}
            </p>
          )}
        </div>
      )}

      {/* Translated Output Card */}
      <div className="flex-1 flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              {targetMeta.name}
            </span>
            {detectedSourceName && translatedText && (
              <span className="text-xs text-slate-400 dark:text-slate-500">
                from {detectedSourceName}
              </span>
            )}
          </div>

          {provider && (
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
                isFallback
                  ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              {formatProviderLabel(provider, isFallback)}
            </span>
          )}
        </div>

        <div className="flex-1 min-h-[160px] flex flex-col">
          {translatedText ? (
            <div
              dir={targetMeta.rtl ? 'rtl' : 'ltr'}
              data-testid="translated-output"
              className="text-base leading-relaxed text-slate-900 dark:text-slate-100 whitespace-pre-wrap break-words"
            >
              {translatedText}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 px-4">
              <p className="text-sm font-medium text-slate-400 dark:text-slate-500">
                Your translated output will appear here
              </p>
              <p className="text-xs text-slate-400 dark:text-slate-600 mt-1">
                Enter text or record/upload audio on the left to begin
              </p>
            </div>
          )}
        </div>

        {/* Utility Toolbar: Listen (TTS), Copy, Download (.txt) */}
        <div className="mt-4 pt-3 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onToggleSpeak}
            disabled={!translatedText}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              isSpeaking
                ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-800'
            }`}
          >
            {isSpeaking ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                Stop Listening
              </>
            ) : (
              <>
                <Volume2 className="w-3.5 h-3.5" />
                Listen (TTS)
              </>
            )}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleCopy(translatedText, 'output')}
              disabled={!translatedText}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {copiedOutput ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadTxt}
              disabled={!translatedText}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Download className="w-3.5 h-3.5" />
              Download .txt
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
