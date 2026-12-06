export type InputMode = 'text' | 'audio';

export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  speechCode: string;
  rtl?: boolean;
}

export interface DetectResponse {
  code: string;
  name: string;
  confidence: number;
}

export interface TranslateResponse {
  translatedText: string;
  detectedSourceLang: string;
  detectedSourceName: string;
  targetLang: string;
  targetName: string;
  provider: string;
  isFallback: boolean;
}

export interface TranscribeResponse {
  transcript: string;
  detectedSourceLang: string;
  detectedSourceName: string;
  provider: string;
  isFallback: boolean;
  note?: string;
}

export interface HealthResponse {
  ok: boolean;
  providers: {
    gemini: boolean;
    openai: boolean;
    googleTranslate: boolean;
  };
  mode: 'api' | 'live' | 'fallback';
  languagesSupported: number;
}

export interface TranslationHistoryItem {
  id: string;
  timestamp: number;
  mode: InputMode;
  sourceLang: string;
  detectedSourceLang: string;
  detectedSourceName: string;
  targetLang: string;
  targetName: string;
  sourceText: string;
  translatedText: string;
  provider: string;
  isFallback: boolean;
  audioFileName?: string;
}
