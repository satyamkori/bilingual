import { Languages, Loader2, Sparkles, X } from 'lucide-react';

interface TextInputPanelProps {
  text: string;
  onChange: (value: string) => void;
  onClear: () => void;
  onTranslate: () => void;
  isLoading: boolean;
  detectedSourceName: string | null;
  sourceLang: string;
  maxChars?: number;
}

const SAMPLE_PROMPTS = [
  { label: 'Spanish', text: 'Hola, ¿cómo estás?' },
  { label: 'French', text: 'Bonjour, comment allez-vous ?' },
  { label: 'Japanese', text: 'こんにちは、お元気ですか？' },
  { label: 'Hindi', text: 'नमस्ते, आप कैसे हैं?' },
];

export function TextInputPanel({
  text,
  onChange,
  onClear,
  onTranslate,
  isLoading,
  detectedSourceName,
  sourceLang,
  maxChars = 10000,
}: TextInputPanelProps) {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      if (text.trim() && !isLoading) {
        onTranslate();
      }
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          {sourceLang === 'auto' && detectedSourceName ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/60">
              <Sparkles className="w-3.5 h-3.5" />
              Detected: {detectedSourceName}
            </span>
          ) : (
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Enter or paste text below
            </span>
          )}
        </div>

        {text.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear input text"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
            Clear
          </button>
        )}
      </div>

      <textarea
        value={text}
        onChange={(e) => onChange(e.target.value.slice(0, maxChars))}
        onKeyDown={handleKeyDown}
        placeholder="Type or paste text in any language... (Press Ctrl+Enter to translate)"
        rows={8}
        className="w-full flex-1 min-h-[210px] p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-base leading-relaxed resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400 dark:focus:border-indigo-500 transition-colors"
      />

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 mr-1">
            Try:
          </span>
          {SAMPLE_PROMPTS.map((sample) => (
            <button
              key={sample.label}
              type="button"
              onClick={() => onChange(sample.text)}
              className="px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-600 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 transition-colors"
            >
              {sample.label}
            </button>
          ))}
        </div>

        <span
          className={`text-xs font-mono tabular-nums ${
            text.length > maxChars * 0.9
              ? 'text-amber-600 dark:text-amber-400'
              : 'text-slate-400 dark:text-slate-500'
          }`}
        >
          {text.length.toLocaleString()} / {maxChars.toLocaleString()}
        </span>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end">
        <button
          type="button"
          onClick={onTranslate}
          disabled={!text.trim() || isLoading}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-600 text-white shadow-sm transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Translating...
            </>
          ) : (
            <>
              <Languages className="w-4 h-4" />
              Translate Text
            </>
          )}
        </button>
      </div>
    </div>
  );
}
