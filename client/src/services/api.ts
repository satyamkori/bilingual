import type {
  DetectResponse,
  HealthResponse,
  TranscribeResponse,
  TranslateResponse,
} from '../types/translator';

async function parseJsonResponse<T>(res: Response): Promise<T> {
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
  const res = await fetch('/api/health');
  return parseJsonResponse<HealthResponse>(res);
}

export async function detectTextLanguage(text: string): Promise<DetectResponse> {
  const res = await fetch('/api/detect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  return parseJsonResponse<DetectResponse>(res);
}

export async function translateText(
  text: string,
  sourceLang: string,
  targetLang: string,
): Promise<TranslateResponse> {
  const res = await fetch('/api/translate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, sourceLang, targetLang }),
  });
  return parseJsonResponse<TranslateResponse>(res);
}

export async function transcribeAudio(params: {
  audioBlob?: Blob | null;
  fileName?: string;
  sourceLang: string;
  clientTranscript?: string;
}): Promise<TranscribeResponse> {
  const formData = new FormData();
  if (params.audioBlob) {
    formData.append('audio', params.audioBlob, params.fileName || 'recording.webm');
  }
  formData.append('sourceLang', params.sourceLang);
  if (params.clientTranscript) {
    formData.append('clientTranscript', params.clientTranscript);
  }

  const res = await fetch('/api/transcribe', {
    method: 'POST',
    body: formData,
  });
  return parseJsonResponse<TranscribeResponse>(res);
}
