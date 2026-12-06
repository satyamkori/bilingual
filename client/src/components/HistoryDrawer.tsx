import { useMemo, useState } from 'react';
import {
  Clock,
  FileAudio,
  MessageSquareText,
  Search,
  Square,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import type { TranslationHistoryItem } from '../types/translator';

interface HistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: TranslationHistoryItem[];
  onSelect: (item: TranslationHistoryItem) => void;
  onRemove: (id: string) => void;
  onClearAll: () => void;
  speakingKey: string | null;
  onSpeakItem: (item: TranslationHistoryItem) => void;
}

function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(timestamp).toLocaleDateString();
}

export function HistoryDrawer({
  isOpen,
  onClose,
  items,
  onSelect,
  onRemove,
  onClearAll,
  speakingKey,
  onSpeakItem,
}: HistoryDrawerProps) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (it) =>
        it.sourceText.toLowerCase().includes(q) ||
        it.translatedText.toLowerCase().includes(q) ||
        it.detectedSourceName.toLowerCase().includes(q) ||
        it.targetName.toLowerCase().includes(q),
    );
  }, [items, search]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/40 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <aside
        aria-label="Translation history"
        className="relative z-10 w-full max-w-md h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-indigo-500" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              History
            </h2>
            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {items.length}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {items.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                className="px-2.5 py-1 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50 transition-colors"
              >
                Clear all
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close history sidebar"
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {items.length > 0 && (
          <div className="p-3 border-b border-slate-100 dark:border-slate-800">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter history..."
                className="w-full pl-9 pr-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
          {filtered.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6 py-12">
              <Clock className="w-8 h-8 text-slate-300 dark:text-slate-700 mb-3" />
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                {items.length === 0 ? 'No translations yet' : 'No matching history items'}
              </p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                Recent text and audio translations are saved locally in your browser.
              </p>
            </div>
          ) : (
            filtered.map((item) => {
              const isItemSpeaking = speakingKey === item.id;
              return (
                <div
                  key={item.id}
                  className="group rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50 p-3.5 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-1.5 min-w-0 text-xs font-medium text-slate-500 dark:text-slate-400">
                      {item.mode === 'audio' ? (
                        <FileAudio className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                      ) : (
                        <MessageSquareText className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                      )}
                      <span className="truncate">
                        {item.detectedSourceName} → {item.targetName}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400 shrink-0">
                      {formatRelativeTime(item.timestamp)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelect(item)}
                    className="w-full text-left space-y-1 cursor-pointer"
                  >
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                      {item.sourceText}
                    </p>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 line-clamp-2">
                      {item.translatedText}
                    </p>
                  </button>

                  <div className="mt-2.5 pt-2 border-t border-slate-200/70 dark:border-slate-800/80 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => onSpeakItem(item)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      {isItemSpeaking ? (
                        <>
                          <Square className="w-3 h-3 fill-current" />
                          Stop
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3.5 h-3.5" />
                          Replay
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onRemove(item.id)}
                      aria-label="Delete history item"
                      className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
