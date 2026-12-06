import { useCallback, useEffect, useState } from 'react';
import type { TranslationHistoryItem } from '../types/translator';

const STORAGE_KEY = 'linguabridge-history';
const MAX_ITEMS = 50;

export function useTranslationHistory() {
  const [history, setHistory] = useState<TranslationHistoryItem[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  const addHistoryItem = useCallback((item: Omit<TranslationHistoryItem, 'id' | 'timestamp'>) => {
    const entry: TranslationHistoryItem = {
      ...item,
      id: typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      timestamp: Date.now(),
    };
    setHistory((prev) => [entry, ...prev].slice(0, MAX_ITEMS));
    return entry;
  }, []);

  const removeHistoryItem = useCallback((id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  return { history, addHistoryItem, removeHistoryItem, clearHistory };
}
