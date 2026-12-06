import { useCallback, useEffect, useState } from 'react';
import { getLanguageByCode } from '../data/languages';

export function useSpeechSynthesis(onError?: (message: string) => void) {
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    return () => {
      if (supported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [supported]);

  const stop = useCallback(() => {
    if (supported) {
      window.speechSynthesis.cancel();
    }
    setSpeakingKey(null);
  }, [supported]);

  const speak = useCallback(
    (text: string, langCode: string, key = 'main') => {
      if (!supported) {
        onError?.('Text-to-Speech (speechSynthesis) is not supported in this browser.');
        return;
      }

      if (speakingKey === key) {
        stop();
        return;
      }

      const trimmed = text.trim();
      if (!trimmed) return;

      window.speechSynthesis.cancel();

      const lang = getLanguageByCode(langCode);
      const utterance = new SpeechSynthesisUtterance(trimmed);
      utterance.lang = lang.speechCode;

      const voices = window.speechSynthesis.getVoices();
      const baseCode = lang.speechCode.split('-')[0].toLowerCase();
      const matchedVoice =
        voices.find((v) => v.lang.toLowerCase() === lang.speechCode.toLowerCase()) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(baseCode));
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }

      utterance.onstart = () => setSpeakingKey(key);
      utterance.onend = () => setSpeakingKey(null);
      utterance.onerror = (ev) => {
        setSpeakingKey(null);
        if (ev.error !== 'interrupted' && ev.error !== 'canceled') {
          onError?.(`Unable to play audio speech (${ev.error || 'unknown error'}).`);
        }
      };

      window.speechSynthesis.speak(utterance);
    },
    [supported, speakingKey, stop, onError],
  );

  return { speak, stop, speakingKey, supported };
}
