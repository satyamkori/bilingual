import type {
  DetectResponse,
  HealthResponse,
  TranscribeResponse,
  TranslateResponse,
} from '../types/translator';
import {
  clientDetectLanguage,
  clientHealth,
  clientTranscribeAudio,
  clientTranslateText,
} from './clientFallback';

function isStaticHost(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.hostname.endsWith('github.io');
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(`API unavailable (status ${res.status})`);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = typeof data?.error === 'string'
      ? data.error
      : `Request failed with status ${res.status}`;
    throw new Error(message);
  }
  return data as T;
}

export async function fetchHealth(): Promise<HealthResponse> {
  if (isStaticHost()) return clientHealth();
  try {
    const res = await fetch('/api/health');
    return await parseJsonResponse<HealthResponse>(res);
  } catch {
    return clientHealth();
  }
}

export async function detectTextLanguage(text: string): Promise<DetectResponse> {
  if (isStaticHost()) return clientDetectLanguage(text);
  try {
    const res = await fetch('/api/detect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    return await parseJsonResponse<DetectResponse>(res);
  } catch {
    return clientDetectLanguage(text);
  }
}

export async function translateText(
  text: string,
  sourceLang: string,
  targetLang: string,
): Promise<TranslateResponse> {
  if (isStaticHost()) {
    return clientTranslateText(text, sourceLang, targetLang);
  }
  try {
    const res = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, sourceLang, targetLang }),
    });
    if (res.status === 404 || res.status === 405 || res.status >= 502) {
      return clientTranslateText(text, sourceLang, targetLang);
    }
    return await parseJsonResponse<TranslateResponse>(res);
  } catch {
    return clientTranslateText(text, sourceLang, targetLang);
  }
}

export async function transcribeAudio(params: {
  audioBlob?: Blob | null;
  fileName?: string;
  sourceLang: string;
  clientTranscript?: string;
}): Promise<TranscribeResponse> {
  if (isStaticHost()) {
    return clientTranscribeAudio(params);
  }
  const formData = new FormData();
  if (params.audioBlob) {
    formData.append('audio', params.audioBlob, params.fileName || 'recording.webm');
  }
  formData.append('sourceLang', params.sourceLang);
  if (params.clientTranscript) {
    formData.append('clientTranscript', params.clientTranscript);
  }

  try {
    const res = await fetch('/api/transcribe', {
      method: 'POST',
      body: formData,
    });
    if (res.status === 404 || res.status === 405 || res.status >= 502) {
      return clientTranscribeAudio(params);
    }
    return await parseJsonResponse<TranscribeResponse>(res);
  } catch {
    return clientTranscribeAudio(params);
  }
}
